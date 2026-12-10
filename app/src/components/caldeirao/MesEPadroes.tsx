import { useState } from 'react';
import { ChevronLeft, ChevronRight, Download } from 'lucide-react';
import { cruzamentosDaMesa, mesDe, paraCsv, paraJson, pesoPorSemana } from '@/lib/alimentacao/padroes';
import type { Lancamento, Refeicao } from '@/lib/alimentacao/dia';
import { baixar } from '@/lib/mare/exportar';
import { valorDoDia } from '@/lib/mare/registros';
import { chaveDoDia, dataDaChave } from '@/lib/repouso/noites';
import { useAppStore } from '@/stores/appStore';
import { useWorkoutStore } from '@/stores/workoutStore';

const n = (valor: number) => valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const curto = (dia: string) => dataDaChave(dia).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '');

/** O mês: o ponto marca o dia registrado e o número são as calorias lançadas. Tocar abre o dia. */
export function Mes({ lancamentos, refeicoes, aoEscolher }: { lancamentos: Lancamento[]; refeicoes: Refeicao[]; aoEscolher: (dia: string) => void }) {
  const [volta, setVolta] = useState(0);
  const agora = new Date(), alvo = new Date(agora.getFullYear(), agora.getMonth() - volta, 1, 12), hoje = chaveDoDia(agora);
  const semanas = mesDe(lancamentos, refeicoes, alvo.getFullYear(), alvo.getMonth());
  const registrados = semanas.flat().filter(item => item.doMes && item.registrado);
  return <>
    <div className="caldeirao-mes-topo">
      <button type="button" className="ds-elo" aria-label="Mês anterior" onClick={() => setVolta(volta + 1)}><ChevronLeft size={18} aria-hidden="true" /></button>
      <h3>{alvo.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</h3>
      <button type="button" className="ds-elo" aria-label="Próximo mês" disabled={volta === 0} onClick={() => setVolta(volta - 1)}><ChevronRight size={18} aria-hidden="true" /></button>
    </div>
    <ol className="caldeirao-mes">{semanas.flat().map(item => <li key={item.dia}>
      {item.doMes && <button type="button" disabled={item.dia > hoje} onClick={() => aoEscolher(item.dia)}
        aria-label={`${curto(item.dia)}: ${item.kcal === null ? 'sem registro' : `${n(item.kcal)} kcal`}${item.registrado ? ', dia registrado' : ''}`}>
        <b aria-hidden="true">{Number(item.dia.slice(8))}</b>
        <small aria-hidden="true">{item.kcal === null ? '' : n(Math.round(item.kcal))}</small>
        <i aria-hidden="true" data-feito={item.registrado ? '' : undefined} />
      </button>}
    </li>)}</ol>
    <p className="caldeirao-dica">{registrados.length === 1 ? '1 dia registrado no mês.' : `${registrados.length} dias registrados no mês.`}
      {registrados.length ? ` Média deles: ${n(Math.round(registrados.reduce((soma, item) => soma + (item.kcal ?? 0), 0) / registrados.length))} kcal.` : ''}</p>
  </>;
}

/** O que costuma andar junto: treino, sono, humor e peso. Coincidência, nunca causa. */
export function Padroes({ lancamentos, refeicoes }: { lancamentos: Lancamento[]; refeicoes: Refeicao[] }) {
  const mares = useAppStore(state => state.mares), sonos = useAppStore(state => state.sleepEntries);
  const sessoes = useWorkoutStore(state => state.nativeHistory), medidas = useWorkoutStore(state => state.bodyMeasurements);
  const comparacoes = cruzamentosDaMesa(lancamentos, refeicoes, {
    treinos: new Set(sessoes.filter(item => item.completedAt).map(item => chaveDoDia(new Date(item.completedAt!)))),
    noites: new Map(sonos.filter(item => item.tipo === 'noite').map(item => [item.dia, item.minutos])),
    humores: new Map([...new Set(mares.map(item => item.dia))].map(dia => [dia, valorDoDia(mares, dia) ?? 0])),
  });
  const semanas = pesoPorSemana(lancamentos, refeicoes, medidas, new Date());
  return <>
    {comparacoes.map(item => <section key={item.id}>
      <h3>{item.titulo}</h3>
      <ul className="caldeirao-conta">{[item.com, item.sem].map(lado => <li key={lado.nome}>
        <span>{lado.nome} ({lado.dias} dias)</span><strong>{n(lado.media)} {item.unidade}</strong></li>)}</ul>
    </section>)}
    {!comparacoes.length && <p className="caldeirao-dica">Os cruzamentos aparecem quando houver pelo menos 3 dias registrados de cada lado (com e sem treino, ceia ou humor).</p>}
    {semanas.length > 1 && <section>
      <h3>Peso e calorias por semana</h3>
      <ul className="caldeirao-conta">{semanas.map(item => <li key={item.de}>
        <span>Semana de {curto(item.de)}{item.kcal === null ? '' : ` · ${n(item.kcal)} kcal em média (${item.dias} dias)`}</span>
        <strong>{item.peso === null ? '–' : `${n(item.peso)} kg`}</strong></li>)}</ul>
    </section>}
    <p className="caldeirao-dica">São coincidências nos seus registros, não provam que uma coisa causa a outra.</p>
  </>;
}

/** Levar os dados: só por ação da pessoa, e o arquivo fica no aparelho dela. */
export function Exportar({ lancamentos, refeicoes }: { lancamentos: Lancamento[]; refeicoes: Refeicao[] }) {
  const despensa = useAppStore(state => state.pantryFoods);
  const nome = `caldeirao-${chaveDoDia(new Date())}`;
  return <div className="caldeirao-acoes">
    <button type="button" className="ds-elo" onClick={() => baixar(`${nome}.csv`, paraCsv(lancamentos, refeicoes), 'text/csv')}><Download size={16} aria-hidden="true" />Exportar CSV</button>
    <button type="button" className="ds-elo" onClick={() => baixar(`${nome}.json`, paraJson(lancamentos, refeicoes, despensa), 'application/json')}><Download size={16} aria-hidden="true" />Exportar JSON</button>
  </div>;
}
