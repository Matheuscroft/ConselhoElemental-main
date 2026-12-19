/**
 * Pontos do Ateliê (ADR-022; Matheus, 18/12/2026).
 *
 * Sessão (prática, estudo, criação ou ensaio): base 5 e a régua de tempo dos Ciclos, como Idiomas e a sessão do Liceu.
 * Fica fora de `calculateTaskScore`, que não muda. A régua vale uma vez sobre o total do dia.
 *
 * Divisão por sessão: 70% Fogo › Arte (na subárea da arte) e 30% pela natureza do tipo de sessão (prática → Terra › Técnica;
 * criação → Emoções; estudo → Estudos). Divide o total, não soma. Ensaio fica 100% em Fogo. A pessoa não escolhe: a atividade
 * diz o tipo (Matheus, 19/12/2026). Sessões de antes guardam o destino delas (Saúde Física ou Casa, ou a troca feita à mão).
 * Puro: só constantes.
 */
import { AREAS_WITH_SUBAREAS } from '../../constants/areas-with-subareas';
import type { XpShare } from '../cycles/area-split';
import { BASE_DA_SESSAO, juntarParcelas, milesimos } from '../liceu/pontos';
import { AREA_ARTE, AREA_CASA, AREA_EMOCOES, AREA_ESTUDOS_DO_ATELIE, AREA_SAUDE_FISICA, AREA_TECNICA, type RegistroDeSessao, type TipoDeSessao } from './tipos';

export { BASE_DA_SESSAO, juntarParcelas };
export const REGRA_DO_ATELIE = 'atelie-v1';
export const PARTE_DE_FOGO = 0.7;

const elementoDaArea = (areaId: string) => AREAS_WITH_SUBAREAS.find(area => area.id === areaId)?.elementId;

const DESTINOS_DA_PRATICA: readonly string[] = [AREA_TECNICA, AREA_SAUDE_FISICA, AREA_CASA];
const ACEITAS: readonly string[] = [...DESTINOS_DA_PRATICA, AREA_EMOCOES, AREA_ESTUDOS_DO_ATELIE];

/** Para onde vão os 30% de um tipo de sessão; `null` no ensaio, que fica todo em Fogo. A prática vai para Técnica. */
export function secundariaSugerida(tipo: TipoDeSessao, pratica: string = AREA_TECNICA): string | null {
  if (tipo === 'ensaio') return null;
  return tipo === 'criacao' ? AREA_EMOCOES : tipo === 'estudo' ? AREA_ESTUDOS_DO_ATELIE : DESTINOS_DA_PRATICA.includes(pratica) ? pratica : AREA_TECNICA;
}

/** A secundária que vale para a sessão: a guardada nela (sessões antigas), se for uma das aceitas, ou a do tipo. */
export function secundariaDaSessao(sessao: Pick<RegistroDeSessao, 'tipo' | 'secundaria' | 'pratica'>): string | null {
  if (sessao.tipo === 'ensaio') return null;
  return sessao.secundaria && ACEITAS.includes(sessao.secundaria) ? sessao.secundaria : secundariaSugerida(sessao.tipo, sessao.pratica);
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
