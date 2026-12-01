import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { ELEMENTS } from '@/constants';
import { GRAFICO, GRAFICO_ORDEM } from '@/lib/design/palette';
import { collectLedger } from '@/lib/domain/ledger';
import { xpTimeline, XP_ORIGINS, type Granularity, type XpOrigin, type XpPeriod } from '@/lib/domain/xp-timeline';
import { useWeekStartsOnPreference } from '@/lib/temporal/preferences';
import { useAppStore } from '@/stores/appStore';
import { useWorkoutStore } from '@/stores/workoutStore';
import { Segmento } from './GrimoireHistory';
import { AdesaoAosCiclos, TempoPorArea } from './EvolucaoPaineis';
import { useChegadaGrimorio } from './useChegadaGrimorio';

import './grimorio-evolucao.css';

const PERIODOS = [['week', 'Semanas'], ['month', 'Meses']] as const;
const QUANTOS = 12;
const ORIGENS: Record<XpOrigin, string> = { cycle: 'Ciclos', task: 'Encargos', step: 'Passos de encargos', workout: 'Treinos', bonus: 'Bônus de jornadas e obras',
  spark: 'Faísca de Fogo', clarity: 'Clareza do Ar (Forja)', resonance: 'Ressonância de jornadas e obras',
  harmony: 'Harmonia do dia', milestone: 'Marcos de ciclos' };
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const format = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 1 });

const LARGURA = 320, ALTURA = 150, ESQUERDA = 30, TOPO = 8, BASE = 18, VAO = 2;

function rotulo(period: XpPeriod, granularity: Granularity, longo = false) {
  const inicio = new Date(period.start);
  if (granularity === 'month') return longo ? `${MESES[inicio.getMonth()]} de ${inicio.getFullYear()}` : MESES[inicio.getMonth()];
  if (!longo) return `${inicio.getDate()} ${MESES[inicio.getMonth()]}`;
  const fim = new Date(period.end - 1);
  return `${inicio.getDate()} ${MESES[inicio.getMonth()]} – ${fim.getDate()} ${MESES[fim.getMonth()]}`;
}
/** A round top for the axis: 1, 2 or 5 times a power of ten. */
function teto(valor: number) {
  if (valor <= 0) return 10;
  const potencia = 10 ** Math.floor(Math.log10(valor));
  return [1, 2, 5, 10].map(passo => passo * potencia).find(limite => limite >= valor) ?? valor;
}
/** A bar segment with only its top corners rounded, when it is the top of the stack. */
function segmento(x: number, y: number, largura: number, altura: number, topo: boolean) {
  const r = topo ? Math.min(4, largura / 2, altura) : 0;
  return `M ${x} ${y + altura} V ${y + r} Q ${x} ${y} ${x + r} ${y} H ${x + largura - r} Q ${x + largura} ${y} ${x + largura} ${y + r} V ${y + altura} Z`;
}

/**
 * XP per element over the last weeks or months, read only from the ledger of what
 * was executed: every bar is a sum of events that each have their origin. A finger
 * or pointer across the chart (or the arrow keys) reads one period; the legend
 * underneath gives each element's XP for it, and the table says the same in rows.
 */
export function GrimoireEvolution({ now }: { now: Date }) {
  const tasks = useAppStore(state => state.tasks);
  const habits = useAppStore(state => state.habits);
  const quests = useAppStore(state => state.quests);
  const projects = useAppStore(state => state.projects);
  const executionLogs = useAppStore(state => state.executionLogs);
  // The closed days (Harmonia, milestones, adherence) live on the character; sequences count as one due item.
  const user = useAppStore(state => state.user);
  const sequenceMemberships = useAppStore(state => state.sequenceMemberships);
  const customAreas = useAppStore(state => state.customAreas);
  const treinos = useWorkoutStore(state => state.accountDataById[state.currentAccountId ?? 'local']?.gamificationLedger);
  const { weekStartsOn } = useWeekStartsOnPreference();
  const [granularity, setGranularity] = useState<Granularity>('week');
  const [foco, setFoco] = useState<number | null>(null);
  const secaoRef = useRef<HTMLElement>(null);
  const chegou = useChegadaGrimorio(secaoRef, 'evolucao');

  const core = useMemo(() => ({ tasks, habits, quests, projects, executionLogs, user, sequenceMemberships }) as unknown as Record<string, unknown>,
    [tasks, habits, quests, projects, executionLogs, user, sequenceMemberships]);
  const events = useMemo(() => collectLedger({ core, workout: treinos ? { gamificationLedger: treinos } : null }), [core, treinos]);
  const opcoes = useMemo(() => ({ granularity, count: QUANTOS, now, weekStartsOn: (weekStartsOn === 1 ? 1 : 0) as 0 | 1 }), [granularity, now, weekStartsOn]);
  const linha = useMemo(() => xpTimeline(events, opcoes), [events, opcoes]);

  const { periods } = linha;
  const maximo = teto(Math.max(0, ...periods.map(period => period.total)));
  const area = LARGURA - ESQUERDA, fatia = area / periods.length, largura = Math.min(16, fatia * 0.62);
  const escala = (valor: number) => (valor / maximo) * (ALTURA - TOPO - BASE);
  const atual = foco === null ? null : periods[foco];
  const somaDoFoco = atual ? atual.byElement : GRAFICO_ORDEM.reduce((acc, el) => ({ ...acc, [el]: periods.reduce((soma, period) => soma + period.byElement[el], 0) }), {} as Record<string, number>);
  const origens = XP_ORIGINS.map(origem => ({ origem, valores: linha.byOrigin[origem], total: GRAFICO_ORDEM.reduce((soma, el) => soma + linha.byOrigin[origem][el], 0) })).filter(item => item.total > 0);
  const melhor = periods.reduce((acc, period) => (period.total > acc.total ? period : acc), periods[0]);
  const vazio = linha.total <= 0;
  const janela = granularity === 'week' ? `nas últimas ${QUANTOS} semanas` : `nos últimos ${QUANTOS} meses`;
  const resumo = vazio ? `Nenhum XP registrado ${janela}.` : `XP por elemento ${janela}: ${format(linha.total)} no total. ${GRAFICO_ORDEM.map(el => `${ELEMENTS[el].name}, ${format(somaDoFoco[el])}`).join('; ')}. Maior: ${rotulo(melhor, granularity, true)}, com ${format(melhor.total)} XP.`;

  const ler = (evento: PointerEvent<HTMLDivElement>) => {
    const caixa = evento.currentTarget.getBoundingClientRect();
    if (caixa.width <= 0) return;
    const x = ((evento.clientX - caixa.left) / caixa.width) * LARGURA - ESQUERDA;
    setFoco(Math.min(periods.length - 1, Math.max(0, Math.floor(x / fatia))));
  };
  const teclas = (evento: KeyboardEvent<HTMLDivElement>) => {
    const passo = evento.key === 'ArrowRight' ? 1 : evento.key === 'ArrowLeft' ? -1 : 0;
    if (evento.key === 'Escape') { setFoco(null); return; }
    if (!passo) return;
    evento.preventDefault();
    setFoco(atualFoco => Math.min(periods.length - 1, Math.max(0, (atualFoco ?? periods.length) + passo)));
  };
  const marcas = [0, maximo / 2, maximo];

  return <section ref={secaoRef} id="grimoire-evolution" tabIndex={-1} className="grimoire-evolution" aria-labelledby="grimoire-evolution-title" data-chegou={chegou}>
    <div className="ds-secao"><h2 id="grimoire-evolution-title">Evolução elemental</h2></div>
    <p className="ds-nota">Cada barra soma o XP do que você executou, por elemento.</p>
    <Segmento rotulo="Agrupar por" valor={granularity} opcoes={PERIODOS} onChange={valor => { setGranularity(valor); setFoco(null); }} />

    <div className="gr-evolucao" data-luz="">
      <div className="gr-grafico-cabeca">
        <div>
          <small>{atual ? rotulo(atual, granularity, true) : `${janela.charAt(0).toUpperCase()}${janela.slice(1)}`}</small>
          <strong>{format(atual ? atual.total : linha.total)}<span> XP</span></strong>
        </div>
        {!vazio && <p>Maior: {rotulo(melhor, granularity, true)}</p>}
      </div>
      <div className="gr-evolucao-area" role="img" aria-label={resumo} tabIndex={vazio ? -1 : 0} onKeyDown={teclas} onBlur={() => setFoco(null)}
        onPointerMove={ler} onPointerDown={ler} onPointerLeave={() => setFoco(null)} onPointerCancel={() => setFoco(null)} onPointerUp={evento => { if (evento.pointerType !== 'mouse') setFoco(null); }}>
        <svg viewBox={`0 0 ${LARGURA} ${ALTURA}`} focusable="false" aria-hidden="true">
          {marcas.map(valor => { const y = ALTURA - BASE - escala(valor); return <g key={valor} className="gr-evolucao-grade">
            <line x1={ESQUERDA} x2={LARGURA} y1={y} y2={y} />
            <text x={ESQUERDA - 6} y={y} dy="0.32em" textAnchor="end">{format(valor)}</text>
          </g>; })}
          {periods.map((period, indice) => {
            const x = ESQUERDA + indice * fatia + (fatia - largura) / 2;
            const partes = GRAFICO_ORDEM.filter(el => period.byElement[el] > 0);
            let topo = ALTURA - BASE;
            return <g key={period.start} className="gr-evolucao-barra" data-apagada={foco !== null && foco !== indice ? '' : undefined}>
              {partes.map((el, posicao) => {
                const altura = escala(period.byElement[el]), ultima = posicao === partes.length - 1;
                topo -= altura;
                const visivel = Math.max(ultima ? 1 : 0, altura - (ultima ? 0 : VAO));
                return visivel > 0 ? <path key={el} d={segmento(x, topo + (altura - visivel), largura, visivel, ultima)} fill={GRAFICO[el]} /> : null;
              })}
            </g>;
          })}
          {periods.map((period, indice) => (indice % 3 === (periods.length - 1) % 3) && <text key={period.start} className="gr-evolucao-eixo" x={ESQUERDA + indice * fatia + fatia / 2} y={ALTURA - 4} textAnchor="middle">{rotulo(period, granularity)}</text>)}
        </svg>
      </div>
      <ul className="gr-evolucao-legenda" aria-label={atual ? `XP por elemento em ${rotulo(atual, granularity, true)}` : `XP por elemento ${janela}`}>
        {GRAFICO_ORDEM.map(el => <li key={el}><i style={{ background: GRAFICO[el] }} aria-hidden="true" /><span>{ELEMENTS[el].name}</span><strong>{format(somaDoFoco[el])}</strong></li>)}
      </ul>
      {vazio && <p className="ds-nota">Ainda não há XP registrado nesse intervalo. Conclua um ciclo, encargo ou treino e ele aparece aqui.</p>}
      {linha.undatedXp > 0 && <p className="ds-nota">{format(linha.undatedXp)} XP sem data registrada contam no seu total, mas não aparecem no gráfico.</p>}
    </div>

    {origens.length > 0 && <div className="gr-evolucao-origens">
      <h3>De onde veio</h3>
      <table className="gr-evolucao-tabela" aria-label={`XP por origem e elemento ${janela}`}>
        <thead><tr><th scope="col">Origem</th>{GRAFICO_ORDEM.map(el => <th key={el} scope="col">{ELEMENTS[el].name}</th>)}<th scope="col">Total</th></tr></thead>
        <tbody>{origens.map(({ origem, valores, total }) => <tr key={origem}><th scope="row">{ORIGENS[origem]}</th>{GRAFICO_ORDEM.map(el => <td key={el}>{valores[el] > 0 ? format(valores[el]) : '–'}</td>)}<td>{format(total)}</td></tr>)}</tbody>
      </table>
    </div>}

    {!vazio && <details className="ds-grupo">
      <summary><span>Ver em tabela</span><ArcaneIcon name="chevron" size={16} /></summary>
      <table className="gr-evolucao-tabela" aria-label="XP por elemento em cada período">
        <thead><tr><th scope="col">{granularity === 'week' ? 'Semana' : 'Mês'}</th>{GRAFICO_ORDEM.map(el => <th key={el} scope="col">{ELEMENTS[el].name}</th>)}<th scope="col">Total</th></tr></thead>
        <tbody>{[...periods].reverse().map(period => <tr key={period.start}><th scope="row">{rotulo(period, granularity, true)}</th>{GRAFICO_ORDEM.map(el => <td key={el}>{period.byElement[el] > 0 ? format(period.byElement[el]) : '–'}</td>)}<td>{format(period.total)}</td></tr>)}</tbody>
      </table>
    </details>}

    <TempoPorArea events={events} options={opcoes} customAreas={customAreas} janela={janela} />
    <AdesaoAosCiclos core={core} options={opcoes} granularity={granularity} habits={habits} janela={janela} />
  </section>;
}
