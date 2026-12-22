/** Como o corpo da Enfermaria aparece. Só desenho, guardado neste aparelho: não é dado de saúde e não vai para a conta. */
import { CORPOS, type CorpoId } from './malha';

export const TONS = [
  { id: 'muito-clara', nome: 'Muito clara', cor: '#e2b79d' }, { id: 'clara', nome: 'Clara', cor: '#d29f7f' }, { id: 'media', nome: 'Média', cor: '#b98260' },
  { id: 'morena', nome: 'Morena', cor: '#986346' }, { id: 'escura', nome: 'Escura', cor: '#6f442f' }, { id: 'muito-escura', nome: 'Muito escura', cor: '#492c20' },
] as const;
/** Só cortes curtos: o cabelo não pode cobrir o pescoço, os ouvidos nem os ombros, que são partes para tocar. */
export const CABELOS = [{ id: 'curto', nome: 'Curto' }, { id: 'crespo', nome: 'Crespo' }, { id: 'raspado', nome: 'Raspado' }] as const;
export type CabeloId = typeof CABELOS[number]['id'];
export type TomId = typeof TONS[number]['id'];
export interface Aparencia { corpo: CorpoId; tom: TomId; cabelo: CabeloId }
export const APARENCIA_INICIAL: Aparencia = { corpo: 'neutro', tom: 'media', cabelo: 'curto' };

export function abrirAparencia(texto: string | null): Aparencia {
  try {
    const lido = JSON.parse(texto ?? 'null') as Partial<Aparencia> | null;
    return { corpo: CORPOS.find(c => c.id === lido?.corpo)?.id ?? APARENCIA_INICIAL.corpo, tom: TONS.find(t => t.id === lido?.tom)?.id ?? APARENCIA_INICIAL.tom, cabelo: CABELOS.find(c => c.id === lido?.cabelo)?.id ?? APARENCIA_INICIAL.cabelo };
  } catch { return APARENCIA_INICIAL; }
}
const CHAVE = 'enfermaria:aparencia';
export const lerAparencia = (): Aparencia => { try { return abrirAparencia(localStorage.getItem(CHAVE)); } catch { return APARENCIA_INICIAL; } };
export function guardarAparencia(aparencia: Aparencia): void { try { localStorage.setItem(CHAVE, JSON.stringify(aparencia)); } catch { /* sem armazenamento: vale só nesta visita */ } }
