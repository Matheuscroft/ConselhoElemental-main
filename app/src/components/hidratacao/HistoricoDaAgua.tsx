import { useId, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Coffee, GlassWater, Undo2 } from 'lucide-react';
import type { Habit, HabitDailyEntry } from '@/types';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { metaAlcancada } from '@/lib/hidratacao/meta';
import { FAIXAS, dataDoDia, diasAntes, diasDoHistorico, lancadoDepois, podeLancar, resumoDoHistorico, type Faixa } from '@/lib/hidratacao/historico';
import { AguaDoCiclo } from './AguaDoCiclo';
import './historico-da-agua.css';

const ml = (valor: number) => `${valor.toLocaleString('pt-BR')}\u00a0ml`;
const hora = (iso: string) => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const porExtenso = (dia: string) => dataDoDia(dia).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
const semana = (dia: string) => dataDoDia(dia).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '').slice(0, 3);

/** Os últimos dias em barras, com a meta de cada um, e os registros do dia escolhido. Até 7 dias atrás dá para lançar. */
export function HistoricoDaAgua({ habit, alvo, nomeDe, retorno, onDesfazer, onRegistrar }: {
  habit?: Habit; alvo: number; nomeDe: (registro: HabitDailyEntry) => string; retorno: ReactNode;
  onDesfazer: (id: string) => void; onRegistrar: () => void;
}) {
  const id = useId();
  const hoje = dailyDateKey(new Date());
  const [faixa, setFaixa] = useState<Faixa>(7);
  const [escolhido, setEscolhido] = useState(hoje);
  const dias = diasDoHistorico(habit?.dailyEntries ?? [], hoje, faixa, alvo);
  const posicao = Math.max(0, dias.findIndex(item => item.dia === escolhido)), dia = dias[posicao];
  const { comRegistro, batidos, media } = resumoDoHistorico(dias);
  const teto = Math.max(...dias.map(item => Math.max(item.total, item.meta)), 1) * 1.06;
  const ehHoje = dia.dia === hoje, lanca = podeLancar(dia.dia, hoje, habit?.startDate ?? habit?.createdAt);
  const alcance = metaAlcancada(dia.registros, dia.meta);
  const nomeDoDia = ehHoje ? 'Hoje' : dia.dia === diasAntes(hoje, 1) ? `Ontem, ${porExtenso(dia.dia)}` : `${semana(dia.dia)}, ${porExtenso(dia.dia)}`;
  const quando = (registro: HabitDailyEntry) => lancadoDepois(registro) ? 'Lançado depois' : hora(registro.recordedAt);

  return <section className="ds-moldura hidra-bloco" aria-labelledby={`${id}-titulo`}>
    <h2 id={`${id}-titulo`} className="ds-titulo-ornado">Histórico</h2>
    <div className="ds-fichas ds-fichas--linha agua-faixas" role="radiogroup" aria-label="Período">
      {FAIXAS.map(valor => <button key={valor} type="button" role="radio" aria-checked={faixa === valor}
        onClick={() => { setFaixa(valor); if (escolhido < diasAntes(hoje, valor - 1)) setEscolhido(hoje); }}>{valor} dias</button>)}
    </div>
    <p className="hidra-contagem">{comRegistro === 0 ? 'Nenhum registro nesses dias'
      : `Meta batida em ${batidos} de ${faixa} dias · média de ${ml(media)}`}</p>

    <div className="agua-dias" role="group" aria-label="Escolher o dia" data-faixa={faixa}>
      {dias.map((item, i) => <button key={item.dia} type="button" aria-pressed={item.dia === dia.dia} title={`${porExtenso(item.dia)}: ${ml(item.total)} de ${ml(item.meta)}`}
        aria-label={`${porExtenso(item.dia)}: ${ml(item.total)} de ${ml(item.meta)}${item.bateu ? ', meta batida' : ''}`} onClick={() => setEscolhido(item.dia)}
        style={{ '--bebido': item.total / teto, '--meta': item.meta / teto } as CSSProperties}>
        <span className="agua-coluna" aria-hidden="true"><i /><em /></span>
        {(faixa === 7 || (dias.length - 1 - i) % 7 === 0) && <small aria-hidden="true">{faixa === 7 ? semana(item.dia) : Number(item.dia.slice(8))}</small>}
      </button>)}
    </div>
    <p className="agua-legenda"><span aria-hidden="true" />meta de cada dia</p>

    <div className="agua-dia-topo">
      <button type="button" className="hidra-icone" aria-label="Dia anterior" disabled={posicao === 0} onClick={() => setEscolhido(dias[posicao - 1].dia)}><ChevronLeft size={20} aria-hidden="true" /></button>
      <div aria-live="polite"><h3>{nomeDoDia}</h3>
        <p>{dia.total.toLocaleString('pt-BR')} de {ml(dia.meta)} · {dia.registros.length === 1 ? '1 registro' : `${dia.registros.length} registros`}</p></div>
      <button type="button" className="hidra-icone" aria-label="Dia seguinte" disabled={ehHoje} onClick={() => setEscolhido(dias[posicao + 1].dia)}><ChevronRight size={20} aria-hidden="true" /></button>
    </div>

    {!ehHoje && lanca && habit && <div className="agua-lancar">
      <p className="hidra-nota">Esqueceu de marcar? Some aqui o que bebeu nesse dia.</p>
      <AguaDoCiclo key={dia.dia} habit={habit} date={dataDoDia(dia.dia)} soSomar />
    </div>}
    {ehHoje && dia.registros.length === 0 && <div className="ds-convite">
      <i className="ds-convite-medalhao" aria-hidden="true"><GlassWater size={26} /></i>
      <p>Nenhum registro hoje. Comece pelo que estiver à mão.</p>
      <button type="button" className="ds-botao" data-tipo="primario" onClick={onRegistrar}>Registrar água</button>
    </div>}
    {!lanca && dia.registros.length === 0 && <p className="hidra-nota">Nada anotado nesse dia. Dá para lançar até 7 dias atrás, desde que você começou a usar a Hidratação.</p>}
    {dia.registros.length > 0 && <ol className="hidra-registros">{[...dia.registros].reverse().map(registro => <li key={registro.id}>
      <span className="hidra-selo" aria-hidden="true">{registro.drinkId ? <Coffee size={18} /> : <GlassWater size={18} />}</span>
      <span className="hidra-quem"><strong>{nomeDe(registro)}</strong>
        <small>{quando(registro)}{registro.drinkVolumeMl && registro.drinkVolumeMl !== registro.quantity ? ` · ${ml(registro.drinkVolumeMl)} no copo` : ''}</small>
        {alcance?.registro.id === registro.id && <small className="hidra-marco">Meta alcançada</small>}</span>
      <b>{ml(registro.quantity)}</b>
      {lanca && <button type="button" className="hidra-icone" aria-label={`Desfazer ${nomeDe(registro)}, ${ml(registro.quantity)}, ${quando(registro).toLowerCase()}`}
        onClick={() => onDesfazer(registro.id)}><Undo2 size={16} aria-hidden="true" /></button>}
    </li>)}</ol>}
    {retorno}
    <div className="ds-topo-acoes"><Link className="ds-elo" to="/ciclos">Ver em Ciclos</Link></div>
  </section>;
}
