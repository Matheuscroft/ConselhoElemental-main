import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Seletor } from '@/components/ui/Seletor';
import { tentar } from '@/components/liceu/comum';
import { AREAS_WITH_SUBAREAS } from '@/constants/areas-with-subareas';
import { atividadesDe, type Atividade } from '@/lib/atelie/atividades';
import { minutosDaPratica } from '@/lib/atelie/ferramentas';
import { PARTE_DE_FOGO, secundariaSugerida } from '@/lib/atelie/pontos';
import { SECUNDARIAS, eventosDe, obrasDe, topicosDe, type Arte } from '@/lib/atelie/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { useAppStore } from '@/stores/appStore';
import { relogio, useRelogio } from './relogio';
import '@/pages/liceu.css';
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
 * A folha da sessão: o cronômetro (só no dia de hoje), o que você está fazendo e, no fim, obra, tópico e foco se quiser.
 * A atividade diz o tipo de sessão, e o tipo diz para onde vão os 30%. Quem paga é a sessão registrada, como sempre.
 */
export function FolhaDaSessao({ arte, dia, aberta, aoFechar, rodarAoAbrir = false, aoRegistrar }: {
  arte: Arte; dia?: string; aberta: boolean; aoFechar: () => void; rodarAoAbrir?: boolean; aoRegistrar?: (minutos: number) => void;
}) {
  return <Sheet open={aberta} onOpenChange={esta => { if (!esta) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu atelie ds-folha atelie-folha">
      <SheetHeader>
        <SheetTitle>{arte.nome}</SheetTitle>
        <SheetDescription>Escolha o que está fazendo. A divisão dos pontos sai da atividade.</SheetDescription>
      </SheetHeader>
      {aberta && <Conteudo arte={arte} dia={dia ?? dailyDateKey(new Date())} rodarAoAbrir={rodarAoAbrir} aoFeito={minutos => { aoRegistrar?.(minutos); aoFechar(); }} />}
    </SheetContent>
  </Sheet>;
}

function Conteudo({ arte, dia, rodarAoAbrir, aoFeito }: { arte: Arte; dia: string; rodarAoAbrir: boolean; aoFeito: (minutos: number) => void }) {
  const itens = useAppStore(state => state.atelieItens);
  const atividades = atividadesDe(arte.tipo), hoje = dailyDateKey(new Date()), comRelogio = dia === hoje;
  const [atividadeId, setAtividadeId] = useState(atividades[0].id), [minutos, setMinutos] = useState(String(arte.minutos ?? 30));
  const [obraId, setObraId] = useState(''), [topicoId, setTopicoId] = useState(''), [eventoId, setEventoId] = useState(''), [foco, setFoco] = useState(''), [erro, setErro] = useState('');
  const { segundos, rodando, alternar, zerar } = useRelogio();
  useEffect(() => { if (rodarAoAbrir && comRelogio) alternar(); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  // Pausar o cronômetro preenche os minutos; a pessoa ainda pode corrigir.
  const doRelogio = () => String(Math.max(1, minutosDaPratica(segundos)));
  const alternarRelogio = () => { if (rodando) setMinutos(doRelogio()); alternar(); };
  const atividade = atividades.find(item => item.id === atividadeId) ?? atividades[0];
  const obras = obrasDe(itens, arte.id).filter(obra => obra.situacao !== 'aposentado');
  const topicos = topicosDe(itens, arte.id).filter(item => !item.oculto && item.estado !== 'domino');
  const eventos = eventosDe(itens, arte.id).filter(item => item.dia >= hoje && !item.foiTrabalho);

  // Registrar com o cronômetro correndo vale o tempo dele.
  const registrar = () => {
    if (rodando) alternar();
    const total = Number(rodando ? doRelogio() : minutos);
    const falha = tentar(() => useAppStore.getState().registrarSessao(arte.id, {
      dia, tipo: atividade.tipo, atividade: atividade.id, minutos: total, obraId: obraId || undefined, topicoId: topicoId || undefined,
      eventoId: atividade.tipo === 'ensaio' && eventoId ? eventoId : undefined, foco,
    }));
    setErro(falha);
    if (!falha) aoFeito(total);
  };

  return <form className="liceu-form atelie-folha-corpo" onSubmit={evento => { evento.preventDefault(); registrar(); }}>
    {comRelogio && <div className="atelie-relogio">
      <p role="timer" aria-live="off">{relogio(segundos)}</p>
      <div className="liceu-acoes">
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={alternarRelogio}>
          {rodando ? <><Pause size={16} aria-hidden="true" />Pausar</> : <><Play size={16} aria-hidden="true" />{segundos > 0 ? 'Continuar' : 'Começar'}</>}</button>
        {segundos > 0 && !rodando && <button type="button" className="ds-botao" data-tipo="fantasma" onClick={zerar}><RotateCcw size={16} aria-hidden="true" />Zerar</button>}
      </div>
    </div>}

    <fieldset className="ds-campo">
      <legend>O que você está fazendo</legend>
      <div className="atelie-atividades" role="radiogroup" aria-label="Atividade">
        {atividades.map(item => <button key={item.id} type="button" role="radio" aria-checked={item.id === atividade.id} className="atelie-atividade" onClick={() => setAtividadeId(item.id)}>{item.nome}</button>)}
      </div>
    </fieldset>
    <DivisaoDaSessao arte={arte} atividade={atividade} />

    <label className="ds-campo"><span>Minutos</span>
      <input type="number" inputMode="numeric" min={1} max={1440} value={minutos} onChange={e => setMinutos(e.target.value)} />
      {comRelogio && <small>O cronômetro preenche ao pausar.</small>}</label>

    <details className="atelie-opcional">
      <summary>Obra, tópico e foco (opcional)</summary>
      {obras.length > 0 && <label className="ds-campo"><span>Obra</span><Seletor rotulo="Obra" value={obraId} onChange={setObraId}
        opcoes={[{ valor: '', rotulo: 'Nenhuma' }, ...obras.map(obra => ({ valor: obra.id, rotulo: obra.titulo }))]} /></label>}
      {topicos.length > 0 && <label className="ds-campo"><span>Tópico do plano</span><Seletor rotulo="Tópico do plano" value={topicoId} onChange={setTopicoId}
        opcoes={[{ valor: '', rotulo: 'Nenhum' }, ...topicos.map(topico => ({ valor: topico.id, rotulo: topico.titulo }))]} /></label>}
      {atividade.tipo === 'ensaio' && eventos.length > 0 && <label className="ds-campo"><span>Ensaio para o evento</span><Seletor rotulo="Ensaio para o evento" value={eventoId} onChange={setEventoId}
        opcoes={[{ valor: '', rotulo: 'Nenhum' }, ...eventos.map(item => ({ valor: item.id, rotulo: item.titulo }))]} /></label>}
      <label className="ds-campo"><span>Foco</span><input value={foco} onChange={e => setFoco(e.target.value)} maxLength={200} placeholder="Escalas em ré, sombra, cena 3" /></label>
    </details>

    {erro && <p className="liceu-erro" role="alert">{erro}</p>}
    <button type="submit" className="ds-botao" data-tipo="primario">Registrar sessão</button>
  </form>;
}
