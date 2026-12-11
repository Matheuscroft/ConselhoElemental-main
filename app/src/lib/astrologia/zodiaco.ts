/**
 * Aritmética do zodíaco tropical: longitude na eclíptica → signo e grau. Puro (ADR-013).
 */
export const SIGNOS = ['Áries', 'Touro', 'Gêmeos', 'Câncer', 'Leão', 'Virgem', 'Libra', 'Escorpião', 'Sagitário', 'Capricórnio', 'Aquário', 'Peixes'] as const;
export type NomeDeSigno = (typeof SIGNOS)[number];

export type ElementoDoSigno = 'fogo' | 'terra' | 'ar' | 'agua';
export type Modalidade = 'cardinal' | 'fixo' | 'mutavel';
const ELEMENTOS: readonly ElementoDoSigno[] = ['fogo', 'terra', 'ar', 'agua'];
const MODALIDADES: readonly Modalidade[] = ['cardinal', 'fixo', 'mutavel'];
export const NOME_DO_ELEMENTO: Record<ElementoDoSigno, string> = { fogo: 'Fogo', terra: 'Terra', ar: 'Ar', agua: 'Água' };
export const NOME_DA_MODALIDADE: Record<Modalidade, string> = { cardinal: 'Cardinal', fixo: 'Fixo', mutavel: 'Mutável' };

export const volta = (graus: number): number => ((graus % 360) + 360) % 360;
/** A menor distância com sinal de `de` até `ate`, entre -180 e 180. */
export const diferenca = (ate: number, de: number): number => volta(ate - de + 180) - 180;

export const indiceDoSigno = (longitude: number): number => Math.floor(volta(longitude) / 30) % 12;
export const elementoDoSigno = (indice: number): ElementoDoSigno => ELEMENTOS[indice % 4];
export const modalidadeDoSigno = (indice: number): Modalidade => MODALIDADES[indice % 3];

export interface GrauNoSigno { signo: number; nome: NomeDeSigno; grau: number; minuto: number }

/** Grau e minuto são cortados, nunca arredondados: 29°59′59″ continua no mesmo signo. */
export function grauNoSigno(longitude: number): GrauNoSigno {
  const total = Math.floor(volta(longitude) * 60 + 1e-7) % 21600;
  const signo = Math.floor(total / 1800);
  const dentro = total % 1800;
  return { signo, nome: SIGNOS[signo], grau: Math.floor(dentro / 60), minuto: dentro % 60 };
}

export const textoDoGrau = (longitude: number): string => {
  const { grau, minuto } = grauNoSigno(longitude);
  return `${grau}°${String(minuto).padStart(2, '0')}′`;
};
export const textoDaPosicao = (longitude: number): string => `${textoDoGrau(longitude)} de ${grauNoSigno(longitude).nome}`;
