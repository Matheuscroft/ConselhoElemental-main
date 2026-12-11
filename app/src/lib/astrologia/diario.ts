/**
 * Diário do céu e cruzamento com a Maré (ADR-013, fase 4b). Uma nota por dia, escrita pela pessoa, que aparece ao lado
 * da Lua e dos retrógrados daquele dia. O cruzamento com a Maré só diz "coincide com", nunca "causa", e só aparece com
 * dias suficientes. Dado sensível: fica na conta, não vai para serviço externo nem para IA. Nada daqui toca pontos.
 */
import { MINIMO_DE_DIAS } from '@/lib/mare/padroes';
import { dataDaChave, valorDoDia, type RegistroMare } from '@/lib/mare/registros';
import { ASTROS, longitudeDe } from './astros';
import { ceuEm } from './ceu';
import { elementoDoSigno, indiceDoSigno, SIGNOS, type ElementoDoSigno } from './zodiaco';

export const NOTA_MAXIMO = 2000;

/** O id é o próprio dia, igual em todos os aparelhos: duas edições do mesmo dia viram uma nota só. */
export interface NotaDoCeu { id: string; dia: string; texto: string; atualizadoEm: string }

const DIA = /^\d{4}-\d{2}-\d{2}$/;

export function lerNota(bruto: unknown): NotaDoCeu | null {
  if (!bruto || typeof bruto !== 'object') return null;
  const { dia, texto, atualizadoEm } = bruto as Record<string, unknown>;
  if (typeof dia !== 'string' || !DIA.test(dia) || typeof texto !== 'string' || !texto.trim()) return null;
  return { id: dia, dia, texto: texto.trim().slice(0, NOTA_MAXIMO), atualizadoEm: typeof atualizadoEm === 'string' ? atualizadoEm : '' };
}

/** A nota do dia, pronta para guardar; texto vazio quer dizer que não há nota. */
export const notaDoDia = (dia: string, texto: string, agora: Date): NotaDoCeu | null =>
  lerNota({ dia, texto, atualizadoEm: agora.toISOString() });

export interface CeuDoDia { signoDaLua: number; fase: string; retrogrados: string[] }

/** O céu ao meio-dia do dia local. Dá para escrever sobre um dia que já passou. */
export function ceuDoDia(dia: string, faseDe: (data: Date) => string): CeuDoDia {
  const meioDia = dataDaChave(dia);
  const ceu = ceuEm(meioDia);
  const lua = ceu.posicoes.find(posicao => posicao.id === 'lua')!;
  return { signoDaLua: indiceDoSigno(lua.longitude), fase: faseDe(meioDia), retrogrados: ceu.posicoes.filter(posicao => posicao.retrogrado).map(posicao => posicao.nome) };
}

export interface HumorPorSigno { signo: number; nome: string; dias: number; media: number }
export interface HumorPorElemento { elemento: ElementoDoSigno; dias: number; media: number }
export interface MareECeu { dias: number; porElemento: HumorPorElemento[]; porSigno: HumorPorSigno[] }

const arredondar = (valor: number) => Math.round(valor * 10) / 10;
const lua = ASTROS.find(astro => astro.id === 'lua')!.corpo;

/** O humor médio da Maré pelo signo e pelo elemento da Lua em cada dia registrado. Grupos com poucos dias ficam de fora. */
export function mareECeu(registros: readonly RegistroMare[]): MareECeu | null {
  const dias = [...new Set(registros.map(registro => registro.dia))];
  const porSigno = new Map<number, number[]>();
  for (const dia of dias) {
    const valor = valorDoDia(registros, dia);
    if (valor === null) continue;
    const signo = indiceDoSigno(longitudeDe(lua, dataDaChave(dia)));
    porSigno.set(signo, [...(porSigno.get(signo) ?? []), valor]);
  }
  const media = (valores: number[]) => arredondar(valores.reduce((soma, valor) => soma + valor, 0) / valores.length);
  const signos: HumorPorSigno[] = [...porSigno].filter(([, valores]) => valores.length >= MINIMO_DE_DIAS)
    .map(([signo, valores]) => ({ signo, nome: SIGNOS[signo], dias: valores.length, media: media(valores) })).sort((a, b) => a.signo - b.signo);
  const porElemento = new Map<ElementoDoSigno, number[]>();
  for (const [signo, valores] of porSigno) porElemento.set(elementoDoSigno(signo), [...(porElemento.get(elementoDoSigno(signo)) ?? []), ...valores]);
  const elementos: HumorPorElemento[] = [...porElemento].filter(([, valores]) => valores.length >= MINIMO_DE_DIAS)
    .map(([elemento, valores]) => ({ elemento, dias: valores.length, media: media(valores) }));
  const total = [...porSigno.values()].reduce((soma, valores) => soma + valores.length, 0);
  return total >= 3 * MINIMO_DE_DIAS && (signos.length || elementos.length) ? { dias: total, porElemento: elementos, porSigno: signos } : null;
}
