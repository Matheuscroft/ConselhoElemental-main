import type { ElementId } from '@/types';

/**
 * The mage's appearance, kept on the profile as `user.personagem` (one account, one character). Appearance only: it
 * never touches XP, Prana or scoring. It travels with the profile (backup and account sync keep every profile field).
 * The name is not here: it is the profile's `user.name`. `id` is new at every save, so two devices that both changed
 * the appearance merge as one whole appearance, never pieces of each.
 */
export const VERSAO_DO_PERSONAGEM = 1;

export type Forma = 'masculino' | 'feminino';

/** The four elements and Time, the mage outside them. It only changes how the mage looks (and the glow around it). */
export type Linhagem = ElementId | 'tempo';

export interface Escolhas {
  forma: Forma;
  elemento: Linhagem;
  chapeu: boolean;
  /** Only drawn on the masculine form; kept when the form changes. */
  barba: boolean;
}

/**
 * The 3D person's details, saved as one piece inside the appearance. Optional: a character made from images has none.
 * It did not raise the version on purpose: an older copy of the app ignores it and keeps reading the four choices.
 * Piece ids are kept as written, so a piece from a newer app is not lost here (`fichaInicial` checks them on use).
 */
export interface Detalhes {
  rosto: string;
  pele: string;
  marca: string;
  corte: string;
  cabelo: string;
  barba: string;
  /** `null`: the beard follows the hair. */
  corDaBarba: string | null;
  olho: string;
  sobrancelha: string;
  oculos: string;
  /** Centimetres, 120 to 220. */
  altura: number;
  traje: string;
}

export interface Personagem extends Escolhas {
  versao: typeof VERSAO_DO_PERSONAGEM;
  id: string;
  updatedAt: string;
  detalhes?: Detalhes;
}

export const ELEMENTOS_DO_MAGO: readonly Linhagem[] = ['fogo', 'agua', 'terra', 'ar', 'tempo'];
/** The Time mage has no beard layer: the figure is drawn whole. */
export const temBarba = ({ forma, elemento }: Pick<Escolhas, 'forma' | 'elemento'>) => forma === 'masculino' && elemento !== 'tempo';
export const ESCOLHAS_INICIAIS: Escolhas = { forma: 'masculino', elemento: 'fogo', chapeu: true, barba: false };

const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

const PECAS = ['rosto', 'marca', 'corte', 'barba', 'sobrancelha', 'oculos', 'traje'] as const;
const CORES = ['pele', 'cabelo', 'olho'] as const;
const peca = (v: unknown): v is string => typeof v === 'string' && /^[a-z0-9-]{1,32}$/.test(v);
const cor = (v: unknown): v is string => typeof v === 'string' && /^#[0-9a-f]{6}$/.test(v);

/** All or nothing: half a person would show someone nobody made. */
function lerDetalhes(valor: unknown): Detalhes | undefined {
  if (!record(valor) || !PECAS.every((k) => peca(valor[k])) || !CORES.every((k) => cor(valor[k]))) return undefined;
  if (typeof valor.altura !== 'number' || !(valor.altura >= 120 && valor.altura <= 220)) return undefined;
  const { rosto, pele, marca, corte, cabelo, barba, olho, sobrancelha, oculos, altura, traje } = valor as unknown as Detalhes;
  return { rosto, pele, marca, corte, cabelo, barba, corDaBarba: cor(valor.corDaBarba) ? valor.corDaBarba : null, olho, sobrancelha, oculos, altura: Math.round(altura), traje };
}

/** Reads a stored appearance. It never throws: odd pieces fall back to the default, and anything else reads as none. */
export function lerPersonagem(valor: unknown): Personagem | null {
  if (!record(valor) || valor.versao !== VERSAO_DO_PERSONAGEM) return null;
  const detalhes = lerDetalhes(valor.detalhes);
  return {
    versao: VERSAO_DO_PERSONAGEM,
    id: typeof valor.id === 'string' && valor.id ? valor.id : 'personagem',
    updatedAt: typeof valor.updatedAt === 'string' && !Number.isNaN(Date.parse(valor.updatedAt)) ? valor.updatedAt : new Date(0).toISOString(),
    forma: valor.forma === 'feminino' ? 'feminino' : 'masculino',
    elemento: ELEMENTOS_DO_MAGO.find((e) => e === valor.elemento) ?? ESCOLHAS_INICIAIS.elemento,
    chapeu: typeof valor.chapeu === 'boolean' ? valor.chapeu : ESCOLHAS_INICIAIS.chapeu,
    barba: valor.barba === true,
    ...(detalhes ? { detalhes } : {}),
  };
}

export function personagemDe({ forma, elemento, chapeu, barba }: Escolhas, agora: Date, id: string, detalhes?: Detalhes): Personagem {
  return { versao: VERSAO_DO_PERSONAGEM, id, updatedAt: agora.toISOString(), forma, elemento, chapeu, barba, ...(detalhes ? { detalhes } : {}) };
}

/** Editing on a device without 3D keeps the face, hair and height made elsewhere; changing the person starts over. */
export function detalhesQueFicam(salvo: unknown, novo: Escolhas): Detalhes | undefined {
  const antes = lerPersonagem(salvo);
  if (!antes?.detalhes || antes.forma !== novo.forma) return undefined;
  const { detalhes } = antes, tinha = detalhes.barba !== 'nenhuma';
  return tinha === novo.barba ? detalhes : { ...detalhes, barba: novo.barba ? 'curta' : 'nenhuma' };
}

export const novoIdDoPersonagem = () => globalThis.crypto?.randomUUID?.() ?? `personagem-${Date.now()}-${Math.random().toString(36).slice(2)}`;

/** The image files of an appearance, back to front (public/personagem). */
export function camadasDoMago({ forma, elemento, chapeu, barba }: Escolhas): string[] {
  const variante = chapeu ? 'chapeu' : 'sem';
  const corpo = `/personagem/${elemento}-${forma === 'feminino' ? 'f' : 'm'}-${variante}.webp`;
  return temBarba({ forma, elemento }) && barba ? [corpo, `/personagem/barba-${elemento}-${variante}.webp`] : [corpo];
}
