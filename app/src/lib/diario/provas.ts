import type { CapituloId, ProvaId, VisitaId } from './ids.ts';
import { semArea } from '../areas/sem-area.ts';

/** Só o que as provas leem da conta. Nada daqui volta para o estado. */
export interface HabitoLido {
  readonly parentId?: string | null;
  readonly sourceModule?: string;
  readonly areaId?: string;
  readonly elementId?: string;
  readonly longestStreak?: number;
  readonly completions?: readonly { readonly completionDate: Date | string; readonly dateKey?: string | null; readonly xpElementId?: string; readonly xpGuardado?: boolean }[];
}
export interface AcaoLida {
  readonly isCompleted?: boolean;
  readonly sourceModule?: string;
  readonly elementId?: string;
  readonly areaId?: string | null;
  readonly completedAt?: Date | string | null;
  readonly completionXp?: { readonly amount: number; readonly elementId: string; readonly guardado?: boolean };
}
export interface TrilhaLida { readonly archived: boolean; readonly total: number; readonly done: number }

export interface EstadoDoDiario {
  /** Viu o Despertar ou já tem conta. */
  readonly entrou: boolean;
  readonly areasConhecidas: readonly string[];
  readonly habitos: readonly HabitoLido[];
  readonly acoes: readonly AcaoLida[];
  readonly trilhas: readonly TrilhaLida[];
  readonly rascunhos: number;
  readonly compromissos: number;
  readonly visitas: Partial<Record<VisitaId, string>>;
}

export interface DefinicaoDeProva {
  readonly id: ProvaId;
  readonly capitulo: CapituloId;
  readonly titulo: string;
  readonly objetivo: string;
  /** Prova de visita: abrir uma tela não deixa rastro na conta, então ela usa a marca local. */
  readonly visita: boolean;
  readonly cumprida: (estado: EstadoDoDiario) => boolean;
  /** Ex.: "2 de 3 dias". */
  readonly andamento?: (estado: EstadoDoDiario) => { atual: number; total: number } | null;
}

const ELEMENTOS_VALIDOS = new Set(['terra', 'fogo', 'agua', 'ar']);

/** Ritual que pagou XP, fora dos treinos: a mesma lista canônica que o app usa. */
export const ritualPago = (a: AcaoLida): boolean =>
  a.isCompleted === true && (a.completionXp?.amount ?? 0) > 0 && a.sourceModule !== 'modulo_treino';

const habitoDoUsuario = (h: HabitoLido): boolean => !h.parentId && h.sourceModule !== 'modulo_treino';

/** Elementos em que a pessoa concluiu algo (ritual ou volta de ciclo). */
export function elementosConcluidos(estado: Pick<EstadoDoDiario, 'habitos' | 'acoes'>): Set<string> {
  const achados = new Set<string>();
  for (const h of estado.habitos) {
    for (const c of h.completions ?? []) {
      // Guardado (sem área, 10/12/2026): conta o elemento da área que o ciclo ganhou depois, e nenhum enquanto não tem.
      const el = c.xpGuardado ? (semArea(h.areaId) ? undefined : h.elementId) : c.xpElementId ?? (h.sourceModule === 'modulo_treino' ? 'terra' : h.elementId);
      if (el && ELEMENTOS_VALIDOS.has(el)) achados.add(el);
    }
  }
  for (const a of estado.acoes) {
    if (!a.completedAt || a.isCompleted === false) continue;
    const el = a.completionXp?.guardado ? (semArea(a.areaId) ? undefined : a.elementId) : a.completionXp?.elementId ?? (a.sourceModule === 'modulo_treino' ? 'terra' : a.elementId);
    if (el && ELEMENTOS_VALIDOS.has(el)) achados.add(el);
  }
  return achados;
}

const melhorSequencia = (estado: EstadoDoDiario): number =>
  estado.habitos.reduce((m, h) => Math.max(m, h.longestStreak ?? 0), 0);

export const PROVAS: readonly DefinicaoDeProva[] = [
  { id: 'despertar.chamado', capitulo: 'despertar', titulo: 'O Chamado', objetivo: 'Entrar no Conselho', visita: false, cumprida: (e) => e.entrou },
  { id: 'despertar.dominios', capitulo: 'despertar', titulo: 'Os Quatro Domínios', objetivo: 'Receber as áreas da sua vida', visita: false, cumprida: (e) => e.entrou },
  { id: 'ritual.primeiro-selo', capitulo: 'ritual', titulo: 'O Primeiro Selo', objetivo: 'Concluir um encargo', visita: false, cumprida: (e) => e.acoes.some(ritualPago) },
  { id: 'ritual.duas-forcas', capitulo: 'ritual', titulo: 'Duas Forças', objetivo: 'Fazer algo em dois elementos', visita: false, cumprida: (e) => elementosConcluidos(e).size >= 2 },
  { id: 'ritual.equilibrio', capitulo: 'ritual', titulo: 'O Equilíbrio', objetivo: 'Abrir o Pilares', visita: true, cumprida: (e) => Boolean(e.visitas.pilares) },
  {
    id: 'ciclo.fio', capitulo: 'ciclo', titulo: 'O Fio que se Repete', objetivo: 'Criar um ciclo', visita: false,
    cumprida: (e) => { const areas = new Set(e.areasConhecidas); return e.habitos.some((h) => habitoDoUsuario(h) && !!h.areaId && areas.has(h.areaId)); },
  },
  {
    id: 'ciclo.primeira-volta', capitulo: 'ciclo', titulo: 'A Primeira Volta', objetivo: 'Concluir um ciclo uma vez', visita: false,
    cumprida: (e) => e.habitos.some((h) => h.sourceModule !== 'modulo_treino' && (h.completions?.length ?? 0) > 0),
  },
  {
    id: 'ciclo.tres-dias', capitulo: 'ciclo', titulo: 'Três Dias Seguidos', objetivo: 'Concluir o mesmo ciclo 3 dias seguidos', visita: false,
    cumprida: (e) => melhorSequencia(e) >= 3,
    andamento: (e) => ({ atual: Math.min(3, melhorSequencia(e)), total: 3 }),
  },
  { id: 'ciclo.mapa-do-tempo', capitulo: 'ciclo', titulo: 'O Mapa do Tempo', objetivo: 'Abrir o Temporal', visita: true, cumprida: (e) => e.compromissos >= 1 || Boolean(e.visitas.temporal) },
  { id: 'trilha.caminho', capitulo: 'trilha', titulo: 'O Caminho em Passos', objetivo: 'Criar uma trilha com 3 etapas', visita: false, cumprida: (e) => e.trilhas.some((t) => !t.archived && t.total >= 3) },
  { id: 'trilha.primeiro-passo', capitulo: 'trilha', titulo: 'O Primeiro Passo', objetivo: 'Concluir uma etapa da trilha', visita: false, cumprida: (e) => e.trilhas.some((t) => t.done >= 1) },
  { id: 'trilha.ideia-guardada', capitulo: 'trilha', titulo: 'A Ideia Guardada', objetivo: 'Guardar uma ideia na Forja', visita: false, cumprida: (e) => e.rascunhos >= 1 },
  { id: 'grimorio.espelho', capitulo: 'grimorio', titulo: 'O Coração do Elemento', objetivo: 'Abrir um elemento por dentro', visita: true, cumprida: (e) => Boolean(e.visitas.elemento) },
  { id: 'grimorio.ceu', capitulo: 'grimorio', titulo: 'O Céu Que Te Acompanha', objetivo: 'Abrir a Lua ou o Astrolábio', visita: true, cumprida: (e) => Boolean(e.visitas.lua || e.visitas.astrolabio) },
];
