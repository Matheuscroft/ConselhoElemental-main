/**
 * Comunidade, no Laços (ADR-019, 24/12/2026): ações prontas de voluntariado. Cada uma vira um encargo comum em Água › Comunidade &
 * Impacto Social › Voluntariado; não há registro próprio. Os pontos se dividem 70% Comunidade e 30% na área do que se fez, quando há
 * uma (Matheus, 24/12/2026): divide o total, não soma. Quem divide é `withTaskXpUpdate`; quanto vale está em `pontosDoVoluntariado`. Puro.
 */
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { EFFORT_MULTIPLIERS } from '@/constants/effort';
import { AREAS_WITH_SUBAREAS } from '@/constants/areas-with-subareas';
import type { Task } from '@/types';

export const AREA_DA_COMUNIDADE = 'area-comunidade', SUBAREA_DO_VOLUNTARIADO = 'sub-comunidade-voluntariado';

export const MODULO_DA_COMUNIDADE = 'modulo_comunidade';

/**
 * Base 20 na primeira hora, na proporção do tempo, e 10 em cada hora seguinte, como no Ofício; tudo vezes o esforço. Fica no patamar de
 * um treino de uma hora e, nas ações longas, perto do Ofício. Sem tempo informado, conta uma hora. Não mudar sem Matheus.
 */
export const BASE_DO_VOLUNTARIADO = 20, PONTOS_DAS_OUTRAS_HORAS = 10;
export function pontosDoVoluntariado(minutos: number, esforco: number): number {
  const horas = Number.isFinite(minutos) && minutos > 0 ? minutos / 60 : 1;
  return Math.round((Math.min(horas, 1) * BASE_DO_VOLUNTARIADO + Math.max(0, horas - 1) * PONTOS_DAS_OUTRAS_HORAS) * (EFFORT_MULTIPLIERS[esforco] ?? 1));
}
/** Um cronômetro ligado por menos que isso foi engano: vale o tempo previsto. */
const MINUTOS_MEDIDOS = 5;
/** O valor de um encargo criado na página, ou `null` nos outros: os que a pessoa pôs em Voluntariado à mão pagam como encargo comum. O tempo cronometrado vale mais que o previsto. */
export const pontosDaAcao = (task: Pick<Task, 'sourceModule' | 'subareaId' | 'plannedTimeMinutes' | 'effortLevel'>, minutos = 0): number | null =>
  task.sourceModule === MODULO_DA_COMUNIDADE && task.subareaId === SUBAREA_DO_VOLUNTARIADO ? pontosDoVoluntariado(minutos >= MINUTOS_MEDIDOS ? minutos : task.plannedTimeMinutes ?? 0, task.effortLevel ?? 1) : null;

/** Onde os 30% podem cair, por elemento: qualquer área do catálogo, fora a própria Comunidade. */
export const AREAS_TAMBEM = (['terra', 'fogo', 'ar', 'agua'] as const).map(elemento => ({ elemento, areas: AREAS_WITH_SUBAREAS.filter(area => area.elementId === elemento && area.id !== AREA_DA_COMUNIDADE).map(({ id, name }) => ({ id, nome: name })) }));
export const nomeDaArea = (id: string | undefined) => AREAS_TAMBEM.flatMap(grupo => grupo.areas).find(area => area.id === id)?.nome;
export const TEMPOS = [{ minutos: 30, nome: '30 min' }, { minutos: 60, nome: '1 hora' }, ...[2, 3, 4, 5, 6, 8].map(horas => ({ minutos: horas * 60, nome: `${horas} horas` }))];

/** `tambem`: para onde vão os 30%. Tempo e esforço são só o ponto de partida: a pessoa muda ao combinar. */
export interface AcaoPronta { id: string; nome: string; tambem?: string; minutos: number; esforco: number }
export const ACAO_PROPRIA: AcaoPronta = { id: 'outra', nome: '', minutos: 60, esforco: 3 };
export interface GrupoDeAcoes { id: string; nome: string; acoes: readonly AcaoPronta[] }
/** Dinheiro fica de fora: o que se doa nunca vale pelo valor. Entregar coisas também: quem paga é a entrega de "Para doar". */
export const ACOES: readonly GrupoDeAcoes[] = [
  { id: 'gente', nome: 'Com gente', acoes: [
    { id: 'comida', nome: 'Distribuir comida', tambem: 'area-nutricao', minutos: 120, esforco: 3 }, { id: 'visita', nome: 'Visitar quem está só', tambem: 'area-comunicacao', minutos: 60, esforco: 3 },
    { id: 'ouvir', nome: 'Ouvir quem precisa', tambem: 'area-comunicacao', minutos: 60, esforco: 3 }, { id: 'vizinho', nome: 'Ajudar um vizinho', tambem: 'area-casa', minutos: 60, esforco: 3 },
  ] },
  { id: 'lugar', nome: 'No bairro', acoes: [
    { id: 'plantar', nome: 'Plantar na praça', tambem: 'area-natureza', minutos: 120, esforco: 3 }, { id: 'mutirao', nome: 'Participar de um mutirão', tambem: 'area-projetos', minutos: 240, esforco: 4 },
    { id: 'limpar', nome: 'Limpar um lugar público', tambem: 'area-natureza', minutos: 120, esforco: 4 }, { id: 'animais', nome: 'Cuidar de animais de rua', tambem: 'area-natureza', minutos: 60, esforco: 3 },
  ] },
  { id: 'saber', nome: 'Com o que você sabe', acoes: [
    { id: 'ensinar', nome: 'Ensinar algo de graça', tambem: 'area-comunicacao', minutos: 60, esforco: 3 }, { id: 'oficio', nome: 'Oferecer seu trabalho', tambem: 'area-profissao', minutos: 120, esforco: 3 },
    { id: 'organizar', nome: 'Organizar uma ação', tambem: 'area-lideranca', minutos: 180, esforco: 3 },
  ] },
  { id: 'doar', nome: 'Doar', acoes: [{ id: 'sangue', nome: 'Doar sangue', tambem: 'area-saude-fisica', minutos: 60, esforco: 3 }] },
];

export interface EntradaDaAcao { nome: string; dia?: string; onde?: string; nota?: string; tambem?: string; minutos?: number; esforco?: number }
export const ACAO_NOME_MAX = 100;
const escrito = (valor: string | undefined, limite: number) => valor?.replace(/\s+/g, ' ').trim().slice(0, limite) ?? '';

/** O encargo que a ação vira. `addTask` não guarda o módulo: quem cria põe `MODULO_DA_COMUNIDADE` em seguida. */
export function encargoDaAcao({ nome, dia, onde, nota, tambem, minutos = ACAO_PROPRIA.minutos, esforco = ACAO_PROPRIA.esforco }: EntradaDaAcao): Partial<Task> {
  const title = escrito(nome, ACAO_NOME_MAX);
  if (!title) throw new Error('Diga qual é a ação.');
  if (dia && !/^\d{4}-\d{2}-\d{2}$/.test(dia)) throw new Error('Escolha um dia.');
  if (tambem && !nomeDaArea(tambem)) throw new Error('Escolha uma área da lista.');
  if (!(minutos > 0 && minutos <= 1440) || !EFFORT_MULTIPLIERS[esforco]) throw new Error('Confira o tempo e o esforço.');
  const description = [escrito(onde, 120), escrito(nota, 300)].filter(Boolean).join(' · ');
  return { title, areaId: AREA_DA_COMUNIDADE, subareaId: SUBAREA_DO_VOLUNTARIADO, elementId: 'agua', plannedTimeMinutes: minutos, effortLevel: esforco, ...(tambem ? { areaSecondaryId1: tambem } : {}), ...(dia ? { dueDate: dia as unknown as Task['dueDate'] } : {}), ...(description ? { description } : {}) };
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
