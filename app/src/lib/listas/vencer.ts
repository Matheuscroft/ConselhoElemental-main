/**
 * "Para vencer" (ADR-028, fase 2): o que tem validade em três módulos, numa visão só. Só lê: cada item mora no módulo dele, e as
 * contas de validade são as de lá. Os remédios ficam à parte, para a tela mostrar só quantos são. Puro.
 */
import { FAIXAS, diaValido, faixaDe, venceEm, type AlimentoEmCasa, type FaixaDaValidade } from '@/lib/alimentacao/em-casa';
import { produtoVisivel, situacaoDoProduto } from '@/lib/espelho/prateleira';
import { produtosDe } from '@/lib/espelho/tipos';
import { interruptoresDe, type FontesDasListas } from './origens';
import type { ModuloDeOrigem } from './tipos';

export interface ItemAVencer { id: string; modulo: Exclude<ModuloDeOrigem, 'morada' | 'jardim' | 'boca' | 'bestiario'>; nome: string; /** O último dia bom, AAAA-MM-DD. */ dia: string; aberto: boolean }
export interface ParaVencer {
  faixas: Array<{ id: FaixaDaValidade; nome: string; itens: ItemAVencer[] }>;
  /** Tudo dos Elixires com validade, em ordem de data. */ remedios: ItemAVencer[];
}

/** A tela onde cada item mora. */
export const ROTA_DE_ORIGEM: Record<ItemAVencer['modulo'], string> = { caldeirao: '/caldeirao?ver=em-casa', espelho: '/espelho?aba=prateleira', botica: '/botica?aba=meus' };

const porData = (a: ItemAVencer, b: ItemAVencer) => a.dia.localeCompare(b.dia) || a.nome.localeCompare(b.nome, 'pt-BR');

export function paraVencer(fontes: Pick<FontesDasListas, 'espelhoItens' | 'botica'>, emCasa: readonly AlimentoEmCasa[], hoje: string): ParaVencer {
  const interruptores = interruptoresDe(fontes.espelhoItens);
  const alimentos = emCasa.map((item): ItemAVencer => ({ id: item.id, modulo: 'caldeirao', nome: item.nome, dia: venceEm(item), aberto: !!item.aberto }));
  // No Espelho a validade só existe com o pote aberto.
  const produtos = produtosDe(fontes.espelhoItens).flatMap((produto): ItemAVencer[] => {
    if (produto.arquivado || !produtoVisivel(produto, interruptores)) return [];
    const { validade } = situacaoDoProduto(produto, hoje);
    return validade ? [{ id: produto.id, modulo: 'espelho', nome: produto.nome, dia: validade, aberto: true }] : [];
  });
  const remedios = fontes.botica.itens.flatMap((item): ItemAVencer[] =>
    !item.arquivado && diaValido(item.validade) ? [{ id: item.id, modulo: 'botica', nome: item.nome, dia: item.validade, aberto: false }] : []);
  const abertos = [...alimentos, ...produtos].sort(porData);
  return {
    faixas: FAIXAS.flatMap(faixa => { const itens = abertos.filter(item => faixaDe(item.dia, hoje) === faixa.id); return itens.length ? [{ ...faixa, itens }] : []; }),
    remedios: remedios.sort(porData),
  };
}
