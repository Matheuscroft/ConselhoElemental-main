import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Play, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { ConviteDoSopro } from '@/components/sopro/Convite';
import { ClepsidraViva } from '@/components/atelie/ClepsidraViva';
import { relogio, useRelogio } from '@/components/atelie/relogio';
import { PalcoDoTempo } from '@/components/foco/PalcoDoTempo';
import { useNaTela } from '@/components/foco/na-tela';
import { useGiro } from '@/components/foco/PecaViva';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Seletor } from '@/components/ui/Seletor';
import { formatTime } from '@/constants';
import { AREAS_WITH_SUBAREAS } from '@/constants/areas-with-subareas';
import { minutosDaPratica } from '@/lib/atelie/ferramentas';
import { RELOGIO_DE_ESTUDO } from '@/lib/atelie/relogios';
import { TINTA_DO_ELEMENTO, type Tinta } from '@/lib/atelie/tintas';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { horaDoFim } from '@/lib/foco/ampulheta';
import { disciplinasDeEstudo } from '@/lib/liceu/pagina';
import { PARTE_DE_ESTUDOS } from '@/lib/liceu/pontos';
import type { Disciplina } from '@/lib/liceu/tipos';
import { operationalDateKey } from '@/lib/temporal/recurrence';
import { CICLO_DE_ESTUDO, cicloDoLiceu, minutosDeEstudo } from '@/stores/app/liceu';
import { useAppStore } from '@/stores/appStore';
import { tempo, tentar } from './comum';
import { ICONES_DO_TIPO } from './icones';
import '@/pages/liceu.css';
import './carteirinha.css';
import './pagina-do-curso.css';

const TINTAS: readonly Tinta[] = [{ cor: TINTA_DO_ELEMENTO.ar, ate: 1 }];
/** O que vai para a área do tema (ADR-018): o veio de cor na tinta conta isso. Tema de Ar fica todo em Estudos, sem veio. */
const PARTE_DO_TEMA = 1 - PARTE_DE_ESTUDOS;
const doRelogio = (segundos: number) => Math.max(1, minutosDaPratica(segundos));

/** A que tem prova ou tarefa mais perto; sem nenhuma, a primeira. É só o ponto de partida: a pessoa troca na janela. */
function sugerida(disciplinas: readonly Disciplina[]): string | undefined {
  const ids = new Set(disciplinas.map(item => item.id)), hoje = dailyDateKey(new Date());
  const perto = useAppStore.getState().tasks.flatMap(task => {
    const dia = task.sourceModule === 'modulo_liceu' && !task.isCompleted && ids.has(task.sourceRefId ?? '') ? operationalDateKey(task.dueDate ?? null) : null;
    return dia && dia >= hoje ? [{ dia, id: task.sourceRefId! }] : [];
  }).sort((a, b) => a.dia.localeCompare(b.dia))[0];
  return perto?.id ?? disciplinas[0]?.id;
}

/**
 * O estudo com relógio: o botão e a janela em tela cheia. O tempo fica guardado no aparelho e segue ao fechar, até pausar;
 * aparece também na barra de foco. O que paga é o estudo registrado, pela mesma regra de digitar os minutos. Se o
 * cronômetro do ciclo de estudo já está ligado em Ciclos, é para lá que se volta: o mesmo minuto não conta duas vezes.
 * `pedido` abre a janela de fora, uma vez por `chave`: com a disciplina, começa por ela; sem, só volta ao estudo aberto.
 */
export function EstudarAgora({ cursoId, pedido, aoFechar }: { cursoId?: string; pedido?: { chave: string; disciplinaId?: string } | null; aoFechar?: () => void }) {
  const itens = useAppStore(state => state.liceuItens), navigate = useNavigate(), { segundos, rodando, ligar, anotar } = useRelogio(RELOGIO_DE_ESTUDO);
  const [aberta, setAberta] = useState(false), daqui = useMemo(() => disciplinasDeEstudo(itens, cursoId).flatMap(grupo => grupo.disciplinas), [itens, cursoId]);
  const comecou = rodando || segundos > 0;
  const abrir = (disciplinaId?: string) => {
    const loja = useAppStore.getState(), ciclo = cicloDoLiceu(loja.habits, CICLO_DE_ESTUDO);
    if (ciclo && loja.timer.entityId === ciclo.id) {
      toast('O estudo já está com o cronômetro dos Ciclos.');
      navigate(`/ciclos?atividade=${encodeURIComponent(ciclo.id)}&data=${loja.timer.activityDate ?? dailyDateKey(new Date())}&cronometro=1`);
      return;
    }
    if (!comecou) { ligar(); anotar({ atividade: disciplinaId ?? sugerida(daqui) ?? '' }); } else if (disciplinaId) anotar({ atividade: disciplinaId });
    setAberta(true);
  };
  const chave = pedido?.chave;
  // Um instante depois: a folha da disciplina, de onde o pedido pode vir, fecha antes.
  useEffect(() => {
    if (!chave || !(comecou || pedido?.disciplinaId)) return;
    const espera = window.setTimeout(() => abrir(pedido?.disciplinaId), 0);
    return () => window.clearTimeout(espera);
  }, [chave]); // eslint-disable-line react-hooks/exhaustive-deps
  useNaTela(aberta ? RELOGIO_DE_ESTUDO : null);
  const fechar = () => { setAberta(false); aoFechar?.(); };

  return <>
    {(daqui.length > 0 || comecou) && <div className="liceu-estudar"><button type="button" className="ds-botao" data-tipo="primario" onClick={() => abrir()}>
      <Play size={18} aria-hidden="true" />{comecou ? <span>{rodando ? 'Voltar ao estudo' : 'Estudo em pausa'} · <b>{relogio(segundos)}</b></span> : 'Estudar agora'}</button></div>}
    <Dialog open={aberta} onOpenChange={esta => { if (!esta) fechar(); }}>
      <DialogContent className="elemental-system liceu liceu-janela liceu-viva ds-folha tp-janela">{aberta && <Estudo cursoId={cursoId} aoFechar={fechar} />}</DialogContent>
    </Dialog>
  </>;
}

function Estudo({ cursoId, aoFechar }: { cursoId?: string; aoFechar: () => void }) {
  const itens = useAppStore(state => state.liceuItens), previstos = useAppStore(state => minutosDeEstudo(state.habits)), previsto = previstos * 60;
  const { segundos, rodando, guardado, lerAgora, ligar, pausar, zerar, anotar } = useRelogio(RELOGIO_DE_ESTUDO);
  const [minutos, setMinutos] = useState(String(segundos > 0 && !rodando ? doRelogio(segundos) : previstos)), [erro, setErro] = useState(''), [pedir, confirmacao] = useConfirmar();
  const palco = useRef<HTMLDivElement>(null), campo = useRef<HTMLDivElement>(null), [acabouDeAbrir] = useState(segundos <= 4);
  const [rajada, setRajada] = useState({ n: 0, forca: 1 }), { giro, maos } = useGiro(() => setRajada(antes => ({ n: antes.n + 1, forca: .6 })));
  const todas = disciplinasDeEstudo(itens).flatMap(({ curso, disciplinas }) => disciplinas.map(disciplina => ({ curso, disciplina })));
  // As deste curso e, se o relógio veio de outro, a dele também.
  const opcoes = todas.filter(item => !cursoId || item.curso.id === cursoId || item.disciplina.id === guardado?.atividade);
  const escolhida = todas.find(item => item.disciplina.id === guardado?.atividade), id = escolhida?.disciplina.id ?? '';
  const Icone = ICONES_DO_TIPO[escolhida?.curso.tipo ?? 'livre'];
  const elemento = AREAS_WITH_SUBAREAS.find(area => area.id === escolhida?.disciplina.areaTema)?.elementId;
  const veio = useMemo(() => elemento && elemento !== 'ar' ? { cor: TINTA_DO_ELEMENTO[elemento], parte: PARTE_DO_TEMA } : undefined, [elemento]);
  const comecou = rodando || segundos > 0, passou = segundos >= previsto;
  const legenda = !comecou ? `Previstos: ${previstos} min` : !rodando ? 'Em pausa' : passou ? `De ${previstos} min · +${formatTime(Math.floor(segundos - previsto))}` : `De ${previstos} min · até ${horaDoFim(segundos, previsto, new Date())}`;
  // Pausar preenche os minutos; a pessoa ainda pode corrigir.
  const parar = () => { setMinutos(String(doRelogio(lerAgora()))); pausar(); };
  const jogarFora = () => { zerar(); aoFechar(); };
  const descartar = () => {
    if (segundos < 60) return jogarFora();
    pedir({ titulo: 'Descartar o tempo?', texto: `${relogio(segundos)} de estudo se perdem. Para guardar e voltar depois, é só fechar a janela.`, acao: 'Descartar', aoConfirmar: jogarFora });
  };
  const valem = rodando ? doRelogio(segundos) : Number(minutos);

  return <form className="liceu-estudo-vivo" noValidate onSubmit={evento => {
    evento.preventDefault();
    const total = rodando ? doRelogio(lerAgora()) : Number(minutos);
    const falha = tentar(() => useAppStore.getState().registrarEstudoDoLiceu(dailyDateKey(new Date()), id || null, total));
    setErro(falha);
    if (falha) return;
    zerar(); toast(`${tempo(Math.round(total))} de estudo${escolhida ? ` em ${escolhida.disciplina.nome}` : ''}.`); aoFechar();
  }}>
    <PalcoDoTempo palco={palco} fundo={<span className="liceu-emblema"><Icone /></span>} nomeDaPeca="o relógio de tinta" coisa="o estudo" maos={maos} segundos={segundos} legenda={legenda} correndo={rodando} aoAlternar={rodando ? parar : ligar}
      estilo={{ '--tp-luz': '155 111 240' } as CSSProperties}
      titulo={<DialogHeader><DialogTitle>{escolhida?.disciplina.nome ?? 'Sessão de estudo'}</DialogTitle><DialogDescription className="sr-only">Escolha a disciplina. Fechar guarda o estudo, e o tempo continua até você pausar.</DialogDescription></DialogHeader>}>
      <ClepsidraViva elemento="ar" tintas={TINTAS} veio={veio} fracao={Math.min(1, segundos / previsto)} correndo={rodando} cumprido={passou} palco={palco} giro={giro} rajada={rajada} entraVirando={acabouDeAbrir} />
    </PalcoDoTempo>
    <div className="liceu-form">
      {opcoes.length > 8 ? <label className="ds-campo"><span>Disciplina</span><Seletor rotulo="Disciplina" value={id} onChange={valor => anotar({ atividade: valor })}
        opcoes={[...opcoes.map(({ curso, disciplina }) => ({ valor: disciplina.id, rotulo: disciplina.nome, detalhe: curso.nome })), { valor: '', rotulo: 'Outra coisa' }]} /></label>
        : <fieldset className="ds-campo"><legend>O que você está estudando</legend>
          <div className="ds-fichas ds-fichas--linha" role="radiogroup" aria-label="Disciplina">
            {[...opcoes.map(({ disciplina }) => ({ id: disciplina.id, nome: disciplina.nome })), { id: '', nome: 'Outra coisa' }].map(item => <button key={item.id} type="button" role="radio" aria-checked={item.id === id} onClick={() => anotar({ atividade: item.id })}>{item.nome}</button>)}
          </div></fieldset>}
      {rodando ? <p className="liceu-vale"><span>Vale o tempo do relógio.</span><button type="button" className="ds-elo" onClick={() => { parar(); window.setTimeout(() => campo.current?.querySelector('input')?.focus(), 60); }}>Digitar os minutos</button></p>
        : <div ref={campo}><label className="ds-campo"><span>Minutos</span><input type="number" inputMode="numeric" min={1} max={1440} value={minutos} onChange={e => { setMinutos(e.target.value); setErro(''); }} /></label></div>}
    </div>
    {!rodando && <ConviteDoSopro id="liceu" de={cursoId ? { para: `/liceu/${cursoId}`, nome: 'Curso' } : undefined} aoIr={aoFechar} />}
    <div className="ds-folha-pe liceu-pe">
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      {comecou && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={descartar}><Trash2 size={16} aria-hidden="true" />Descartar</button>}
      <button type="submit" className="ds-botao" data-tipo="primario"><Check size={18} aria-hidden="true" />{valem >= 1 ? `Registrar ${valem} min` : 'Registrar'}</button>
    </div>
    {confirmacao}
  </form>;
}
