/** O som de cada cena do ritual, feito na hora, sem arquivo: brasa, água, noite, vento e um acorde baixo. Começa desligado. */
import type { CenaId } from '@/lib/altar/cena';

const VOLUME = .5, PASSAGEM = 1.6;
interface Cama { ganho: GainNode; parar: () => void }

export function criarSom() {
  let ctx: AudioContext | null = null, mestre: GainNode | null = null, ruido: AudioBuffer | null = null, cama: Cama | null = null, atual: CenaId | null = null;
  const abrir = () => {
    const Classe = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!ctx && Classe) {
      ctx = new Classe(); mestre = ctx.createGain(); mestre.gain.value = VOLUME; mestre.connect(ctx.destination);
      ruido = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate); const dados = ruido.getChannelData(0); let grave = 0;
      for (let i = 0; i < dados.length; i++) { grave = (grave + .04 * (Math.random() * 2 - 1)) / 1.02; dados[i] = grave * 3 + (Math.random() * 2 - 1) * .25; }
    }
    if (ctx?.state === 'suspended') void ctx.resume();
  };
  const montar = (cena: CenaId, som: AudioContext, saida: AudioNode): Cama => {
    const ganho = som.createGain(), fontes: AudioScheduledSourceNode[] = [], relogios = new Set<number>(); ganho.gain.value = 0; ganho.connect(saida);
    const sopro = (tipo: BiquadFilterType, hz: number, q: number, volume: number, vai = 0, ritmo = .1) => {
      const fonte = som.createBufferSource(), filtro = som.createBiquadFilter(), nivel = som.createGain(); fonte.buffer = ruido; fonte.loop = true; filtro.type = tipo; filtro.frequency.value = hz; filtro.Q.value = q; nivel.gain.value = volume; fonte.connect(filtro).connect(nivel).connect(ganho); fonte.start(0, Math.random() * 2); fontes.push(fonte);
      if (vai) for (const [alvo, quanto] of [[filtro.frequency, hz * vai], [nivel.gain, volume * vai]] as const) { const onda = som.createOscillator(), forca = som.createGain(); onda.frequency.value = ritmo; forca.gain.value = quanto; onda.connect(forca).connect(alvo); onda.start(); fontes.push(onda); }
    };
    const nota = (hz: number, volume: number, ritmo: number) => { const voz = som.createOscillator(), nivel = som.createGain(), onda = som.createOscillator(), forca = som.createGain(); voz.type = 'sine'; voz.frequency.value = hz; nivel.gain.value = volume; onda.frequency.value = ritmo; forca.gain.value = volume * .6; onda.connect(forca).connect(nivel.gain); voz.connect(nivel).connect(ganho); voz.start(); onda.start(); fontes.push(voz, onda); };
    const pingo = (de: number, ate: number, dura: number, volume: number, tipo: OscillatorType = 'sine') => { const voz = som.createOscillator(), nivel = som.createGain(), t = som.currentTime; voz.type = tipo; voz.frequency.setValueAtTime(de, t); voz.frequency.exponentialRampToValueAtTime(ate, t + dura); nivel.gain.setValueAtTime(volume, t); nivel.gain.exponentialRampToValueAtTime(.0001, t + dura); voz.connect(nivel).connect(ganho); voz.start(t); voz.stop(t + dura + .02); };
    const devezEm = (minimo: number, maximo: number, acao: () => void) => { const marcar = () => { const id = window.setTimeout(() => { relogios.delete(id); if (som.state === 'running') acao(); marcar(); }, minimo + Math.random() * (maximo - minimo)); relogios.add(id); }; marcar(); };
    if (cena === 'vela') { sopro('lowpass', 260, .4, .5, .25, .23); devezEm(140, 1500, () => pingo(1800 + Math.random() * 2600, 500, .018 + Math.random() * .03, .05 + Math.random() * .09, 'triangle')); }
    else if (cena === 'agua') { sopro('lowpass', 620, .7, .42, .4, .13); sopro('bandpass', 1500, .8, .09, .5, .21); devezEm(1400, 5200, () => pingo(520 + Math.random() * 500, 1300, .09, .1)); }
    else if (cena === 'terra') { sopro('lowpass', 380, .5, .2, .3, .07); devezEm(900, 2600, () => { for (let i = 0; i < 4; i++) { const id = window.setTimeout(() => { relogios.delete(id); pingo(4300, 4200, .035, .022); }, i * 62); relogios.add(id); } }); }
    else if (cena === 'ar') { sopro('bandpass', 430, 1.1, .75, .5, .09); sopro('bandpass', 1100, 2.4, .13, .6, .057); }
    else { nota(110, .1, .05); nota(164.8, .065, .073); nota(220.6, .045, .041); if (cena === 'fecho') nota(277.2, .05, .06); sopro('lowpass', 300, .4, .1, .4, .06); }
    return { ganho, parar: () => { relogios.forEach(id => window.clearTimeout(id)); fontes.forEach(fonte => { try { fonte.stop(); } catch { /* já tinha parado */ } }); ganho.disconnect(); } };
  };
  const calar = () => { if (!cama || !ctx) return; const velha = cama; cama = null; velha.ganho.gain.cancelScheduledValues(ctx.currentTime); velha.ganho.gain.setTargetAtTime(0, ctx.currentTime, PASSAGEM / 4); window.setTimeout(velha.parar, PASSAGEM * 1000); };
  const aoTrocarDeAba = () => { if (document.hidden) void ctx?.suspend(); else if (cama) void ctx?.resume(); };
  document.addEventListener('visibilitychange', aoTrocarDeAba);
  return {
    /** Precisa sair de um toque na primeira vez: o iPhone não deixa de outro jeito. */
    ir(cena: CenaId) { if (cena === atual && cama) return; abrir(); if (!ctx || !mestre) return; calar(); atual = cena; cama = montar(cena, ctx, mestre); cama.ganho.gain.setTargetAtTime(1, ctx.currentTime, PASSAGEM / 3); },
    calar,
    desmontar() { document.removeEventListener('visibilitychange', aoTrocarDeAba); cama?.parar(); cama = null; void ctx?.close(); ctx = null; },
  };
}
