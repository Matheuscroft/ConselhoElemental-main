/**
 * A voz que entoa os nomes, feita na hora, sem gravação: um som de garganta passa por três filtros, que são os da boca em cada vogal. Vem
 * com um eco de sala grande. Os anjos têm um coro mais agudo por trás. Começa só depois de um toque, porque o iPhone não deixa de outro jeito.
 */
export type TomDaVoz = 'grave' | 'media' | 'aguda';
export const TONS: Readonly<Record<TomDaVoz, { nome: string; hz: number }>> = { grave: { nome: 'Grave', hz: 98 }, media: { nome: 'Média', hz: 130.8 }, aguda: { nome: 'Aguda', hz: 196 } };
/** Quanto dura cada sílaba: nome curto se estica, nome longo anda. A tela acende as sílabas por esta conta. */
export const duracaoDaSilaba = (quantas: number) => Math.max(.62, Math.min(1.5, 5.6 / quantas));
export const silabasDe = (texto: string) => texto.split('-');

const VOGAIS: Record<string, readonly [number, number, number]> = { a: [760, 1180, 2500], e: [500, 1820, 2500], i: [290, 2250, 3000], o: [500, 900, 2450], u: [320, 760, 2300], m: [260, 1000, 2100] };
/** O chiado de cada consoante: de que altura e com que força. */
const CHIADOS: Record<string, readonly [number, number]> = { x: [2600, .5], s: [6200, .34], ts: [5400, .42], f: [5000, .2], v: [2400, .1], rr: [1100, .34], h: [1300, .2], t: [3600, .4], k: [1900, .42], q: [1900, .42], p: [900, .36], b: [500, .2], d: [2600, .2], g: [1500, .22] };
interface Silaba { ataque: string; vogais: string[]; fim: string }
export function partirSilaba(silaba: string): Silaba {
  const partes = /^([^aeiou]*)([aeiou]+)(.*)$/.exec(silaba); if (!partes) return { ataque: '', vogais: ['m'], fim: '' };
  let [, ataque, vogais] = partes; if (/[gq]$/.test(ataque) && /^u[ei]/.test(vogais)) vogais = vogais.slice(1);
  if (ataque === 'c') ataque = 'k'; return { ataque, vogais: [...vogais], fim: partes[3] };
}

const ecos = new WeakMap<BaseAudioContext, { eco: AudioBuffer; ruido: AudioBuffer }>();
function salaDe(ctx: BaseAudioContext) {
  let pronto = ecos.get(ctx); if (pronto) return pronto;
  const eco = ctx.createBuffer(2, Math.floor(ctx.sampleRate * 2.8), ctx.sampleRate), ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  for (let canal = 0; canal < 2; canal++) { const dados = eco.getChannelData(canal); let liso = 0; for (let i = 0; i < dados.length; i++) { const t = i / dados.length; liso += (Math.random() * 2 - 1 - liso) * (.55 - t * .4); dados[i] = liso * (1 - t) ** 2.6; } }
  const dados = ruido.getChannelData(0); for (let i = 0; i < dados.length; i++) dados[i] = Math.random() * 2 - 1;
  pronto = { eco, ruido }; ecos.set(ctx, pronto); return pronto;
}
/** Monta a entoação num contexto de áudio e devolve quanto dura. Serve também ao contexto que só calcula, nos testes. */
export function entoar(ctx: BaseAudioContext, saida: AudioNode, silabas: readonly string[], { hz, coro = false, quando = ctx.currentTime }: { hz: number; coro?: boolean; quando?: number }): number {
  const { eco, ruido } = salaDe(ctx), cada = duracaoDaSilaba(silabas.length), inicio = quando + .05, total = silabas.length * cada + .5, fim = inicio + total;
  const geral = ctx.createGain(), seco = ctx.createGain(), molhado = ctx.createGain(), convolve = ctx.createConvolver(); convolve.buffer = eco; geral.gain.value = 1; seco.gain.value = .62; molhado.gain.value = coro ? .85 : .6; geral.connect(seco).connect(saida); geral.connect(convolve).connect(molhado).connect(saida);
  const partes = silabas.map(partirSilaba);
  const garganta = (altura: number, volume: number, desafina: readonly number[], brilhoDaBoca: number) => {
    const fonte = ctx.createGain(), envelope = ctx.createGain(), macio = ctx.createBiquadFilter(); macio.type = 'lowpass'; macio.frequency.value = 3600; envelope.gain.setValueAtTime(0, inicio); fonte.gain.value = volume / desafina.length;
    const tremor = ctx.createOscillator(), quanto = ctx.createGain(); tremor.frequency.value = 4.6; quanto.gain.setValueAtTime(0, inicio); quanto.gain.linearRampToValueAtTime(9, fim); tremor.connect(quanto); tremor.start(inicio); tremor.stop(fim + .2);
    for (const cents of desafina) { const corda = ctx.createOscillator(); corda.type = 'sawtooth'; corda.frequency.setValueAtTime(altura * .94, inicio); corda.frequency.setTargetAtTime(altura, inicio, .09); corda.frequency.setTargetAtTime(altura * .89, fim - .42, .16); corda.detune.value = cents; quanto.connect(corda.detune); corda.connect(fonte); corda.start(inicio); corda.stop(fim + .2); }
    const boca = [0, 1, 2].map(i => { const filtro = ctx.createBiquadFilter(), nivel = ctx.createGain(); filtro.type = 'bandpass'; filtro.Q.value = [6, 11, 12][i]; filtro.frequency.value = VOGAIS[partes[0].vogais[0]][i]; nivel.gain.value = [1.5, 1.05 * brilhoDaBoca, .5 * brilhoDaBoca][i]; fonte.connect(filtro).connect(nivel).connect(macio); return filtro; });
    const corpo = ctx.createBiquadFilter(), peito = ctx.createGain(); corpo.type = 'lowpass'; corpo.frequency.value = altura * 1.6; peito.gain.value = .32; fonte.connect(corpo).connect(peito).connect(macio); macio.connect(envelope).connect(geral);
    const ir = (vogal: string, em: number, pressa: number) => boca.forEach((filtro, i) => filtro.frequency.setTargetAtTime(VOGAIS[vogal][i], em, pressa));
    partes.forEach((parte, n) => {
      const t = inicio + n * cada, surdo = /^(x|s|ts|f|t|k|q|p|rr|h)/.test(parte.ataque), nasal = /^[mn]/.test(parte.ataque), sonoro = parte.ataque && !surdo;
      if (surdo) { envelope.gain.setTargetAtTime(.02, t - .05, .03); envelope.gain.setTargetAtTime(1, t + .1, .06); } else if (sonoro) { envelope.gain.setTargetAtTime(nasal ? .5 : .32, t - .05, .03); ir('m', t - .05, .025); envelope.gain.setTargetAtTime(1, t + .06, .06); } else envelope.gain.setTargetAtTime(1, t, n ? .05 : .16);
      const abre = t + (parte.ataque ? .08 : 0), passo = (cada - .2) / parte.vogais.length; parte.vogais.forEach((vogal, k) => ir(vogal, abre + (k ? Math.max(.12, k * passo * .75) : 0), k ? .09 : .045));
      if (/[mn]/.test(parte.fim)) { ir('m', t + cada * .66, .08); envelope.gain.setTargetAtTime(.75, t + cada * .66, .1); } else if (/^l/.test(parte.fim)) ir('u', t + cada * .72, .09); else if (/^[tksp]/.test(parte.fim)) envelope.gain.setTargetAtTime(.03, t + cada * .84, .025); else if (parte.fim) envelope.gain.setTargetAtTime(.6, t + cada * .82, .05);
    });
    envelope.gain.setTargetAtTime(0, fim - .5, .16);
  };
  garganta(hz, .5, [-7, 0, 6], 1); garganta(hz * 1.5, .1, [-5, 5], .8);
  if (coro) { garganta(hz * 2, .2, [-11, -3, 4, 12], 1.1); garganta(hz * 3, .09, [-9, 8], 1); garganta(hz * 4, .05, [-8, 9], 1); }
  const chiar = (consoante: string, em: number, dura: number) => { const chiado = CHIADOS[consoante] ?? CHIADOS[consoante[0]]; if (!chiado) return; const sopro = ctx.createBufferSource(), filtro = ctx.createBiquadFilter(), nivel = ctx.createGain(); sopro.buffer = ruido; filtro.type = 'bandpass'; filtro.frequency.value = chiado[0]; filtro.Q.value = 1.1; nivel.gain.setValueAtTime(0, em); nivel.gain.linearRampToValueAtTime(chiado[1] * .22, em + .015); nivel.gain.exponentialRampToValueAtTime(.0008, em + dura); sopro.connect(filtro).connect(nivel).connect(geral); sopro.start(em, Math.random() * .4); sopro.stop(em + dura + .05); };
  partes.forEach((parte, n) => { const t = inicio + n * cada; if (parte.ataque) chiar(parte.ataque, Math.max(inicio, t - .03), /^(x|s|ts|f|rr|h)/.test(parte.ataque) ? .17 : .06); const seca = parte.fim.replace(/[mnlr]/g, ''); if (seca) { chiar(seca[0], t + cada * .85, /[sx]/.test(seca) ? .2 : .07); if (seca.length > 1) chiar(seca[1], t + cada * .9, .18); } });
  return total;
}

export interface Voz { entoar: (silabas: readonly string[], opcoes: { hz: number; coro?: boolean; espera?: number }) => void; /** O chiado do risco, enquanto a estrela se faz. */ riscar: (segundos: number, espera?: number) => void; sino: (espera?: number) => void; calar: () => void; desmontar: () => void }
export function criarVoz(): Voz {
  let ctx: AudioContext | null = null, mestre: AudioNode | null = null, canal: GainNode | null = null;
  const abrir = () => {
    const Classe = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!ctx && Classe) { ctx = new Classe(); const teto = ctx.createDynamicsCompressor(); teto.threshold.value = -14; teto.ratio.value = 5; teto.connect(ctx.destination); mestre = teto; }
    if (ctx?.state === 'suspended') void ctx.resume();
    if (ctx && mestre && !canal) { canal = ctx.createGain(); canal.gain.value = .85; canal.connect(mestre); }
    return ctx && canal ? { ctx, canal } : null;
  };
  // Cada som novo entra num canal; calar abaixa o canal inteiro e abre outro.
  const calar = () => { if (!ctx || !canal) return; const velho = canal; canal = null; velho.gain.setTargetAtTime(0, ctx.currentTime, .09); window.setTimeout(() => velho.disconnect(), 700); };
  const esconder = () => { if (document.hidden) { calar(); void ctx?.suspend(); } };
  document.addEventListener('visibilitychange', esconder);
  return {
    entoar(silabas, { hz, coro, espera = 0 }) { const aberto = abrir(); if (!aberto) return; const forca = aberto.ctx.createGain(); forca.gain.value = 2.3; forca.connect(aberto.canal); entoar(aberto.ctx, forca, silabas, { hz, coro, quando: aberto.ctx.currentTime + espera }); },
    riscar(segundos, espera = 0) { const aberto = abrir(); if (!aberto) return; const { ctx, canal } = aberto, { ruido } = salaDe(ctx), t = ctx.currentTime + espera, sopro = ctx.createBufferSource(), filtro = ctx.createBiquadFilter(), nivel = ctx.createGain(); sopro.buffer = ruido; sopro.loop = true; filtro.type = 'bandpass'; filtro.Q.value = 3; filtro.frequency.setValueAtTime(700, t); filtro.frequency.linearRampToValueAtTime(2600, t + segundos); nivel.gain.setValueAtTime(0, t); nivel.gain.linearRampToValueAtTime(.05, t + .3); nivel.gain.setTargetAtTime(0, t + segundos - .2, .12); sopro.connect(filtro).connect(nivel).connect(canal); sopro.start(t); sopro.stop(t + segundos + .8); },
    sino(espera = 0) { const aberto = abrir(); if (!aberto) return; const { ctx, canal } = aberto, t = ctx.currentTime + espera; for (const [vezes, volume, dura] of [[1, .12, 3.6], [2.01, .07, 2.6], [2.98, .045, 1.8], [4.2, .025, 1.1]]) { const nota = ctx.createOscillator(), nivel = ctx.createGain(); nota.frequency.value = 528 * vezes; nivel.gain.setValueAtTime(0, t); nivel.gain.linearRampToValueAtTime(volume, t + .008); nivel.gain.exponentialRampToValueAtTime(.0002, t + dura); nota.connect(nivel).connect(canal); nota.start(t); nota.stop(t + dura + .05); } },
    calar, desmontar() { document.removeEventListener('visibilitychange', esconder); void ctx?.close(); ctx = null; canal = null; },
  };
}
