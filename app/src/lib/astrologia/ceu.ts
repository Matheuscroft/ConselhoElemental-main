/**
 * O céu de um instante: posições, retrógrados, aspectos e as próximas mudanças de signo (ADR-013).
 * Não depende de cadastro nenhum.
 */
import { getZodiacIngresses, type ZodiacIngress } from '@/constants';
import { posicoesEm, type Posicao } from './astros';
import { aspectosDe, type Aspecto } from './aspectos';

export interface Ceu { posicoes: Posicao[]; aspectos: Aspecto[] }

export function ceuEm(quando: Date): Ceu {
  const posicoes = posicoesEm(quando);
  return { posicoes, aspectos: aspectosDe(posicoes) };
}

/** O instante que o Céu de hoje mostra: o meio da hora corrente. As órbitas partem do mesmo, para as posições baterem. */
export const instanteDoCeu = (agora: Date): Date => new Date(Math.floor(agora.getTime() / 3_600_000) * 3_600_000 + 1_800_000);

export const DIAS_DE_MUDANCAS = 30;

export const proximasMudancas = (quando: Date, dias = DIAS_DE_MUDANCAS): ZodiacIngress[] =>
  getZodiacIngresses(quando, new Date(quando.getTime() + dias * 86_400_000));
