import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { corDaAgua } from './AguaDoHumor';
import { getMoonPhase } from '@/constants';
import { completionDay } from '@/lib/cycles/completion-day';
import { chaveDoDia, degrauDe, type RegistroMare } from '@/lib/mare/registros';
import { MINIMO_DE_DIAS, cruzamentos, cruzamentosDeEnergia, emocoesMaisFrequentes, humorPorFaseDaLua, mesDe, motivosMaisFrequentes, motivosPorTipoDeDia, naJanela, quadrantes } from '@/lib/mare/padroes';
import { useAppStore } from '@/stores/appStore';
import { useWorkoutStore } from '@/stores/workoutStore';
import { NOME_DA_BOTICA } from '@/lib/botica/nome';

const SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const JANELAS = [{ dias: 30, nome: '30 dias' }, { dias: 90, nome: '90 dias' }, { dias: 0, nome: 'Tudo' }] as const;
const LADOS = [['desagradavel', 'Desagradável'], ['neutra', 'Neutro'], ['agradavel', 'Agradável']] as const;
const comVirgula = (valor: number) => valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 });

/** O mês num calendário colorido pelas marés. Tocar num dia abre aquele dia na tela inicial. */
export function MesDaMare({ registros, aoEscolher, selecionado }: { registros: readonly RegistroMare[]; aoEscolher: (dia: string) => void; selecionado: string }) {
  const hoje = chaveDoDia(new Date());
  const [ref, setRef] = useState(() => { const agora = new Date(); return { ano: agora.getFullYear(), mes: agora.getMonth() }; });
  const semanas = useMemo(() => mesDe(registros, ref.ano, ref.mes), [registros, ref]);
  const ir = (delta: number) => { const novo = new Date(ref.ano, ref.mes + delta, 1); setRef({ ano: novo.getFullYear(), mes: novo.getMonth() }); };
  const titulo = new Date(ref.ano, ref.mes, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
  return <div className="mare-mes">
    <div className="mare-mes-topo">
      <button type="button" className="ds-elo" aria-label="Mês anterior" onClick={() => ir(-1)}><ChevronLeft size={18} aria-hidden="true" /></button>
      <strong aria-live="polite">{titulo}</strong>
      <button type="button" className="ds-elo" aria-label="Próximo mês" disabled={ref.ano === new Date().getFullYear() && ref.mes >= new Date().getMonth()} onClick={() => ir(1)}><ChevronRight size={18} aria-hidden="true" /></button>
    </div>
    <div className="mare-mes-grade" role="grid" aria-label={`Marés de ${titulo}`}>
      <div role="row" className="mare-mes-semana">{SEMANA.map((letra, i) => <span key={i} role="columnheader" aria-hidden="true">{letra}</span>)}</div>
      {semanas.map((semana, i) => <div key={i} role="row" className="mare-mes-semana">{semana.map(celula => <button key={celula.dia} role="gridcell" type="button" disabled={celula.dia > hoje}
        data-fora={celula.doMes ? undefined : ''} aria-pressed={celula.dia === selecionado} onClick={() => aoEscolher(celula.dia)}
        aria-label={`${Number(celula.dia.slice(8))}: ${celula.valor === null ? 'sem registro' : degrauDe(celula.valor).nome}`}>
        <span className="mare-bolinha" data-vazia={celula.valor === null ? '' : undefined} style={celula.valor === null ? undefined : { background: corDaAgua(celula.valor) }} aria-hidden="true" />
        <b aria-hidden="true">{Number(celula.dia.slice(8))}</b></button>)}</div>)}
    </div>
  </div>;
}

const Lista = ({ itens, vazio }: { itens: ReadonlyArray<{ id: string; nome: string; vezes: number }>; vazio: string }) => itens.length === 0
  ? <p className="mare-dica">{vazio}</p>
  : <ul className="mare-ranking">{itens.map(item => <li key={item.id}><span>{item.nome}</span><small>{item.vezes} {item.vezes === 1 ? 'vez' : 'vezes'}</small></li>)}</ul>;

/** Os padrões dos registros: o que mais aparece, o que pesa nos dias bons e ruins e o que coincide com o humor. Só leitura. */
export function PadroesDaMare({ registros }: { registros: readonly RegistroMare[] }) {
  const habits = useAppStore(state => state.habits), historico = useWorkoutStore(state => state.nativeHistory);
  const [janela, setJanela] = useState<number>(30);
  const lista = useMemo(() => naJanela(registros, new Date(), janela || undefined), [registros, janela]);
  const dias = new Set(lista.map(item => item.dia)).size;

  const atividades = useMemo(() => {
    const dosCiclos = (modulo: string) => new Set(habits.filter(habit => habit.sourceModule === modulo).flatMap(habit => habit.completions.map(item => chaveDoDia(completionDay(item)))));
    const treinos = new Set(historico.filter(item => item.status === 'completed' && (item.completedAt ?? item.startedAt)).map(item => chaveDoDia(new Date(item.completedAt ?? item.startedAt))));
    return [
      { id: 'treino', nome: 'Treinar', dias: treinos }, { id: 'hidratacao', nome: 'Bater a meta de água', dias: dosCiclos('modulo_hidratacao') },
      { id: 'botica', nome: `${NOME_DA_BOTICA}: tomar as doses`, dias: dosCiclos('modulo_botica') }, { id: 'leitura', nome: 'Ler', dias: dosCiclos('modulo_leitura') },
    ];
  }, [habits, historico]);
  const cruzados = useMemo(() => cruzamentos(lista, atividades), [lista, atividades]);
  const cruzadosEnergia = useMemo(() => cruzamentosDeEnergia(lista, atividades), [lista, atividades]);
  const quadro = useMemo(() => quadrantes(lista), [lista]);
  const luas = useMemo(() => humorPorFaseDaLua(lista, getMoonPhase), [lista]);
  const porTipo = useMemo(() => motivosPorTipoDeDia(lista), [lista]);

  if (registros.length === 0) return <p className="mare-vazio">Os padrões aparecem depois dos primeiros registros.</p>;
  return <div className="mare-padroes">
    <div className="mare-filtros" role="group" aria-label="Período">
      {JANELAS.map(item => <button key={item.nome} type="button" className="ds-elo" aria-pressed={janela === item.dias} onClick={() => setJanela(item.dias)}>{item.nome}</button>)}
    </div>
    <p className="mare-dica">{dias} {dias === 1 ? 'dia com registro' : 'dias com registro'} neste período. São observações dos seus próprios registros, não avaliações.</p>
    <h3>Emoções que mais apareceram</h3><Lista itens={emocoesMaisFrequentes(lista)} vazio="Nenhuma emoção registrada no período." />
    <h3>Motivos que mais apareceram</h3><Lista itens={motivosMaisFrequentes(lista)} vazio="Nenhum motivo registrado no período." />
    <h3>O que aparece nos dias mais agradáveis</h3>
    <Lista itens={porTipo.agradaveis} vazio="Sem motivos em dias agradáveis ainda." />
    <h3>O que aparece nos dias mais desagradáveis</h3>
    <Lista itens={porTipo.desagradaveis} vazio="Sem motivos em dias desagradáveis ainda." />
    <h3>Dias com e sem…</h3>
    {cruzados.length === 0 ? <p className="mare-dica">Precisa de pelo menos {MINIMO_DE_DIAS} dias com e {MINIMO_DE_DIAS} sem cada atividade para comparar.</p>
      : <ul className="mare-ranking">{cruzados.map(item => <li key={item.id}><span>{item.nome}</span>
        <small>{item.diasCom} dias com: {comVirgula(item.mediaCom)} · {item.diasSem} sem: {comVirgula(item.mediaSem)} (de −3 a +3)</small></li>)}</ul>}
    {cruzados.length > 0 && <p className="mare-dica">Coincidência não é causa: isto só mostra o que andou junto nos seus registros.</p>}
    <h3>Energia</h3>
    {quadro === null ? <p className="mare-dica">Aparece depois de {MINIMO_DE_DIAS} registros com a energia informada.</p> : <>
      <ul className="mare-ranking">{LADOS.map(([lado, nome]) => <li key={lado}><span>{nome}</span>
        <small>energia baixa {quadro.porLado[lado].baixa} · média {quadro.porLado[lado].media} · alta {quadro.porLado[lado].alta}</small></li>)}</ul>
      <p className="mare-dica">Quantos registros caíram em cada combinação de agrado e energia ({quadro.total} com a energia informada).</p></>}
    {cruzadosEnergia.length > 0 && <>
      <h3>Energia nos dias com e sem…</h3>
      <ul className="mare-ranking">{cruzadosEnergia.map(item => <li key={item.id}><span>{item.nome}</span>
        <small>{item.diasCom} dias com: {comVirgula(item.mediaCom)} · {item.diasSem} sem: {comVirgula(item.mediaSem)} (de −3 a +3)</small></li>)}</ul></>}
    <h3>Curiosidade: a Lua</h3>
    {luas.length === 0 ? <p className="mare-dica">Precisa de pelo menos {MINIMO_DE_DIAS} dias em uma mesma fase.</p>
      : <ul className="mare-ranking">{luas.map(item => <li key={item.nome}><span>{item.icone} {item.nome}</span><small>{item.dias} dias · média {comVirgula(item.media)}</small></li>)}</ul>}
    <p className="mare-dica">A fase da Lua é só uma curiosidade: não muda pontos nem diz nada sobre você.</p>
  </div>;
}
