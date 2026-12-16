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

export interface Personagem extends Escolhas {
  versao: typeof VERSAO_DO_PERSONAGEM;
  id: string;
  updatedAt: string;
}

export const ELEMENTOS_DO_MAGO: readonly Linhagem[] = ['fogo', 'agua', 'terra', 'ar', 'tempo'];
/** The Time mage has no beard layer: the figure is drawn whole. */
export const temBarba = ({ forma, elemento }: Pick<Escolhas, 'forma' | 'elemento'>) => forma === 'masculino' && elemento !== 'tempo';
export const ESCOLHAS_INICIAIS: Escolhas = { forma: 'masculino', elemento: 'fogo', chapeu: true, barba: false };

const record = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

/** Reads a stored appearance. It never throws: odd pieces fall back to the default, and anything else reads as none. */
export function lerPersonagem(valor: unknown): Personagem | null {
  if (!record(valor) || valor.versao !== VERSAO_DO_PERSONAGEM) return null;
  return {
    versao: VERSAO_DO_PERSONAGEM,
    id: typeof valor.id === 'string' && valor.id ? valor.id : 'personagem',
    updatedAt: typeof valor.updatedAt === 'string' && !Number.isNaN(Date.parse(valor.updatedAt)) ? valor.updatedAt : new Date(0).toISOString(),
    forma: valor.forma === 'feminino' ? 'feminino' : 'masculino',
    elemento: ELEMENTOS_DO_MAGO.find((e) => e === valor.elemento) ?? ESCOLHAS_INICIAIS.elemento,
    chapeu: typeof valor.chapeu === 'boolean' ? valor.chapeu : ESCOLHAS_INICIAIS.chapeu,
    barba: valor.barba === true,
  };
}

export function personagemDe({ forma, elemento, chapeu, barba }: Escolhas, agora: Date, id: string): Personagem {
  return { versao: VERSAO_DO_PERSONAGEM, id, updatedAt: agora.toISOString(), forma, elemento, chapeu, barba };
}

export const novoIdDoPersonagem = () => globalThis.crypto?.randomUUID?.() ?? `personagem-${Date.now()}-${Math.random().toString(36).slice(2)}`;

/** The image files of an appearance, back to front (public/personagem). */
export function camadasDoMago({ forma, elemento, chapeu, barba }: Escolhas): string[] {
  const variante = chapeu ? 'chapeu' : 'sem';
  const corpo = `/personagem/${elemento}-${forma === 'feminino' ? 'f' : 'm'}-${variante}.webp`;
  return temBarba({ forma, elemento }) && barba ? [corpo, `/personagem/barba-${elemento}-${variante}.webp`] : [corpo];
}
