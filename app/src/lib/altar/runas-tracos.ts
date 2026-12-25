/**
 * Os traços das 24 runas do futhark antigo, em retas: [x1, y1, x2, y2], com y de -1 (pé) a 1 (topo) e a haste em x = 0 quando há uma.
 * Servem à pedra gravada (`scripts/desenhos/runas.mjs`), à escrita e à runa composta. Puro e sem importar nada.
 */
export type Reta = readonly [number, number, number, number];
const HASTE: Reta = [0, -1, 0, 1], DUAS: readonly Reta[] = [[-.5, -1, -.5, 1], [.5, -1, .5, 1]];
export const TRACOS_DAS_RUNAS: Readonly<Record<string, readonly Reta[]>> = {
  fehu: [HASTE, [0, .4, .62, 1], [0, -.1, .62, .5]],
  uruz: [HASTE, [0, 1, .62, .4], [.62, .4, .62, -1]],
  thurisaz: [HASTE, [0, .5, .5, 0], [.5, 0, 0, -.5]],
  ansuz: [HASTE, [0, 1, .6, .5], [0, .5, .6, 0]],
  raidho: [HASTE, [0, 1, .55, .55], [.55, .55, 0, .1], [0, .1, .6, -1]],
  kenaz: [[.3, .6, -.3, 0], [-.3, 0, .3, -.6]],
  gebo: [[-.62, .85, .62, -.85], [.62, .85, -.62, -.85]],
  wunjo: [HASTE, [0, 1, .5, .6], [.5, .6, 0, .2]],
  hagalaz: [...DUAS, [-.5, .3, .5, -.3]],
  nauthiz: [HASTE, [-.42, .25, .42, -.25]],
  isa: [HASTE],
  jera: [[-.05, .72, -.5, .26], [-.5, .26, -.05, -.2], [.05, .2, .5, -.26], [.5, -.26, .05, -.72]],
  eihwaz: [HASTE, [0, 1, .45, .5], [0, -1, -.45, -.5]],
  perthro: [HASTE, [0, 1, .36, .55], [.36, .55, .72, 1], [0, -1, .36, -.55], [.36, -.55, .72, -1]],
  algiz: [HASTE, [0, .15, -.6, .9], [0, .15, .6, .9]],
  sowilo: [[.32, 1, -.32, .5], [-.32, .5, .32, 0], [.32, 0, -.32, -.5], [-.32, -.5, .32, -1]],
  tiwaz: [HASTE, [0, 1, -.58, .45], [0, 1, .58, .45]],
  berkano: [HASTE, [0, 1, .5, .5], [.5, .5, 0, 0], [0, 0, .5, -.5], [.5, -.5, 0, -1]],
  ehwaz: [...DUAS, [-.5, 1, 0, .5], [0, .5, .5, 1]],
  mannaz: [...DUAS, [-.5, 1, .5, .2], [.5, 1, -.5, .2]],
  laguz: [HASTE, [0, 1, .55, .5]],
  ingwaz: [[0, .62, .5, 0], [.5, 0, 0, -.62], [0, -.62, -.5, 0], [-.5, 0, 0, .62]],
  dagaz: [[-.55, -.9, -.55, .9], [.55, -.9, .55, .9], [-.55, .9, .55, -.9], [.55, .9, -.55, -.9]],
  othala: [[0, 1, -.5, .42], [0, 1, .5, .42], [-.5, .42, .55, -1], [.5, .42, -.55, -1]],
};
