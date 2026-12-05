/** Pure geometry of the Brim logger: the shape of each vessel and where the water sits by real volume. */
import { LIMITES, type Recipiente } from './meta';

/** Points from the floor up: [height, half width], in a 200 x 240 box whose floor is y = 0. */
export type Perfil = readonly (readonly [number, number])[];
export interface Forma { perfil: Perfil; asa?: boolean; tampa?: boolean }

export function formaDe({ tipo, volumeMl }: Pick<Recipiente, 'tipo' | 'volumeMl'>): Forma {
  // Bigger vessels of a kind stand taller; the range keeps every one inside the stage.
  const porte = (referencia: number) => Math.min(1.14, Math.max(.8, Math.cbrt(volumeMl / referencia)));
  const escalar = (perfil: Perfil, fator: number): Perfil => perfil.map(([y, r]) => [y * fator, r * fator] as const);
  if (tipo === 'caneca') return { asa: true, perfil: escalar([[0, 54], [14, 64], [158, 66]], porte(350)) };
  if (tipo === 'garrafa') return { tampa: true, perfil: escalar([[0, 42], [12, 50], [142, 50], [168, 40], [188, 20], [212, 19]], porte(600)) };
  if (tipo === 'squeeze') return { tampa: true, perfil: escalar([[0, 40], [10, 48], [58, 48], [92, 36], [126, 46], [178, 46], [196, 28], [210, 27]], porte(750)) };
  return { perfil: escalar([[0, 46], [10, 52], [168, 66]], porte(260)) };
}

export function raioEm(perfil: Perfil, altura: number): number {
  const i = perfil.findIndex(([y]) => y >= altura);
  if (i <= 0) return i === 0 ? perfil[0][1] : perfil[perfil.length - 1][1];
  const [y0, r0] = perfil[i - 1];
  const [y1, r1] = perfil[i];
  return r0 + (r1 - r0) * ((altura - y0) / (y1 - y0 || 1));
}

/** The vessel holds its volume up to here; above is the empty lip or neck. */
export const alturaCheia = (perfil: Perfil) => perfil[perfil.length - 1][0] * .9;

/** Height of the water for a fraction of the volume: a narrow neck fills faster than a wide belly. */
export function alturaDoNivel(perfil: Perfil, fracao: number): number {
  const topo = alturaCheia(perfil);
  const f = Math.min(1, Math.max(0, fracao));
  if (f === 0 || f === 1) return f * topo;
  const passos = 80;
  const fatias = Array.from({ length: passos }, (_, i) => raioEm(perfil, (i + .5) * topo / passos) ** 2);
  const alvo = fatias.reduce((soma, v) => soma + v, 0) * f;
  let soma = 0;
  for (let i = 0; i < passos; i++) {
    if (soma + fatias[i] >= alvo) return (i + (alvo - soma) / fatias[i]) * topo / passos;
    soma += fatias[i];
  }
  return topo;
}

/** Keeps a dragged or typed volume inside the vessel, in steps of 10 ml; the full vessel stays exact. */
export function ajustarVolume(volume: number, capacidade: number): number {
  if (volume >= capacidade - 5) return capacidade;
  return Math.max(LIMITES.volumeMinMl, Math.min(capacidade, Math.round(volume / 10) * 10));
}

/** Half, three quarters and the whole vessel. */
export const atalhosDe = (capacidade: number) =>
  [...new Set([.5, .75, 1].map((parte) => ajustarVolume(capacidade * parte, capacidade)))];
