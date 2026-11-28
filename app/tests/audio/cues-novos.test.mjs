import test from 'node:test';
import assert from 'node:assert/strict';
import { loadComponent } from '../elemental/load-component.mjs';

const cues = loadComponent('src/lib/audio/cues.ts');
const prefs = loadComponent('src/lib/audio/preferencias.ts');
const render = loadComponent('src/lib/audio/render.ts');
const engineMod = loadComponent('src/lib/audio/engine.ts');
const api = loadComponent('src/lib/audio/index.ts');
const ELS = ['fogo', 'agua', 'ar', 'terra'];
const TONICA_OITAVA = { terra: 587.33, fogo: 739.99, agua: 880, ar: 987.77 }; // D5, F#5, A5, B5

function memoria() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}

function contextoFalso(registro) {
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
  const no = (extra = {}) => ({ connect() {}, disconnect() {}, ...extra });
  return {
    state: 'running', currentTime: 1, sampleRate: 8000, destination: no(),
    resume() { return Promise.resolve(); },
    createGain() { return no({ gain: param() }); },
    createDynamicsCompressor() { return no({ threshold: param(), knee: param(), ratio: param(), attack: param(), release: param() }); },
    createBuffer(_c, n) { const d = new Float32Array(n); return { length: n, getChannelData: () => d }; },
    createConvolver() { return no({ normalize: true, buffer: null }); },
    createBufferSource() { const o = no({ buffer: null, start() { registro.push(o); }, stop() {} }); return o; },
  };
}

async function comMotor(ligado, fn) {
  const antes = globalThis.localStorage;
  globalThis.localStorage = memoria();
  const fontes = [];
  let t = 1000;
  const m = engineMod.criarMotor({ criarContexto: () => contextoFalso(fontes), agora: () => t });
  try {
    prefs.salvarPreferencias({ ligado });
    await m.ativarSom();
    await fn({ m, fontes, avancar: (ms) => { t += ms; } });
  } finally {
    globalThis.localStorage = antes;
    if (antes === undefined) delete globalThis.localStorage;
  }
}

test('ponto: one 0.04 s crystal tick on the tonic one octave up, one pentatonic degree higher per step', () => {
  for (const e of ELS) {
    const base = cues.ponto(e, 0);
    assert.equal(base.sinal, 'ponto');
    assert.equal(base.vozes.length, 1);
    assert.ok(Math.abs(base.vozes[0].freq - TONICA_OITAVA[e]) < 0.5, `${e} ${base.vozes[0].freq}`);
    assert.ok(base.duracao <= 0.05 && base.pico <= 0.12 + 1e-9);
    let anterior = 0;
    for (let passo = 0; passo < 8; passo += 1) {
      const f = cues.ponto(e, passo).vozes[0].freq;
      assert.ok(f > anterior, `${e} step ${passo} rises`);
      anterior = f;
    }
    assert.deepEqual(cues.ponto(e, 99), cues.ponto(e, 7), 'step is capped at the 8th tick');
  }
  assert.deepEqual(cues.ponto('fogo', 3), cues.ponto('fogo', 3));
});

test('ponto: at most 8 ticks in a count; above that only the first and the last', () => {
  assert.equal(cues.MAX_TIQUES_PONTO, 8);
  assert.equal(cues.INTERVALO_PONTO_MS, 90);
  assert.deepEqual(cues.passosDePonto(0), []);
  assert.deepEqual(cues.passosDePonto(3), [0, 1, 2]);
  assert.deepEqual(cues.passosDePonto(8), [0, 1, 2, 3, 4, 5, 6, 7]);
  assert.deepEqual(cues.passosDePonto(9), [0, 8]);
  assert.deepEqual(cues.passosDePonto(120), [0, 119]);
  assert.deepEqual(cues.passosDePonto(NaN), []);
});

test('abertura: breath 300-1800 Hz in 0.36 s, then the tonic bell at 0.24 s, about 1.1 s, peak 0.4', () => {
  for (const e of ELS) {
    const p = cues.abertura(e);
    assert.equal(p.sinal, 'abertura');
    assert.equal(p.pico, 0.4);
    assert.equal(p.reverb, 0.3);
    assert.ok(p.duracao >= 1.0 && p.duracao <= 1.2, String(p.duracao));
    const sopro = p.vozes.find((v) => v.timbre === 'sopro');
    const sino = p.vozes.find((v) => v.timbre === 'sino');
    assert.equal(sopro.freq, 300);
    assert.equal(sopro.freq2, 1800);
    assert.equal(sopro.dur, 0.36);
    assert.equal(sino.atraso, 0.24);
    assert.equal(sino.dur, 0.9);
    assert.ok(Math.abs(sino.freq - TONICA_OITAVA[e]) < 0.5);
  }
  assert.equal(new Set(ELS.map((e) => JSON.stringify(cues.abertura(e).vozes))).size, 4);
});

test('selo: harp D4 then A4 110 ms apart, then a bell on D5, neutral, about 1.1 s, peak 0.4', () => {
  const p = cues.selo();
  assert.equal(p.sinal, 'selo');
  assert.equal(p.pico, 0.4);
  assert.ok(p.duracao >= 1.0 && p.duracao <= 1.2, String(p.duracao));
  const [h1, h2] = p.vozes.filter((v) => v.timbre === 'harpa');
  const sino = p.vozes.find((v) => v.timbre === 'sino');
  assert.ok(Math.abs(h1.freq - 293.66) < 0.1 && Math.abs(h2.freq - 440) < 0.1);
  assert.ok(Math.abs(h2.atraso - h1.atraso - 0.11) < 1e-6);
  assert.ok(Math.abs(sino.freq - 587.33) < 0.2 && sino.atraso > h2.atraso);
});

test('new scores are finite, normalized to their peak and render without silence', () => {
  const novas = [...ELS.flatMap((e) => [cues.ponto(e, 0), cues.ponto(e, 7), cues.abertura(e), cues.abertura(e, true)]), cues.selo()];
  for (const p of novas) {
    assert.ok(p.vozes.length > 0 && Number.isFinite(p.duracao));
    const r = render.renderizarPartitura(24000, p);
    let pico = 0;
    for (const x of r.esquerdo) { assert.ok(Number.isFinite(x)); pico = Math.max(pico, Math.abs(x)); }
    for (const x of r.direito) pico = Math.max(pico, Math.abs(x));
    assert.ok(pico > 0.05 && Math.abs(pico - p.pico) < 1e-3, `${p.chave} ${pico}`);
  }
});

test('reduced motion: nivel, conquista and abertura keep only the first layer, up to 0.5 s', () => {
  const longos = [
    ...ELS.flatMap((e) => [2, 3, 5].map((n) => [cues.nivel(e, n), cues.nivel(e, n, true)])),
    ...ELS.map((e) => [cues.abertura(e), cues.abertura(e, true)]),
    [cues.conquista(), cues.conquista(true)],
  ];
  for (const [cheio, curto] of longos) {
    assert.ok(curto.duracao > 0 && curto.duracao <= 0.5 + 1e-9, `${curto.chave} ${curto.duracao}`);
    assert.ok(curto.vozes.length > 0 && curto.vozes.length < cheio.vozes.length, curto.chave);
    assert.notEqual(curto.chave, cheio.chave, 'cache keys differ');
    assert.ok(cheio.duracao > 0.5);
  }
  // the opening keeps the breath and drops the bell
  const curta = cues.abertura('agua', true);
  assert.deepEqual(curta.vozes.map((v) => v.timbre), ['sopro']);
  // default calls are unchanged
  assert.deepEqual(cues.nivel('fogo', 3), cues.nivel('fogo', 3, false));
  assert.deepEqual(cues.conquista(), cues.conquista(false));
});

test('engine: new cues respect the 6-voice cap and stay silent while sound is off', async () => {
  await comMotor(false, async ({ m, fontes }) => {
    m.tocar(cues.abertura('fogo'));
    m.tocar(cues.selo());
    m.tocarPonto(cues.ponto('ar', 0));
    assert.equal(fontes.length, 0, 'off by default: nothing plays');
  });
  await comMotor(true, async ({ m, fontes }) => {
    for (let i = 0; i < 4; i += 1) {
      for (const e of ELS) m.tocar(cues.abertura(e));
      m.tocar(cues.selo());
    }
    assert.ok(fontes.length >= 20);
    assert.ok(m.vozesAtivas <= engineMod.MAX_VOZES, String(m.vozesAtivas));
  });
});

test('engine: ponto ticks closer than 90 ms are dropped, spaced ones play', async () => {
  await comMotor(true, async ({ m, fontes, avancar }) => {
    m.tocarPonto(cues.ponto('terra', 0));
    avancar(40);
    m.tocarPonto(cues.ponto('terra', 1));
    avancar(40);
    m.tocarPonto(cues.ponto('terra', 2));
    assert.equal(fontes.length, 1, 'ticks at 40 and 80 ms are dropped');
    avancar(10);
    m.tocarPonto(cues.ponto('terra', 3));
    assert.equal(fontes.length, 2, 'tick 90 ms after the first plays');
    for (let i = 0; i < 6; i += 1) { avancar(95); m.tocarPonto(cues.ponto('terra', i)); }
    assert.equal(fontes.length, 8);
  });
});

test('ativarSom sets navigator.audioSession.type to ambient when it exists, and never throws', async () => {
  const descritor = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const definir = (valor) => Object.defineProperty(globalThis, 'navigator', { value: valor, configurable: true, writable: true });
  try {
    const sessao = { type: 'auto' };
    definir({ audioSession: sessao });
    await comMotor(false, async () => {});
    assert.equal(sessao.type, 'ambient');
    definir({ audioSession: { set type(_v) { throw new Error('refused'); } } });
    await assert.doesNotReject(comMotor(false, async () => {}));
    definir({});
    await assert.doesNotReject(comMotor(false, async () => {}));
  } finally {
    if (descritor) Object.defineProperty(globalThis, 'navigator', descritor);
    else delete globalThis.navigator;
  }
});

test('public API for the new cues is safe without Web Audio or window', () => {
  assert.doesNotThrow(() => {
    api.tocarPonto('fogo', 2);
    api.tocarAbertura('agua');
    api.tocarSelo();
  });
  assert.deepEqual(api.passosDePonto(10), [0, 9]);
});
