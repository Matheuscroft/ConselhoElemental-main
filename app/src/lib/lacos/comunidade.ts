/**
 * Comunidade, no Laços (ADR-019, 24/12/2026): ações prontas de voluntariado. Cada uma vira um encargo comum em Água › Comunidade &
 * Impacto Social › Voluntariado; não há registro próprio. Os pontos se dividem 70% Comunidade e 30% na área do que se fez, quando há
 * uma (Matheus, 24/12/2026): divide o total, não soma. Quem paga é `withTaskXpUpdate`. Puro.
 */
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import type { Task } from '@/types';

export const AREA_DA_COMUNIDADE = 'area-comunidade', SUBAREA_DO_VOLUNTARIADO = 'sub-comunidade-voluntariado';

/** As áreas de outro elemento que uma ação também trabalha. As de Água ficam de fora: já é o elemento da Comunidade. */
export const TAMBEM = [{ id: 'area-natureza', nome: 'Natureza' }, { id: 'area-comunicacao', nome: 'Comunicação' }, { id: 'area-profissao', nome: 'Profissão' }, { id: 'area-lideranca', nome: 'Liderança' }] as const;
export type AreaTambem = (typeof TAMBEM)[number]['id'];
export interface AcaoPronta { id: string; nome: string; /** Para onde vão os 30%. Sem ela, tudo é Comunidade. */ tambem?: AreaTambem }
export interface GrupoDeAcoes { id: string; nome: string; acoes: readonly AcaoPronta[] }
/** Dinheiro fica de fora: o que se doa nunca vale pelo valor. Entregar coisas também: quem paga é a entrega de "Para doar". */
export const ACOES: readonly GrupoDeAcoes[] = [
  { id: 'gente', nome: 'Com gente', acoes: [{ id: 'comida', nome: 'Distribuir comida' }, { id: 'visita', nome: 'Visitar quem está só' }, { id: 'ouvir', nome: 'Ouvir quem precisa' }, { id: 'vizinho', nome: 'Ajudar um vizinho' }] },
  { id: 'lugar', nome: 'No bairro', acoes: [{ id: 'plantar', nome: 'Plantar na praça', tambem: 'area-natureza' }, { id: 'mutirao', nome: 'Participar de um mutirão' }, { id: 'limpar', nome: 'Limpar um lugar público', tambem: 'area-natureza' }, { id: 'animais', nome: 'Cuidar de animais de rua' }] },
  { id: 'saber', nome: 'Com o que você sabe', acoes: [{ id: 'ensinar', nome: 'Ensinar algo de graça', tambem: 'area-comunicacao' }, { id: 'oficio', nome: 'Oferecer seu trabalho', tambem: 'area-profissao' }, { id: 'organizar', nome: 'Organizar uma ação', tambem: 'area-lideranca' }] },
  { id: 'doar', nome: 'Doar', acoes: [{ id: 'sangue', nome: 'Doar sangue' }] },
];

export interface EntradaDaAcao { nome: string; dia?: string; onde?: string; nota?: string; tambem?: AreaTambem }
export const ACAO_NOME_MAX = 100;
const escrito = (valor: string | undefined, limite: number) => valor?.replace(/\s+/g, ' ').trim().slice(0, limite) ?? '';

/** O encargo que a ação vira. Sem base, esforço nem tempo próprios: valem os do encargo comum. */
export function encargoDaAcao({ nome, dia, onde, nota, tambem }: EntradaDaAcao): Partial<Task> {
  const title = escrito(nome, ACAO_NOME_MAX);
  if (!title) throw new Error('Diga qual é a ação.');
  if (dia && !/^\d{4}-\d{2}-\d{2}$/.test(dia)) throw new Error('Escolha um dia.');
  const description = [escrito(onde, 120), escrito(nota, 300)].filter(Boolean).join(' · ');
  return { title, areaId: AREA_DA_COMUNIDADE, subareaId: SUBAREA_DO_VOLUNTARIADO, elementId: 'agua', ...(tambem ? { areaSecondaryId1: tambem } : {}), ...(dia ? { dueDate: dia as unknown as Task['dueDate'] } : {}), ...(description ? { description } : {}) };
}
const daComunidade = (task: Task) => task.subareaId === SUBAREA_DO_VOLUNTARIADO && !task.parentId;
const dia = (valor: Date | string | null | undefined) => {
  if (!valor) return '';
  if (typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor)) return valor;
  const data = new Date(valor);
  return Number.isNaN(data.getTime()) ? '' : dailyDateKey(data);
};
export interface AcaoLida { id: string; nome: string; /** Quando está combinada ou quando foi feita. */ dia: string; detalhe: string }
const ler = (task: Task, quando: Date | string | null | undefined): AcaoLida => ({ id: task.id, nome: task.title, dia: dia(quando), detalhe: task.description ?? '' });
/** As com dia primeiro, em ordem; as sem dia no fim. Entram também os encargos que a pessoa pôs nessa subárea por conta própria. */
export const acoesCombinadas = (tasks: readonly Task[]): AcaoLida[] =>
  tasks.filter(task => daComunidade(task) && !task.isCompleted).map(task => ler(task, task.dueDate)).sort((a, b) => (a.dia || '9999').localeCompare(b.dia || '9999') || a.nome.localeCompare(b.nome, 'pt-BR'));
export const acoesFeitas = (tasks: readonly Task[]): AcaoLida[] =>
  tasks.filter(task => daComunidade(task) && task.isCompleted).map(task => ler(task, task.completedAt)).sort((a, b) => b.dia.localeCompare(a.dia) || a.nome.localeCompare(b.nome, 'pt-BR'));
