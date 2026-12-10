import { resumoDaAgenda, type RecurrenceEditorValue } from '@/components/cycles/RecurrenceEditor';
import type { PrazoValue } from '@/components/temporal/PrazoDoEncargo';
import { defaultRecurrenceConfig } from '@/lib/temporal/recurrence';
import { dateOf, keyOf, periodLabel, periodOf, shiftPeriod } from '@/lib/temporal/periodo';
import { AREAS } from '@/constants';
import type { PeriodScope, RecurrenceConfig, RecurrenceType } from '@/types';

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
  /** Words that point to this case in an idea of the Forja (lowercase, without accents). */
  palavras: readonly string[];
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
  { id: 'dentista', palavras: ['dentista', 'consulta', 'medico', 'medica', 'exame', 'dermatologista', 'oftalmologista'], tipo: 'ACTION', titulo: 'Consulta no dentista', comoFica: 'Prazo de dia: a próxima quinta.',
    areaId: 'area-saude-fisica', subareaId: 'sub-saude-fisica-bucal', prazo: (hoje) => ({ scope: 'day', date: proximaQuinta(hoje) }) },
  { id: 'relatorio', palavras: ['relatorio', 'entregar', 'apresentacao', 'planilha'], tipo: 'ACTION', titulo: 'Entregar o relatório', comoFica: 'Prazo de semana: esta semana, em qualquer dia.',
    areaId: 'area-profissao', subareaId: 'sub-profissao-projetos', prazo: desteOuProximo('week', 0) },
  { id: 'disciplina', palavras: ['disciplina', 'faculdade', 'prova', 'trabalho da', 'lista de exercicios', 'tarefa'], tipo: 'ACTION', titulo: 'Tarefa da disciplina', comoFica: 'Prazo de semana: a semana que vem.',
    areaId: 'area-estudos', subareaId: 'sub-estudos-faculdade', prazo: desteOuProximo('week', 1) },
  { id: 'shampoo', palavras: ['shampoo', 'comprar', 'presente'], tipo: 'ACTION', titulo: 'Comprar shampoo anticaspa', comoFica: 'Prazo de mês: este mês, uma vez só.',
    areaId: 'area-logistica', subareaId: 'sub-logistica-compras', prazo: desteOuProximo('month', 0) },
  { id: 'passaporte', palavras: ['passaporte', 'documento', 'rg', 'cnh', 'identidade', 'visto'], tipo: 'ACTION', titulo: 'Tirar o passaporte', comoFica: 'Prazo de ano: o ano que vem.',
    areaId: 'area-logistica', subareaId: 'sub-logistica-documentacao', prazo: desteOuProximo('year', 1) },
  { id: 'fotos', palavras: ['organizar', 'fotos', 'arrumar', 'limpar'], tipo: 'ACTION', titulo: 'Organizar as fotos', comoFica: 'Sem prazo e sem área: dá para escolher depois.',
    areaId: null, subareaId: null },
  // ---------- Ciclo: repeats ----------
  { id: 'internet', palavras: ['internet', 'pagar', 'conta', 'boleto', 'fatura', 'aluguel', 'condominio'], tipo: 'HABIT', titulo: 'Pagar a internet', comoFica: 'Por período: 1× por mês, do dia 1 ao 10.',
    areaId: 'area-financas', subareaId: 'sub-financas-controle-gastos', ritmo: () => ({ type: 'PERIOD', config: { per: 'month', windowFrom: 1, windowTo: 10 } }) },
  { id: 'suplemento', palavras: ['suplemento', 'whey', 'vitamina'], tipo: 'HABIT', titulo: 'Comprar suplemento', comoFica: 'Por período: 1× por mês, em qualquer dia.',
    areaId: 'area-nutricao', subareaId: 'sub-nutricao-suplementacao', ritmo: () => ({ type: 'PERIOD', config: { per: 'month' } }) },
  { id: 'psn', palavras: ['renovar', 'renovacao', 'assinatura', 'psn', 'anuidade', 'seguro', 'ipva'], tipo: 'HABIT', titulo: 'Renovar a PSN', comoFica: 'Por período: 1× por ano, de novembro a dezembro.',
    areaId: 'area-financas', subareaId: 'sub-financas-controle-gastos', ritmo: () => ({ type: 'PERIOD', config: { per: 'year', windowFrom: 11, windowTo: 12 } }) },
  { id: 'estudar', palavras: ['estudar', 'estudo', 'revisar', 'praticar'], tipo: 'HABIT', titulo: 'Estudar', comoFica: 'Por período: 3× por semana, em dias diferentes.',
    areaId: 'area-estudos', subareaId: null, ritmo: () => ({ type: 'PERIOD', config: { per: 'week', times: 3 } }) },
  { id: 'creatina', palavras: ['creatina', 'repor', 'quando acabar'], tipo: 'HABIT', titulo: 'Comprar creatina', comoFica: 'A cada 30 dias, contando da última vez que você comprou.',
    areaId: 'area-nutricao', subareaId: 'sub-nutricao-suplementacao', ritmo: (hoje) => ({ type: 'INTERVAL', config: { everyDays: 30, anchor: diaDe(hoje), fromLast: true } }) },
  { id: 'net-movel', palavras: ['net movel', 'celular', 'plano do', 'telefone', 'dia 15'], tipo: 'HABIT', titulo: 'Pagar a net móvel', comoFica: 'Mensal: todo dia 15.',
    areaId: 'area-financas', subareaId: 'sub-financas-controle-gastos', ritmo: () => ({ type: 'MONTHLY', config: { daysOfMonth: [15] } }) },
  { id: 'aula', palavras: ['aula', 'curso', 'ingles', 'terca e quinta'], tipo: 'HABIT', titulo: 'Aula', comoFica: 'Dias da semana: terça e quinta.',
    areaId: 'area-estudos', subareaId: 'sub-estudos-cursos', ritmo: () => ({ type: 'WEEKLY', config: { daysOfWeek: [2, 4] } }) },
  { id: 'ler', palavras: ['ler', 'leitura', 'livro', 'todo dia', 'meditar'], tipo: 'HABIT', titulo: 'Ler', comoFica: 'Todo dia.',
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

/** "Consulta no Dentista!" → " consulta no dentista ": lowercase, without accents, one space between words. */
const normalizar = (texto: string) => ` ${texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()} `;

/**
 * The example an idea looks like, for the Forja's "Classificar ideia": the one with the most of its words at the start
 * of a word of the title or notes; on a tie, the longer words (more specific: "creatina" over "comprar"). Null when
 * none matches: the person then chooses as before.
 */
export function sugerirExemplo(texto: string): ExemploDeCriacao | null {
  const alvo = normalizar(texto);
  let melhor: { exemplo: ExemploDeCriacao; n: number; tamanho: number } | null = null;
  for (const exemplo of EXEMPLOS_DE_CRIACAO) {
    // a short word ("ler", "rg") only as a whole word; a longer one also as the start of one ("estud" in "estudos")
    const achadas = exemplo.palavras.filter((palavra) => alvo.includes(palavra.length <= 3 ? ` ${palavra} ` : ` ${palavra}`));
    if (!achadas.length) continue;
    const tamanho = achadas.reduce((soma, palavra) => soma + palavra.length, 0);
    if (!melhor || achadas.length > melhor.n || (achadas.length === melhor.n && tamanho > melhor.tamanho)) melhor = { exemplo, n: achadas.length, tamanho };
  }
  return melhor?.exemplo ?? null;
}

const DIAS_DA_SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const ESTE = { week: 'Esta semana', month: 'Este mês', year: 'Este ano' } as const;
const PROXIMO = { week: 'Próxima semana', month: 'Próximo mês', year: 'Próximo ano' } as const;
/** "Dia 17/12, quinta", "Esta semana (07/12 a 13/12)", "Próximo ano (2027)", "Sem prazo". */
export function descreverPrazo(prazo: PrazoValue, hoje: Date = new Date()): string {
  if (!prazo.date) return 'Sem prazo';
  if (prazo.scope === 'day') return `Dia ${prazo.date.slice(8, 10)}/${prazo.date.slice(5, 7)}, ${DIAS_DA_SEMANA[dateOf(prazo.date).getDay()]}`;
  const periodo = periodOf(prazo.scope, prazo.date);
  const atual = periodOf(prazo.scope, keyOf(hoje)).start === periodo.start;
  return `${(atual ? ESTE : PROXIMO)[prazo.scope]} (${periodLabel(periodo)})`;
}

/** The fields a Forja conversion takes beyond the type: the same ones the Invocar would save. */
export interface PropostaDoRascunho {
  areaId: string | null;
  subareaId: string | null;
  dueDate?: string | null;
  dueScope?: PeriodScope | null;
  recurrenceType?: RecurrenceType;
  recurrenceConfig?: RecurrenceConfig;
}

/** What `convertDraft` takes for an example: the deadline of an encargo or the rhythm of a cycle, and the area. */
export function propostaDoExemplo(p: PreenchimentoDoExemplo): PropostaDoRascunho {
  const area = { areaId: p.areaId, subareaId: p.areaId ? p.subareaId : null };
  if (p.tipo === 'HABIT') return { ...area, recurrenceType: p.ritmo.type, recurrenceConfig: p.ritmo.config };
  return { ...area, dueDate: p.prazo.date || null, dueScope: p.prazo.date && p.prazo.scope !== 'day' ? p.prazo.scope : null };
}

export type TipoDaForja = 'ACTION' | 'HABIT' | 'QUEST' | 'PROJECT';
const NOMES: Record<TipoDaForja, string> = { ACTION: 'Encargo', HABIT: 'Ciclo', QUEST: 'Jornada', PROJECT: 'Grande Obra' };
/** "Saúde Física · Saúde bucal (dentes)", or "Sem área". */
export function nomeDaArea(areaId: string | null, subareaId: string | null): string {
  const area = AREAS.find((item) => item.id === areaId);
  if (!area) return 'Sem área';
  const sub = area.subareas?.find((item) => item.id === subareaId);
  return [area.name, sub?.name].filter(Boolean).join(' · ');
}

/**
 * Exactly what a draft becomes when it is classified: the lines shown before creating. Without a proposal (or with
 * one of another type) these are the store's plain defaults: an encargo with no deadline and no area, a daily cycle
 * with no area, a journey or great work in the first area, as the Forja always did.
 */
export function oQueVaiVirar(tipo: TipoDaForja, titulo: string, proposta: PreenchimentoDoExemplo | null, hoje: Date = new Date()): { rotulo: string; valor: string }[] {
  const ativa = proposta && proposta.tipo === tipo ? proposta : null;
  const linhas = [{ rotulo: 'Tipo', valor: NOMES[tipo] }, { rotulo: 'Nome', valor: titulo }];
  if (tipo === 'ACTION') linhas.push({ rotulo: 'Prazo', valor: descreverPrazo(ativa?.prazo ?? { scope: 'day', date: '' }, hoje) });
  if (tipo === 'HABIT') linhas.push({ rotulo: 'Ritmo', valor: resumoDaAgenda(ativa?.ritmo ?? { type: 'DAILY', config: defaultRecurrenceConfig('DAILY', hoje) }, hoje) });
  const area = tipo === 'QUEST' || tipo === 'PROJECT' ? AREAS[0].name : ativa ? nomeDaArea(ativa.areaId, ativa.subareaId) : 'Sem área';
  linhas.push({ rotulo: 'Área', valor: area === 'Sem área' ? 'Sem área (dá para escolher depois)' : area });
  return linhas;
}
