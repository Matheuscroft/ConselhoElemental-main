import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { buildGrimoireHistory } from '@/components/grimorio/history';
import { recordedHistorySeries } from '@/components/grimorio/recorded-history-series';
import { useLiveDate } from '@/components/temporal/celestial/useLiveDate';
import { ArcaneIcon, ElementIcon } from '@/components/elemental/ArcaneIcon';
import { ElementReading, RecordedDaysTable } from '@/components/panorama/PanoramaReadings';
import { ArcoRitmoPanorama } from '@/components/panorama/ArcoRitmoPanorama';
import { CenaPanorama } from '@/components/panorama/CenaPanorama';
import { NumeroPanorama } from '@/components/panorama/NumeroPanorama';
import { RodaPanorama } from '@/components/panorama/RodaPanorama';
import { VazioPanorama } from '@/components/panorama/RunasVaziasPanorama';
import { zodiacProfileAt } from '@/lib/sanctuary/zodiac';
import { CapaDeAba } from '@/components/ui/CapaDeAba';
import { APP_ROUTES } from '@/lib/app-routes';
import { AppLayout } from '@/components/layout';
import { useAppStore } from '@/stores/appStore';
import { ELEMENTS, type ElementId } from '@/constants';
import { ACENTO } from '@/lib/design/palette';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Tooltip, ResponsiveContainer, Cell, PieChart, Pie } from 'recharts';
import '@/styles/elemental-design-system.css';
import '@/components/panorama/panorama.css';
import '@/components/panorama/panorama-uau.css';

const format = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const tooltipStyle = { backgroundColor: 'rgb(var(--el-surface))', border: '1px solid rgb(var(--el-gold) / .3)', borderRadius: '12px', color: 'rgb(var(--el-text))' };
/** O Recharts pinta o item com a cor da fatia ou preto: aqui o texto sempre usa a cor de texto do app. */
const tooltipItemStyle = { color: 'rgb(var(--el-text))' };
const tooltipLabelStyle = { color: 'rgb(var(--el-text))' };

const rota = APP_ROUTES.find(r => r.id === 'panorama')!;

export function Panorama() {
  return <AppLayout><PanoramaWorkspace /></AppLayout>;
}

function PanoramaWorkspace() {
  const { getElementScores, tasks, habits, actions, executionLogs, user } = useAppStore();
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'year'>('week');
  const elementScores = getElementScores();
  const { now } = useLiveDate();
  const entries = useMemo(() => buildGrimoireHistory({ actions, tasks, habits, logs: executionLogs }), [actions, tasks, habits, executionLogs]);
  const series = useMemo(() => recordedHistorySeries(entries, timeRange === 'week' ? 7 : timeRange === 'month' ? 30 : 365, now), [entries, timeRange, now]);
  const historyData = series.days;
  const pieData = elementScores.map(score => ({ name: ELEMENTS[score.elementId].name, value: score.score, color: ACENTO[score.elementId] }));
  const taskByElement = (Object.keys(ELEMENTS) as ElementId[]).map(elementId => {
    const elementTasks = tasks.filter(t => t.elementId === elementId && t.isCompleted);
    return { elementId, element: ELEMENTS[elementId].name, count: elementTasks.length, color: ACENTO[elementId] };
  });
  const hasScores = pieData.some(entry => entry.value > 0);
  const maxTasks = Math.max(1, ...taskByElement.map(entry => entry.count));
  const sol = useMemo(() => zodiacProfileAt(now), [now]);
  const destaque = hasScores ? elementScores.reduce((lider, score) => (score.percentage > lider.percentage ? score : lider)) : null;

  return <>
  <CapaDeAba capa="panorama" variante="difusa" titulo={rota.label} subtitulo="Constância e equilíbrio dos elementos" acao={
    <Link className="ds-botao" data-tipo="secundario" to="/grimorio#grimoire-history">Abrir histórico<ArcaneIcon name="arquivo" size={18} /></Link>
  } />
  <CenaPanorama>

    <section className="panorama-overview ds-moldura" aria-labelledby="panorama-overview-title">
      <h2 id="panorama-overview-title" className="ds-titulo-ornado">Seu panorama atual</h2><p>Totais atuais da sua jornada, sem filtro de período.</p>
      {/* A roda e os quatro totais moram na moldura; a luz do elemento da semana fica atrás da roda. */}
      <div className="ast-resumo">
        <span className="ast-resumo-luz" aria-hidden="true" />
        <div className="ast-painel">
          {hasScores ? <>
            <RodaPanorama pontuacoes={elementScores} sol={sol} />
            <p className="ast-legenda"><span>Sol em <strong>{sol.name}</strong></span><span>{destaque ? <>Em destaque: <strong>{ELEMENTS[destaque.elementId].name}</strong></> : null}</span></p>
          </> : <VazioPanorama className="panorama-empty ast-panorama-vazio" titulo="A roda acende com a primeira pontuação"><p>Conclua um encargo e os quatro elementos começam a ganhar luz aqui. Hoje o Sol está em {sol.name}.</p><Link to="/rituais" className="elemental-action elemental-action-secondary">Ver meus Encargos</Link></VazioPanorama>}
          <dl>
            <div><dt><ArcaneIcon name="ritual" size={21} />Encargos</dt><dd><NumeroPanorama valor={tasks.length} /><small>{tasks.filter(t => t.isCompleted).length} concluídos</small></dd></div>
            <div><dt><ArcaneIcon name="conquista" size={21} />Pontuação</dt><dd><span className="ast-numero">{format(elementScores.reduce((sum, item) => sum + item.score, 0))}</span><small>pontos elementais</small></dd></div>
            <div><dt><ArcaneIcon name="ciclo" size={21} />Ciclos</dt><dd><NumeroPanorama valor={habits.length} /><small>hábitos cadastrados</small></dd></div>
            <div><dt><ElementIcon element="fogo" size={21} />Constância</dt><dd><NumeroPanorama valor={user.streak} /><small>{user.streak === 1 ? 'dia de streak registrado' : 'dias de streak registrados'}</small></dd></div>
          </dl>
        </div>
      </div>
    </section>

    <Tabs defaultValue="evolution" className="panorama-tabs">
      <TabsList className="ds-abas-guia" aria-label="Leituras do Panorama"><TabsTrigger value="evolution">Evolução</TabsTrigger><TabsTrigger value="distribution">Equilíbrio</TabsTrigger><TabsTrigger value="elements">Elementos</TabsTrigger></TabsList>
      <TabsContent value="evolution">
        <section className="panorama-panel ds-moldura" aria-labelledby="panorama-evolution-title">
          <div className="panorama-panel-heading"><h2 id="panorama-evolution-title" className="ds-titulo-ornado">Seu ritmo ao longo dos dias</h2><p>Pontuação registrada por dia</p>
            <div className="abas-pagina panorama-periodo" role="group" aria-label="Período da evolução">{(['week', 'month', 'year'] as const).map(range => <button key={range} type="button" aria-pressed={timeRange === range} onClick={() => setTimeRange(range)}>{range === 'week' ? '7 dias' : range === 'month' ? '30 dias' : '365 dias'}</button>)}</div>
          </div>
          <p className="panorama-period-caption" aria-live="polite">{new Date(historyData[0].stamp).toLocaleDateString('pt-BR')} a {new Date(historyData[historyData.length - 1].stamp).toLocaleDateString('pt-BR')} · {series.recordedCount} {series.recordedCount === 1 ? 'registro' : 'registros'} com pontuação</p>
          {series.recordedCount > 0 ? <>
            <ArcoRitmoPanorama key={`${timeRange}:${historyData[0].stamp}`} dias={historyData} />
            <RecordedDaysTable days={historyData} />
          </> : <VazioPanorama className="panorama-empty" titulo="Seu ritmo ainda vai aparecer aqui"><p>Não há pontuações com data registrada neste período. Consulte outro intervalo ou acompanhe suas atividades.</p><Link to="/rituais" className="elemental-action elemental-action-secondary">Ver meus Encargos</Link></VazioPanorama>}
          <p className="panorama-note">O período filtra apenas esta evolução. O gráfico usa os registros disponíveis; não reconstrói pontuações antigas ausentes.</p>
        </section>
      </TabsContent>
      <TabsContent value="distribution">
        <section className="panorama-panel ds-moldura" aria-labelledby="panorama-distribution-title"><h2 id="panorama-distribution-title" className="ds-titulo-ornado">Seu equilíbrio elemental</h2><p className="panorama-note">Distribuição atual dos pontos. Não é uma meta nem uma distribuição histórica por período.</p>
          <div className="panorama-balance">
            {hasScores ? <div className="panorama-donut" aria-hidden="true"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={pieData} cx="50%" cy="50%" innerRadius={68} outerRadius={90} paddingAngle={3} dataKey="value" isAnimationActive={false}>{pieData.map(entry => <Cell key={entry.name} fill={entry.color} />)}</Pie><Tooltip contentStyle={tooltipStyle} itemStyle={tooltipItemStyle} labelStyle={tooltipLabelStyle} formatter={(value, name) => [`${format(Number(value))} pts`, String(name)]} separator=": " /></PieChart></ResponsiveContainer></div>
              : <VazioPanorama className="panorama-balance-empty"><p>A distribuição aparece quando houver pontuação elemental.</p></VazioPanorama>}
            <dl className="panorama-legend">{elementScores.map(score => <div key={score.elementId}><dt><ElementIcon element={score.elementId} size={22} />{ELEMENTS[score.elementId].name}</dt><dd>{format(score.score)} pts <small>{score.percentage}%</small></dd></div>)}</dl>
          </div>
        </section>
      </TabsContent>
      <TabsContent value="elements"><section className="ds-moldura" aria-labelledby="panorama-elements-title"><h2 id="panorama-elements-title" className="ds-titulo-ornado">Conheça cada elemento</h2><p className="panorama-note">Abra um elemento para explorar o que ele representa e acessar suas áreas.</p><div className="panorama-elements">{elementScores.map(score => <ElementReading key={score.elementId} {...score} />)}</div></section></TabsContent>
    </Tabs>

    <section className="panorama-completions ds-moldura" aria-labelledby="panorama-completions-title"><div><h2 id="panorama-completions-title" className="ds-titulo-ornado">Encargos concluídos por elemento</h2><p>Contagem dos Encargos atualmente marcados como concluídos, sem filtro de período.</p></div>
      <ul>{taskByElement.map(entry => <li key={entry.elementId}><ElementIcon element={entry.elementId} size={22} /><span>{entry.element}</span><strong>{entry.count}</strong><span className="panorama-task-meter" aria-hidden="true"><span style={{ width: `${entry.count / maxTasks * 100}%`, backgroundColor: entry.color }} /></span></li>)}</ul>
      <Link to="/rituais">Consultar Encargos<ArcaneIcon name="ritual" size={18} /></Link>
    </section>
  </CenaPanorama>
  </>;
}
