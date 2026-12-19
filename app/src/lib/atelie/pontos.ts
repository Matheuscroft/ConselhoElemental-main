/**
 * Pontos do Ateliê (ADR-022; Matheus, 18/12/2026).
 *
 * Sessão (prática, estudo, criação ou ensaio): base 5 e a régua de tempo dos Ciclos, como Idiomas e a sessão do Liceu.
 * Fica fora de `calculateTaskScore`, que não muda. A régua vale uma vez sobre o total do dia.
 *
 * Divisão por sessão: 70% Fogo › Arte (na subárea da arte) e 30% pela natureza do tipo de sessão (prática → Saúde
 * Física ou Casa; criação → Emoções; estudo → Estudos). Divide o total, não soma. Ensaio fica 100% em Fogo.
 * Puro: só constantes.
 */
import { AREAS_WITH_SUBAREAS } from '../../constants/areas-with-subareas';
import type { XpShare } from '../cycles/area-split';
import { BASE_DA_SESSAO, juntarParcelas, milesimos } from '../liceu/pontos';
import { AREA_ARTE, AREA_CASA, AREA_EMOCOES, AREA_ESTUDOS_DO_ATELIE, AREA_SAUDE_FISICA, type RegistroDeSessao, type TipoDeSessao } from './tipos';

export { BASE_DA_SESSAO, juntarParcelas };
export const REGRA_DO_ATELIE = 'atelie-v1';
export const PARTE_DE_FOGO = 0.7;

const elementoDaArea = (areaId: string) => AREAS_WITH_SUBAREAS.find(area => area.id === areaId)?.elementId;

/** A secundária sugerida para um tipo de sessão; `null` no ensaio, que fica todo em Fogo. */
export function secundariaSugerida(tipo: TipoDeSessao, pratica: typeof AREA_SAUDE_FISICA | typeof AREA_CASA): string | null {
  if (tipo === 'ensaio') return null;
  return tipo === 'criacao' ? AREA_EMOCOES : tipo === 'estudo' ? AREA_ESTUDOS_DO_ATELIE : pratica;
}

/** A secundária que vale para a sessão: a escolhida, se for uma das aceitas, ou a sugerida. */
export function secundariaDaSessao(sessao: Pick<RegistroDeSessao, 'tipo' | 'secundaria' | 'pratica'>): string | null {
  if (sessao.tipo === 'ensaio') return null;
  const aceitas: readonly string[] = [AREA_SAUDE_FISICA, AREA_CASA, AREA_EMOCOES, AREA_ESTUDOS_DO_ATELIE];
  return sessao.secundaria && aceitas.includes(sessao.secundaria) ? sessao.secundaria : secundariaSugerida(sessao.tipo, sessao.pratica);
}

/** Os pontos de uma sessão repartidos: Fogo primeiro, depois a secundária. */
export function dividirSessao(pontos: number, sessao: Pick<RegistroDeSessao, 'tipo' | 'secundaria' | 'pratica' | 'subarea'>): XpShare[] {
  if (!(pontos > 0)) return [];
  const fogo = (xp: number): XpShare => ({ areaId: AREA_ARTE, subareaId: sessao.subarea, elementId: 'fogo', xp: milesimos(xp) });
  const secundaria = secundariaDaSessao(sessao);
  const elemento = secundaria ? elementoDaArea(secundaria) : undefined;
  if (!secundaria || !elemento) return [fogo(pontos)];
  const parteDeFogo = milesimos(pontos * PARTE_DE_FOGO);
  return [fogo(parteDeFogo), { areaId: secundaria, subareaId: null, elementId: elemento, xp: milesimos(pontos - parteDeFogo) }];
}
