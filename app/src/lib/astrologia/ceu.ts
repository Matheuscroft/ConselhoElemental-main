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

export const DIAS_DE_MUDANCAS = 30;

export const proximasMudancas = (quando: Date, dias = DIAS_DE_MUDANCAS): ZodiacIngress[] =>
  getZodiacIngresses(quando, new Date(quando.getTime() + dias * 86_400_000));
