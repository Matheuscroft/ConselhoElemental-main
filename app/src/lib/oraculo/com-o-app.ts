/**
 * Paralelos com o app (ADR-014, fase 3): a fase da Lua e a Maré no dia de cada leitura, e, ao longo do tempo, as
 * leituras por fase da Lua e o humor da Maré nos dias com leitura. Só leitura: nada aqui grava na Maré nem muda pontos.
 * São coisas lado a lado, sem afirmar causa; com poucos dias, nada aparece.
 */
import { lunarSnapshot } from '@/components/temporal/celestial/lunar-presentation';
import { cruzamentos, MINIMO_DE_DIAS } from '@/lib/mare/padroes';
import { dataDaChave, degrauDe, valorDoDia, type RegistroMare } from '@/lib/mare/registros';
import type { Leitura } from './leitura';
import { leiturasDoPeriodo, noPeriodo, type PeriodoNoTempo } from './no-tempo';

export { MINIMO_DE_DIAS };

/** Com menos leituras, a divisão pelas fases é acaso demais. */
export const MINIMO_PARA_FASES = 12;

export interface NoDiaDaLeitura {
  /** O nome da fase ao meio-dia do dia da leitura, como no resto do app ("Gibosa Crescente"). */
  lua: string;
  /** Parte iluminada, de 0 a 100. */
  iluminada: number;
  /** O humor da Maré no dia; nulo sem registro. */
  mare: { valor: number; nome: string } | null;
  /** Se a pessoa tem algum registro na Maré: sem nenhum, a tela nem fala da Maré. */
  usaMare: boolean;
}

export function noDiaDaLeitura(dia: string, mares: readonly RegistroMare[]): NoDiaDaLeitura {
  const lua = lunarSnapshot(dataDaChave(dia));
  const valor = valorDoDia(mares, dia);
  return {
    lua: lua.name, iluminada: Math.round(lua.illuminated * 100),
    mare: valor === null ? null : { valor, nome: degrauDe(valor).nome }, usaMare: mares.length > 0,
  };
}

export type QuartoDaLua = 'nova' | 'crescente' | 'cheia' | 'minguante';
/** Os quatro quartos, cada um com 90° em volta da fase que dá o nome: duram quase o mesmo, cerca de sete dias e meio. */
export const QUARTOS_DA_LUA: ReadonlyArray<{ id: QuartoDaLua; nome: string }> = [
  { id: 'nova', nome: 'Lua nova' }, { id: 'crescente', nome: 'Crescente' }, { id: 'cheia', nome: 'Lua cheia' }, { id: 'minguante', nome: 'Minguante' },
];
export const quartoDaLongitude = (longitude: number): QuartoDaLua => {
  const l = ((longitude % 360) + 360) % 360;
  return l >= 315 || l < 45 ? 'nova' : l < 135 ? 'crescente' : l < 225 ? 'cheia' : 'minguante';
};

export interface LeiturasNasFases { total: number; basta: boolean; fases: Array<{ id: QuartoDaLua; nome: string; quantas: number; parte: number }> }
/** Leituras com ao menos uma carta virada no período, pelo quarto da Lua no dia de cada uma. */
export function leiturasNasFases(leituras: readonly Leitura[], hoje: string, periodo: PeriodoNoTempo = 'tudo'): LeiturasNasFases {
  const contagem = new Map<QuartoDaLua, number>(QUARTOS_DA_LUA.map(item => [item.id, 0]));
  const comCartas = leiturasDoPeriodo(leituras, hoje, periodo).filter(leitura => leitura.mesa.some(item => item.virada));
  for (const leitura of comCartas) {
    const quarto = quartoDaLongitude(lunarSnapshot(dataDaChave(leitura.dia)).longitude);
    contagem.set(quarto, contagem.get(quarto)! + 1);
  }
  const total = comCartas.length;
  return {
    total, basta: total >= MINIMO_PARA_FASES,
    fases: QUARTOS_DA_LUA.map(item => ({ ...item, quantas: contagem.get(item.id)!, parte: total ? contagem.get(item.id)! / total : 0 })),
  };
}

export interface HumorNasLeituras { diasCom: number; diasSem: number; mediaCom: number; mediaSem: number; nomeCom: string; nomeSem: string }
/**
 * O humor médio da Maré nos dias com leitura e nos outros dias com registro, no mesmo período. Mesmo cálculo da Maré:
 * só com `MINIMO_DE_DIAS` dias de cada lado. É coincidência, não causa.
 */
export function humorNosDiasDeLeitura(mares: readonly RegistroMare[], leituras: readonly Leitura[], hoje: string, periodo: PeriodoNoTempo = 'tudo'): HumorNasLeituras | null {
  const dias = new Set(leiturasDoPeriodo(leituras, hoje, periodo).filter(leitura => leitura.mesa.some(item => item.virada)).map(leitura => leitura.dia));
  const [cruzamento] = cruzamentos(mares.filter(item => noPeriodo(item.dia, hoje, periodo)), [{ id: 'leitura', nome: 'Dias com leitura', dias }]);
  if (!cruzamento) return null;
  const nome = (media: number) => degrauDe(Math.round(media)).nome;
  return { diasCom: cruzamento.diasCom, diasSem: cruzamento.diasSem, mediaCom: cruzamento.mediaCom, mediaSem: cruzamento.mediaSem, nomeCom: nome(cruzamento.mediaCom), nomeSem: nome(cruzamento.mediaSem) };
}
