/**
 * Pontos do Liceu (ADR-018; Matheus, 16/12/2026).
 *
 * Aula assistida: minutos ÷ 60 × 10 × multiplicador de esforço. Linear, sem régua de tempo, presença nem teto, como o
 * Ofício. Fica fora de `calculateTaskScore`, que não muda.
 *
 * Divisão por disciplina: 70% Ar › Estudos e 30% a área do tema. Divide o total, não soma. Tema de Ar fica todo em
 * Estudos. Vale para a aula, para a sessão de estudo e para os encargos da disciplina. Puro: só constantes.
 */
import { EFFORT_MULTIPLIERS } from '../../constants/effort';
import { AREAS_WITH_SUBAREAS } from '../../constants/areas-with-subareas';
import type { XpShare } from '../cycles/area-split';
import { AREA_ESTUDOS, type Esforco } from './tipos';

export const PONTOS_POR_HORA_DE_AULA = 10;
/** Base da sessão de estudo, como Idiomas. A régua de tempo é a dos Ciclos. Não mudar sem Matheus. */
export const BASE_DA_SESSAO = 5;
export const REGRA_DO_LICEU = 'liceu-v1';
export const PARTE_DE_ESTUDOS = 0.7;

export const milesimos = (valor: number) => Math.round(valor * 1000) / 1000;

export function pontosDaAula(minutos: number, esforco: Esforco | number): number {
  const multiplicador = EFFORT_MULTIPLIERS[esforco as Esforco];
  if (!Number.isFinite(minutos) || minutos <= 0 || !multiplicador) return 0;
  return milesimos(minutos / 60 * PONTOS_POR_HORA_DE_AULA * multiplicador);
}

const elementoDaArea = (areaId: string) => AREAS_WITH_SUBAREAS.find(area => area.id === areaId)?.elementId;

/** Os pontos de uma disciplina repartidos: Estudos primeiro, depois a área do tema quando ela é de outro elemento. */
export function dividirPorTema(pontos: number, areaTema: string | undefined, subarea: string | null): XpShare[] {
  if (!(pontos > 0)) return [];
  const elemento = areaTema ? elementoDaArea(areaTema) : undefined;
  if (!areaTema || !elemento || elemento === 'ar' || areaTema === AREA_ESTUDOS) return [{ areaId: AREA_ESTUDOS, subareaId: subarea, elementId: 'ar', xp: milesimos(pontos) }];
  const estudos = milesimos(pontos * PARTE_DE_ESTUDOS);
  return [
    { areaId: AREA_ESTUDOS, subareaId: subarea, elementId: 'ar', xp: estudos },
    { areaId: areaTema, subareaId: null, elementId: elemento, xp: milesimos(pontos - estudos) },
  ];
}

/** Junta as parcelas de várias disciplinas por área e subárea, na ordem em que aparecem. */
export function juntarParcelas(parcelas: readonly XpShare[]): XpShare[] {
  const porArea = new Map<string, XpShare>();
  for (const parcela of parcelas) {
    const chave = `${parcela.areaId}|${parcela.subareaId ?? ''}`;
    const atual = porArea.get(chave);
    porArea.set(chave, atual ? { ...atual, xp: milesimos(atual.xp + parcela.xp) } : { ...parcela });
  }
  return [...porArea.values()];
}

export const somaDasParcelas = (parcelas: readonly XpShare[]) => milesimos(parcelas.reduce((soma, parcela) => soma + parcela.xp, 0));

/** Reparte um total na proporção dos minutos; o último leva o resto, para a soma fechar. */
export function repartirPorMinutos(total: number, minutos: readonly number[]): number[] {
  const soma = minutos.reduce((s, m) => s + m, 0);
  if (!(total > 0) || !(soma > 0)) return minutos.map(() => 0);
  let pago = 0;
  return minutos.map((m, i) => {
    const parte = milesimos(i === minutos.length - 1 ? total - pago : total * m / soma);
    pago += parte;
    return parte;
  });
}
