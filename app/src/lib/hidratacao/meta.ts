/**
 * Módulo de Hidratação, fase 1 (Matheus, 04/12/2026): recipientes, perfil e meta diária.
 *
 * Puro: sem stores, armazenamento ou rede. A meta é uma estimativa de bem-estar, não uma
 * prescrição. Referências: EFSA 2010 (ingestão adequada de água total: 2,0 L mulheres,
 * 2,5 L homens; +0,3 L gestação, +0,7 L lactação) e National Academies 2004. A base por
 * peso (35 ml/kg) é uma regra prática comum, limitada a uma faixa razoável.
 *
 * Fase 1 não mexe em XP nem Prana: o ciclo de Hidratação é concluído pelas regras comuns
 * de ciclo quando a meta do dia é alcançada.
 */

export type TipoRecipiente = 'copo' | 'garrafa' | 'caneca' | 'squeeze';
export type ClimaHidratacao = 'ameno' | 'quente' | 'muito_quente';

export interface Recipiente {
  id: string;
  nome: string;
  volumeMl: number;
  tipo: TipoRecipiente;
  /** Vem com o app; pode ser escondido, não apagado. */
  padrao: boolean;
  arquivado?: boolean;
}

export interface PerfilHidratacao {
  pesoKg?: number;
  clima: ClimaHidratacao;
  gestante?: boolean;
  lactante?: boolean;
  /** Quando definida, substitui o cálculo. */
  metaManualMl?: number;
}

/** Guardado em `user.hydration`, que sincroniza com o perfil (campo a campo, recipientes por id). */
export interface HydrationSettings {
  recipientes: Recipiente[];
  perfil: PerfilHidratacao;
}

export const UNIDADE_AGUA = 'ml';
export const SUBAREA_HIDRATACAO = 'sub-nutricao-hidratacao';
export const AREA_NUTRICAO = 'area-nutricao';
/**
 * A segunda área do ciclo (Matheus, 23/12/2026): o mesmo total, 70% em Terra › Nutrição › Hidratação e 30% em
 * Água › Fonte › Beber água, pela regra comum de áreas (02-Motor §3). Conclusões antigas não são recalculadas.
 */
export const FONTE_DA_HIDRATACAO = { areaSecondaryId1: 'area-fonte', subareaSecondaryId1: 'sub-fonte-beber' } as const;

export const RECIPIENTES_PADRAO: readonly Recipiente[] = [
  { id: 'recipiente-copo', nome: 'Copo', volumeMl: 200, tipo: 'copo', padrao: true },
  { id: 'recipiente-copo-grande', nome: 'Copo grande', volumeMl: 300, tipo: 'copo', padrao: true },
  { id: 'recipiente-caneca', nome: 'Caneca', volumeMl: 350, tipo: 'caneca', padrao: true },
  { id: 'recipiente-garrafa', nome: 'Garrafa', volumeMl: 500, tipo: 'garrafa', padrao: true },
  { id: 'recipiente-squeeze', nome: 'Squeeze', volumeMl: 750, tipo: 'squeeze', padrao: true },
  { id: 'recipiente-garrafa-1l', nome: 'Garrafa de 1 L', volumeMl: 1000, tipo: 'garrafa', padrao: true },
];

export const LIMITES = {
  pesoMinKg: 30, pesoMaxKg: 250,
  volumeMinMl: 20, volumeMaxMl: 2000,
  metaMinMl: 500, metaMaxMl: 6000,
  nomeMax: 32,
  /** Os rins eliminam por volta de 0,8–1 L por hora: acima disso, avisar. */
  excessoMlPorHora: 1000,
} as const;

const ML_POR_KG = 35;
const BASE_SEM_PESO = 2000;
const BASE_MIN = 1500;
const BASE_MAX = 4000;
const TETO_CALCULADO = 5000;
const CLIMA: Record<ClimaHidratacao, number> = { ameno: 0, quente: 0.1, muito_quente: 0.2 };
const GESTACAO_ML = 300;
const LACTACAO_ML = 700;

export function hydrationDefaults(): HydrationSettings {
  return { recipientes: RECIPIENTES_PADRAO.map(item => ({ ...item })), perfil: { clima: 'ameno' } };
}

/** Lê o que veio do armazenamento ou da conta; o que faltar volta ao padrão. */
export function readHydrationSettings(value: unknown): HydrationSettings {
  const base = hydrationDefaults();
  if (!value || typeof value !== 'object') return base;
  const data = value as Partial<HydrationSettings>;
  const recipientes = Array.isArray(data.recipientes) ? data.recipientes.filter(validRecipiente) : [];
  const ids = new Set(recipientes.map(item => item.id));
  const faltando = base.recipientes.filter(item => !ids.has(item.id));
  const perfil = data.perfil && typeof data.perfil === 'object' ? { ...base.perfil, ...data.perfil } : base.perfil;
  if (!['ameno', 'quente', 'muito_quente'].includes(perfil.clima)) perfil.clima = 'ameno';
  return { recipientes: [...recipientes, ...faltando], perfil };
}

function validRecipiente(value: unknown): value is Recipiente {
  if (!value || typeof value !== 'object') return false;
  const item = value as Recipiente;
  return typeof item.id === 'string' && typeof item.nome === 'string' && Number.isFinite(item.volumeMl) && item.volumeMl > 0;
}

/** One amount of water, from a vessel or typed freely: a whole number of ml within the vessel range. */
export function validarVolume(volumeMl: number): number {
  if (!Number.isInteger(volumeMl) || volumeMl < LIMITES.volumeMinMl || volumeMl > LIMITES.volumeMaxMl) {
    throw new Error(`Use um volume inteiro entre ${LIMITES.volumeMinMl} e ${LIMITES.volumeMaxMl} ml.`);
  }
  return volumeMl;
}

export function validarRecipiente(nome: string, volumeMl: number, tipo: TipoRecipiente): { nome: string; volumeMl: number; tipo: TipoRecipiente } {
  const limpo = nome.trim();
  if (!limpo || limpo.length > LIMITES.nomeMax) throw new Error(`Dê um nome com até ${LIMITES.nomeMax} letras.`);
  validarVolume(volumeMl);
  if (!['copo', 'garrafa', 'caneca', 'squeeze'].includes(tipo)) throw new Error('Escolha o tipo do recipiente.');
  return { nome: limpo, volumeMl, tipo };
}

export function validarPerfil(perfil: PerfilHidratacao): PerfilHidratacao {
  const out: PerfilHidratacao = { clima: perfil.clima };
  if (!['ameno', 'quente', 'muito_quente'].includes(perfil.clima)) throw new Error('Escolha o clima.');
  if (perfil.pesoKg !== undefined) {
    if (!Number.isFinite(perfil.pesoKg) || perfil.pesoKg < LIMITES.pesoMinKg || perfil.pesoKg > LIMITES.pesoMaxKg) {
      throw new Error(`Informe um peso entre ${LIMITES.pesoMinKg} e ${LIMITES.pesoMaxKg} kg, ou deixe em branco.`);
    }
    out.pesoKg = Math.round(perfil.pesoKg * 10) / 10;
  }
  if (perfil.gestante) out.gestante = true;
  if (perfil.lactante) out.lactante = true;
  if (perfil.metaManualMl !== undefined) {
    if (!Number.isInteger(perfil.metaManualMl) || perfil.metaManualMl < LIMITES.metaMinMl || perfil.metaManualMl > LIMITES.metaMaxMl) {
      throw new Error(`A meta manual vai de ${LIMITES.metaMinMl} a ${LIMITES.metaMaxMl} ml.`);
    }
    out.metaManualMl = perfil.metaManualMl;
  }
  return out;
}

export interface ParteMeta { rotulo: string; ml: number }
export interface MetaDiaria { metaMl: number; manual: boolean; partes: ParteMeta[] }

const arredondar50 = (ml: number) => Math.round(ml / 50) * 50;

/** A meta do dia e de onde ela vem, para mostrar a conta ao usuário. */
export function calcularMetaDiaria(perfil: PerfilHidratacao): MetaDiaria {
  if (perfil.metaManualMl !== undefined) return { metaMl: perfil.metaManualMl, manual: true, partes: [{ rotulo: 'Meta definida por você', ml: perfil.metaManualMl }] };
  const partes: ParteMeta[] = [];
  const base = perfil.pesoKg ? Math.min(BASE_MAX, Math.max(BASE_MIN, arredondar50(perfil.pesoKg * ML_POR_KG))) : BASE_SEM_PESO;
  partes.push({ rotulo: perfil.pesoKg ? `Base: ${ML_POR_KG} ml por kg (${perfil.pesoKg} kg)` : 'Base sem peso informado', ml: base });
  const clima = arredondar50(base * CLIMA[perfil.clima]);
  if (clima) partes.push({ rotulo: perfil.clima === 'quente' ? 'Clima quente (+10%)' : 'Clima muito quente (+20%)', ml: clima });
  if (perfil.gestante) partes.push({ rotulo: 'Gestação', ml: GESTACAO_ML });
  if (perfil.lactante) partes.push({ rotulo: 'Amamentação', ml: LACTACAO_ML });
  const soma = partes.reduce((total, parte) => total + parte.ml, 0);
  return { metaMl: Math.min(TETO_CALCULADO, soma), manual: false, partes };
}

export interface RegistroAgua { quantity: number; recordedAt: string; /** Lançado ao marcar o ciclo: resumo do dia, não um gole de agora. */ fromCheck?: boolean }

/**
 * Os recipientes de um toque (cartão do Santuário): entre os de água visíveis, os `quantos` usados mais
 * recentemente, mostrados sempre na ordem da lista, para os botões não trocarem de lugar a cada toque.
 */
export function recipientesRapidos(recipientes: readonly Recipiente[], registros: readonly { vesselId?: string; recordedAt: string }[], quantos: number): Recipiente[] {
  const uso = new Map<string, number>();
  for (const item of registros) if (item.vesselId) uso.set(item.vesselId, Math.max(uso.get(item.vesselId) ?? 0, Date.parse(item.recordedAt) || 0));
  const deAgua = recipientes.filter(item => !item.arquivado && item.tipo !== 'caneca');
  const escolhidos = new Set([...deAgua].sort((a, b) => (uso.get(b.id) ?? 0) - (uso.get(a.id) ?? 0)).slice(0, quantos));
  return deAgua.filter(item => escolhidos.has(item));
}

/**
 * A meta que valeu num dia: a do último registro daquele dia que a guardou. Registros anteriores a
 * 04/12/2026 não guardam meta; para eles, `null` (quem lê usa a meta atual).
 */
export function metaDoDia(registros: readonly { dateKey: string; recordedAt: string; target?: number }[], dateKey: string): number | null {
  let ultimo: { recordedAt: string; target: number } | null = null;
  for (const item of registros) {
    if (item.dateKey !== dateKey || typeof item.target !== 'number' || !(item.target > 0)) continue;
    if (!ultimo || Date.parse(item.recordedAt) >= Date.parse(ultimo.recordedAt)) ultimo = { recordedAt: item.recordedAt, target: item.target };
  }
  return ultimo?.target ?? null;
}

/** Soma do que foi registrado na última hora antes de `agora` (inclui o registro que acabou de entrar). */
export function volumeNaUltimaHora(registros: readonly RegistroAgua[], agora: Date): number {
  const fim = agora.getTime(), inicio = fim - 60 * 60 * 1000;
  return registros.reduce((total, item) => {
    const instante = Date.parse(item.recordedAt);
    return !item.fromCheck && instante > inicio && instante <= fim ? total + item.quantity : total;
  }, 0);
}

/**
 * O que desmarcar o ciclo apaga: o que a própria marcação lançou e, se os goles do dia ainda alcançam a meta
 * sem ela, os mais recentes até ficar abaixo. `mlBebidos` é o que foi registrado à mão e sairia junto.
 */
export function registrosAoDesmarcar(registros: readonly (RegistroAgua & { id: string })[], metaMl: number): { ids: string[]; mlBebidos: number } {
  const ids = registros.filter(item => item.fromCheck).map(item => item.id);
  const goles = registros.filter(item => !item.fromCheck).sort((a, b) => Date.parse(a.recordedAt) - Date.parse(b.recordedAt));
  let soma = goles.reduce((total, item) => total + item.quantity, 0), mlBebidos = 0;
  while (metaMl > 0 && soma >= metaMl && goles.length) {
    const ultimo = goles.pop()!;
    soma -= ultimo.quantity; mlBebidos += ultimo.quantity; ids.push(ultimo.id);
  }
  return { ids, mlBebidos };
}

/**
 * O registro que fez o dia alcançar a meta (o primeiro, na ordem em que foram feitos) e o quanto o dia
 * passou dela. Sem meta alcançada, `null`.
 */
export function metaAlcancada<T extends RegistroAgua & { id: string }>(registros: readonly T[], metaMl: number): { registro: T; excedenteMl: number } | null {
  if (!(metaMl > 0)) return null;
  const ordem = [...registros].sort((a, b) => Date.parse(a.recordedAt) - Date.parse(b.recordedAt));
  let soma = 0;
  for (const registro of ordem) {
    soma += registro.quantity;
    if (soma >= metaMl) return { registro, excedenteMl: ordem.reduce((total, item) => total + item.quantity, 0) - metaMl };
  }
  return null;
}

export const passouDoLimiteNaHora = (registros: readonly RegistroAgua[], agora: Date) =>
  volumeNaUltimaHora(registros, agora) > LIMITES.excessoMlPorHora;
