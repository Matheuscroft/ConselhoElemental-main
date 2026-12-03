import { useMemo, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { AREAS, ELEMENTS } from '@/constants';
import { GRAFICO } from '@/lib/design/palette';
import { DAY_CLOSE_START } from '@/lib/domain/day-close';
import type { LedgerEvent } from '@/lib/domain/ledger';
import { cycleAdherence, minutesByArea } from '@/lib/domain/tracking';
import type { Granularity, PeriodOptions } from '@/lib/domain/xp-timeline';
import type { Area, ElementId, Habit } from '@/types';

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const MOSTRAR_AREAS = 8;
const percentual = (feito: number, previsto: number) => previsto > 0 ? Math.round((feito / previsto) * 100) : 0;
/** "1 h 25 min", "40 min". */
export function formatarMinutos(minutos: number) {
  const total = Math.round(minutos);
  const horas = Math.floor(total / 60), resto = total % 60;
  return horas ? `${horas} h${resto ? ` ${resto} min` : ''}` : `${resto} min`;
}
function rotulo(start: number, end: number, granularity: Granularity, longo = false) {
  const inicio = new Date(start);
  if (granularity === 'month') return longo ? `${MESES[inicio.getMonth()]} de ${inicio.getFullYear()}` : MESES[inicio.getMonth()];
  if (!longo) return `${inicio.getDate()} ${MESES[inicio.getMonth()]}`;
  const fim = new Date(end - 1);
  return `${inicio.getDate()} ${MESES[inicio.getMonth()]} – ${fim.getDate()} ${MESES[fim.getMonth()]}`;
}

/**
 * Minutes recorded in each area over the window (item 16b): one bar per area, in its element's chart
 * colour, the eight largest and the rest together. Only executions with a duration count.
 */
export function TempoPorArea({ events, options, customAreas, janela }: { events: readonly LedgerEvent[]; options: PeriodOptions; customAreas: readonly Area[]; janela: string }) {
  const { areas, total } = useMemo(() => minutesByArea(events, options), [events, options]);
  const conhecidas = useMemo(() => new Map([...AREAS, ...customAreas].map(area => [area.id, area])), [customAreas]);
  const primeiras = areas.slice(0, MOSTRAR_AREAS), resto = areas.slice(MOSTRAR_AREAS).reduce((soma, area) => soma + area.minutes, 0);
  const maior = Math.max(1, ...primeiras.map(area => area.minutes), resto);
  const linhas = [...primeiras.map(area => {
    const conhecida = conhecidas.get(area.areaId);
    return { id: area.areaId, nome: conhecida?.name ?? 'Área removida', elemento: (conhecida?.elementId ?? null) as ElementId | null, minutos: area.minutes };
  }), ...(resto > 0 ? [{ id: 'outras', nome: `Outras ${areas.length - MOSTRAR_AREAS} áreas`, elemento: null, minutos: resto }] : [])];
  return <div className="gr-evolucao-painel" aria-labelledby="gr-tempo-area-titulo">
    <div className="gr-evolucao-painel-cabeca"><h3 id="gr-tempo-area-titulo">Tempo por área</h3><p>{total > 0 ? `${formatarMinutos(total)} ${janela}` : `Nada registrado ${janela}`}</p></div>
    {linhas.length ? <ul className="gr-tempo-lista">{linhas.map(linha => <li key={linha.id} aria-label={`${linha.nome}${linha.elemento ? `, ${ELEMENTS[linha.elemento].name}` : ''}: ${formatarMinutos(linha.minutos)}`}>
      <span className="gr-tempo-nome">{linha.elemento && <i style={{ background: GRAFICO[linha.elemento] }} aria-hidden="true" />}{linha.nome}</span>
      <span className="gr-tempo-barra" aria-hidden="true"><span style={{ '--parte': linha.minutos / maior, '--cor': linha.elemento ? GRAFICO[linha.elemento] : 'rgb(var(--el-muted))' } as CSSProperties} /></span>
      <strong>{formatarMinutos(linha.minutos)}</strong>
    </li>)}</ul> : <p className="ds-nota">Quando você registrar o tempo de um ciclo, encargo ou treino com área, ele aparece aqui.</p>}
  </div>;
}

/**
 * Of what was due on the closed days, how much was done (item 16b): per week or month, and per ciclo.
 * The days are closed from 01/12/2026 on, so earlier periods have nothing to show.
 */
export function AdesaoAosCiclos({ core, options, granularity, habits, janela }: { core: Record<string, unknown>; options: PeriodOptions; granularity: Granularity; habits: readonly Habit[]; janela: string }) {
  const adesao = useMemo(() => cycleAdherence(core, options), [core, options]);
  const [foco, setFoco] = useState<number | null>(null);
  const nomes = useMemo(() => new Map(habits.map(habit => [habit.id, habit.title || habit.title])), [habits]);
  const { periods } = adesao;
  const atual = foco === null ? null : periods[foco];
  const LARGURA = 320, ALTURA = 120, ESQUERDA = 30, BASE = 18, TOPO = 8;
  const fatia = (LARGURA - ESQUERDA) / periods.length, largura = Math.min(16, fatia * 0.62);
  const altura = (valor: number) => (valor / 100) * (ALTURA - TOPO - BASE);
  const inicio = new Date(Number(DAY_CLOSE_START.slice(0, 4)), Number(DAY_CLOSE_START.slice(5, 7)) - 1, Number(DAY_CLOSE_START.slice(8, 10)));
  const ler = (evento: PointerEvent<HTMLDivElement>) => {
    const caixa = evento.currentTarget.getBoundingClientRect();
    if (caixa.width <= 0) return;
    setFoco(Math.min(periods.length - 1, Math.max(0, Math.floor((((evento.clientX - caixa.left) / caixa.width) * LARGURA - ESQUERDA) / fatia))));
  };
  const teclas = (evento: KeyboardEvent<HTMLDivElement>) => {
    const passo = evento.key === 'ArrowRight' ? 1 : evento.key === 'ArrowLeft' ? -1 : 0;
    if (evento.key === 'Escape') { setFoco(null); return; }
    if (!passo) return;
    evento.preventDefault();
    setFoco(anterior => Math.min(periods.length - 1, Math.max(0, (anterior ?? periods.length) + passo)));
  };
  const resumo = adesao.due ? `${percentual(adesao.done, adesao.due)}% do previsto ${janela}: ${adesao.done} de ${adesao.due}.` : `Nenhum dia fechado ${janela}.`;
  return <div className="gr-evolucao-painel" aria-labelledby="gr-adesao-titulo">
    <div className="gr-evolucao-painel-cabeca"><h3 id="gr-adesao-titulo">Adesão aos ciclos</h3>
      <p>{atual ? (atual.due ? `${rotulo(atual.start, atual.end, granularity, true)}: ${percentual(atual.done, atual.due)}% · ${atual.done} de ${atual.due}` : `${rotulo(atual.start, atual.end, granularity, true)}: nada previsto`) : resumo}</p></div>
    {adesao.due > 0 ? <>
      <div className="gr-evolucao-area gr-adesao-area" role="img" aria-label={resumo} tabIndex={0} onKeyDown={teclas} onBlur={() => setFoco(null)}
        onPointerMove={ler} onPointerDown={ler} onPointerLeave={() => setFoco(null)} onPointerCancel={() => setFoco(null)} onPointerUp={evento => { if (evento.pointerType !== 'mouse') setFoco(null); }}>
        <svg viewBox={`0 0 ${LARGURA} ${ALTURA}`} focusable="false" aria-hidden="true" style={{ aspectRatio: `${LARGURA} / ${ALTURA}` }}>
          {[0, 50, 100].map(valor => { const y = ALTURA - BASE - altura(valor); return <g key={valor} className="gr-evolucao-grade"><line x1={ESQUERDA} x2={LARGURA} y1={y} y2={y} /><text x={ESQUERDA - 6} y={y} dy="0.32em" textAnchor="end">{valor}%</text></g>; })}
          {periods.map((period, indice) => {
            if (!period.due) return null;
            const valor = percentual(period.done, period.due), h = Math.max(1, altura(valor)), x = ESQUERDA + indice * fatia + (fatia - largura) / 2, y = ALTURA - BASE - h, r = Math.min(4, largura / 2, h);
            return <path key={period.start} className="gr-adesao-barra" data-apagada={foco !== null && foco !== indice ? '' : undefined}
              d={`M ${x} ${y + h} V ${y + r} Q ${x} ${y} ${x + r} ${y} H ${x + largura - r} Q ${x + largura} ${y} ${x + largura} ${y + r} V ${y + h} Z`} />;
          })}
          {periods.map((period, indice) => (indice % 3 === (periods.length - 1) % 3) && <text key={period.start} className="gr-evolucao-eixo" x={ESQUERDA + indice * fatia + fatia / 2} y={ALTURA - 4} textAnchor="middle">{rotulo(period.start, period.end, granularity)}</text>)}
        </svg>
      </div>
      {adesao.cycles.length > 0 && <table className="gr-evolucao-tabela" aria-label={`Adesão de cada ciclo ${janela}`}>
        <thead><tr><th scope="col">Ciclo</th><th scope="col">Feito</th><th scope="col">Previsto</th><th scope="col">Adesão</th></tr></thead>
        <tbody>{adesao.cycles.map(ciclo => <tr key={ciclo.habitId}><th scope="row">{nomes.get(ciclo.habitId) ?? 'Ciclo removido'}</th><td>{ciclo.done}</td><td>{ciclo.due}</td><td>{percentual(ciclo.done, ciclo.due)}%</td></tr>)}</tbody>
      </table>}
    </> : null}
    <p className="ds-nota">Conta o que estava previsto em cada dia já fechado (ciclos, sequências e encargos com data), desde {inicio.toLocaleDateString('pt-BR')}.</p>
  </div>;
}
