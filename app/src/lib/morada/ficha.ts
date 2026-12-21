/**
 * A ficha do bem (ADR-026, fase 4): o que se sabe da compra. Tudo opcional e só leitura/gravação de dados: não paga ponto e não
 * mexe no Cofre nem no custo do veículo. A garantia é uma data no bem; perto do fim, um recado avisa. Puro.
 */
import { diaPorExtenso, diasEntre } from '../temporal/ultima-vez';
import type { Bem, FichaDoBem, ItemDaMorada } from './tipos';

export const GARANTIA_AVISA_EM_DIAS = 30;
export const NOTAS_MAX = 3;
const DIA = /^\d{4}-\d{2}-\d{2}$/;
const VALOR_MAX = 10_000_000_000;

export interface EntradaDaFicha { compra?: string; valor?: number | null; loja?: string; garantiaAte?: string; manual?: string }

/** O link do manual: só http ou https, até 300 caracteres. O app não abre nem lê o endereço; a pessoa é que clica. */
export function linkValido(texto: string): string | null {
  const limpo = texto.trim();
  if (!limpo || limpo.length > 300) return null;
  try {
    const url = new URL(/^[a-z][a-z0-9+.-]*:/i.test(limpo) ? limpo : `https://${limpo}`);
    return (url.protocol === 'https:' || url.protocol === 'http:') && url.hostname.includes('.') ? url.toString() : null;
  } catch { return null; }
}

/** Confere e limpa a ficha. Lança com a mensagem que a pessoa lê. `notas` (os arquivos) não passa por aqui. */
export function conferirFicha(entrada: EntradaDaFicha, hoje: string): Omit<FichaDoBem, 'notas'> {
  const compra = entrada.compra?.trim() || undefined, garantiaAte = entrada.garantiaAte?.trim() || undefined;
  if (compra && !DIA.test(compra)) throw new Error('Informe o dia da compra.');
  if (compra && compra > hoje) throw new Error('O dia da compra não pode estar no futuro.');
  if (garantiaAte && !DIA.test(garantiaAte)) throw new Error('Informe até quando vale a garantia.');
  if (compra && garantiaAte && garantiaAte < compra) throw new Error('A garantia não pode acabar antes da compra.');
  const valor = entrada.valor ?? undefined;
  if (valor !== undefined && (!Number.isInteger(valor) || valor < 0 || valor > VALOR_MAX)) throw new Error('Informe um valor válido.');
  const manualDigitado = entrada.manual?.trim();
  const manual = manualDigitado ? linkValido(manualDigitado) : null;
  if (manualDigitado && !manual) throw new Error('O link do manual precisa começar com http ou https e ter um endereço completo.');
  const loja = entrada.loja?.trim().slice(0, 80) || undefined;
  const ficha: Omit<FichaDoBem, 'notas'> = {};
  if (compra) ficha.compra = compra;
  if (valor) ficha.valor = valor;
  if (loja) ficha.loja = loja;
  if (garantiaAte) ficha.garantiaAte = garantiaAte;
  if (manual) ficha.manual = manual;
  return ficha;
}

export type EstadoDaGarantia = 'sem' | 'vale' | 'perto' | 'venceu';
export interface SituacaoDaGarantia { estado: EstadoDaGarantia; vence: string | null; emDias: number | null; texto: string }

export function situacaoDaGarantia(bem: Bem, hoje: string): SituacaoDaGarantia {
  const vence = bem.ficha?.garantiaAte ?? null;
  if (!vence) return { estado: 'sem', vence: null, emDias: null, texto: '' };
  const emDias = diasEntre(hoje, vence);
  if (emDias < 0) return { estado: 'venceu', vence, emDias, texto: `Garantia venceu em ${diaPorExtenso(vence, hoje)}` };
  if (emDias <= GARANTIA_AVISA_EM_DIAS) return { estado: 'perto', vence, emDias, texto: `Garantia vale até ${diaPorExtenso(vence, hoje)} (${emDias === 0 ? 'hoje' : `em ${emDias} ${emDias === 1 ? 'dia' : 'dias'}`})` };
  return { estado: 'vale', vence, emDias, texto: `Garantia vale até ${diaPorExtenso(vence, hoje)}` };
}

/** Os bens ativos cuja garantia acaba em até 30 dias (hoje incluído), a mais próxima primeiro. */
export function garantiasPerto(itens: readonly ItemDaMorada[], hoje: string): { bem: Bem; emDias: number; vence: string }[] {
  return itens.flatMap(item => {
    if (item.kind !== 'bem' || item.arquivado) return [];
    const situacao = situacaoDaGarantia(item, hoje);
    return situacao.estado === 'perto' && situacao.vence && situacao.emDias !== null ? [{ bem: item, emDias: situacao.emDias, vence: situacao.vence }] : [];
  }).sort((a, b) => a.emDias - b.emDias);
}

/** Os arquivos de nota de todos os bens, para limpar do servidor. */
export const arquivosDasNotas = (itens: readonly ItemDaMorada[]): string[] =>
  itens.flatMap(item => item.kind === 'bem' ? item.ficha?.notas ?? [] : []);
