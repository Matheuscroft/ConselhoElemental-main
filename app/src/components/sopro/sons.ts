/**
 * Os sons do Sopro, feitos na hora, sem arquivo e sem internet (ADR-039). Vento, mar e chuva são o mesmo ruído com filtros diferentes. O
 * iPhone só deixa tocar o que foi aberto por um toque: `tocar` e `sino` são chamados dentro do toque que começa a prática.
 */
import type { SomDoSopro } from '@/lib/sopro/praticas';

export interface SonsDoSopro { tocar: (id: SomDoSopro, hz?: number) => void; calar: () => void; /** O vento sobe e desce com o ar. */ ar: (quanto: number) => void; sino: () => void; fechar: () => void }

/** Um conjunto por tela: quem abre fecha ao sair. */
export function criarSons(): SonsDoSopro {
  let ctx: AudioContext | undefined, teto: DynamicsCompressorNode, ruido: AudioBuffer, saida: GainNode | undefined, relogio: number | undefined, filtro: BiquadFilterNode | undefined;
  const abrir = (): AudioContext | undefined => {
    const Classe = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!ctx && Classe) {
      ctx = new Classe(); teto = ctx.createDynamicsCompressor(); teto.connect(ctx.destination); ruido = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
      const dados = ruido.getChannelData(0); let b = 0; for (let i = 0; i < dados.length; i++) { b = (b + .04 * (Math.random() * 2 - 1)) / 1.02; dados[i] = b * 3.2; }
    }
    if (ctx?.state === 'suspended') void ctx.resume();
    return ctx;
  };
  const nota = (c: AudioContext, para: AudioNode, hz: number, dura: number, volume: number, nasce: number) => {
    const f = c.createOscillator(), g = c.createGain(), t = c.currentTime; f.frequency.value = hz;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(volume, t + nasce); g.gain.exponentialRampToValueAtTime(.0002, t + dura); f.connect(g).connect(para); f.start(t); f.stop(t + dura + .1);
  };
  const tigela = (c: AudioContext, para: AudioNode) => { for (const [hz, volume, dura] of [[196, .16, 11], [197.1, .14, 11], [541, .07, 8], [543.4, .06, 8], [1030, .03, 4.5]]) nota(c, para, hz, dura, volume, .09); };
  const tambor = (c: AudioContext, para: AudioNode) => {
    const f = c.createOscillator(), g = c.createGain(), t = c.currentTime; f.frequency.setValueAtTime(130, t); f.frequency.exponentialRampToValueAtTime(58, t + .14);
    g.gain.setValueAtTime(.5, t); g.gain.exponentialRampToValueAtTime(.0004, t + .6); f.connect(g).connect(para); f.start(t); f.stop(t + .7);
  };
  /** Um vaivém lento no volume faz a onda. */
  const agua = (c: AudioContext, para: AudioNode, hz: number, tipo: BiquadFilterType, volume: number, vai = 0, fundo = 0) => {
    const f = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); f.buffer = ruido; f.loop = true; q.type = tipo; q.frequency.value = hz; g.gain.value = volume; f.connect(q).connect(g).connect(para); f.start();
    const fontes: AudioScheduledSourceNode[] = [f];
    if (vai) { const l = c.createOscillator(), k = c.createGain(); l.frequency.value = vai; k.gain.value = volume * fundo; l.connect(k).connect(g.gain); l.start(); fontes.push(l); }
    tocando.push(...fontes); return q;
  };
  let tocando: AudioScheduledSourceNode[] = [];
  const calar = () => {
    window.clearInterval(relogio); filtro = undefined; if (!saida || !ctx) return;
    const velha = saida, fontes = tocando; saida = undefined; tocando = []; velha.gain.setTargetAtTime(0, ctx.currentTime, .15);
    window.setTimeout(() => { for (const fonte of fontes) fonte.stop(); velha.disconnect(); }, 900);
  };
  return {
    calar,
    tocar(id, hz = 432) {
      calar(); if (id === 'nenhum') return;
      const c = abrir(); if (!c) return;
      const para = c.createGain(); para.gain.value = .75; para.connect(teto); saida = para;
      if (id === 'tigela') { tigela(c, para); relogio = window.setInterval(() => tigela(c, para), 11_000); }
      else if (id === 'tambor') { tambor(c, para); relogio = window.setInterval(() => tambor(c, para), 1100); }
      else if (id === 'nota') for (const [vezes, volume] of [[1, .1], [1.002, .06], [.5, .07]]) { const f = c.createOscillator(), g = c.createGain(); f.frequency.value = hz * vezes; g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(volume, c.currentTime + 1.5); f.connect(g).connect(para); f.start(); tocando.push(f); }
      else if (id === 'mar') agua(c, para, 620, 'lowpass', .5, .1, .8);
      else if (id === 'chuva') { agua(c, para, 1800, 'highpass', 1.1, .05, .12); agua(c, para, 500, 'lowpass', .16); }
      else filtro = agua(c, para, 420, 'bandpass', .75, .13, .5);
    },
    ar(quanto) { if (filtro && ctx) filtro.frequency.setTargetAtTime(260 + 620 * quanto, ctx.currentTime, .3); },
    sino() { const c = abrir(); if (c) for (const [hz, volume, dura] of [[528, .1, 4], [1056, .04, 2.6], [1590, .02, 1.6]]) nota(c, teto, hz, dura, volume, .01); },
    // O sino do fim ainda soa um pouco depois de a tela fechar.
    fechar() { calar(); const velho = ctx; ctx = undefined; if (velho) window.setTimeout(() => void velho.close(), 4500); },
  };
}

export const temVoz = () => typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance === 'function';
/** A voz do próprio aparelho. Texto vazio não apaga a fala anterior: é o silêncio de propósito. */
export function dizer(texto: string) {
  if (!temVoz() || !texto) return;
  window.speechSynthesis.cancel();
  const fala = new SpeechSynthesisUtterance(texto); fala.lang = 'pt-BR'; fala.rate = .82; fala.pitch = .95;
  const voz = window.speechSynthesis.getVoices().find(item => /pt.BR/i.test(item.lang)); if (voz) fala.voice = voz;
  window.speechSynthesis.speak(fala);
}
export const calarVoz = () => { if (temVoz()) window.speechSynthesis.cancel(); };
