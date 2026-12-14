/**
 * Registro das capas de topo de aba (arte surreal em webp 1170x1755, pé em azul-marinho).
 * Para trocar uma capa (ex.: a versão v2), mude só o `src` da chave; nada mais lê o nome do arquivo.
 *  - src: arquivo em public/capas.
 *  - foco: object-position da arte na metade direita da capa; o segundo número centra o assunto na altura.
 *  - tom: cor média em CSS, usada como placeholder enquanto a imagem carrega (0 KB).
 */
export interface Capa {
  readonly src: string;
  readonly foco: string;
  readonly tom: string;
  /** Versão quadrada 1:1 para a variante 'difusa' (opcional; sem ela usa `src`). */
  readonly quadro?: string;
}

const capa = (arquivo: string, tom: string, foco = '50% 38%', quadro = false): Capa => ({
  src: `/capas/${arquivo}.webp`,
  foco,
  tom,
  ...(quadro ? { quadro: `/capas/${arquivo}-quadro.webp` } : {}),
});

export const CAPAS = {
  santuario: capa('santuario', 'rgb(38 41 49)', '20% 28%', true),
  // Reuses the water element art (no new image).
  rituais: capa('rituais', 'rgb(46 41 40)', '50% 6%'),
  ciclos: capa('ciclos', 'rgb(22 30 42)', '50% 20%'),
  pilares: capa('pilares', 'rgb(36 40 51)', '50% 38%', true),
  grimorio: capa('grimorio', 'rgb(39 36 46)', '50% 26%'),
  trilhas: capa('trilhas', 'rgb(74 58 47)', '50% 18%'),
  grandes_obras: capa('grandes_obras', 'rgb(56 54 58)', '50% 18%'),
  lua: capa('lua', 'rgb(64 71 87)', '50% 38%', true),
  treinos: capa('treinos', 'rgb(73 69 50)', '50% 10%', true),
  dominios: capa('dominios', 'rgb(35 38 39)', '45% 26%'),
  forja: capa('forja', 'rgb(49 37 33)', '50% 20%'),
  cassino: capa('cassino', 'rgb(21 25 33)', '30% 20%'),
  astrolabio: capa('astrolabio', 'rgb(27 26 43)', '50% 18%'),
  // O Oráculo reusa a arte da Lua, com a paleta do veludo da mesa.
  oraculo: capa('lua', 'rgb(60 32 52)', '50% 38%', true),
  // O Panorama reusa a arte do Mapa (terras vistas do alto), com outro foco e paleta própria.
  panorama: capa('mapa', 'rgb(59 59 57)', '50% 22%'),
  diario: capa('diario', 'rgb(43 40 40)', '50% 15%'),
  mapa: capa('mapa', 'rgb(59 59 57)', '50% 22%'),
  // Subabas de Treinos e telas do tempo: a mesma arte da aba mãe, com outro foco e paleta própria.
  treinos_historico: capa('diario', 'rgb(43 40 40)', '50% 15%'),
  treinos_corpo: capa('treinos', 'rgb(73 69 50)', '50% 40%'),
  treinos_saude: { ...capa('pilares', 'rgb(16 40 48)', '50% 50%'), quadro: '/capas/saude-quadro.webp' },
  treinos_modalidade: capa('treinos', 'rgb(73 69 50)', '50% 30%'),
  temporal_semana: capa('ciclos', 'rgb(22 30 42)', '50% 22%'),
  temporal_mes: capa('ciclos', 'rgb(22 30 42)', '50% 34%'),
  temporal_ano: capa('grandes_obras', 'rgb(56 54 58)', '50% 26%'),
  temporal_calendario: capa('diario', 'rgb(43 40 40)', '50% 28%'),
} as const satisfies Record<string, Capa>;

export type CapaChave = keyof typeof CAPAS;
