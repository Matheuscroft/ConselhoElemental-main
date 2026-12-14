/**
 * Pure logic behind the orbs' WebGL scene (no three, no DOM), so it can be
 * tested in node: the frame-rate meter that decides when the device cannot keep
 * up, the draw order, and the small curves the scene shares.
 */

/** No verdict before this many seconds of running: shader compile and texture upload are not "slow". */
export const AQUECIMENTO_S = 2;
/** Length of one averaging window. */
export const JANELA_S = 1.5;
/** A window averaging more than this many milliseconds per frame is a slow one (about 40 fps). */
export const LIMITE_MS = 25;
/** Slow windows in a row before giving up. */
export const JANELAS_LENTAS = 2;
/** A gap longer than this is a pause (hidden tab, page idle), not a slow frame: the window restarts. */
export const PAUSA_S = 0.5;

export interface Medidor {
  /** Call once per drawn frame with the monotonic clock. Returns true exactly once: when it is time to degrade. */
  amostrar(segundos: number): boolean;
}

export function criarMedidor(): Medidor {
  let inicio = -1;
  let anterior = -1;
  let somaMs = 0;
  let quadros = 0;
  let inicioJanela = -1;
  let lentas = 0;
  let disparou = false;

  const reiniciarJanela = (agora: number) => {
    somaMs = 0;
    quadros = 0;
    inicioJanela = agora;
  };

  return {
    amostrar(segundos) {
      if (disparou) return false;
      if (inicio < 0) {
        inicio = segundos;
        anterior = segundos;
        return false;
      }
      const delta = segundos - anterior;
      anterior = segundos;
      if (delta > PAUSA_S || delta < 0) {
        // A pause: forget what was being averaged and wait the warm-up out again.
        inicio = segundos;
        inicioJanela = -1;
        lentas = 0;
        return false;
      }
      if (segundos - inicio < AQUECIMENTO_S) return false;
      if (inicioJanela < 0) {
        reiniciarJanela(segundos);
        return false;
      }
      somaMs += delta * 1000;
      quadros += 1;
      if (segundos - inicioJanela < JANELA_S) return false;
      const media = quadros > 0 ? somaMs / quadros : 0;
      lentas = media > LIMITE_MS ? lentas + 1 : 0;
      reiniciarJanela(segundos);
      if (lentas >= JANELAS_LENTAS) {
        disparou = true;
        return true;
      }
      return false;
    },
  };
}

/** The half of the orbit an orb belongs to: behind the body below zero depth, in front from zero up. */
export function camadaDaOrbe(profundidade: number): 'tras' | 'frente' {
  return profundidade < 0 ? 'tras' : 'frente';
}

/** Whether a scene set to `camada` draws an orb at this depth ('todas' draws every one). */
export function pertenceACamada(camada: 'tras' | 'frente' | 'todas', profundidade: number): boolean {
  return camada === 'todas' || camada === camadaDaOrbe(profundidade);
}

/** Deterministic 0..1 sequence (mulberry32): both layers must scatter the particles of an orb the same way. */
export function sementeDeterministica(semente: number): () => number {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Orbs that sit behind are drawn first. Sorts `ordem` (indexes into `profundidade`) in place, stable, no allocation. */
export function ordenarPorProfundidade(ordem: Int8Array | number[], profundidade: ArrayLike<number>, total: number): void {
  for (let i = 1; i < total; i += 1) {
    const atual = ordem[i];
    const valor = profundidade[atual];
    let j = i - 1;
    while (j >= 0 && profundidade[ordem[j]] > valor) {
      ordem[j + 1] = ordem[j];
      j -= 1;
    }
    ordem[j + 1] = atual;
  }
}

export const limitar = (valor: number, minimo: number, maximo: number) => (valor < minimo ? minimo : valor > maximo ? maximo : valor);

/** Pixel ratio of the canvas: at most 2, and at most 1.5 on a narrow screen. */
export function pixelRatioDasOrbes(larguraCss: number, dpr: number): number {
  const teto = larguraCss <= 480 ? 1.5 : 2;
  return limitar(dpr || 1, 1, teto);
}

/** How much larger a focused orb is drawn: up to 8%. */
export const FOCO_ESCALA = 0.08;
export function escalaVisual(escala: number, foco: number): number {
  return escala * (1 + FOCO_ESCALA * limitar(foco, 0, 1));
}

/** Smooth 0..1 easing for the rare transition the scene makes by itself. */
export function suavizar(t: number): number {
  const x = limitar(t, 0, 1);
  return x * x * (3 - 2 * x);
}

// ——— Stepped quality ———

export type Nivel = 1 | 2 | 3;

export interface Qualidade {
  /** Steps of the fire's volume march. */
  readonly passos: number;
  readonly fagulhas: number;
  readonly linguas: number;
  /** The back layer drawn at half resolution (depth of field, heat haze); without it, straight to the screen. */
  readonly fundoEmTextura: boolean;
  /** Blur of the back layer, in texels of that half-resolution layer. */
  readonly desfoque: number;
  readonly calor: boolean;
  readonly brilho: boolean;
  /** Highest pixel ratio of the canvas at this step. */
  readonly pixelRatio: number;
}

export const QUALIDADES: Record<Nivel, Qualidade> = {
  3: { passos: 16, fagulhas: 26, linguas: 7, fundoEmTextura: true, desfoque: 1, calor: true, brilho: true, pixelRatio: 1.5 },
  2: { passos: 10, fagulhas: 16, linguas: 5, fundoEmTextura: true, desfoque: 0.5, calor: false, brilho: true, pixelRatio: 1.25 },
  1: { passos: 6, fagulhas: 8, linguas: 3, fundoEmTextura: false, desfoque: 0, calor: false, brilho: false, pixelRatio: 1 },
};

/** A window averaging more than this is below about 50 fps: step down before the frame rate reaches 45. */
export const LIMITE_BAIXAR_MS = 20;
/** Windows this fast in a row, for this long, let it try the step above again. */
export const LIMITE_SUBIR_MS = 17.6;
export const JANELAS_PARA_SUBIR = 8;
/** A step it had to leave twice is not tried again. */
export const QUEDAS_PARA_DESISTIR_DO_NIVEL = 2;

export type Veredito = 'manter' | 'baixar' | 'subir' | 'desistir';

export interface Governador {
  /** Call once per drawn frame with the monotonic clock. */
  amostrar(segundos: number): Veredito;
  readonly nivel: () => Nivel;
}

/**
 * Watches the frame time and moves the quality one step at a time: down after
 * two slow windows, up after a long calm (never back to a step it fell from
 * twice), and gives up once below the lowest step, so the page falls back to
 * the 2D art. A pause (hidden tab) is not slowness.
 */
export function criarGovernador(inicial: Nivel = 3): Governador {
  let nivel: Nivel = inicial;
  let teto: Nivel = inicial;
  const quedas: Record<Nivel, number> = { 1: 0, 2: 0, 3: 0 };
  let inicio = -1;
  let anterior = -1;
  let inicioJanela = -1;
  let somaMs = 0;
  let quadros = 0;
  let lentas = 0;
  let calmas = 0;
  let desistiu = false;

  const recomecar = (agora: number) => {
    inicio = agora;
    inicioJanela = -1;
    lentas = 0;
    calmas = 0;
  };

  return {
    nivel: () => nivel,
    amostrar(segundos) {
      if (desistiu) return 'manter';
      if (inicio < 0) {
        inicio = segundos;
        anterior = segundos;
        return 'manter';
      }
      const delta = segundos - anterior;
      anterior = segundos;
      if (delta > PAUSA_S || delta < 0) {
        recomecar(segundos);
        return 'manter';
      }
      if (segundos - inicio < AQUECIMENTO_S) return 'manter';
      if (inicioJanela < 0) {
        inicioJanela = segundos;
        somaMs = 0;
        quadros = 0;
        return 'manter';
      }
      somaMs += delta * 1000;
      quadros += 1;
      if (segundos - inicioJanela < JANELA_S) return 'manter';
      const media = quadros > 0 ? somaMs / quadros : 0;
      inicioJanela = segundos;
      somaMs = 0;
      quadros = 0;
      if (media > LIMITE_BAIXAR_MS) {
        lentas += 1;
        calmas = 0;
      } else {
        lentas = 0;
        calmas = media < LIMITE_SUBIR_MS ? calmas + 1 : 0;
      }
      if (lentas >= JANELAS_LENTAS) {
        if (nivel === 1) {
          desistiu = true;
          return 'desistir';
        }
        quedas[nivel] += 1;
        if (quedas[nivel] >= QUEDAS_PARA_DESISTIR_DO_NIVEL) teto = (nivel - 1) as Nivel;
        nivel = (nivel - 1) as Nivel;
        recomecar(segundos);
        return 'baixar';
      }
      if (calmas >= JANELAS_PARA_SUBIR && nivel < teto) {
        nivel = (nivel + 1) as Nivel;
        recomecar(segundos);
        return 'subir';
      }
      return 'manter';
    },
  };
}
