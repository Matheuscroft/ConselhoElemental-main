/**
 * Prana (ADR-040): de 0 a 100, como está a energia. Puro: lê o que os módulos já guardam e devolve o valor e o que encheu
 * e gastou no dia. Nada é salvo, então desfazer um registro corrige o Prana sozinho. Não muda pontos.
 *
 * - Enche: sono, comida, água, respiração e meditação, sol e lazer, cada um com limite por dia.
 * - Gasta: a hora acordado e o tempo das atividades, conforme o esforço.
 * - O que não foi anotado não conta contra a pessoa: vale um dia normal daquela fonte.
 */
import type { Habit, Task, TaskItem } from '@/types';
import type { RegistroDeSono } from '@/lib/repouso/noites';
import type { Lancamento, Refeicao } from '@/lib/alimentacao/dia';
import type { RegistroDoAltar } from '@/lib/altar/tipos';
import type { MomentoDeLazer } from '@/lib/arcadia/tipos';
import { completionDateKey } from '@/lib/cycles/completion-day';
import { ehLuzDaManha } from '@/lib/enfermaria/luz-da-manha';
import { chaveDoDia, dataDaChave, diasAntes } from '@/lib/repouso/noites';

/** O primeiro dia da regra; antes dele a barra estava parada em 100. Mudar os números pede uma data nova, para não reescrever o passado. */
export const PRANA_DESDE = '2026-12-26';
export const PRANA_MAXIMO = 100;
export const PRANA_BAIXO = 20;

export const TETO = { sono: 60, comida: 15, agua: 10, respiracao: 15, lazer: 10 } as const;
export const POR_REFEICAO = 5;
/** Sol e lazer: 1 a cada 6 minutos. Sem duração anotada, vale meia hora. */
export const MINUTOS_POR_PONTO_DE_LAZER = 6;
const LAZER_SEM_DURACAO = 30;
export const POR_HORA_ACORDADO = 2;
/** O que cada hora de atividade gasta a mais, do esforço 1 ao 5. */
export const POR_HORA_DE_ESFORCO: Readonly<Record<number, number>> = { 1: 2, 2: 3, 3: 5, 4: 10, 5: 15 };
/** Um dia sem registro de sono: 8 horas dormidas, acordando às 7. */
const NOITE_NORMAL_MIN = 480;
const HORA_DE_ACORDAR = 7;
/** Antes desta hora, sem noite registrada, a pessoa ainda não dormiu. */
const FIM_DA_MADRUGADA = 6;
/** Quem anotou nesta janela usa o módulo: hoje conta só o anotado, e o valor sobe a cada registro. */
const DIAS_DE_USO = 7;

/** Ciclos de módulos que enchem o Prana ou só guardam um registro: não gastam como atividade. */
const SEM_GASTO: ReadonlySet<string> = new Set(['modulo_hidratacao', 'modulo_botica', 'modulo_mare', 'modulo_sono', 'modulo_sonhos', 'modulo_alimentacao', 'modulo_altar', 'modulo_arcadia']);
const PRATICAS_DE_RESPIRAR: ReadonlySet<string> = new Set(['respiracao', 'meditacao', 'nidra', 'visualizacao', 'mantra', 'aterramento', 'trataka', 'contemplar-agua', 'qigong']);
const PRATICAS_DE_SOL: ReadonlySet<string> = new Set(['banho-sol', 'saudar-sol', 'caminhada']);

export interface FontesDoPrana {
  habits: readonly Habit[];
  tasks: readonly Task[];
  sleepEntries: readonly RegistroDeSono[];
  foodEntries: readonly Lancamento[];
  refeicoes: readonly Refeicao[];
  altarRegistros: readonly RegistroDoAltar[];
  /** Leituras e práticas dos Chakras dividem a mesma lista; só a prática tem minutos. */
  chakras: readonly unknown[];
  arcadiaRegistros: readonly MomentoDeLazer[];
}

export type FonteQueEnche = keyof typeof TETO;
export interface LinhaQueEnche { id: FonteQueEnche; valor: number; teto: number; /** Sem registro: vale o dia normal. */ suposto: boolean }
export interface LinhaQueGasta { id: string; nome: string; minutos: number; valor: number }
export interface DiaDoPrana {
  dia: string;
  /** Como estava ao virar a noite, antes do sono. */
  antes: number;
  enche: LinhaQueEnche[];
  acordado: { minutos: number; valor: number };
  gasta: LinhaQueGasta[];
  /** Ao fim do dia; no dia de hoje, agora. */
  valor: number;
}

interface Anotado {
  sono?: { minutos: number; meta: number; fim: string };
  refeicoes: Set<string>;
  agua?: { total: number; meta: number };
  respiracao: number;
  lazer: number;
  gasta: LinhaQueGasta[];
}

const prender = (valor: number, maximo = PRANA_MAXIMO) => Math.max(0, Math.min(maximo, valor));
const positivo = (valor: unknown): number => (typeof valor === 'number' && Number.isFinite(valor) && valor > 0 ? valor : 0);
export const gastoDaAtividade = (minutos: number, esforco: number | null | undefined): number =>
  (positivo(minutos) / 60) * (POR_HORA_DE_ESFORCO[Math.max(1, Math.min(5, Math.round(esforco ?? 1)))] ?? POR_HORA_DE_ESFORCO[1]);

/** Um ciclo ou encargo comum numa área de descanso enche em vez de gastar. */
export function encheComo(item: { areaId?: string | null; subareaId?: string | null }): 'respiracao' | 'lazer' | null {
  if (item.areaId === 'area-respiracao' || item.subareaId === 'sub-espiritualidade-meditacao') return 'respiracao';
  if (item.areaId === 'area-lazer' || item.areaId === 'area-natureza' || item.subareaId === 'sub-sono-descanso-ativo') return 'lazer';
  return null;
}

/** Junta por dia o que cada módulo guardou. */
function porDia(fontes: FontesDoPrana): Map<string, Anotado> {
  const dias = new Map<string, Anotado>();
  const em = (dia: string): Anotado => {
    let anotado = dias.get(dia);
    if (!anotado) { anotado = { refeicoes: new Set(), respiracao: 0, lazer: 0, gasta: [] }; dias.set(dia, anotado); }
    return anotado;
  };
  const atividade = (dia: string, id: string, item: { areaId?: string | null; subareaId?: string | null }, nome: string, minutos: number, esforco: number | null | undefined) => {
    if (minutos <= 0) return;
    const fonte = encheComo(item);
    if (fonte) { em(dia)[fonte] += minutos; return; }
    em(dia).gasta.push({ id, nome, minutos, valor: gastoDaAtividade(minutos, esforco) });
  };

  for (const noite of fontes.sleepEntries) if (noite.tipo === 'noite' && noite.minutos > 0) em(noite.dia).sono = { minutos: noite.minutos, meta: positivo(noite.metaMinutos) || NOITE_NORMAL_MIN, fim: noite.fim };
  const principais = new Set(fontes.refeicoes.filter(item => item.principal).map(item => item.id));
  for (const item of fontes.foodEntries) if (item.origem !== 'nao_comi' && principais.has(item.refeicaoId)) em(item.dia).refeicoes.add(item.refeicaoId);
  for (const item of fontes.altarRegistros) {
    if (item.kind !== 'feito' || !item.pratica) continue;
    if (PRATICAS_DE_RESPIRAR.has(item.pratica)) em(item.dia).respiracao += positivo(item.minutos);
    else if (PRATICAS_DE_SOL.has(item.pratica)) em(item.dia).lazer += positivo(item.minutos) || LAZER_SEM_DURACAO;
  }
  for (const item of fontes.chakras as readonly { tipo?: string; dia?: string; minutos?: number }[]) if (item?.tipo === 'pratica' && item.dia) em(item.dia).respiracao += positivo(item.minutos);
  for (const item of fontes.arcadiaRegistros) em(item.dia).lazer += positivo(item.minutos) || LAZER_SEM_DURACAO;

  const lerCiclo = (habit: Habit) => {
    if (habit.sourceModule === 'modulo_hidratacao') {
      for (const gole of habit.dailyEntries ?? []) {
        if (gole.unit !== 'ml') continue;
        const agua = em(gole.dateKey).agua ??= { total: 0, meta: 0 };
        agua.total += positivo(gole.quantity); agua.meta = positivo(gole.target) || agua.meta || positivo(habit.dailyTracking?.target);
      }
      return;
    }
    if (ehLuzDaManha(habit)) {
      for (const feita of habit.completions) em(feita.dateKey ?? completionDateKey(feita.completionDate)).lazer += positivo(feita.timeSpentMinutes) || LAZER_SEM_DURACAO;
      return;
    }
    if (habit.sourceModule && SEM_GASTO.has(habit.sourceModule)) return;
    // O tempo do ciclo com passos está nos passos; o do pai só vale no dia em que nenhum passo tem tempo.
    const comPassos = new Set<string>();
    for (const passo of habit.childHabits ?? []) {
      lerCiclo(passo);
      for (const feita of passo.completions ?? []) if (positivo(feita.timeSpentMinutes) || positivo(passo.plannedTimeMinutes)) comPassos.add(feita.dateKey ?? completionDateKey(feita.completionDate));
    }
    for (const feita of habit.completions ?? []) {
      const dia = feita.dateKey ?? completionDateKey(feita.completionDate);
      if (comPassos.has(dia)) continue;
      const minutos = positivo(feita.oficio?.minutos) || positivo(feita.timeSpentMinutes) || positivo(habit.plannedTimeMinutes);
      atividade(dia, feita.id, habit, habit.title, minutos, feita.oficio?.esforco ?? feita.actualEffortLevel ?? habit.effortLevel);
    }
  };
  fontes.habits.forEach(lerCiclo);

  const lerEncargo = (item: Task | TaskItem, raiz: Task) => {
    const passos = item.childItems ?? [];
    if (passos.length) { passos.forEach(passo => lerEncargo(passo, raiz)); return; }
    const quando = item.completedAt ?? raiz.completedAt;
    if (!item.isCompleted || !quando) return;
    atividade(completionDateKey(quando), item.id, raiz, item.title, positivo(item.actualTimeMinutes) || positivo(item.plannedTimeMinutes), item.effortLevel);
  };
  for (const task of fontes.tasks) lerEncargo(task, task);
  return dias;
}

/** A pessoa anotou essa fonte nos dias antes deste? */
const usa = (dias: ReadonlyMap<string, Anotado>, dia: string, tem: (anotado: Anotado) => boolean): boolean => {
  const data = dataDaChave(dia);
  for (let i = 1; i <= DIAS_DE_USO; i += 1) { const anotado = dias.get(chaveDoDia(diasAntes(data, i))); if (anotado && tem(anotado)) return true; }
  return false;
};

function fecharDia(dias: ReadonlyMap<string, Anotado>, dia: string, antes: number, agora: Date | null): DiaDoPrana {
  const anotado = dias.get(dia);
  const { sono, agua } = anotado ?? {};
  const dormidos = sono?.minutos ?? NOITE_NORMAL_MIN;
  const vigilia = Math.max(0, 24 * 60 - dormidos);
  const madrugada = !!agora && !sono && agora.getHours() < FIM_DA_MADRUGADA;
  let acordadoMin = vigilia;
  if (agora) {
    const data = dataDaChave(dia), sete = new Date(data.getFullYear(), data.getMonth(), data.getDate(), HORA_DE_ACORDAR).getTime();
    const acordou = sono ? new Date(sono.fim).getTime() : sete;
    acordadoMin = madrugada ? 0 : Math.max(0, Math.min(vigilia, (agora.getTime() - (Number.isFinite(acordou) ? acordou : sete)) / 60_000));
  }
  const parteDoDia = agora ? Math.min(1, acordadoMin / 960) : 1;

  /** O que foi anotado; sem registro, o dia normal. Hoje, para quem usa o módulo, só o anotado. */
  const contar = (id: 'comida' | 'agua', real: number, temHoje: boolean, tem: (item: Anotado) => boolean): LinhaQueEnche => {
    const teto = TETO[id], normal = teto * parteDoDia, valor = Math.min(teto, real);
    if (usa(dias, dia, tem)) return temHoje || agora ? { id, valor, teto, suposto: false } : { id, valor: teto, teto, suposto: true };
    return valor >= normal && temHoje ? { id, valor, teto, suposto: false } : { id, valor: normal, teto, suposto: true };
  };
  const enche: LinhaQueEnche[] = [
    { id: 'sono', valor: madrugada ? 0 : sono ? TETO.sono * Math.min(1, sono.minutos / sono.meta) : TETO.sono, teto: TETO.sono, suposto: !sono },
    contar('comida', (anotado?.refeicoes.size ?? 0) * POR_REFEICAO, !!anotado?.refeicoes.size, item => item.refeicoes.size > 0),
    contar('agua', agua && agua.meta > 0 ? TETO.agua * Math.min(1, agua.total / agua.meta) : 0, !!agua?.total, item => !!item.agua?.total),
    { id: 'respiracao', valor: Math.min(TETO.respiracao, anotado?.respiracao ?? 0), teto: TETO.respiracao, suposto: false },
    { id: 'lazer', valor: Math.min(TETO.lazer, (anotado?.lazer ?? 0) / MINUTOS_POR_PONTO_DE_LAZER), teto: TETO.lazer, suposto: false },
  ];
  const gasta = [...(anotado?.gasta ?? [])].sort((a, b) => b.valor - a.valor);
  const acordado = { minutos: Math.round(acordadoMin), valor: (acordadoMin / 60) * POR_HORA_ACORDADO };
  // O sono enche primeiro; o resto do dia é somado de uma vez, para a ordem dos registros não mudar o resultado.
  const manha = prender(antes + enche[0].valor);
  const saldo = enche.slice(1).reduce((soma, item) => soma + item.valor, 0) - acordado.valor - gasta.reduce((soma, item) => soma + item.valor, 0);
  return { dia, antes, enche, acordado, gasta, valor: prender(manha + saldo) };
}

/** Do primeiro dia da regra até agora, em ordem; o último é o de hoje. Antes da regra, a barra fica cheia. */
export function diasDoPrana(fontes: FontesDoPrana, agora: Date, desde: string = PRANA_DESDE): DiaDoPrana[] {
  const hoje = chaveDoDia(agora), dias = porDia(fontes), lista: DiaDoPrana[] = [];
  let valor: number = PRANA_MAXIMO;
  for (let data = dataDaChave(desde), dia = desde; dia <= hoje; data = diasAntes(data, -1), dia = chaveDoDia(data)) {
    const fechado = fecharDia(dias, dia, valor, dia === hoje ? agora : null);
    lista.push(fechado); valor = fechado.valor;
  }
  return lista;
}

/** Quanto encheu hoje com o que a pessoa anotou: é o que acende o aviso de ganho. */
export const encheuAnotado = (dia: DiaDoPrana | undefined): number =>
  dia ? dia.enche.reduce((soma, item) => soma + (item.suposto ? 0 : item.valor), 0) : 0;
