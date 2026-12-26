/**
 * Which level of the grimoire a device gets, and when it has to step down.
 *
 * The start follows what the device can hold, not which API it happens to have: memory, cores, the graphics chip
 * and the data-saving mode make the first guess, and a short rehearsal of the real scene, under the poster,
 * corrects it before anyone sees a frame (`ajustarPeloEnsaio`).
 *
 * A: WebGPU (compute particles, full post). B: the same scene on the WebGL2 backend, lighter.
 * C: static pages, advanced by tap. One rule for C, the same as the design system's light mode
 * (07-movimento): the person asks for it, reduced motion is on, the 3D backends fail, or two
 * consecutive 2-second windows of visible 3D have a median frame interval above 25 ms (or 1.5× the
 * paced frame period, whichever is longer, so iOS Low Power Mode at 30 Hz is not mistaken for a slow
 * device), measured after the first stable frame with the tab visible, and only once the adaptive
 * quality (ritmo.ts) has run out of steps. Interrupted windows are discarded.
 */

export type NivelGrimorio = 'A' | 'B' | 'C';

export interface Capacidades {
  readonly movimentoReduzido: boolean;
  readonly webgpu: boolean;
  readonly webgl2: boolean;
  /** The person chose the light version during this session. */
  readonly escolhaLeve?: boolean;
  /** `navigator.deviceMemory` in GB; Safari and Firefox do not tell. */
  readonly memoria?: number;
  readonly nucleos?: number;
  /** The graphics chip as WebGL names it ("Apple GPU", "Adreno (TM) 610"). */
  readonly placa?: string;
  /** The person asked the browser to save data. */
  readonly economia?: boolean;
}

/** Drawn by the processor, with no graphics chip behind it: 3D would crawl. */
const SEM_PLACA = /swiftshader|llvmpipe|softpipe|basic render|software/i;
/** Entry-level chips: they run the scene, but not at its richest. */
const PLACA_MODESTA = /adreno[^\d]*(?:[2-5]\d\d|6[01]\d)\b|mali-(?:t|4)|mali-g(?:3\d|5[0127]|6[18])\b|powervr|videocore|intel.*hd graphics/i;

export type ClasseDoAparelho = 'forte' | 'modesto' | 'sem-3d';

export function classeDoAparelho(c: Pick<Capacidades, 'memoria' | 'nucleos' | 'placa'>): ClasseDoAparelho {
  if (c.placa && SEM_PLACA.test(c.placa)) return 'sem-3d';
  if (c.memoria !== undefined && c.memoria <= 1) return 'sem-3d';
  if (c.placa && PLACA_MODESTA.test(c.placa)) return 'modesto';
  if (c.memoria !== undefined && c.memoria <= 3) return 'modesto';
  if (c.nucleos !== undefined && c.nucleos <= 2) return 'modesto';
  return 'forte';
}

export function nivelInicial(c: Capacidades): NivelGrimorio {
  // quem pediu para poupar dados recebe a história inteira em imagens, sem baixar a cena
  if (c.movimentoReduzido || c.escolhaLeve || c.economia) return 'C';
  const classe = classeDoAparelho(c);
  if (classe === 'sem-3d') return 'C';
  if (c.webgpu && classe === 'forte') return 'A';
  if (c.webgl2) return 'B';
  // só WebGPU num aparelho modesto: não há versão leve para ele, e o ensaio ajusta a rica
  return c.webgpu ? 'A' : 'C';
}

/**
 * The rehearsal's verdict. `msPorQuadro` is the real cost of one frame of the whole scene, graphics chip included.
 * A frame has 16.7 ms at 60 Hz: the scene starts at the quality step that leaves room to spare, and a device far
 * from 30 frames a second goes to the static version without ever showing a slow one.
 */
export function ajustarPeloEnsaio(msPorQuadro: number): { readonly escala: number; readonly desistir: boolean } {
  if (!Number.isFinite(msPorQuadro) || msPorQuadro <= 0) return { escala: 0, desistir: false };
  if (msPorQuadro > 90) return { escala: 3, desistir: true };
  return { escala: msPorQuadro > 26 ? 3 : msPorQuadro > 18 ? 2 : msPorQuadro > 12 ? 1 : 0, desistir: false };
}

export const JANELA_MS = 2000;
export const LIMITE_MEDIANA_MS = 25;
export const JANELAS_RUINS_PARA_CAIR = 2;

export interface MonitorQuadros {
  /** Feed one frame interval. `visivel` false discards the current window. Returns true when the scene must drop to C. */
  registrar(intervaloMs: number, visivel: boolean): boolean;
  readonly janelasRuins: number;
  readonly ultimaMediana: number | null;
  /** The paced frame period (ms): the limit follows it (1000/30 in Low Power Mode → 50 ms). */
  definirPeriodo(ms: number): void;
}

export function mediana(valores: readonly number[]): number {
  if (valores.length === 0) return 0;
  const v = [...valores].sort((a, b) => a - b);
  const m = v.length >> 1;
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}

export function criarMonitorQuadros(periodoMs = 1000 / 60): MonitorQuadros {
  let limite = Math.max(LIMITE_MEDIANA_MS, periodoMs * 1.5);
  let janela: number[] = [];
  let soma = 0;
  let ruins = 0;
  let ultima: number | null = null;
  let caiu = false;
  return {
    get janelasRuins() { return ruins; },
    get ultimaMediana() { return ultima; },
    definirPeriodo(ms) { limite = Math.max(LIMITE_MEDIANA_MS, ms * 1.5); },
    registrar(intervaloMs, visivel) {
      if (caiu) return true;
      // A hidden tab or a huge gap (the tab was backgrounded) interrupts the window: start over.
      if (!visivel || intervaloMs > 500) { janela = []; soma = 0; return false; }
      janela.push(intervaloMs); soma += intervaloMs;
      if (soma < JANELA_MS) return false;
      ultima = mediana(janela);
      janela = []; soma = 0;
      ruins = ultima > limite ? ruins + 1 : 0;
      if (ruins >= JANELAS_RUINS_PARA_CAIR) caiu = true;
      return caiu;
    },
  };
}

/** Particle and post budget per level, so the scene code has one place to read them from. */
export const ORCAMENTO = {
  A: { pixelRatio: 2, poeira: 360, faiscas: 600, bloom: true, profundidade: true, nevoaCamadas: 3 },
  B: { pixelRatio: 1.5, poeira: 160, faiscas: 160, bloom: true, profundidade: false, nevoaCamadas: 2 },
  C: { pixelRatio: 1, poeira: 0, faiscas: 0, bloom: false, profundidade: false, nevoaCamadas: 0 },
} as const;
