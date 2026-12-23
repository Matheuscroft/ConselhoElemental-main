/**
 * Pontos do Jardim (ADR-029; Matheus, 23/12/2026). Pagam por quantidade de plantas, em três níveis de trabalho, por tipo de cuidado
 * no dia:
 *   leve   (regar, adubar, girar o vaso)              = mínimo(50,  5 × ⌈plantas ÷ 5⌉)
 *   médio  (tratar pragas, podar, limpar as folhas)   = mínimo(50,  5 × ⌈plantas ÷ 2⌉)
 *   pesado (trocar de vaso)                           = mínimo(100, 10 × plantas)
 * - Cada tipo de cuidado conta separado, e cada planta uma vez por dia em cada tipo.
 * - O que veio da Morada (`daMorada`) já foi pago lá e não soma. O diário não paga.
 * - Regar ou adubar antes do prazo não soma (`antes` no registro). "Ainda úmida" não é rega.
 * - 100% em Terra › Casa & Ambiente › Jardinagem. Prana não muda.
 *
 * Fica fora de `calculateTaskScore`, que não muda, como a Morada, o Ofício e o Ateliê. Puro.
 */
import type { XpShare } from '../cycles/area-split';
import { AREA_DO_JARDIM, SUBAREA_JARDINAGEM, type Nivel, type RegistroDeFeito, type RegistroDoJardim } from './tipos';

export const REGRA_DO_JARDIM = 'jardim-v1';
/** `pontos` a cada `plantas` (a faixa começada conta inteira), até o `teto` do dia. */
export const FAIXAS: Readonly<Record<Nivel, { plantas: number; pontos: number; teto: number }>> = {
  leve: { plantas: 5, pontos: 5, teto: 50 }, medio: { plantas: 2, pontos: 5, teto: 50 }, pesado: { plantas: 1, pontos: 10, teto: 100 },
};

export function pontosDoNivel(nivel: Nivel, plantas: number): number {
  const faixa = FAIXAS[nivel];
  return faixa && Number.isInteger(plantas) && plantas > 0 ? Math.min(faixa.teto, faixa.pontos * Math.ceil(plantas / faixa.plantas)) : 0;
}

const semAcento = (texto: string) => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase().replace(/\s+/g, ' ');
/** O que conta junto no dia: o tipo do catálogo ou, no cuidado criado pela pessoa, o título e o nível. */
export const chaveDoFeito = (feito: Pick<RegistroDeFeito, 'tipo' | 'titulo' | 'nivel'>): string =>
  feito.tipo === 'proprio' ? `proprio:${feito.nivel}:${semAcento(feito.titulo)}` : feito.tipo;

export interface DiaDoCuidado { chave: string; titulo: string; nivel: Nivel; /** Plantas que somam. */ plantas: number; /** Regadas ou adubadas antes do prazo. */ antes: number; pontos: number; parcelas: XpShare[] }

/** O dia, um resumo por tipo de cuidado, calculado só dos registros: dois aparelhos chegam ao mesmo valor. A rega vem primeiro. */
export function diaDoJardim(registros: readonly RegistroDoJardim[], dia: string): DiaDoCuidado[] {
  const grupos = new Map<string, { titulo: string; nivel: Nivel; pagam: Set<string>; antes: Set<string> }>();
  const somar = (chave: string, titulo: string, nivel: Nivel, plantaId: string, antes?: boolean) => {
    const grupo = grupos.get(chave) ?? { titulo, nivel, pagam: new Set<string>(), antes: new Set<string>() };
    (antes ? grupo.antes : grupo.pagam).add(plantaId);
    grupos.set(chave, grupo);
  };
  for (const item of [...registros].sort((a, b) => a.id < b.id ? -1 : 1)) {
    if (item.dia !== dia) continue;
    if (item.kind === 'feito' && item.daMorada) continue;
    if (item.kind === 'feito') somar(chaveDoFeito(item), item.titulo, item.nivel, item.plantaId, item.antes);
    else if (item.kind === 'rega' && item.resposta === 'regada') somar('rega', 'Regar', 'leve', item.paiId, item.antes);
  }
  return [...grupos].map(([chave, grupo]) => {
    const pontos = pontosDoNivel(grupo.nivel, grupo.pagam.size);
    return {
      chave, titulo: grupo.titulo, nivel: grupo.nivel, plantas: grupo.pagam.size, antes: [...grupo.antes].filter(id => !grupo.pagam.has(id)).length, pontos,
      parcelas: pontos > 0 ? [{ areaId: AREA_DO_JARDIM, subareaId: SUBAREA_JARDINAGEM, elementId: 'terra' as const, xp: pontos }] : [],
    };
  }).sort((a, b) => Number(b.chave === 'rega') - Number(a.chave === 'rega') || a.titulo.localeCompare(b.titulo, 'pt-BR'));
}
