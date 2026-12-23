/**
 * A rotina da boca (ADR-027): escovar, passar fio e o resto. Puro.
 *
 * Cada hábito é um ciclo comum do módulo, com uma meta no dia. Marca-se aqui ou nos Ciclos, e o ciclo conclui ao chegar à meta
 * que a pessoa escolheu (Matheus, 22/12/2026). Paga como qualquer ciclo, uma vez no dia: nenhuma regra nova.
 */
import { dailyDateKey, dailyQuantity } from '../cycles/daily-tracking';
import { metaDoDia } from '../hidratacao/meta';
import { completionDay } from '../cycles/completion-day';
import { relogioDaUltimaVez, type RelogioDaUltimaVez } from '../temporal/ultima-vez';
import { MODULO_DA_ENFERMARIA } from './regras';
import type { TipoDeAparelho } from './tipos';
import type { Habit } from '@/types';

export type CuidadoDaBocaId = 'escovar' | 'fio' | 'lingua' | 'enxaguante' | 'elastico' | 'contencao' | 'placa';
export interface CuidadoDaBoca { id: CuidadoDaBocaId; nome: string; curto: string; sugestao: number; explica: string; /** Só aparece para quem usa um destes aparelhos. */ com?: readonly TipoDeAparelho[] }
/** Sugestões para começar: a pessoa escolhe quais e quantas vezes. O dentista dela pode dizer outra coisa. */
export const CUIDADOS_DA_BOCA: readonly CuidadoDaBoca[] = [
  { id: 'escovar', nome: 'Escovar os dentes', curto: 'Escovar', sugestao: 3, explica: 'Depois das refeições e antes de dormir.' },
  { id: 'fio', nome: 'Passar fio dental', curto: 'Fio dental', sugestao: 1, explica: 'Uma vez por dia, em geral à noite.' },
  { id: 'lingua', nome: 'Limpar a língua', curto: 'Língua', sugestao: 1, explica: 'Com a escova ou com o limpador.' },
  { id: 'enxaguante', nome: 'Usar enxaguante', curto: 'Enxaguante', sugestao: 1, explica: 'Se o seu dentista indicou.' },
  { id: 'elastico', nome: 'Pôr os elásticos', curto: 'Elásticos', sugestao: 1, explica: 'Do jeito que o dentista mostrou.', com: ['fixo', 'alinhador'] },
  { id: 'contencao', nome: 'Usar a contenção à noite', curto: 'Contenção', sugestao: 1, explica: 'Se a sua é de tirar e pôr.', com: ['contencao'] },
  { id: 'placa', nome: 'Usar a placa à noite', curto: 'Placa', sugestao: 1, explica: 'Antes de dormir.', com: ['placa'] },
];
export const META_MAXIMA = 5;
export const UNIDADE_DA_BOCA = 'vezes';
export const SUBAREA_BUCAL = 'sub-saude-fisica-bucal';
const PREFIXO = 'boca:';

export const refDoCuidado = (id: CuidadoDaBocaId) => `${PREFIXO}${id}`;
export const cuidadoDoCiclo = (habit: Pick<Habit, 'sourceModule' | 'sourceRefId' | 'parentId'>): CuidadoDaBoca | undefined =>
  habit.sourceModule === MODULO_DA_ENFERMARIA && !habit.parentId && habit.sourceRefId?.startsWith(PREFIXO)
    ? CUIDADOS_DA_BOCA.find(c => refDoCuidado(c.id) === habit.sourceRefId) : undefined;
/** O primeiro ciclo do hábito; um segundo, criado em outro aparelho ao mesmo tempo, segue como ciclo à parte. */
export const cicloDoCuidado = (habits: readonly Habit[], id: CuidadoDaBocaId) => habits.find(h => cuidadoDoCiclo(h)?.id === id);

export const metaValida = (meta: number) => Number.isInteger(meta) && meta >= 1 && meta <= META_MAXIMA;
/** Um dia que passou é comparado com a meta que valia nele. */
export const metaDaBoca = (habit: Pick<Habit, 'dailyEntries' | 'dailyTracking'>, dia: Date) => metaDoDia(habit.dailyEntries ?? [], dailyDateKey(dia)) ?? habit.dailyTracking?.target ?? 1;
export const vezesNoDia = (habit: Pick<Habit, 'dailyEntries'>, dia: Date) => dailyQuantity(habit.dailyEntries ?? [], dia, UNIDADE_DA_BOCA).total;
export const estaLigado = (habit: Pick<Habit, 'recurrenceConfig'> | undefined, hoje: string) => Boolean(habit && !(habit.recurrenceConfig?.until && habit.recurrenceConfig.until.slice(0, 10) < hoje));

/** Os cuidados que cabem nesta boca: os de todo mundo e os do aparelho em uso. */
export const cuidadosPara = (emUso: readonly TipoDeAparelho[]) => CUIDADOS_DA_BOCA.filter(c => !c.com || c.com.some(tipo => emUso.includes(tipo)));

// ---------- A troca do alinhador: "a cada N dias, da última vez" (ADR-009), um ciclo comum ----------

export const TROCA_DO_ALINHADOR = 'Trocar o alinhador', DIAS_DO_ALINHADOR = 14, REF_DO_ALINHADOR = `${PREFIXO}alinhador`;
export const INTERVALO_MINIMO = 2, INTERVALO_MAXIMO = 90;
export const cicloDoAlinhador = (habits: readonly Habit[]) => habits.find(h => h.sourceModule === MODULO_DA_ENFERMARIA && !h.parentId && h.sourceRefId === REF_DO_ALINHADOR);
export const relogioDoAlinhador = (habit: Pick<Habit, 'completions' | 'recurrenceConfig'>, hoje: string): RelogioDaUltimaVez =>
  relogioDaUltimaVez((habit.completions ?? []).map(c => dailyDateKey(completionDay(c))), habit.recurrenceConfig?.everyDays ?? DIAS_DO_ALINHADOR, hoje, habit.recurrenceConfig?.anchor);
