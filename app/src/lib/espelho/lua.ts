/**
 * A Lua e o cabelo (ADR-024): uma linha de tradição popular, desligada por padrão. Sempre como tradição, nunca como conselho, e
 * nunca muda um prazo nem uma pontuação. Usa a fase da Lua que o módulo Astrologia já calcula (`lunarSnapshot`); só leitura.
 */
import { lunarSnapshot } from '@/components/temporal/celestial/lunar-presentation';

export type QuartoDaLuaParaOCabelo = 'nova' | 'crescente' | 'cheia' | 'minguante';
/** Quatro quartos de 90° em volta de cada fase (como no Oráculo): duram quase o mesmo. */
export function quartoDaLua(data: Date): QuartoDaLuaParaOCabelo {
  const l = ((lunarSnapshot(data).longitude % 360) + 360) % 360;
  return l >= 315 || l < 45 ? 'nova' : l < 135 ? 'crescente' : l < 225 ? 'cheia' : 'minguante';
}
const TRADICAO: Record<QuartoDaLuaParaOCabelo, string> = {
  nova: 'Lua nova: na tradição popular, o cabelo cresce mais devagar.',
  crescente: 'Lua crescente: na tradição popular, bom para o cabelo crescer.',
  cheia: 'Lua cheia: na tradição popular, o cabelo fica mais cheio.',
  minguante: 'Lua minguante: na tradição popular, o cabelo cresce mais devagar e o corte dura mais.',
};
export const AVISO_DA_LUA = 'É só tradição popular e não muda o prazo do cuidado.';
/** A linha da Lua do dia. `ligada` vem dos ajustes: desligada, não devolve nada. */
export const linhaDaLua = (ligada: boolean, data: Date): string | null => ligada ? TRADICAO[quartoDaLua(data)] : null;
