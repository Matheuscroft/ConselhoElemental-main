/**
 * Bônus do livro (ADR-006, item 2; Matheus, 08/12/2026): 1 ponto a cada 3 páginas lidas no app, sem teto,
 * pago ao passar de 25, 50, 75 e 100% do total. Sem Faísca, sem multiplicador de tempo. Regra de pontos:
 * não mudar sem Matheus. Puro: sem loja, armazenamento ou relógio.
 */
import { xpSharesFor } from '../cycles/area-split.ts';
import type { ElementId } from '@/types';
import type { Livro, MarcoPago } from './livros';

export const PERCENTUAIS = [25, 50, 75, 100] as const;
export const PAGINAS_POR_PONTO = 3;

const paginaDoMarco = (paginas: number, percentual: number) => Math.ceil(paginas * percentual / 100);

/** O próximo marco que ainda paga nesta leitura, ou `null`. Audiolivro: em aberto, não paga. */
export function proximoMarco(livro: Livro): { percentual: number; pagina: number } | null {
  if (livro.formato === 'audiolivro') return null;
  const volta = livro.volta ?? 0;
  for (const percentual of PERCENTUAIS) {
    const pagina = paginaDoMarco(livro.paginas, percentual);
    if (pagina > livro.paginaInicial && !livro.marcos?.some(marco => marco.volta === volta && marco.percentual === percentual)) return { percentual, pagina };
  }
  return null;
}

/**
 * Os marcos do livro depois que a página mudou. A página corrigida para trás de um marco o remove; um marco
 * alcançado entra com o que falta para o total fechar em `páginas lidas no app ÷ 3`. Devolve o mesmo livro
 * quando nada muda.
 */
export function acertarMarcos(livro: Livro, quando: { data: string; dia: string }, elementoDa: (areaId: string) => ElementId | undefined, area: { areaId: string; subareaId: string }): Livro {
  const volta = livro.volta ?? 0;
  const antes = livro.marcos ?? [];
  const marcos = antes.filter(marco => marco.volta !== volta || livro.paginaAtual >= Math.min(marco.pagina, livro.paginas));
  let mudou = marcos.length !== antes.length;
  for (let proximo = proximoMarco({ ...livro, marcos }); proximo && livro.paginaAtual >= proximo.pagina; proximo = proximoMarco({ ...livro, marcos })) {
    const pago = marcos.filter(marco => marco.volta === volta).reduce((soma, marco) => soma + marco.pontos, 0);
    const pontos = Math.max(0, Math.round((proximo.pagina - livro.paginaInicial) / PAGINAS_POR_PONTO) - pago);
    const partes = pontos ? xpSharesFor({ ...area, elementId: 'ar', areaSecondaryId1: livro.areaSecundariaId, subareaSecondaryId1: livro.subareaSecundariaId }, pontos, elementoDa) : null;
    const marco: MarcoPago = {
      id: `${livro.id}:${volta}:${proximo.percentual}`, volta, percentual: proximo.percentual, pagina: proximo.pagina, pontos, ...quando,
      ...(partes ? { xpShares: partes } : {}),
    };
    marcos.push(marco);
    mudou = true;
  }
  return mudou ? { ...livro, marcos } : livro;
}
