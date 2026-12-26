/**
 * The grimoire's sound: a cue bus over Web Audio, synthesised in real time so every sound can be
 * scheduled on the same clock as the animation it belongs to (06-SOUND-DESIGN).
 *
 * Nothing starts on its own: `iniciar` must run inside a real gesture (the tap on the clasp), which
 * is both the browser's rule and the person's consent. Silence is always the default; the scene works
 * the same without any of this. Master: compressor as a limiter (peak ≤ −3 dBFS), a pad bus that can
 * duck, and an effects bus.
 *
 * Signature chord Dmaj9: Water A, Earth D, Fire F♯, Air E. The bed is a composed score (files under
 * /intro/som, loaded after the first gesture): a loop that each element's stem joins, and a resolution at the Seal.
 */

import { ARQUIVO_DE_VOZ, FALA, type ArquivoDeVoz, type FalaId } from '@/lib/intro/narracao';

export type CueGrimorio =
  | 'fecho.toque' | 'fecho.giro' | 'capa' | 'luz.sobe' | 'lenda.linha'
  | 'gota.convite' | 'agua.arrasto' | 'agua.solta' | 'terra.segura' | 'terra.firma' | 'ar.levanta' | 'fogo.risco' | 'fogo.assenta' | 'ar.assenta' | 'selo.completo' | 'final.botao' | 'historia.entrada';

export interface SomGrimorio {
  readonly iniciado: boolean;
  readonly mudo: boolean;
  /** Call inside a user gesture. Safe to call twice. */
  iniciar(op?: { semTrilha?: boolean }): Promise<void>;
  /** Bring the score in later, when the opening began with the narrator alone. */
  carregarTrilha(): void;
  /** Fire a cue now (+ the scheduling margin). `p` carries cue parameters (duration, pan, intensity). */
  cue(id: CueGrimorio, p?: { dur?: number; pan?: number; forca?: number }): void;
  /** Bring a voice file near (only after `iniciar`); resolves to whether it can be played. */
  prepararVoz(arquivo: ArquivoDeVoz): Promise<boolean>;
  /** Say a line from `de` seconds in; the score steps back while it lasts. False when its file is not here (yet). */
  falar(id: FalaId, de?: number): boolean;
  /** Where the narrator is, or null when silent. */
  posicaoDaFala(): { readonly id: FalaId; readonly t: number } | null;
  calar(): void;
  definirMudo(mudo: boolean): void;
  suspender(): Promise<void>;
  retomar(): Promise<void>;
  /** A gesture's continuous voice, driven every frame by the finger (0 = silent). Water: drag speed; Earth: hold progress; Air: lift. */
  continuo(nome: 'agua' | 'terra' | 'ar', valor: number): void;
  /** Fade everything out (≈300 ms) and close. */
  encerrar(fadeMs?: number): Promise<void>;
  /** For the offline render and the laboratory. */
  readonly contexto: BaseAudioContext | null;
}

const NOTA = { D2: 73.42, D3: 146.83, A3: 220, D4: 293.66, E4: 329.63, Fs4: 369.99, A4: 440, B4: 493.88, D5: 587.33, E5: 659.26, Fs5: 739.99, A5: 880, B5: 987.77, E6: 1318.51, A6: 1760 } as const;
const MARGEM = 0.03; // s: agenda com folga, para o som não chegar antes do quadro

type Ctx = BaseAudioContext;

interface Mixer {
  ctx: Ctx;
  mestre: GainNode;
  efeitos: GainNode;
  cama: GainNode;
  /** The whole score passes here, so it can step back under the narrator. */
  sobVoz: GainNode;
  /** The narrator, dry; the hall is added after it. */
  voz: GainNode;
  ruido: AudioBuffer;
  trilha: Trilha;
}

/* ------------------------------------------------------------------ trilha composta (arquivos) */

/**
 * The score: an original epic piece (intro-refs/audio/compor_epico.py), played note by note from recorded
 * orchestral samples of VSCO 2 Community Edition (CC0, Versilian Studios). A 32 s loop at 90 bpm in D
 * (D–Bm–G–A–B♭–C, back to D) with the horn theme already in the base; each element's stem joins in phase
 * (Water: violin spiccato and harp; Earth: cello ostinato, timpani, bass drum; Fire: trumpets and trombones on the
 * theme; Air: violin and flute descant, glockenspiel), and the Seal gets a timpani roll and a tutti with gong.
 * Each loop file holds one period with 1 s of margin on both sides, so `loopStart`/`loopEnd` loop inside
 * continuous audio (no click at the seam, AAC priming included).
 */
type Faixa = 'base' | 'agua' | 'terra' | 'fogo' | 'ar';
const ARQUIVO: Record<Faixa | 'selo', string> = {
  base: '/intro/som/trilha-base.m4a', agua: '/intro/som/haste-agua.m4a', terra: '/intro/som/haste-terra.m4a',
  fogo: '/intro/som/haste-fogo.m4a', ar: '/intro/som/haste-ar.m4a', selo: '/intro/som/selo-resolucao.m4a',
};
const LOOP = { inicio: 1, fim: 33, periodo: 32 } as const;
/** Louder than the first score at Fábio's request. Measured (ebur128, master 0.7, before the limiter): base alone ≈ −18.5 LUFS, base + four stems ≈ −15.3 LUFS. */
const GANHO: Record<Faixa, number> = { base: 1.6, agua: 0.6, terra: 0.6, fogo: 0.6, ar: 0.6 };
const SELO_GANHO = 0.85;

interface Geracao { g: GainNode; t0: number; fontes: Partial<Record<Faixa, AudioBufferSourceNode>>; ganhos: Partial<Record<Faixa, GainNode>> }
interface Trilha {
  buffers: Partial<Record<Faixa | 'selo', AudioBuffer>>;
  /** What the scene asked for so far, and from when (a stem asked before its file arrived starts when it does). */
  pedidas: Map<Faixa, number>;
  atual: Geracao | null;
  /** Synthesised stand-in bed, only while the base file has not arrived (slow network); fades out when it does. */
  reserva: GainNode | null;
}

function novaTrilha(): Trilha { return { buffers: {}, pedidas: new Map(), atual: null, reserva: null }; }

/** Fetch and decode the score (the base first: it is the one needed soonest); each file that arrives starts at once if the scene already asked for it. */
async function carregarTrilha(m: Mixer): Promise<void> {
  const carregar = async (nome: Faixa | 'selo') => {
    try {
      const r = await fetch(ARQUIVO[nome]);
      if (!r.ok) return;
      const dados = await r.arrayBuffer();
      m.trilha.buffers[nome] = await m.ctx.decodeAudioData(dados);
      sincronizar(m);
    } catch { /* sem o arquivo, a cena segue com a cama sintetizada de reserva */ }
  };
  await carregar('base');
  await Promise.all((['agua', 'terra', 'fogo', 'ar', 'selo'] as const).map(carregar));
}

/** Start every asked-for track whose buffer is ready, in phase with the base loop of the current generation. */
function sincronizar(m: Mixer) {
  const tr = m.trilha;
  const base = tr.buffers.base;
  if (!base || !tr.pedidas.has('base')) return;
  const agora = m.ctx.currentTime;
  if (!tr.atual) {
    const g = m.ctx.createGain(); g.gain.value = 1; g.connect(m.cama);
    tr.atual = { g, t0: Math.max(agora + 0.02, tr.pedidas.get('base') ?? agora), fontes: {}, ganhos: {} };
    if (tr.reserva) {
      const r = tr.reserva; tr.reserva = null;
      r.gain.cancelScheduledValues(agora); r.gain.setValueAtTime(r.gain.value, agora); r.gain.linearRampToValueAtTime(0, agora + 3);
    }
  }
  const ger = tr.atual;
  for (const [faixa, pedida] of tr.pedidas) {
    const buf = tr.buffers[faixa];
    if (!buf || ger.fontes[faixa]) continue;
    const t = Math.max(agora + 0.02, pedida, ger.t0);
    const s = m.ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.loopStart = LOOP.inicio; s.loopEnd = LOOP.fim;
    const g = m.ctx.createGain();
    const subida = faixa === 'base' ? 3.5 : 2.0;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(GANHO[faixa], t + subida);
    s.connect(g).connect(ger.g);
    s.start(t, LOOP.inicio + ((((t - ger.t0) % LOOP.periodo) + LOOP.periodo) % LOOP.periodo));
    ger.fontes[faixa] = s; ger.ganhos[faixa] = g;
  }
}

/** Bring an element's stem into the bed. Until the score arrives, `reservaNotas` (sine partials) hold its note in the stand-in bed. */
function pedirFaixa(m: Mixer, faixa: Faixa, t: number, reservaNotas: readonly (readonly [number, number])[] = []) {
  if (!m.trilha.pedidas.has(faixa)) m.trilha.pedidas.set(faixa, t);
  if (!m.trilha.buffers.base) {
    const r = reserva(m);
    for (const [fr, a] of reservaNotas) {
      const o = m.ctx.createOscillator(); o.frequency.value = fr;
      const g = m.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(a, t + 2);
      o.connect(g).connect(r); o.start(t);
    }
  }
  sincronizar(m);
}

/** The stand-in bed: D3 + A3 (+ D4), filtered detuned saws that breathe slowly (the old pad, ≈ −19 LUFS). */
function reserva(m: Mixer): GainNode {
  if (m.trilha.reserva) return m.trilha.reserva;
  const t = m.ctx.currentTime;
  const r = m.ctx.createGain(); r.gain.value = 1; r.connect(m.cama);
  const filtro = m.ctx.createBiquadFilter(); filtro.type = 'lowpass'; filtro.frequency.value = 700; filtro.Q.value = 0.4;
  const lfo = m.ctx.createOscillator(); lfo.frequency.value = 0.07; const lg = m.ctx.createGain(); lg.gain.value = 260; lfo.connect(lg).connect(filtro.frequency); lfo.start(t);
  filtro.connect(r);
  for (const [fr, a] of [[NOTA.D3, 0.11], [NOTA.A3, 0.088], [NOTA.D4, 0.04]] as const) {
    for (const det of [-6, 5]) {
      const o = m.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.detune.value = det;
      const g = m.ctx.createGain(); g.gain.value = a; o.connect(g).connect(filtro); o.start(t);
    }
  }
  m.trilha.reserva = r;
  return r;
}

/** At the Seal the loop fades under the resolution and comes back from its first bar (Dmaj9, the tonic) with every stem, as it ends. */
const RETORNO = 4.6;
function recomecarNoSelo(m: Mixer, t: number) {
  const tr = m.trilha;
  const velha = tr.atual;
  if (velha) {
    velha.g.gain.cancelScheduledValues(t); velha.g.gain.setValueAtTime(velha.g.gain.value, t); velha.g.gain.linearRampToValueAtTime(0.0001, t + 0.9);
    for (const s of Object.values(velha.fontes)) s?.stop(t + 1);
  }
  tr.atual = null;
  for (const k of tr.pedidas.keys()) tr.pedidas.set(k, t + RETORNO);
  sincronizar(m);
}

function criarRuido(ctx: Ctx): AudioBuffer {
  const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 2), ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
  return b;
}

const GANHO_VOZ = 1.55;
/** How far the score steps back while the narrator speaks (about -8 dB). */
const SOB_A_VOZ = 0.4;

/** A stone hall, made here instead of downloaded: noise that dies in 2.2 s and darkens as it goes. */
function impulsoDoSalao(ctx: Ctx): AudioBuffer {
  const n = Math.floor(ctx.sampleRate * 2.2), pre = Math.floor(ctx.sampleRate * 0.028);
  const b = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c += 1) {
    const d = b.getChannelData(c);
    let filtrado = 0;
    for (let i = pre; i < n; i += 1) {
      const k = (i - pre) / (n - pre);
      // o filtro fecha com o tempo: a cauda escurece como numa sala de pedra
      const a = 0.42 * (1 - k) ** 1.6 + 0.03;
      filtrado += a * ((Math.random() * 2 - 1) - filtrado);
      d[i] = filtrado * Math.exp(-5.2 * k) * (1 - k);
    }
  }
  return b;
}

export function montarMixer(ctx: Ctx, destino: AudioNode): Mixer {
  const limitador = ctx.createDynamicsCompressor();
  limitador.threshold.value = -6; limitador.knee.value = 0; limitador.ratio.value = 20; limitador.attack.value = 0.002; limitador.release.value = 0.12;
  const mestre = ctx.createGain(); mestre.gain.value = 0.7;
  const efeitos = ctx.createGain(); efeitos.gain.value = 1;
  const cama = ctx.createGain(); cama.gain.value = 0;
  // o DynamicsCompressor aplica ganho de compensação automático (≈ +3,6 dB com limiar −6 dB): este corte depois dele
  // mantém o pico de saída ≤ −3 dBFS (medido no render offline da cerimônia inteira)
  const corte = ctx.createGain(); corte.gain.value = 0.84;
  const sobVoz = ctx.createGain(); sobVoz.gain.value = 1;
  const voz = ctx.createGain(); voz.gain.value = GANHO_VOZ;
  // o salão: a voz entra seca e o eco nasce aqui (arquivo menor, e a cauda atravessa os cortes sem estalo)
  const salao = ctx.createConvolver(); salao.buffer = impulsoDoSalao(ctx);
  const eco = ctx.createGain(); eco.gain.value = 0.3;
  voz.connect(mestre); voz.connect(salao); salao.connect(eco); eco.connect(mestre);
  efeitos.connect(mestre); cama.connect(sobVoz); sobVoz.connect(mestre); mestre.connect(limitador); limitador.connect(corte); corte.connect(destino);
  return { ctx, mestre, efeitos, cama, sobVoz, voz, ruido: criarRuido(ctx), trilha: novaTrilha() };
}

/* ------------------------------------------------------------------ peças de síntese */

function envelope(g: AudioParam, t: number, ataque: number, pico: number, queda: number) {
  g.cancelScheduledValues(t);
  g.setValueAtTime(0.0001, t);
  g.exponentialRampToValueAtTime(Math.max(0.0002, pico), t + ataque);
  g.exponentialRampToValueAtTime(0.0001, t + ataque + queda);
}

function saida(m: Mixer, pan = 0, bus: AudioNode = m.efeitos): GainNode {
  const g = m.ctx.createGain();
  const p = m.ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan));
  g.connect(p).connect(bus);
  return g;
}

function ruidoFiltrado(m: Mixer, t: number, dur: number, tipo: BiquadFilterType, freq: number, q: number, destino: AudioNode) {
  const s = m.ctx.createBufferSource(); s.buffer = m.ruido; s.loop = true;
  const f = m.ctx.createBiquadFilter(); f.type = tipo; f.frequency.value = freq; f.Q.value = q;
  s.connect(f).connect(destino);
  s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.05);
  return f;
}

function parcial(m: Mixer, t: number, freq: number, pico: number, queda: number, destino: AudioNode, tipo: OscillatorType = 'sine') {
  const o = m.ctx.createOscillator(); o.type = tipo; o.frequency.value = freq;
  const g = m.ctx.createGain(); envelope(g.gain, t, 0.002, pico, queda);
  o.connect(g).connect(destino); o.start(t); o.stop(t + queda + 0.05);
  return o;
}

/** A soft bell (FM): carrier + modulator at a non-integer ratio, the glassy timbre of Water and Air. */
function sino(m: Mixer, t: number, freq: number, pico: number, queda: number, destino: AudioNode, razao = 2.756) {
  const c = m.ctx.createOscillator(); c.frequency.value = freq;
  const mod = m.ctx.createOscillator(); mod.frequency.value = freq * razao;
  const idx = m.ctx.createGain(); idx.gain.setValueAtTime(freq * 2.2, t); idx.gain.exponentialRampToValueAtTime(freq * 0.05, t + queda);
  mod.connect(idx).connect(c.frequency);
  const g = m.ctx.createGain(); envelope(g.gain, t, 0.004, pico, queda);
  c.connect(g).connect(destino); c.start(t); mod.start(t); c.stop(t + queda + 0.05); mod.stop(t + queda + 0.05);
}

/** A bubble: a short sine that rises (water's "blip"). */
function bolha(m: Mixer, t: number, pico: number, destino: AudioNode) {
  const f0 = 700 + Math.random() * 1200;
  const o = m.ctx.createOscillator(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 1.6, t + 0.03);
  const g = m.ctx.createGain(); envelope(g.gain, t, 0.002, pico, 0.035);
  o.connect(g).connect(destino); o.start(t); o.stop(t + 0.06);
}

/** Stones scraping: a short gritty burst in a mid band. */
function raspa(m: Mixer, t: number, pico: number, destino: AudioNode) {
  const g = m.ctx.createGain(); envelope(g.gain, t, 0.004, pico, 0.05 + Math.random() * 0.05); g.connect(destino);
  ruidoFiltrado(m, t, 0.12, 'bandpass', 700 + Math.random() * 900, 2.5, g);
}

/** A plucked harp-like string: triangle with a fast bright attack and a long decay. */
function harpa(m: Mixer, t: number, freq: number, pico: number, queda: number, destino: AudioNode) {
  const o = m.ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = freq;
  const f = m.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(freq * 8, t); f.frequency.exponentialRampToValueAtTime(freq * 2, t + queda * 0.5);
  const g = m.ctx.createGain(); envelope(g.gain, t, 0.003, pico, queda);
  o.connect(f).connect(g).connect(destino); o.start(t); o.stop(t + queda + 0.05);
}

/* ------------------------------------------------------------------ cues da abertura (etapa 1) */

const CUES: Partial<Record<CueGrimorio, (m: Mixer, t: number, p: { dur?: number; pan?: number; forca?: number }) => void>> = {
  /** Brass latch + low thunk: on contact. */
  'fecho.toque': (m, t, p) => {
    const out = saida(m, p.pan ?? 0.35);
    const clique = m.ctx.createGain(); envelope(clique.gain, t, 0.001, 0.55, 0.05); clique.connect(out);
    ruidoFiltrado(m, t, 0.07, 'bandpass', 3200, 6, clique);
    for (const [f, a, q] of [[1870, 0.12, 0.11], [2950, 0.08, 0.08], [4310, 0.05, 0.06]] as const) parcial(m, t, f, a, q, out);
    const baque = m.ctx.createOscillator(); baque.frequency.setValueAtTime(110, t); baque.frequency.exponentialRampToValueAtTime(58, t + 0.14);
    const gb = m.ctx.createGain(); envelope(gb.gain, t, 0.004, 0.5, 0.22); baque.connect(gb).connect(out); baque.start(t); baque.stop(t + 0.3);
    // harmônico do baque, para o alto-falante pequeno "ouvir" o grave
    parcial(m, t, 220, 0.08, 0.12, out);
  },
  /** The Seal turns 16°: three small ratchet ticks, rising. */
  'fecho.giro': (m, t, p) => {
    const out = saida(m, p.pan ?? 0.35);
    [0, 0.11, 0.21].forEach((dt, i) => {
      const g = m.ctx.createGain(); envelope(g.gain, t + dt, 0.001, 0.32 - i * 0.05, 0.035); g.connect(out);
      ruidoFiltrado(m, t + dt, 0.05, 'bandpass', 4200 + i * 300, 9, g);
      parcial(m, t + dt, 2100 + i * 140, 0.05, 0.04, out);
    });
  },
  /** The cover: leather creak and a heavy whoosh that follow the swing (p.dur = swing duration). */
  'capa': (m, t, p) => {
    const dur = p.dur ?? 1.6;
    const out = saida(m, -0.2);
    // medido no render offline: sem isto a capa ficava ~9 dB abaixo da cama (o cue sheet pede +6 dB)
    out.gain.value = 2.6;
    // rangido: dente-de-serra grave numa ressonância estreita, com tremor de atrito
    const serra = m.ctx.createOscillator(); serra.type = 'sawtooth'; serra.frequency.setValueAtTime(78, t); serra.frequency.linearRampToValueAtTime(96, t + dur * 0.6);
    const res = m.ctx.createBiquadFilter(); res.type = 'bandpass'; res.frequency.value = 880; res.Q.value = 14;
    const tremor = m.ctx.createOscillator(); tremor.frequency.value = 23; const prof = m.ctx.createGain(); prof.gain.value = 0.5;
    const gr = m.ctx.createGain(); gr.gain.setValueAtTime(0.0001, t); gr.gain.linearRampToValueAtTime(0.16, t + 0.12); gr.gain.linearRampToValueAtTime(0.05, t + dur * 0.5); gr.gain.linearRampToValueAtTime(0.0001, t + dur * 0.8);
    const am = m.ctx.createGain(); am.gain.value = 0.5; tremor.connect(prof).connect(am.gain);
    serra.connect(res).connect(am).connect(gr).connect(out);
    serra.start(t); tremor.start(t); serra.stop(t + dur); tremor.stop(t + dur);
    // sopro pesado: ruído com banda que sobe com a velocidade da capa (pico no meio do giro)
    const sopro = m.ctx.createGain(); sopro.gain.setValueAtTime(0.0001, t); sopro.gain.linearRampToValueAtTime(0.32, t + dur * 0.55); sopro.gain.exponentialRampToValueAtTime(0.0001, t + dur * 1.05);
    sopro.connect(out);
    const f = ruidoFiltrado(m, t, dur * 1.1, 'bandpass', 260, 1.2, sopro);
    f.frequency.setValueAtTime(260, t); f.frequency.exponentialRampToValueAtTime(1300, t + dur * 0.55); f.frequency.exponentialRampToValueAtTime(380, t + dur);
    // folhas: pequenos estalos de papel no fim
    for (let i = 0; i < 7; i += 1) {
      const tt = t + dur * (0.55 + i * 0.06) + Math.random() * 0.02;
      const g = m.ctx.createGain(); envelope(g.gain, tt, 0.001, 0.06 + Math.random() * 0.05, 0.03); g.connect(out);
      ruidoFiltrado(m, tt, 0.05, 'highpass', 3500, 0.7, g);
    }
    // assentamento: baque macio quando a capa pousa
    const pousa = t + dur;
    const o = m.ctx.createOscillator(); o.frequency.setValueAtTime(80, pousa); o.frequency.exponentialRampToValueAtTime(52, pousa + 0.12);
    const g = m.ctx.createGain(); envelope(g.gain, pousa, 0.006, 0.28, 0.2); o.connect(g).connect(out); o.start(pousa); o.stop(pousa + 0.3);
  },
  /** Light rises through the gutter: a shimmer and the pad base comes in (D and A). */
  'luz.sobe': (m, t) => {
    const out = saida(m, 0.0);
    [NOTA.D5, NOTA.A5, NOTA.E6].forEach((f, i) => sino(m, t + i * 0.18, f, 0.05, 2.4, out, 3.01));
    const ar = m.ctx.createGain(); ar.gain.setValueAtTime(0.0001, t); ar.gain.linearRampToValueAtTime(0.06, t + 1.2); ar.gain.linearRampToValueAtTime(0.0001, t + 3);
    ar.connect(out);
    const f = ruidoFiltrado(m, t, 3.2, 'bandpass', 1800, 3, ar);
    f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(5200, t + 2.6);
    // a trilha entra aqui (o laço de 32 s em Ré); se o arquivo ainda não chegou, a cama sintetizada segura o lugar
    if (!m.trilha.buffers.base) reserva(m);
    pedirFaixa(m, 'base', t);
    m.cama.gain.cancelScheduledValues(t); m.cama.gain.setValueAtTime(m.cama.gain.value, t); m.cama.gain.linearRampToValueAtTime(1.0, t + 3.5);
  },
  /** The drop invites: a small glass "plink" that falls a fifth, up and to the left (where the drop waits). */
  'gota.convite': (m, t) => {
    const out = saida(m, -0.3);
    const o = m.ctx.createOscillator(); o.frequency.setValueAtTime(NOTA.A6, t); o.frequency.exponentialRampToValueAtTime(NOTA.A5 * 1.5, t + 0.06);
    const g = m.ctx.createGain(); envelope(g.gain, t, 0.002, 0.11, 0.22); o.connect(g).connect(out); o.start(t); o.stop(t + 0.3);
    sino(m, t + 0.012, NOTA.A6, 0.035, 0.9, out, 3.01);
  },
  /** Offline twin of the live drag voice (for the recorded video): water running for `dur`, brighter with `forca`. */
  'agua.arrasto': (m, t, p) => {
    const dur = p.dur ?? 1.2, forca = p.forca ?? 0.6;
    const out = saida(m, -0.25);
    const g = m.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.2 * forca, t + 0.12);
    g.gain.setValueAtTime(0.2 * forca, t + dur - 0.15); g.gain.linearRampToValueAtTime(0.0001, t + dur); g.connect(out);
    const f = ruidoFiltrado(m, t, dur, 'bandpass', 600 + 1200 * forca, 1.4, g);
    f.frequency.setValueAtTime(500, t); f.frequency.linearRampToValueAtTime(600 + 1200 * forca, t + dur * 0.5);
    for (let k = t + 0.05; k < t + dur - 0.05; k += 0.07 + Math.random() * 0.06) bolha(m, k, 0.045 * forca, out);
  },
  /** Release at the end of the groove: splash, a harp run up to A, and the Water stem (A) joins the bed. */
  'agua.solta': (m, t) => {
    const out = saida(m, -0.3);
    const sp = m.ctx.createGain(); envelope(sp.gain, t, 0.003, 0.32, 0.38); sp.connect(out);
    const f = ruidoFiltrado(m, t, 0.45, 'bandpass', 2400, 0.9, sp);
    f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(420, t + 0.35);
    [NOTA.Fs4, NOTA.A4, NOTA.D5, NOTA.E5, NOTA.A5].forEach((fr, i) => harpa(m, t + 0.06 + i * 0.055, fr, i === 4 ? 0.12 : 0.08, i === 4 ? 2.2 : 0.9, out));
    // haste da Água: os violinos em spiccato correndo e a harpa nas viradas entram na trilha, no compasso da base
    pedirFaixa(m, 'agua', t + 0.3, [[NOTA.A4, 0.03], [NOTA.A5, 0.012]]);
  },
  /** The hold completes: the stones drop with a thud, a low D with its harmonics, and the Earth stem (D) joins the bed. */
  'terra.firma': (m, t) => {
    const out = saida(m, 0.3);
    const o = m.ctx.createOscillator(); o.frequency.setValueAtTime(96, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.18);
    const g = m.ctx.createGain(); envelope(g.gain, t, 0.003, 0.7, 0.35); o.connect(g).connect(out); o.start(t); o.stop(t + 0.45);
    const n = m.ctx.createGain(); envelope(n.gain, t, 0.002, 0.35, 0.22); n.connect(out);
    ruidoFiltrado(m, t, 0.3, 'lowpass', 900, 0.7, n);
    for (let k = 0; k < 4; k += 1) raspa(m, t + 0.05 + k * 0.06 + Math.random() * 0.03, 0.06, out);
    // o Ré: fundamental grave e os harmônicos D4/A4 que o alto-falante pequeno consegue tocar
    for (const [fr, a, q] of [[NOTA.D3, 0.14, 2.4], [NOTA.D4, 0.07, 2.0], [NOTA.A4, 0.035, 1.6]] as const) parcial(m, t + 0.04, fr, a, q, out, 'triangle');
    // haste da Terra: o ostinato dos celos, o tímpano e o bumbo
    pedirFaixa(m, 'terra', t + 0.3, [[NOTA.D2, 0.05], [NOTA.D3, 0.025]]);
  },
  /** A strike on the line: flint scrape, spark clicks at the finger (pan = finger x), and, if it lit (forca ≥ 0.8), the whump of ignition. */
  'fogo.risco': (m, t, p) => {
    const forca = p.forca ?? 1;
    const out = saida(m, p.pan ?? 0.35);
    const ra = m.ctx.createGain(); envelope(ra.gain, t, 0.002, 0.22 * (0.5 + forca * 0.5), 0.09); ra.connect(out);
    const f = ruidoFiltrado(m, t, 0.12, 'highpass', 2500, 0.8, ra);
    f.frequency.setValueAtTime(1800, t); f.frequency.exponentialRampToValueAtTime(6000, t + 0.08);
    const cliques = 3 + Math.round(forca * 5);
    for (let k = 0; k < cliques; k += 1) {
      const tt = t + 0.01 + Math.random() * 0.12;
      const g = m.ctx.createGain(); envelope(g.gain, tt, 0.0008, 0.12 + Math.random() * 0.1, 0.012); g.connect(out);
      ruidoFiltrado(m, tt, 0.02, 'bandpass', 5000 + Math.random() * 3000, 4, g);
    }
    if (forca < 0.8) return;
    // whump: ar puxado para dentro da chama
    const w = m.ctx.createGain(); w.gain.setValueAtTime(0.0001, t + 0.1); w.gain.linearRampToValueAtTime(0.42, t + 0.2); w.gain.exponentialRampToValueAtTime(0.0001, t + 0.75); w.connect(out);
    const fw = ruidoFiltrado(m, t + 0.1, 0.7, 'lowpass', 300, 0.9, w);
    fw.frequency.setValueAtTime(180, t + 0.1); fw.frequency.exponentialRampToValueAtTime(900, t + 0.25); fw.frequency.exponentialRampToValueAtTime(260, t + 0.7);
    const o = m.ctx.createOscillator(); o.frequency.setValueAtTime(62, t + 0.1); o.frequency.exponentialRampToValueAtTime(88, t + 0.3);
    const go = m.ctx.createGain(); envelope(go.gain, t + 0.1, 0.06, 0.3, 0.4); o.connect(go).connect(out); o.start(t + 0.1); o.stop(t + 0.6);
  },
  /** The flame burns down to embers: crackles that thin out, a pizzicato F♯, and the Fire stem (F♯) joins the bed. */
  'fogo.assenta': (m, t) => {
    const out = saida(m, 0.35);
    for (let k = 0; k < 14; k += 1) {
      const tt = t + Math.pow(Math.random(), 1.8) * 1.6;
      const g = m.ctx.createGain(); envelope(g.gain, tt, 0.0008, 0.05 + Math.random() * 0.07, 0.015); g.connect(out);
      ruidoFiltrado(m, tt, 0.03, 'bandpass', 2500 + Math.random() * 3500, 3, g);
    }
    const crepita = m.ctx.createGain(); crepita.gain.setValueAtTime(0.06, t); crepita.gain.exponentialRampToValueAtTime(0.0001, t + 1.8); crepita.connect(out);
    ruidoFiltrado(m, t, 1.8, 'bandpass', 900, 0.7, crepita);
    harpa(m, t + 0.05, NOTA.Fs4, 0.13, 0.5, out);
    harpa(m, t + 0.05, NOTA.Fs5, 0.05, 0.35, out);
    // haste do Fogo: trompetes e trombones dobram o tema das trompas
    pedirFaixa(m, 'fogo', t + 0.3, [[NOTA.Fs4, 0.022], [NOTA.Fs5, 0.008]]);
  },
  /** The wind finishes Air: wind chimes in E, a soft "ah" (formants on a detuned E), and the Air stem (E) joins the bed. */
  'ar.assenta': (m, t) => {
    const out = saida(m, -0.35);
    const sopro = m.ctx.createGain(); sopro.gain.setValueAtTime(0.0001, t); sopro.gain.linearRampToValueAtTime(0.12, t + 0.25); sopro.gain.exponentialRampToValueAtTime(0.0001, t + 1.4); sopro.connect(out);
    const fs = ruidoFiltrado(m, t, 1.5, 'bandpass', 1200, 0.8, sopro);
    fs.frequency.setValueAtTime(2600, t); fs.frequency.exponentialRampToValueAtTime(700, t + 1.3);
    [NOTA.E6, NOTA.B5, NOTA.E5, NOTA.B5, NOTA.E6].forEach((fr, i) => sino(m, t + 0.12 + i * 0.11 + Math.random() * 0.05, fr, 0.04 - i * 0.004, 2.2, out, 3.47));
    // "ah": duas serras levemente desafinadas em Mi, por dois formantes (≈ 700 e 1150 Hz)
    const voz = m.ctx.createGain(); voz.gain.setValueAtTime(0.0001, t + 0.15); voz.gain.linearRampToValueAtTime(0.05, t + 0.7); voz.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
    for (const [fq, q] of [[700, 6], [1150, 8]] as const) { const f = m.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fq; f.Q.value = q; voz.connect(f).connect(out); }
    for (const det of [-7, 6]) { const o = m.ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = NOTA.E4; o.detune.value = det; o.connect(voz); o.start(t + 0.15); o.stop(t + 2.7); }
    // haste do Ar: o descante dos violinos e da flauta, e o glockenspiel
    pedirFaixa(m, 'ar', t + 0.4, [[NOTA.E4, 0.02], [NOTA.E5, 0.01]]);
  },
  /** The Seal completes: Dmaj9 resolves (bells and a harp strum), a sub-drop, a gold shimmer, the bed ducks 3 dB and
   *  comes back, and the four cavities chime in the ceremony's order at the times the scene lights them (1.4 s + 0.22 s). */
  'selo.completo': (m, t) => {
    const out = saida(m, 0);
    const resolucao = m.trilha.buffers.selo;
    if (resolucao && m.trilha.atual) {
      // a resolução composta: rufo de tímpano e harpa, golpe em tutti de Ré maior com gongo, prato e bumbo;
      // o laço some por baixo e volta do primeiro compasso quando ela termina
      const s = m.ctx.createBufferSource(); s.buffer = resolucao;
      const g = m.ctx.createGain(); g.gain.value = SELO_GANHO; s.connect(g).connect(out); s.start(t);
      recomecarNoSelo(m, t);
    } else {
      m.cama.gain.cancelScheduledValues(t); m.cama.gain.setValueAtTime(m.cama.gain.value, t);
      m.cama.gain.linearRampToValueAtTime(0.7, t + 0.2); m.cama.gain.linearRampToValueAtTime(1.0, t + 2.6);
      [NOTA.D3, NOTA.A3, NOTA.Fs4, NOTA.A4, NOTA.E5].forEach((fr, i) => harpa(m, t + i * 0.07, fr, 0.11 - i * 0.012, 2.8, out));
      [NOTA.D5, NOTA.Fs5, NOTA.A5, NOTA.E6].forEach((fr, i) => sino(m, t + 0.35 + i * 0.09, fr, 0.04, 2.6, out, 3.01));
      const sub = m.ctx.createOscillator(); sub.frequency.setValueAtTime(58, t); sub.frequency.exponentialRampToValueAtTime(34, t + 0.9);
      const gs = m.ctx.createGain(); envelope(gs.gain, t, 0.02, 0.45, 1.0); sub.connect(gs).connect(out); sub.start(t); sub.stop(t + 1.1);
    }
    const br = m.ctx.createGain(); br.gain.setValueAtTime(0.0001, t + 0.2); br.gain.linearRampToValueAtTime(0.05, t + 0.7); br.gain.exponentialRampToValueAtTime(0.0001, t + 2.2); br.connect(out);
    ruidoFiltrado(m, t + 0.2, 2.1, 'highpass', 6500, 0.7, br);
    // as cavidades do fecho: Lá, Ré, Fá♯, Mi (Água, Terra, Fogo, Ar), à direita, onde o fecho está
    const cav = saida(m, 0.45);
    [NOTA.A5, NOTA.D5, NOTA.Fs5, NOTA.E6].forEach((fr, i) => sino(m, t + 1.4 + i * 0.22, fr, 0.05, 1.8, cav, 2.0));
  },
  /** "Entrar na história" (p.dur = time to the light's peak): a whoosh that rises with the dive, a soft D major
   *  swell that resolves into a shimmer at the peak and fades to silence, and the score ducks under it. */
  'historia.entrada': (m, t, p) => {
    const dur = p.dur ?? 2.05;
    const out = saida(m, 0);
    // ducking: a música abaixa enquanto a câmera mergulha (o encerrar depois a leva ao silêncio)
    m.cama.gain.cancelScheduledValues(t); m.cama.gain.setValueAtTime(m.cama.gain.value, t);
    m.cama.gain.linearRampToValueAtTime(0.22, t + dur * 0.8);
    // whoosh: ruído numa banda que sobe com a velocidade, cresce até o pico e some depressa
    const w = m.ctx.createGain(); w.gain.setValueAtTime(0.0001, t); w.gain.exponentialRampToValueAtTime(0.05, t + dur * 0.4);
    w.gain.exponentialRampToValueAtTime(0.34, t + dur * 0.97); w.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.55); w.connect(out);
    const f = ruidoFiltrado(m, t, dur + 0.6, 'bandpass', 280, 0.9, w);
    f.frequency.setValueAtTime(280, t); f.frequency.exponentialRampToValueAtTime(3600, t + dur);
    // swell em Ré maior, macio, que resolve no pico
    const sw = m.ctx.createGain(); sw.gain.setValueAtTime(0.0001, t + 0.2); sw.gain.exponentialRampToValueAtTime(0.06, t + dur);
    sw.gain.exponentialRampToValueAtTime(0.0001, t + dur + 2.6); sw.connect(out);
    for (const [fr, tipo] of [[NOTA.D4, 'triangle'], [NOTA.A4, 'sine'], [NOTA.D5, 'sine'], [NOTA.Fs5, 'sine']] as const) {
      const o = m.ctx.createOscillator(); o.type = tipo; o.frequency.value = fr;
      o.connect(sw); o.start(t + 0.2); o.stop(t + dur + 2.7);
    }
    // no pico, o brilho: sinos que se abrem e assentam no silêncio
    [NOTA.D5, NOTA.A5, NOTA.Fs5 * 2, NOTA.A6].forEach((fr, i) => sino(m, t + dur - 0.05 + i * 0.07, fr, 0.04, 2.4, out, 3.01));
  },
  /** Começar: a soft warm click with a quiet D. */
  'final.botao': (m, t) => {
    const out = saida(m, 0);
    const g = m.ctx.createGain(); envelope(g.gain, t, 0.002, 0.12, 0.06); g.connect(out);
    ruidoFiltrado(m, t, 0.08, 'bandpass', 1800, 2, g);
    sino(m, t + 0.01, NOTA.D5, 0.035, 0.9, out, 2.0);
  },
  /** Offline twin of the Earth hold (for the recorded video): sub and rumble growing for `dur`, stones scraping. */
  'terra.segura': (m, t, p) => {
    const dur = p.dur ?? 1.4;
    const out = saida(m, 0.3);
    const g = m.ctx.createGain(); g.gain.setValueAtTime(0.06, t); g.gain.linearRampToValueAtTime(0.28, t + dur); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.1); g.connect(out);
    const f = ruidoFiltrado(m, t, dur + 0.1, 'lowpass', 120, 0.8, g);
    f.frequency.setValueAtTime(120, t); f.frequency.linearRampToValueAtTime(340, t + dur);
    for (const [fr, a] of [[NOTA.D2 * 0.625, 0.9], [NOTA.D2 * 1.25, 0.25]] as const) {
      const o = m.ctx.createOscillator(); o.frequency.value = fr; const go = m.ctx.createGain(); go.gain.value = a;
      o.connect(go).connect(g); o.start(t); o.stop(t + dur + 0.12);
    }
    for (let k = t + 0.1; k < t + dur; k += 0.06) if (Math.random() < (k - t) / dur * 0.8) raspa(m, k, 0.05 * (k - t) / dur, out);
  },
  /** Offline twin of the Air lift: breath opening with the lift over `dur` (`forca` = how high it got). */
  'ar.levanta': (m, t, p) => {
    const dur = p.dur ?? 0.6, forca = p.forca ?? 0.7;
    const out = saida(m, -0.35);
    const g = m.ctx.createGain(); g.gain.setValueAtTime(0.03, t); g.gain.linearRampToValueAtTime(0.03 + 0.16 * forca, t + dur); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.25); g.connect(out);
    const f = ruidoFiltrado(m, t, dur + 0.3, 'bandpass', 300, 0.7, g);
    f.frequency.setValueAtTime(300, t); f.frequency.linearRampToValueAtTime(300 + 2400 * forca, t + dur);
  },
  /** A line of the legend settles: very soft ink. */
  'lenda.linha': (m, t) => {
    const out = saida(m, (Math.random() - 0.5) * 0.3);
    const g = m.ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.035, t + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    g.connect(out);
    const f = ruidoFiltrado(m, t, 0.5, 'lowpass', 1300 + Math.random() * 500, 0.6, g);
    f.frequency.setValueAtTime(1800, t); f.frequency.exponentialRampToValueAtTime(500, t + 0.4);
  },
};

export function criarSomGrimorio(): SomGrimorio {
  let ctx: AudioContext | null = null;
  let mixer: Mixer | null = null;
  let mudo = false;
  let encerrado = false;
  let trilhaPedida = false;
  /* ---------- a narração ---------- */
  const falas: Partial<Record<ArquivoDeVoz, AudioBuffer>> = {};
  const pedidos: Partial<Record<ArquivoDeVoz, Promise<boolean>>> = {};
  let fala: { id: FalaId; de: number; t0: number; fonte: AudioBufferSourceNode; g: GainNode } | null = null;
  const recuarTrilha = (sim: boolean) => {
    if (ctx && mixer) mixer.sobVoz.gain.setTargetAtTime(sim ? SOB_A_VOZ : 1, ctx.currentTime, sim ? 0.18 : 0.7);
  };
  const calar = (fade: number) => {
    const f = fala; fala = null;
    if (!f || !ctx) return;
    const t = ctx.currentTime;
    f.g.gain.cancelScheduledValues(t); f.g.gain.setTargetAtTime(0, t, fade / 3);
    try { f.fonte.stop(t + fade * 2); } catch { /* já tinha terminado */ }
  };
  /** Live voices of the gestures. Water: noise in a band that follows the drag speed, plus bubbles.
   *  Earth: a sub and a low rumble that grow with the hold, plus stones scraping at a rate that grows too. */
  interface Voz { g: GainNode; f: BiquadFilterNode; fontes: AudioScheduledSourceNode[]; out: GainNode; grao: number; valor: number; silencio: number }
  const vozes: Partial<Record<'agua' | 'terra' | 'ar', Voz>> = {};
  const parar = (nome: 'agua' | 'terra' | 'ar') => {
    const v = vozes[nome];
    if (!v || !ctx) return;
    delete vozes[nome];
    window.clearInterval(v.grao); window.clearTimeout(v.silencio);
    const t = ctx.currentTime;
    v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, 0.06);
    for (const f of v.fontes) f.stop(t + 0.4);
  };
  const criarVoz = (nome: 'agua' | 'terra' | 'ar', c: AudioContext, m: Mixer): Voz => {
    const out = saida(m, nome === 'agua' ? -0.25 : nome === 'terra' ? 0.3 : -0.35);
    const g = c.createGain(); g.gain.value = 0; g.connect(out);
    const ruido = c.createBufferSource(); ruido.buffer = m.ruido; ruido.loop = true;
    const f = c.createBiquadFilter();
    const fontes: AudioScheduledSourceNode[] = [ruido];
    if (nome === 'agua') { f.type = 'bandpass'; f.Q.value = 1.4; f.frequency.value = 600; }
    else if (nome === 'ar') { f.type = 'bandpass'; f.Q.value = 0.7; f.frequency.value = 400; }
    else {
      f.type = 'lowpass'; f.Q.value = 0.8; f.frequency.value = 140;
      const sub = c.createOscillator(); sub.frequency.value = NOTA.D2 * 0.625; // ~46 Hz, abaixo do Ré
      const gs = c.createGain(); gs.gain.value = 0.9; sub.connect(gs).connect(g); sub.start(); fontes.push(sub);
      const harm = c.createOscillator(); harm.frequency.value = NOTA.D2 * 1.25; // harmônico para o alto-falante pequeno
      const gh = c.createGain(); gh.gain.value = 0.25; harm.connect(gh).connect(g); harm.start(); fontes.push(harm);
    }
    ruido.connect(f).connect(g); ruido.start();
    const voz: Voz = { g, f, fontes, out, grao: 0, valor: 0, silencio: 0 };
    voz.grao = window.setInterval(() => {
      if (!ctx || !mixer || voz.valor <= 0.05) return;
      if (nome === 'agua') { if (Math.random() < 0.35 + voz.valor * 0.5) bolha(mixer, ctx.currentTime + 0.01, 0.045 * voz.valor, voz.out); }
      else if (nome === 'terra' && Math.random() < voz.valor * 0.8) raspa(mixer, ctx.currentTime + 0.01, 0.05 * voz.valor, voz.out);
    }, 60);
    return voz;
  };
  return {
    get iniciado() { return ctx !== null; },
    get mudo() { return mudo; },
    get contexto() { return ctx; },
    carregarTrilha() { if (mixer && !encerrado && !trilhaPedida) { trilhaPedida = true; void carregarTrilha(mixer); } },
    async iniciar({ semTrilha = false } = {}) {
      if (ctx || encerrado) return;
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      ctx = new Ctor({ latencyHint: 'interactive' });
      mixer = montarMixer(ctx, ctx.destination);
      if (!semTrilha) { trilhaPedida = true; void carregarTrilha(mixer); }
      if (ctx.state === 'suspended') await ctx.resume().catch(() => undefined);
      mixer.mestre.gain.value = mudo ? 0 : 0.7;
    },
    cue(id, p = {}) {
      if (!ctx || !mixer || encerrado) return;
      const latencia = (ctx as AudioContext & { outputLatency?: number }).outputLatency ?? 0;
      const t = ctx.currentTime + MARGEM - Math.min(latencia, 0.02);
      CUES[id]?.(mixer, Math.max(ctx.currentTime, t), p);
    },
    continuo(nome, valor) {
      if (!ctx || !mixer || encerrado) return;
      const t = ctx.currentTime;
      let v = vozes[nome];
      if (valor <= 0.02) {
        if (v && v.valor > 0) { v.valor = 0; v.g.gain.setTargetAtTime(0, t, 0.08); v.silencio = window.setTimeout(() => parar(nome), 500); }
        return;
      }
      if (!v) { v = criarVoz(nome, ctx, mixer); vozes[nome] = v; }
      window.clearTimeout(v.silencio);
      v.valor = Math.min(1, valor);
      if (nome === 'agua') {
        v.g.gain.setTargetAtTime(0.2 * v.valor, t, 0.05);
        v.f.frequency.setTargetAtTime(500 + 1300 * v.valor, t, 0.08);
      } else if (nome === 'ar') {
        // o sopro abre com a ponta da página: mais alto e mais claro quanto mais ela sobe
        v.g.gain.setTargetAtTime(0.03 + 0.16 * v.valor, t, 0.06);
        v.f.frequency.setTargetAtTime(300 + 2400 * v.valor, t, 0.08);
      } else {
        v.g.gain.setTargetAtTime(0.06 + 0.22 * v.valor * v.valor, t, 0.08);
        v.f.frequency.setTargetAtTime(120 + 220 * v.valor, t, 0.1);
      }
    },
    prepararVoz(arquivo) {
      const c = ctx;
      if (!c || encerrado) return Promise.resolve(false);
      return pedidos[arquivo] ??= (async () => {
        try {
          const r = await fetch(ARQUIVO_DE_VOZ[arquivo]);
          if (!r.ok) throw new Error(String(r.status));
          falas[arquivo] = await c.decodeAudioData(await r.arrayBuffer());
          return true;
        } catch {
          // sem a voz, a legenda segue sozinha; um novo pedido tenta outra vez
          delete pedidos[arquivo];
          return false;
        }
      })();
    },
    falar(id, de = 0) {
      const f = FALA[id], buffer = falas[f.arquivo];
      if (!ctx || !mixer || encerrado || !buffer) return false;
      const resta = f.duracao - de;
      if (resta <= 0.05) return false;
      calar(0.12);
      const t = ctx.currentTime + MARGEM;
      const fonte = ctx.createBufferSource(); fonte.buffer = buffer;
      const g = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 0.03);
      fonte.connect(g).connect(mixer.voz);
      fonte.start(t, f.inicio + de, resta);
      const esta = { id, de, t0: t, fonte, g };
      fala = esta;
      recuarTrilha(true);
      fonte.onended = () => { if (fala === esta) fala = null; if (!fala) recuarTrilha(false); };
      return true;
    },
    posicaoDaFala() { return fala && ctx ? { id: fala.id, t: fala.de + Math.max(0, ctx.currentTime - fala.t0) } : null; },
    calar() { calar(0.25); recuarTrilha(false); },
    definirMudo(m) {
      mudo = m;
      if (!ctx || !mixer) return;
      const t = ctx.currentTime;
      mixer.mestre.gain.cancelScheduledValues(t); mixer.mestre.gain.setValueAtTime(mixer.mestre.gain.value, t);
      mixer.mestre.gain.linearRampToValueAtTime(m ? 0 : 0.7, t + 0.25);
    },
    async suspender() { if (ctx && ctx.state === 'running') await ctx.suspend().catch(() => undefined); },
    async retomar() { if (ctx && ctx.state === 'suspended') await ctx.resume().catch(() => undefined); },
    async encerrar(fadeMs = 300) {
      parar('agua'); parar('terra'); parar('ar');
      encerrado = true;
      if (!ctx || !mixer) return;
      const t = ctx.currentTime;
      mixer.mestre.gain.cancelScheduledValues(t); mixer.mestre.gain.setValueAtTime(mixer.mestre.gain.value, t);
      mixer.mestre.gain.linearRampToValueAtTime(0, t + fadeMs / 1000);
      const c = ctx; ctx = null; mixer = null;
      window.setTimeout(() => { void c.close().catch(() => undefined); }, fadeMs + 50);
    },
  };
}

/** Render a timeline of cues offline (the laboratory exports it to pair with a screen recording). */
/* ------------------------------------------------------------------ ensaio da trilha (laboratório) */

export type FaixaTrilha = Faixa;
export const COMPASSO_TRILHA = LOOP.periodo / 12;
export const ACORDES_TRILHA = ['D', 'D', 'Bm', 'Bm', 'G', 'G', 'A', 'A', 'B♭', 'B♭', 'C', 'C'] as const;

/** The score alone, for the laboratory: the base loop, each stem switched on and off in phase, and the Seal. */
export interface EnsaioTrilha {
  /** Call inside a user gesture; resolves when every file is decoded. */
  iniciar(): Promise<void>;
  tocar(): void;
  /** Bring a stem in (in phase) or take it out; returns whether it is now playing. */
  alternar(faixa: Exclude<FaixaTrilha, 'base'>): boolean;
  selo(): void;
  /** Seconds into the 32 s loop, or null before the loop starts (also during the Seal's pause). */
  posicao(): number | null;
  encerrar(): Promise<void>;
}

export function criarEnsaioTrilha(): EnsaioTrilha {
  let ctx: AudioContext | null = null;
  let m: Mixer | null = null;
  return {
    async iniciar() {
      if (ctx) return;
      const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) throw new Error('Web Audio indisponível');
      ctx = new Ctor({ latencyHint: 'interactive' });
      m = montarMixer(ctx, ctx.destination);
      m.cama.gain.value = 1;
      if (ctx.state === 'suspended') await ctx.resume().catch(() => undefined);
      await carregarTrilha(m);
      if (!m.trilha.buffers.base) throw new Error('trilha não carregou');
    },
    tocar() { if (m) pedirFaixa(m, 'base', m.ctx.currentTime + 0.05); },
    alternar(faixa) {
      if (!m) return false;
      const tr = m.trilha, t = m.ctx.currentTime;
      if (tr.pedidas.has(faixa)) {
        tr.pedidas.delete(faixa);
        const ger = tr.atual, s = ger?.fontes[faixa], g = ger?.ganhos[faixa];
        if (ger && s && g) {
          g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0.0001, t + 1.2);
          s.stop(t + 1.3); delete ger.fontes[faixa]; delete ger.ganhos[faixa];
        }
        return false;
      }
      pedirFaixa(m, faixa, t + 0.05);
      return true;
    },
    selo() {
      if (!m || !m.trilha.buffers.selo || !m.trilha.atual) return;
      const t = m.ctx.currentTime + 0.05;
      const s = m.ctx.createBufferSource(); s.buffer = m.trilha.buffers.selo;
      const g = m.ctx.createGain(); g.gain.value = SELO_GANHO; s.connect(g).connect(m.efeitos); s.start(t);
      recomecarNoSelo(m, t);
    },
    posicao() {
      const ger = m?.trilha.atual;
      if (!m || !ger) return null;
      const d = m.ctx.currentTime - ger.t0;
      return d < 0 ? null : d % LOOP.periodo;
    },
    async encerrar() {
      const c = ctx; ctx = null;
      if (!c || !m) return;
      const t = c.currentTime;
      m.mestre.gain.cancelScheduledValues(t); m.mestre.gain.setValueAtTime(m.mestre.gain.value, t); m.mestre.gain.linearRampToValueAtTime(0, t + 0.3);
      m = null;
      await new Promise((r) => window.setTimeout(r, 350));
      await c.close().catch(() => undefined);
    },
  };
}

export async function renderizarOffline(linha: readonly { t: number; id: CueGrimorio; p?: { dur?: number; pan?: number; forca?: number } }[], duracao: number): Promise<AudioBuffer> {
  const taxa = 48000;
  const off = new OfflineAudioContext(2, Math.ceil(duracao * taxa), taxa);
  const m = montarMixer(off, off.destination);
  await carregarTrilha(m);
  for (const c of linha) CUES[c.id]?.(m, c.t, c.p ?? {});
  return off.startRendering();
}
