/** Os instrumentos do vale do eco, feitos na hora, sem gravação: sino, tambor, tigela, chocalho, shofar e corda, e a nota da placa de areia. Um som cala o outro. Começa só depois de um toque, porque o iPhone não deixa de outro jeito. */
import type { InstrumentoId } from '@/lib/altar/guias/som';

type Aberto = { ctx: AudioContext; saida: GainNode; ruido: AudioBuffer };
/** Quanto cada um dura, em segundos: a tela acende por esta conta. */
export const DURACAO: Readonly<Record<InstrumentoId, number>> = { 'sino-da-torre': 5, tambor: 5, tigela: 8.5, chocalho: 4, shofar: 4.8, corda: 5 };

/** Uma nota que nasce depressa e some devagar. */
function nota({ ctx, saida }: Aberto, hz: number, quando: number, dura: number, volume: number, nasce = .008) {
  const fonte = ctx.createOscillator(), nivel = ctx.createGain(); fonte.frequency.value = hz;
  nivel.gain.setValueAtTime(0, quando); nivel.gain.linearRampToValueAtTime(volume, quando + nasce); nivel.gain.exponentialRampToValueAtTime(.0002, quando + dura);
  fonte.connect(nivel).connect(saida); fonte.start(quando); fonte.stop(quando + dura + .05);
}
function sopro({ ctx, saida, ruido }: Aberto, quando: number, dura: number, volume: number, hz: number, tipo: BiquadFilterType = 'bandpass') {
  const fonte = ctx.createBufferSource(), filtro = ctx.createBiquadFilter(), nivel = ctx.createGain(); fonte.buffer = ruido; filtro.type = tipo; filtro.frequency.value = hz; filtro.Q.value = .9;
  nivel.gain.setValueAtTime(0, quando); nivel.gain.linearRampToValueAtTime(volume, quando + .012); nivel.gain.exponentialRampToValueAtTime(.0004, quando + dura);
  fonte.connect(filtro).connect(nivel).connect(saida); fonte.start(quando, Math.random() * .4); fonte.stop(quando + dura + .05);
}
/** Corda beliscada: um ruído curto que dá voltas e vai amaciando. */
function corda({ ctx, saida }: Aberto, hz: number, quando: number, dura: number) {
  const volta = Math.round(ctx.sampleRate / hz), som = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dura), ctx.sampleRate), d = som.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = i < volta ? Math.random() * 2 - 1 : (d[i - volta] + d[Math.max(0, i - volta - 1)]) * .4985;
  const fonte = ctx.createBufferSource(), macio = ctx.createBiquadFilter(), nivel = ctx.createGain(); fonte.buffer = som; macio.type = 'lowpass'; macio.frequency.value = 3200;
  nivel.gain.setValueAtTime(.5, quando); nivel.gain.setTargetAtTime(0, quando + dura - .4, .12); fonte.connect(macio).connect(nivel).connect(saida); fonte.start(quando);
}

const TOQUES: Readonly<Record<InstrumentoId, (a: Aberto, t: number) => void>> = {
  // A terça menor é o que dá ao sino a cor triste.
  'sino-da-torre': (a, t) => { for (const [vezes, volume, dura] of [[.5, .16, 7], [1, .2, 5.4], [1.19, .13, 4.2], [1.5, .07, 3], [2, .11, 2.6], [2.52, .05, 1.6], [3.01, .04, 1.1], [4.1, .03, .7]]) nota(a, 233 * vezes, t, dura, volume); sopro(a, t, .06, .1, 3000); },
  tambor: (a, t) => { for (const [quando, forca] of [[0, 1], [.95, .55], [1.45, .8], [2.4, 1], [3.35, .55], [3.85, .8]]) { const fonte = a.ctx.createOscillator(), nivel = a.ctx.createGain(), em = t + quando; fonte.frequency.setValueAtTime(150, em); fonte.frequency.exponentialRampToValueAtTime(64, em + .14); nivel.gain.setValueAtTime(0, em); nivel.gain.linearRampToValueAtTime(.62 * forca, em + .006); nivel.gain.exponentialRampToValueAtTime(.0006, em + .75); fonte.connect(nivel).connect(a.saida); fonte.start(em); fonte.stop(em + .8); nota(a, 196, em, .2, .1 * forca); sopro(a, em, .05, .3 * forca, 900); } },
  // Duas notas quase iguais juntas: é daí que vem o vaivém da tigela.
  tigela: (a, t) => { for (const [hz, volume, dura] of [[196, .16, 11], [197.1, .14, 11], [541, .08, 8], [543.4, .07, 8], [1030, .03, 4.5]]) nota(a, hz, t, dura, volume, .09); },
  chocalho: (a, t) => { for (let i = 0; i < 13; i++) sopro(a, t + i * .28 + (i % 2) * .03, i % 4 ? .09 : .17, i % 4 ? .26 : .46, 5200, 'highpass'); },
  shofar: (a, t) => {
    const { ctx, saida } = a, sopra = (em: number, dura: number, de: number, para: number) => { const fonte = ctx.createOscillator(), boca = ctx.createBiquadFilter(), nivel = ctx.createGain(), treme = ctx.createOscillator(), quanto = ctx.createGain(); fonte.type = 'sawtooth'; fonte.frequency.setValueAtTime(de, em); if (para !== de) fonte.frequency.exponentialRampToValueAtTime(para, em + dura * .3); treme.frequency.value = 5.5; quanto.gain.value = 3; treme.connect(quanto).connect(fonte.frequency); boca.type = 'bandpass'; boca.frequency.value = 880; boca.Q.value = 1.3; nivel.gain.setValueAtTime(0, em); nivel.gain.linearRampToValueAtTime(.42, em + .12); nivel.gain.setTargetAtTime(0, em + dura - .15, .07); fonte.connect(boca).connect(nivel).connect(saida); for (const som of [fonte, treme]) { som.start(em); som.stop(em + dura + .5); } };
    sopra(t, 1.3, 262, 392); sopra(t + 1.7, 2.6, 294, 440);
  },
  corda: (a, t) => { corda(a, 146.8, t, 2.6); corda(a, 293.7, t + 1.9, 3); },
};

export function criarInstrumentos() {
  let ctx: AudioContext | null = null, teto: AudioNode | null = null, ruido: AudioBuffer | null = null, saida: GainNode | null = null;
  const calar = () => { if (!ctx || !saida) return; const velha = saida; saida = null; velha.gain.setTargetAtTime(0, ctx.currentTime, .06); window.setTimeout(() => velha.disconnect(), 500); };
  /** Cala o que tocava e abre uma saída nova. */
  const abrir = (): Aberto | null => {
    const Classe = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!ctx && Classe) { ctx = new Classe(); const limite = ctx.createDynamicsCompressor(); limite.threshold.value = -14; limite.ratio.value = 5; limite.connect(ctx.destination); teto = limite; ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    if (!ctx || !teto || !ruido) return null;
    if (ctx.state === 'suspended') void ctx.resume();
    calar(); saida = ctx.createGain(); saida.gain.value = .8; saida.connect(teto); return { ctx, saida, ruido };
  };
  const esconder = () => { if (document.hidden) { calar(); void ctx?.suspend(); } };
  document.addEventListener('visibilitychange', esconder);
  return {
    tocar(id: InstrumentoId) { const aberto = abrir(); if (aberto) TOQUES[id](aberto, aberto.ctx.currentTime + .03); },
    /** A nota da placa, macia: sobe, fica e desce. */
    soar(hz: number, segundos: number) { const aberto = abrir(); if (!aberto) return; const { ctx, saida } = aberto, t = ctx.currentTime + .03; for (const [vezes, volume] of [[1, .15], [2, .025]]) { const fonte = ctx.createOscillator(), nivel = ctx.createGain(); fonte.frequency.value = hz * vezes; nivel.gain.setValueAtTime(0, t); nivel.gain.linearRampToValueAtTime(volume, t + .25); nivel.gain.setTargetAtTime(0, t + segundos - .5, .16); fonte.connect(nivel).connect(saida); fonte.start(t); fonte.stop(t + segundos + .6); } },
    calar, desmontar() { document.removeEventListener('visibilitychange', esconder); void ctx?.close(); ctx = null; saida = null; },
  };
}
export type Instrumentos = ReturnType<typeof criarInstrumentos>;
