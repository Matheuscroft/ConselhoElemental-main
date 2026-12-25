import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Check, Trash2 } from 'lucide-react';
import { PalcoDoTempo } from '@/components/foco/PalcoDoTempo';
import { useGiro } from '@/components/foco/PecaViva';
import { useConfirmar } from '@/components/morada/useConfirmar';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Seletor } from '@/components/ui/Seletor';
import { tentar } from '@/components/liceu/comum';
import { formatTime } from '@/constants';
import { AREAS_WITH_SUBAREAS } from '@/constants/areas-with-subareas';
import { atividadesDe, type Atividade } from '@/lib/atelie/atividades';
import { minutosDaPratica } from '@/lib/atelie/ferramentas';
import { PARTE_DE_FOGO, secundariaSugerida } from '@/lib/atelie/pontos';
import { chaveDoRelogio } from '@/lib/atelie/relogios';
import { TINTA_DO_ELEMENTO, type Tinta } from '@/lib/atelie/tintas';
import { SECUNDARIAS, eventosDe, obrasDe, topicosDe, type Arte } from '@/lib/atelie/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { horaDoFim } from '@/lib/foco/ampulheta';
import { useAppStore } from '@/stores/appStore';
import { ClepsidraViva } from './ClepsidraViva';
import { MedalhaoDaMusa } from './Musas';
import { relogio, useRelogio } from './relogio';
import '@/pages/liceu.css';
import '@/components/liceu/carteirinha.css';
import '@/pages/atelie.css';

const ELEMENTO_DA_AREA = new Map(AREAS_WITH_SUBAREAS.map(area => [area.id, area.elementId]));
const nomeDaSubarea = (id: string) => AREAS_WITH_SUBAREAS.find(area => area.id === 'area-arte')?.subareas.find(sub => sub.id === id)?.name ?? 'Arte';

/** Para onde vai a sessão: a linha que a folha mostra, só de leitura. Ninguém escolhe área aqui (ADR-022, fase 5). */
export function DivisaoDaSessao({ arte, atividade }: { arte: Arte; atividade: Atividade }) {
  const secundaria = secundariaSugerida(atividade.tipo);
  const fogo = secundaria ? Math.round(PARTE_DE_FOGO * 100) : 100;
  const elemento = secundaria ? ELEMENTO_DA_AREA.get(secundaria) : undefined;
  return <div className="atelie-divisao" aria-label="Como os pontos desta sessão se dividem">
    <div className="atelie-divisao-barra" aria-hidden="true">
      <span data-elemento="fogo" style={{ flexBasis: `${fogo}%` }} />
      {secundaria && <span data-elemento={elemento} style={{ flexBasis: `${100 - fogo}%` }} />}
    </div>
    <p>{fogo}% Fogo · {nomeDaSubarea(arte.subarea)}</p>
    {secundaria ? <p>{100 - fogo}% {SECUNDARIAS.find(item => item.id === secundaria)?.nome}</p> : <p className="liceu-nota">O ensaio é o próprio palco: fica todo em Fogo.</p>}
  </div>;
}

/**
 * A sessão de uma arte. Hoje, ela abre em tela cheia com o relógio de tinta: o tempo fica guardado no aparelho e continua ao
 * fechar, até você pausar. Num dia que passou, é só uma folha com os minutos. A atividade diz o tipo de sessão, e o tipo diz
 * para onde vão os 30%. Quem paga é a sessão registrada, como sempre.
 */
export function FolhaDaSessao({ arte, dia, aberta, aoFechar, rodarAoAbrir = false, obraInicial, aoRegistrar }: {
  arte: Arte; dia?: string; aberta: boolean; aoFechar: () => void; rodarAoAbrir?: boolean; /** A obra já escolhida, vinda da página dela. */ obraInicial?: string; aoRegistrar?: (minutos: number) => void;
}) {
  const hoje = dailyDateKey(new Date()), quando = dia ?? hoje, feito = (minutos: number) => { aoRegistrar?.(minutos); aoFechar(); };
  if (quando === hoje) return <Dialog open={aberta} onOpenChange={esta => { if (!esta) aoFechar(); }}>
    <DialogContent className="elemental-system liceu liceu-janela liceu-viva atelie ds-folha tp-janela">
      {aberta && <ComRelogio arte={arte} dia={quando} rodarAoAbrir={rodarAoAbrir} obraInicial={obraInicial} aoFeito={feito} />}
    </DialogContent>
  </Dialog>;
  return <Sheet open={aberta} onOpenChange={esta => { if (!esta) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu atelie ds-folha atelie-folha">
      <SheetHeader>
        <SheetTitle>{arte.nome}</SheetTitle>
        <SheetDescription>Escolha o que fez. A divisão dos pontos sai da atividade.</SheetDescription>
      </SheetHeader>
      {aberta && <SemRelogio arte={arte} dia={quando} aoFeito={feito} />}
    </SheetContent>
  </Sheet>;
}

/** O que as duas formas da sessão têm em comum: atividade, minutos, os opcionais e o registro. */
function useSessao(arte: Arte, dia: string, atividadeInicial: string | undefined, minutosIniciais: number, obraInicial = '', aoEscolherObra?: (id: string) => void) {
  const itens = useAppStore(state => state.atelieItens), atividades = atividadesDe(arte.tipo), hoje = dailyDateKey(new Date());
  const [atividadeId, setAtividadeId] = useState(atividadeInicial ?? atividades[0].id), [minutos, setMinutos] = useState(String(minutosIniciais));
  const [obraEscolhida, setObraId] = useState(obraInicial), [comObra] = useState(!!obraInicial), [topicoId, setTopicoId] = useState(''), [eventoId, setEventoId] = useState(''), [foco, setFoco] = useState(''), [erro, setErro] = useState('');
  const atividade = atividades.find(item => item.id === atividadeId) ?? atividades[0];
  const obras = obrasDe(itens, arte.id).filter(obra => obra.situacao !== 'aposentado' || obra.id === obraInicial);
  // Uma obra tirada com a sessão aberta não pode travar o registro.
  const obraId = obras.some(obra => obra.id === obraEscolhida) ? obraEscolhida : '';
  const topicos = topicosDe(itens, arte.id).filter(item => !item.oculto && item.estado !== 'domino');
  const eventos = eventosDe(itens, arte.id).filter(item => item.dia >= hoje && !item.foiTrabalho);
  const registrar = (total: number): boolean => {
    const falha = tentar(() => useAppStore.getState().registrarSessao(arte.id, {
      dia, tipo: atividade.tipo, atividade: atividade.id, minutos: total, obraId: obraId || undefined, topicoId: topicoId || undefined,
      eventoId: atividade.tipo === 'ensaio' && eventoId ? eventoId : undefined, foco,
    }));
    setErro(falha);
    return !falha;
  };
  const escolha = (aoEscolher?: (id: string) => void): ReactNode => <>
    <fieldset className="ds-campo">
      <legend>O que você está fazendo</legend>
      <div className="ds-fichas ds-fichas--linha" role="radiogroup" aria-label="Atividade">
        {atividades.map(item => <button key={item.id} type="button" role="radio" aria-checked={item.id === atividade.id} onClick={() => { setAtividadeId(item.id); aoEscolher?.(item.id); }}>{item.nome}</button>)}
      </div>
    </fieldset>
    <DivisaoDaSessao arte={arte} atividade={atividade} />
  </>;
  const campoDeMinutos = <label className="ds-campo"><span>Minutos</span><input type="number" inputMode="numeric" min={1} max={1440} value={minutos} onChange={e => setMinutos(e.target.value)} /></label>;
  const opcionais = <details className="atelie-opcional" open={comObra || undefined}>
    <summary>Obra, tópico e foco (opcional)</summary>
    {obras.length > 0 && <label className="ds-campo"><span>Obra</span><Seletor rotulo="Obra" value={obraId} onChange={id => { setObraId(id); aoEscolherObra?.(id); }}
      opcoes={[{ valor: '', rotulo: 'Nenhuma' }, ...obras.map(obra => ({ valor: obra.id, rotulo: obra.titulo }))]} /></label>}
    {topicos.length > 0 && <label className="ds-campo"><span>Tópico do plano</span><Seletor rotulo="Tópico do plano" value={topicoId} onChange={setTopicoId}
      opcoes={[{ valor: '', rotulo: 'Nenhum' }, ...topicos.map(topico => ({ valor: topico.id, rotulo: topico.titulo }))]} /></label>}
    {atividade.tipo === 'ensaio' && eventos.length > 0 && <label className="ds-campo"><span>Ensaio para o evento</span><Seletor rotulo="Ensaio para o evento" value={eventoId} onChange={setEventoId}
      opcoes={[{ valor: '', rotulo: 'Nenhum' }, ...eventos.map(item => ({ valor: item.id, rotulo: item.titulo }))]} /></label>}
    <label className="ds-campo"><span>Foco</span><input value={foco} onChange={e => setFoco(e.target.value)} maxLength={200} placeholder="Escalas em ré, sombra, cena 3" /></label>
  </details>;
  return { atividade, obraId, minutos, setMinutos, registrar, erro, escolha, campoDeMinutos, opcionais };
}

function SemRelogio({ arte, dia, aoFeito }: { arte: Arte; dia: string; aoFeito: (minutos: number) => void }) {
  const { minutos, registrar, erro, escolha, campoDeMinutos, opcionais } = useSessao(arte, dia, undefined, arte.minutos ?? 30);
  return <form className="liceu-form atelie-folha-corpo" onSubmit={evento => { evento.preventDefault(); const total = Number(minutos); if (registrar(total)) aoFeito(total); }}>
    {escolha()}{campoDeMinutos}{opcionais}
    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    <button type="submit" className="ds-botao" data-tipo="primario">Registrar sessão</button>
  </form>;
}

/** Os minutos que o relógio marca; menos de meio minuto ainda vale 1, como sempre. */
const doRelogio = (segundos: number) => Math.max(1, minutosDaPratica(segundos));
const TINTAS: readonly Tinta[] = [{ cor: TINTA_DO_ELEMENTO.fogo, ate: 1 }];

function ComRelogio({ arte, dia, rodarAoAbrir, obraInicial, aoFeito }: { arte: Arte; dia: string; rodarAoAbrir: boolean; obraInicial?: string; aoFeito: (minutos: number) => void }) {
  const { segundos, rodando, guardado, lerAgora, ligar, pausar, zerar, anotar } = useRelogio(chaveDoRelogio('sessao', arte.id));
  const previstos = arte.minutos ?? 30, previsto = previstos * 60, comecou = rodando || segundos > 0;
  const { atividade, obraId, minutos, setMinutos, registrar, erro, escolha, campoDeMinutos, opcionais } = useSessao(arte, dia, guardado?.atividade, segundos > 0 ? doRelogio(segundos) : previstos, obraInicial ?? guardado?.obra, id => { if (comecou) anotar({ obra: id }); });
  const [pedir, confirmacao] = useConfirmar(), palco = useRef<HTMLDivElement>(null), campo = useRef<HTMLDivElement>(null);
  useEffect(() => { if (rodarAoAbrir) ligar(); if (obraInicial && (rodarAoAbrir || comecou)) anotar({ obra: obraInicial }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [rajada, setRajada] = useState({ n: 0, forca: 1 }), { giro, maos } = useGiro(() => setRajada(antes => ({ n: antes.n + 1, forca: .6 }))), [acabouDeAbrir] = useState(segundos <= 4);
  const secundaria = secundariaSugerida(atividade.tipo), elemento = secundaria ? ELEMENTO_DA_AREA.get(secundaria) : undefined;
  const veio = useMemo(() => elemento ? { cor: elemento === 'fogo' ? '#f2b04a' : TINTA_DO_ELEMENTO[elemento], parte: 1 - PARTE_DE_FOGO } : undefined, [elemento]);
  const passou = segundos >= previsto;
  const legenda = !comecou ? `Previstos: ${previstos} min` : !rodando ? 'Em pausa' : passou ? `De ${previstos} min · +${formatTime(Math.floor(segundos - previsto))}` : `De ${previstos} min · até ${horaDoFim(segundos, previsto, new Date())}`;
  const comecar = () => { ligar(); anotar({ atividade: atividade.id, obra: obraId || undefined }); };
  // Pausar preenche os minutos; a pessoa ainda pode corrigir.
  const parar = () => { setMinutos(String(doRelogio(lerAgora()))); pausar(); };
  const descartar = () => {
    if (segundos < 60) return zerarTudo();
    pedir({ titulo: 'Descartar o tempo?', texto: `${relogio(segundos)} de cronômetro se perdem. Para guardar e voltar depois, é só fechar a janela.`, acao: 'Descartar', aoConfirmar: zerarTudo });
  };
  const zerarTudo = () => { zerar(); setMinutos(String(previstos)); };
  const valem = rodando ? doRelogio(segundos) : Number(minutos);

  return <form className="atelie-sessao" onSubmit={evento => {
    evento.preventDefault();
    const total = rodando ? doRelogio(lerAgora()) : Number(minutos);
    if (registrar(total)) { zerar(); aoFeito(total); }
  }}>
    <PalcoDoTempo palco={palco} fundo={<MedalhaoDaMusa musa={arte.musa} tamanho="grande" />} nomeDaPeca="o relógio de tinta" coisa="a sessão" maos={maos} segundos={segundos} legenda={legenda} correndo={rodando} aoAlternar={rodando ? parar : comecar}
      estilo={{ '--tp-luz': '228 81 42' } as CSSProperties}
      titulo={<DialogHeader><DialogTitle>{arte.nome}</DialogTitle><DialogDescription className="sr-only">Escolha o que está fazendo. Fechar guarda a sessão, e o tempo continua até você pausar.</DialogDescription></DialogHeader>}>
      <ClepsidraViva elemento="fogo" tintas={TINTAS} veio={veio} fracao={Math.min(1, segundos / previsto)} correndo={rodando} cumprido={passou} palco={palco} giro={giro} rajada={rajada} entraVirando={acabouDeAbrir} />
    </PalcoDoTempo>
    <div className="liceu-form">
      {escolha(id => { if (comecou) anotar({ atividade: id }); })}
      {rodando ? <p className="atelie-vale"><span>Vale o tempo do relógio.</span><button type="button" className="ds-elo" onClick={() => { parar(); window.setTimeout(() => campo.current?.querySelector('input')?.focus(), 60); }}>Digitar os minutos</button></p> : <div ref={campo}>{campoDeMinutos}</div>}
      {opcionais}
    </div>
    <div className="ds-folha-pe liceu-pe">
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      {comecou && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={descartar}><Trash2 size={16} aria-hidden="true" />Descartar</button>}
      <button type="submit" className="ds-botao" data-tipo="primario"><Check size={18} aria-hidden="true" />{valem >= 1 ? `Registrar ${valem} min` : 'Registrar'}</button>
    </div>
    {confirmacao}
  </form>;
}
