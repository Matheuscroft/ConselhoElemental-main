/**
 * A Lua vista da Terra em qualquer instante, com `astronomy-engine`: de onde vem a luz, que lado ela mostra e a que distância está.
 * Pura e só de exibição: nada daqui entra em pontuação.
 */
import { Body, GeoVector, KM_PER_AU, RotationAxis } from 'astronomy-engine';

type V3 = readonly [number, number, number];
const GRAU = Math.PI / 180;
const escalar = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const vetorial = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unitario = (a: V3): V3 => { const l = Math.hypot(...a); return [a[0] / l, a[1] / l, a[2] / l]; };
const xyz = (v: { x: number; y: number; z: number }): V3 => [v.x, v.y, v.z];

/** A distância média, em km: é com ela que o disco tem o tamanho 1. */
const DISTANCIA_MEDIA = 384_400;

export interface VistaDaLua {
  /** De onde vem o Sol: x para a direita, y para o norte da Lua, z para quem olha. */
  readonly sol: V3;
  /** A latitude e a longitude da Lua viradas para a Terra (a libração), em radianos. */
  readonly face: readonly [number, number];
  /** De 0,95 (longe) a 1,08 (perto). */
  readonly tamanho: number;
  /** A fração do disco acesa, de 0 a 1. */
  readonly acesa: number;
  /** O ângulo no ciclo, em radianos: 0 na Nova, π na Cheia, sempre crescendo. */
  readonly volta: number;
}

export function vistaDaLua(data: Date): VistaDaLua {
  const lua = xyz(GeoVector(Body.Moon, data, false)), sol = xyz(GeoVector(Body.Sun, data, false)), eixo = RotationAxis(Body.Moon, data);
  const norte = xyz(eixo.north), longe = Math.hypot(...lua), z = unitario([-lua[0], -lua[1], -lua[2]]), alto = escalar(norte, z);
  const y = unitario([norte[0] - z[0] * alto, norte[1] - z[1] * alto, norte[2] - z[2] * alto]), x = vetorial(y, z), luz = unitario([sol[0] - lua[0], sol[1] - lua[1], sol[2] - lua[2]]);
  // O meridiano zero da Lua, a partir do nó do equador dela.
  const ra = eixo.ra * 15 * GRAU, giro = eixo.spin * GRAU, no: V3 = [-Math.sin(ra), Math.cos(ra), 0], lado = vetorial(norte, no);
  const zero: V3 = [no[0] * Math.cos(giro) + lado[0] * Math.sin(giro), no[1] * Math.cos(giro) + lado[1] * Math.sin(giro), no[2] * Math.cos(giro) + lado[2] * Math.sin(giro)];
  const sx = escalar(luz, x), sy = escalar(luz, y), sz = escalar(luz, z);
  return {
    sol: [sx, sy, sz], face: [Math.asin(alto), Math.atan2(escalar(z, vetorial(norte, zero)), escalar(z, zero))],
    tamanho: DISTANCIA_MEDIA / (longe * KM_PER_AU), acesa: (1 + sz) / 2, volta: (Math.atan2(sx, -sz) + Math.PI * 2) % (Math.PI * 2),
  };
}
