import type { RecurrenceEditorValue } from '@/components/cycles/RecurrenceEditor';
import type { PrazoValue } from '@/components/temporal/PrazoDoEncargo';
import { defaultRecurrenceConfig } from '@/lib/temporal/recurrence';
import { dateOf, keyOf, periodOf, shiftPeriod } from '@/lib/temporal/periodo';

/**
 * The creation examples guide (Matheus, 10/12/2026): the frequent cases of a week on paper, each one already said
 * as the app says it. "Criar assim" fills the Invocar with the kind, the deadline or the rhythm and a suggested area;
 * the person only checks and invokes. Nothing here creates, scores or persists: it only proposes the fields, the
 * same ones the person would pick by hand, so the points are whatever the usual rules give.
 */

export type TipoDoExemplo = 'ACTION' | 'HABIT';

export interface ExemploDeCriacao {
  id: string;
  tipo: TipoDoExemplo;
  /** The name the encargo or cycle is born with. */
  titulo: string;
  /** How it is set up, in one short sentence. */
  comoFica: string;
  /** The suggested area (null: "Sem área") and, when it fits, a subarea of it. */
  areaId: string | null;
  subareaId: string | null;
  /** An encargo's deadline, from today. Absent: no deadline. */
  prazo?: (hoje: Date) => PrazoValue;
  /** A cycle's rhythm, from today. */
  ritmo?: (hoje: Date) => RecurrenceEditorValue;
}

/** What the Invocar starts with when an example is chosen. */
export interface PreenchimentoDoExemplo {
  exemplo: ExemploDeCriacao;
  tipo: TipoDoExemplo;
  titulo: string;
  areaId: string | null;
  subareaId: string | null;
  prazo: PrazoValue;
  ritmo: RecurrenceEditorValue;
}

const TODOS = [0, 1, 2, 3, 4, 5, 6];
const SEM_PRAZO: PrazoValue = { scope: 'day', date: '' };
const diaDe = (hoje: Date) => keyOf(hoje);
/** The next Thursday after today (said on a Thursday, "na quinta" is next week's). */
function proximaQuinta(hoje: Date): string {
  const dia = dateOf(keyOf(hoje));
  const faltam = ((4 - dia.getDay() + 7) % 7) || 7;
  dia.setDate(dia.getDate() + faltam);
  return keyOf(dia);
}
/** A period deadline exactly as the deadline control saves it: today for "this", the first day for "next". */
const desteOuProximo = (scope: 'week' | 'month' | 'year', passo: 0 | 1) => (hoje: Date): PrazoValue => {
  const atual = periodOf(scope, diaDe(hoje));
  return { scope, date: passo === 0 ? diaDe(hoje) : shiftPeriod(atual, 1).start };
};

export const EXEMPLOS_DE_CRIACAO: readonly ExemploDeCriacao[] = [
  // ---------- Encargo: done once ----------
  { id: 'dentista', tipo: 'ACTION', titulo: 'Consulta no dentista', comoFica: 'Prazo de dia: a próxima quinta.',
    areaId: 'area-saude-fisica', subareaId: 'sub-saude-fisica-bucal', prazo: (hoje) => ({ scope: 'day', date: proximaQuinta(hoje) }) },
  { id: 'relatorio', tipo: 'ACTION', titulo: 'Entregar o relatório', comoFica: 'Prazo de semana: esta semana, em qualquer dia.',
    areaId: 'area-profissao', subareaId: 'sub-profissao-projetos', prazo: desteOuProximo('week', 0) },
  { id: 'disciplina', tipo: 'ACTION', titulo: 'Tarefa da disciplina', comoFica: 'Prazo de semana: a semana que vem.',
    areaId: 'area-estudos', subareaId: 'sub-estudos-faculdade', prazo: desteOuProximo('week', 1) },
  { id: 'shampoo', tipo: 'ACTION', titulo: 'Comprar shampoo anticaspa', comoFica: 'Prazo de mês: este mês, uma vez só.',
    areaId: 'area-logistica', subareaId: 'sub-logistica-compras', prazo: desteOuProximo('month', 0) },
  { id: 'passaporte', tipo: 'ACTION', titulo: 'Tirar o passaporte', comoFica: 'Prazo de ano: o ano que vem.',
    areaId: 'area-logistica', subareaId: 'sub-logistica-documentacao', prazo: desteOuProximo('year', 1) },
  { id: 'fotos', tipo: 'ACTION', titulo: 'Organizar as fotos', comoFica: 'Sem prazo e sem área: dá para escolher depois.',
    areaId: null, subareaId: null },
  // ---------- Ciclo: repeats ----------
  { id: 'internet', tipo: 'HABIT', titulo: 'Pagar a internet', comoFica: 'Por período: 1× por mês, do dia 1 ao 10.',
    areaId: 'area-financas', subareaId: 'sub-financas-controle-gastos', ritmo: () => ({ type: 'PERIOD', config: { per: 'month', windowFrom: 1, windowTo: 10 } }) },
  { id: 'suplemento', tipo: 'HABIT', titulo: 'Comprar suplemento', comoFica: 'Por período: 1× por mês, em qualquer dia.',
    areaId: 'area-nutricao', subareaId: 'sub-nutricao-suplementacao', ritmo: () => ({ type: 'PERIOD', config: { per: 'month' } }) },
  { id: 'psn', tipo: 'HABIT', titulo: 'Renovar a PSN', comoFica: 'Por período: 1× por ano, de novembro a dezembro.',
    areaId: 'area-financas', subareaId: 'sub-financas-controle-gastos', ritmo: () => ({ type: 'PERIOD', config: { per: 'year', windowFrom: 11, windowTo: 12 } }) },
  { id: 'estudar', tipo: 'HABIT', titulo: 'Estudar', comoFica: 'Por período: 3× por semana, em dias diferentes.',
    areaId: 'area-estudos', subareaId: null, ritmo: () => ({ type: 'PERIOD', config: { per: 'week', times: 3 } }) },
  { id: 'creatina', tipo: 'HABIT', titulo: 'Comprar creatina', comoFica: 'A cada 30 dias, contando da última vez que você comprou.',
    areaId: 'area-nutricao', subareaId: 'sub-nutricao-suplementacao', ritmo: (hoje) => ({ type: 'INTERVAL', config: { everyDays: 30, anchor: diaDe(hoje), fromLast: true } }) },
  { id: 'net-movel', tipo: 'HABIT', titulo: 'Pagar a net móvel', comoFica: 'Mensal: todo dia 15.',
    areaId: 'area-financas', subareaId: 'sub-financas-controle-gastos', ritmo: () => ({ type: 'MONTHLY', config: { daysOfMonth: [15] } }) },
  { id: 'aula', tipo: 'HABIT', titulo: 'Aula', comoFica: 'Dias da semana: terça e quinta.',
    areaId: 'area-estudos', subareaId: 'sub-estudos-cursos', ritmo: () => ({ type: 'WEEKLY', config: { daysOfWeek: [2, 4] } }) },
  { id: 'ler', tipo: 'HABIT', titulo: 'Ler', comoFica: 'Todo dia.',
    areaId: 'area-leitura', subareaId: 'sub-leitura-livros', ritmo: () => ({ type: 'DAILY', config: { daysOfWeek: TODOS } }) },
];

/** The fields of one example, from today; null for an id that is not in the guide. */
export function preenchimentoDoExemplo(id: string | null | undefined, hoje: Date = new Date()): PreenchimentoDoExemplo | null {
  const exemplo = EXEMPLOS_DE_CRIACAO.find((item) => item.id === id);
  if (!exemplo) return null;
  return {
    exemplo,
    tipo: exemplo.tipo,
    titulo: exemplo.titulo,
    areaId: exemplo.areaId,
    subareaId: exemplo.subareaId,
    prazo: exemplo.prazo?.(hoje) ?? SEM_PRAZO,
    ritmo: exemplo.ritmo?.(hoje) ?? { type: 'DAILY', config: defaultRecurrenceConfig('DAILY', hoje) },
  };
}
