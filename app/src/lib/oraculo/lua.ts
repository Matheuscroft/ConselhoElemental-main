/**
 * Qual tiragem da Lua combina com hoje (ADR-014, fase 2). Só sugere: as duas ficam sempre na lista.
 * Usa a mesma efeméride do resto do app; a Lua anda uns 12,2° por dia em relação ao Sol, então a janela de
 * 24° dá cerca de dois dias antes e depois da fase exata.
 */
import { MoonPhase } from 'astronomy-engine';

export type TiragemDaLua = 'lua-nova' | 'lua-cheia';
const JANELA = 24;

/** `longitude` é a fase em graus (0 nova, 180 cheia), como devolve `MoonPhase`. */
export function tiragemDaFase(longitude: number): TiragemDaLua | null {
  const graus = ((longitude % 360) + 360) % 360;
  if (graus <= JANELA || graus >= 360 - JANELA) return 'lua-nova';
  if (Math.abs(graus - 180) <= JANELA) return 'lua-cheia';
  return null;
}
export const tiragemDaLuaEm = (quando: Date): TiragemDaLua | null => tiragemDaFase(MoonPhase(quando));
