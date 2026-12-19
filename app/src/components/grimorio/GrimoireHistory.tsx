import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArcaneIcon, type ArcaneIconName } from '@/components/elemental/ArcaneIcon';
import { SeletorElemento } from '@/components/elemental/SeletorElemento';
import { SeloElemental } from '@/components/elemental/SeloElemental';
import { ELEMENTS } from '@/constants';
import type { ElementId } from '@/types';
import { filterGrimoireHistory, type GrimoireEntry, type HistoryKind } from './history';
import { recordedHistorySeries } from './recorded-history-series';
import { GraficoRecente } from './GraficoRecente';
import { VazioGrimorio } from './VazioGrimorio';
import { useChegadaGrimorio } from './useChegadaGrimorio';

import './grimorio-historico.css';

const LABELS: Record<HistoryKind, string> = { ritual: 'Encargo', ciclo: 'Ciclo', treino: 'Treino', atividade: 'Atividade' };
const ICONS: Record<HistoryKind, ArcaneIconName> = { ritual: 'ritual', ciclo: 'ciclo', treino: 'treino', atividade: 'jornada' };
const PERIODOS = [['all', 'Tudo'], ['7', '7 dias'], ['30', '30 dias']] as const;
const SEM_DATA = 'sem-data';
const format = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
const chaveDoDia = (date: Date | null) => date ? `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}` : SEM_DATA;
/** "Quinta, 26 de novembro", com o ano só quando não é o ano corrente. */
function tituloDoDia(date: Date | null, now: Date) {
  if (!date) return 'Data não registrada';
  const semana = date.toLocaleDateString('pt-BR', { weekday: 'long' }).split('-')[0];
  const resto = date.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', ...(date.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' as const }) });
  return `${semana.charAt(0).toLocaleUpperCase('pt-BR')}${semana.slice(1)}, ${resto}`;
}

export function Segmento<T extends string>({ rotulo, valor, opcoes, onChange }: { rotulo: string; valor: T; opcoes: ReadonlyArray<readonly [T, string]>; onChange: (valor: T) => void }) {
  return <div className="gr-segmento" role="radiogroup" aria-label={rotulo}>{opcoes.map(([id, nome]) => <button key={id} type="button" role="radio" aria-checked={valor === id} className="gr-segmento-item" onClick={() => onChange(id)}>{nome}</button>)}</div>;
}

export function GrimoireHistory({ entries, now }: { entries: GrimoireEntry[]; now: Date }) {
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState<'all' | HistoryKind>('all');
  const [period, setPeriod] = useState<'all' | '7' | '30'>('all');
  const [element, setElement] = useState<ElementId | null>(null);
  const [limit, setLimit] = useState(20);
  const [fechados, setFechados] = useState<ReadonlySet<string>>(new Set());
  const filtered = useMemo(() => filterGrimoireHistory(entries, query, kind, period, now, element ?? 'all'), [entries, query, kind, period, now, element]);
  const dias = useMemo(() => {
    const mapa = new Map<string, { chave: string; data: Date | null; itens: GrimoireEntry[] }>();
    for (const entry of filtered.slice(0, limit)) {
      const chave = chaveDoDia(entry.date);
      const dia = mapa.get(chave) ?? { chave, data: entry.date, itens: [] };
      dia.itens.push(entry);
      mapa.set(chave, dia);
    }
    return [...mapa.values()];
  }, [filtered, limit]);
  const secaoRef = useRef<HTMLElement>(null);
  const chegou = useChegadaGrimorio(secaoRef, 'historico');
  const recente = useMemo(() => recordedHistorySeries(entries, 14, now), [entries, now]);
  const clear = () => { setQuery(''); setKind('all'); setPeriod('all'); setElement(null); setLimit(20); };
  const alternar = (chave: string) => setFechados(atual => { const proximo = new Set(atual); if (!proximo.delete(chave)) proximo.add(chave); return proximo; });
  const tipos = [['all', 'Todos'], ...Object.entries(LABELS)] as ReadonlyArray<readonly ['all' | HistoryKind, string]>;
  return <section ref={secaoRef} id="grimoire-history" tabIndex={-1} className="grimoire-history ds-moldura" aria-labelledby="grimoire-history-title" data-chegou={chegou}>
    <h2 id="grimoire-history-title" className="ds-titulo-ornado">Memórias da jornada</h2>
    <p className="ds-nota">Encontre suas atividades e os resultados registrados.</p>
    {recente.recordedCount > 0 && <GraficoRecente dias={recente.days} chegou={chegou} />}
    {entries.length > 0 && <div className="grimoire-history-controls"><label className="ds-campo" data-tipo="busca"><ArcaneIcon name="buscar" size={18} /><span className="sr-only">Buscar no histórico</span><input type="search" value={query} onChange={event => { setQuery(event.target.value); setLimit(20); }} placeholder="Buscar uma atividade…" /></label><div className="grimoire-history-filters"><SeletorElemento valor={element} opcional rotulo="Filtrar por elemento" onChange={id => { setElement(id); setLimit(20); }} /><Segmento rotulo="Tipo de atividade" valor={kind} opcoes={tipos} onChange={id => { setKind(id); setLimit(20); }} /><Segmento rotulo="Período" valor={period} opcoes={PERIODOS} onChange={id => { setPeriod(id); setLimit(20); }} /></div><p className="ds-nota" role="status">{filtered.length} {filtered.length === 1 ? 'registro encontrado' : 'registros encontrados'}</p></div>}
    {filtered.length ? <><ol className="grimoire-timeline">{dias.map(dia => {
      const aberto = !fechados.has(dia.chave);
      const listaId = `gr-dia-${dia.chave}`;
      return <li key={dia.chave} className="gr-dia" data-aberto={aberto}>
        <h3 className="gr-dia-titulo"><button type="button" className="gr-dia-botao" aria-expanded={aberto} aria-controls={listaId} onClick={() => alternar(dia.chave)}><span>{tituloDoDia(dia.data, now)}</span><span className="gr-dia-conta">{dia.itens.length} {dia.itens.length === 1 ? 'registro' : 'registros'}</span><ArcaneIcon name="chevron" size={16} /></button></h3>
        <span className="gr-dia-filete" aria-hidden="true" />
        <ol id={listaId} className="gr-dia-lista" hidden={!aberto}>{dia.itens.map(entry => <li key={entry.id}><details><summary className="ds-linha" data-luz=""><ArcaneIcon name={ICONS[entry.kind]} size={28} /><span><strong>{entry.title}</strong><span className="ds-meta"><span>{LABELS[entry.kind]}</span>{entry.elementId && <span className="gr-selo-meta"><SeloElemental element={entry.elementId} diametro={20} label={ELEMENTS[entry.elementId].name} /></span>}</span></span><span className="ds-linha-valor grimoire-history-points"><span>{entry.points == null ? '—' : format(entry.points)}<small> pts</small></span><ArcaneIcon name="chevron" size={16} /></span></summary><div className="grimoire-history-detail"><span>{entry.completed ? 'Conclusão registrada' : 'Execução parcial'}</span><span>{entry.minutes == null ? 'Tempo não registrado' : `${format(entry.minutes)} min registrados`}</span>{entry.points == null && <span>Pontuação não registrada</span>}</div></details></li>)}</ol>
      </li>;
    })}</ol>{filtered.length > limit && <button className="ds-botao grimoire-load-more" data-tipo="fantasma" type="button" onClick={() => setLimit(value => value + 20)}>Mostrar mais registros</button>}</> : <VazioGrimorio titulo={entries.length ? 'Nenhum registro nesta seleção' : 'Sua história começa com uma ação'} texto={entries.length ? 'Tente outro nome, período ou tipo de atividade.' : 'As atividades registradas aparecerão aqui conforme você avança.'} acao={entries.length ? <button className="ds-botao" data-tipo="secundario" type="button" onClick={clear}>Limpar filtros</button> : <Link className="ds-botao" data-tipo="secundario" to="/rituais">Ver meus encargos</Link>} />}
  </section>;
}
