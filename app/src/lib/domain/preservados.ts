/**
 * Apagar nunca retira pontos (Matheus, 23/12/2026): o ponto só sai quando a pessoa desmarca uma execução.
 *
 * Os pontos saem dos registros de cada item. Antes de um item sumir, o que ele pagava e deixaria de
 * aparecer é guardado no personagem (`user.pontosPreservados`), e o extrato (`ledger.ts`) e o total
 * (`derived-progress.ts`) continuam somando. O que é guardado não se desfaz: o item já não existe.
 */
import { collectLedger, type LedgerEvent } from './ledger';
import { userProgress, progressDays } from './derived-progress';
import type { PlanningBonus } from './planejamento';

export interface Preservado {
  /** O id do evento do extrato, ou `total:<item apagado>`: apagar o mesmo item em dois aparelhos não soma duas vezes. */
  id: string;
  evento?: LedgerEvent;
  /** O nome que o item tinha, para o calendário continuar dizendo o que foi feito. */
  titulo?: string;
  /** A parte do item no total do personagem e os dias em que algo foi feito nele (a sequência de dias). */
  total?: number;
  dias?: number[];
}

type Data = Record<string, unknown>;
type Progresso = Parameters<typeof userProgress>[0];

export function preservadosDe(user: unknown): Preservado[] {
  const lista = (user as { pontosPreservados?: unknown } | null | undefined)?.pontosPreservados;
  return Array.isArray(lista) ? (lista as Preservado[]).filter(item => !!item && typeof item.id === 'string') : [];
}

/** Os pontos de planejamento de encargos apagados: continuam ocupando lugar no teto da semana. */
export function planejadosGuardados(user: unknown): { id: string; planningBonus: PlanningBonus }[] {
  return preservadosDe(user).flatMap(({ evento }) => evento?.source === 'planning' && evento.occurredAt
    ? [{ id: evento.id, planningBonus: { amount: evento.xp, at: evento.occurredAt, ruleset: 'air-planning-v1' as const } }] : []);
}

/** O nome de cada encargo, ciclo e passo, pelo id. */
function titulos(core: Data): Map<string, string> {
  const nomes = new Map<string, string>();
  const andar = (itens: unknown) => (Array.isArray(itens) ? itens as Data[] : []).forEach(item => {
    if (typeof item?.id === 'string' && typeof item.title === 'string') nomes.set(item.id, item.title);
    andar(item?.childHabits); andar(item?.childItems);
  });
  andar(core.tasks); andar(core.habits); andar(core.books);
  return nomes;
}

/** O que passa a guardar quando o estado vai de `antes` para `depois` por uma exclusão. */
export function guardarPontos(antes: Data, depois: Data, apagado: string): Preservado[] {
  const atuais = preservadosDe(depois.user);
  const ficam = new Set(collectLedger({ core: depois }).map(evento => evento.id));
  const nomes = titulos(antes);
  // O ponto de planejamento de um encargo que nunca foi feito não é de uma execução: continua saindo com ele
  // (ADR-009), senão criar e apagar renderia sem limite.
  const feitos = new Set((Array.isArray(antes.tasks) ? antes.tasks as Data[] : []).filter(item => item.isCompleted === true).map(item => item.id));
  const novos: Preservado[] = collectLedger({ core: antes }).filter(evento => !ficam.has(evento.id) && (evento.source !== 'planning' || feitos.has(evento.subjectId)))
    .map(evento => ({ id: evento.id, evento, ...(nomes.has(evento.subjectId ?? '') ? { titulo: nomes.get(evento.subjectId!) } : {}) }));
  const total = userProgress(antes as unknown as Progresso).totalScore - userProgress(depois as unknown as Progresso).totalScore;
  const restantes = new Set(progressDays(depois as unknown as Progresso));
  const dias = [...progressDays(antes as unknown as Progresso)].filter(dia => !restantes.has(dia));
  if (total > 0 || dias.length) novos.push({ id: `total:${apagado}`, total: Math.max(0, total), dias });
  if (!novos.length) return atuais;
  const vistos = new Set(atuais.map(item => item.id));
  return [...atuais, ...novos.filter(item => !vistos.has(item.id))];
}
