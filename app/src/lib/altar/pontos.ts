/**
 * Pontos do Altar (ADR-031, fase 2; Matheus, 23/12/2026).
 * - Ritual e prática pagam base 5 com a régua de tempo dos Ciclos, sem limite de práticas por dia.
 * - A mesma prática (ou o mesmo ritual) paga uma vez por dia: repetir só soma minutos. Vale entre o Altar, os Chakras e o ciclo.
 * - Magia é Água. Sobre outro elemento, 70% Água e 30% nele; sobre os quatro, 40% Água e 20% em cada um dos outros. Sobre dois
 *   outros, 60% Água e 20% em cada um: nenhum dos dois vem na frente.
 * - Só conta o que foi anotado desde esta regra (`paga`). Prana não muda.
 *
 * Fica fora de `calculateTaskScore`, que não muda, como o Ateliê e o Jardim. Puro.
 */
import type { ElementId } from '../../types';
import type { XpShare } from '../cycles/area-split';
import { juntarParcelas } from '../liceu/pontos';
import { praticaPorId, subareaDaPratica, type Pratica } from './praticas';
import { AREA_DO_ALTAR, type Feito, type RegistroDoAltar } from './tipos';

export const REGRA_DO_ALTAR = 'altar-v1';
export const MODULO_DO_ALTAR = 'modulo_altar' as const;
export const BASE_DA_PRATICA = 5;
/** O ciclo que paga o que é avulso. Nunca entra na rotina, e o nome não diz o que foi feito. */
export const REF_DO_DIA = 'dia';
export const CICLO_DO_DIA = 'altar-dia';
export const NOME_NEUTRO = 'Práticas do Altar';

/** Quanto vai para a Água e para cada um dos outros, pela quantidade de elementos. */
export const DIVISAO = [[100], [70, 30], [60, 20, 20], [40, 20, 20, 20]] as const;

const OUTRAS_AREAS: Record<Exclude<ElementId, 'agua'>, { areaId: string; daPratica: string }> = {
  fogo: { areaId: 'area-vontade', daPratica: 'sub-vontade-foco' },
  ar: { areaId: 'area-respiracao', daPratica: 'sub-respiracao-exercicios' },
  terra: { areaId: 'area-natureza', daPratica: 'sub-natureza-pes-na-terra' },
};
const SUBAREA_DO_RITUAL = 'sub-espiritualidade-ritual';
const milesimos = (valor: number) => Math.round(valor * 1000) / 1000;

export const chaveDoRitual = (id: string) => `ritual:${id}`;
export const chaveDaPratica = (id: string) => `pratica:${id}`;
/** O ciclo está na rotina: sem data final, ou com uma que ainda não passou. */
export const naRotina = (config: { until?: string }, hoje: string) => !config.until || config.until >= hoje;
export const idDoCicloDoAltar = (chave: string) => `altar-${chave.replace(':', '-')}`;

/** A Água primeiro; a última parte leva o resto, para a soma fechar. */
export function dividirNoAltar(pontos: number, elementos: readonly ElementId[], pratica?: Pratica): XpShare[] {
  if (!(pontos > 0)) return [];
  const outros = [...new Set(elementos)].filter((id): id is Exclude<ElementId, 'agua'> => id !== 'agua'), partes = DIVISAO[outros.length];
  let pago = 0;
  return partes.map((parte, i) => {
    const xp = milesimos(i === partes.length - 1 ? pontos - pago : pontos * parte / 100);
    pago += xp;
    if (i === 0) return { areaId: AREA_DO_ALTAR, subareaId: pratica ? subareaDaPratica(pratica) : SUBAREA_DO_RITUAL, elementId: 'agua', xp };
    const { areaId, daPratica } = OUTRAS_AREAS[outros[i - 1]];
    return { areaId, subareaId: pratica ? daPratica : null, elementId: outros[i - 1], xp };
  });
}

/** O que os Chakras anotam: a respiração e a meditação de lá são as mesmas daqui. */
export interface PraticaDosChakrasPaga { id: string; tipo: 'pratica'; dia: string; pratica: 'respiracao' | 'meditacao'; minutos: number; paga?: boolean; ciclo?: boolean; apagada?: boolean }
export const praticasDosChakrasPagas = (guardado: unknown): PraticaDosChakrasPaga[] =>
  Array.isArray(guardado) ? guardado.filter((item): item is PraticaDosChakrasPaga => item?.tipo === 'pratica' && item.paga === true && typeof item.dia === 'string') : [];

interface Vez { chave: string; minutos: number; ciclo: boolean; elementos: readonly ElementId[]; pratica?: Pratica }

export const chaveDoFeito = (feito: Pick<Feito, 'id' | 'paiId' | 'pratica' | 'chave'>) =>
  feito.chave ?? (feito.paiId ? chaveDoRitual(feito.paiId) : feito.pratica ? chaveDaPratica(feito.pratica) : `feito:${feito.id}`);

export interface PagoNoDia { chave: string; /** Paga no ciclo da própria prática, e não no do dia. */ ciclo: boolean; minutos: number; pontos: number; parcelas: XpShare[] }

/** Um resumo por prática ou ritual do dia, calculado só dos registros: dois aparelhos chegam ao mesmo valor. */
export function diaDoAltar(registros: readonly RegistroDoAltar[], chakras: unknown, dia: string, pontosPor: (minutos: number) => number): PagoNoDia[] {
  const vezes: Vez[] = [
    ...registros.flatMap((item): Vez[] => item.kind === 'feito' && item.paga && item.dia === dia
      ? [{ chave: chaveDoFeito(item), minutos: item.minutos ?? 0, ciclo: !!item.ciclo, elementos: item.elementos, pratica: praticaPorId(item.pratica) }] : []),
    ...praticasDosChakrasPagas(chakras).flatMap((item): Vez[] => {
      const pratica = praticaPorId(item.pratica);
      return item.dia === dia && pratica ? [{ chave: chaveDaPratica(pratica.id), minutos: item.minutos, ciclo: !!item.ciclo, elementos: ['agua', ...(pratica.sobre ?? [])], pratica }] : [];
    }),
  ];
  const grupos = new Map<string, Vez>();
  for (const vez of vezes) {
    const antes = grupos.get(vez.chave);
    // O ritual pode ter mudado entre uma vez e outra: ficam os elementos da vez que tem mais.
    grupos.set(vez.chave, antes ? { ...antes, minutos: antes.minutos + vez.minutos, ciclo: antes.ciclo || vez.ciclo, elementos: vez.elementos.length > antes.elementos.length ? vez.elementos : antes.elementos } : vez);
  }
  return [...grupos.values()].sort((a, b) => a.chave < b.chave ? -1 : 1).map(({ chave, ciclo, minutos, elementos, pratica }) => {
    const pontos = milesimos(pontosPor(minutos));
    return { chave, ciclo, minutos, pontos, parcelas: dividirNoAltar(pontos, elementos, pratica) };
  });
}

/** O que um ciclo do Altar recebe no dia: o da prática, só a parte dela; o do dia, tudo o que é avulso. */
/** Se a prática ou o ritual já paga naquele dia, venha de onde vier. */
export const jaFoiPaga = (registros: readonly RegistroDoAltar[], chakras: readonly unknown[], chave: string, dia: string) =>
  registros.some(item => item.kind === 'feito' && item.paga && item.dia === dia && chaveDoFeito(item) === chave)
  || praticasDosChakrasPagas(chakras).some(item => item.dia === dia && chaveDaPratica(item.pratica) === chave);

/** O que o Altar já pagou num dia, somado por elemento, a partir das conclusões gravadas. */
export function ganhoDoDia(ciclos: readonly { sourceModule?: string; completions: readonly { dateKey?: string; xpAwarded?: number; xpShares?: readonly XpShare[] }[] }[], dia: string): { total: number; partes: { elementId: ElementId; xp: number }[] } {
  const partes = new Map<ElementId, number>();
  for (const ciclo of ciclos) if (ciclo.sourceModule === MODULO_DO_ALTAR) for (const feita of ciclo.completions) if (feita.dateKey === dia) for (const parte of feita.xpShares ?? []) partes.set(parte.elementId, milesimos((partes.get(parte.elementId) ?? 0) + parte.xp));
  return { total: milesimos([...partes.values()].reduce((soma, xp) => soma + xp, 0)), partes: [...partes].map(([elementId, xp]) => ({ elementId, xp })) };
}

export function parteDoCiclo(pagos: readonly PagoNoDia[], ref: string): { pontos: number; minutos: number; parcelas: XpShare[] } {
  const dele = pagos.filter(item => ref === REF_DO_DIA ? !item.ciclo : item.ciclo && item.chave === ref);
  return { pontos: milesimos(dele.reduce((soma, item) => soma + item.pontos, 0)), minutos: dele.reduce((soma, item) => soma + item.minutos, 0), parcelas: juntarParcelas(dele.flatMap(item => item.parcelas)) };
}

/**
 * Apagar do diário não tira pontos (Matheus, 23/12/2026): o registro perde tudo o que conta o que foi feito e deixa só o que sustenta
 * os pontos. Se ainda há outra vez da mesma prática no dia, a chave fica, para as duas continuarem valendo uma só.
 */
export function esvaziarFeito(feito: Feito, registros: readonly RegistroDoAltar[], chakras: unknown): RegistroDoAltar[] {
  const chave = chaveDoFeito(feito), mesmos = registros.filter((item): item is Feito => item.kind === 'feito' && item.dia === feito.dia && !!item.paga && chaveDoFeito(item) === chave);
  const vivos = mesmos.some(item => item.id !== feito.id && !item.apagado) || praticasDosChakrasPagas(chakras).some(item => item.dia === feito.dia && !item.apagada && chaveDaPratica(item.pratica) === chave);
  // O ciclo próprio é achado pela chave: sem ela os pontos mudariam de lugar.
  const nova = vivos || feito.ciclo ? chave : `feito:${feito.id}`;
  const vazio = (item: Feito): Feito => ({ id: item.id, kind: 'feito', dia: item.dia, nome: '', chave: nova, elementos: item.elementos, ...(item.minutos ? { minutos: item.minutos } : {}), ...(item.ciclo ? { ciclo: true } : {}), paga: true, apagado: true });
  return registros.map(item => item.kind !== 'feito' || !mesmos.includes(item) ? item : item.id === feito.id || (!vivos && item.apagado) ? vazio(item) : item);
}
