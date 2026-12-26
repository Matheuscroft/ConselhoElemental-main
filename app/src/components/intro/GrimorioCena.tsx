import { useCallback, useEffect, useMemo, useReducer, useRef, useState, type ReactNode, type RefObject } from 'react';
import { lunarSnapshot } from '@/components/temporal/celestial/lunar-presentation';
import {
  avancar, avancarPorToque, elementoAtual, encerrado, ESTADO_INICIAL, ORDEM_CERIMONIA, type ElementoCerimonia, type EstadoGrimorio, type SinalGrimorio,
} from '@/lib/intro/cerimonia';
import {
  ARCO_AGUA, avaliarRisco, iniciarSulco, largar, levantouOSuficiente, moverSulco, passoSegurar, pressionar, progressoLevantar, SEGURAR_INICIAL,
  soltarSulco, SULCO_INICIAL, TRACO_FOGO,
  type Amostra, type EstadoSegurar, type EstadoSulco,
} from '@/lib/intro/gestos';
import { criarMonitorQuadros, nivelInicial, type NivelGrimorio } from '@/lib/intro/qualidade';
import {
  INSTRUCAO, LEGENDA_CONTINUO, LEGENDA_RISCO_FRACO, LEGENDA_SOM, LENDA, LENDA_INTEIRA, NOME_ELEMENTO, oracoesVisiveis, TEXTO, TOTAL_ORACOES,
} from '@/lib/intro/textos';
import { ELEMENTO } from './cena/paleta';
import { criarSomGrimorio, type SomGrimorio } from '@/lib/intro/som';
import { RESPIRO, RITMO_SEM_VOZ, tempoDaOracao, type FalaId } from '@/lib/intro/narracao';
import type { ControleGrimorio3D } from './cena';
import { TEMPOS_HISTORIA } from './cena/tempos';
import type { HzForcado } from '@/lib/intro/ritmo';
import { criarVeu, type Veu } from './veu';
import './grimorio.css';

/**
 * The first-run grimoire: replaces the old awakening scene with the same contract.
 *
 * `onComplete({ soundEnabled })` = the ceremony was done; `onSkip` = it was skipped. Both are called
 * exactly once. Nothing here reads or writes progress, scoring, the account or storage: the parent
 * remembers that the opening was seen, exactly as before.
 */
/** What the prologue needs from the scene that is waiting under it. */
export interface PonteDoPrologo {
  /** Points of the Seal on the closed cover, on screen; null while the 3D is not there. */
  selo: (n: number) => readonly { readonly x: number; readonly y: number }[] | null;
  /** The scene is drawn (or will not be: the static version is ready from the start). */
  pronta: boolean;
}

/** What the questions get when they are asked inside the scene. */
export interface CenaDasPerguntas {
  /** Null in the static version. */
  readonly cena: ControleGrimorio3D | null;
  /** True when the four were woken by hand. */
  readonly despertou: boolean;
  falar(id: FalaId): void;
  /** Every question is behind: the farewell, and the dive into the Seal. */
  concluir(): void;
}

export interface GrimorioCenaProps {
  /** The sound the prologue started inside the first touch; without it, the clasp's tap starts one. */
  readonly som?: SomGrimorio | null;
  /** The person asked for silence at the door: nothing starts a sound but the button. */
  readonly semSom?: boolean;
  /** Something covers the scene whole: it waits, still. */
  readonly coberta?: boolean;
  readonly ponte?: RefObject<PonteDoPrologo>;
  /** The questions asked over the open book. Without them the ceremony ends at "Começar", as always. */
  readonly perguntas?: (cena: CenaDasPerguntas) => ReactNode;
  readonly aoPerguntar?: () => void;
  readonly at?: Date;
  readonly onSkip?: () => void;
  readonly onComplete?: (detail: { soundEnabled: boolean }) => void;
  /** Laboratory only: force a level or a paced rate, pick the closing transition, slow it down. */
  readonly bancada?: {
    readonly nivel?: NivelGrimorio;
    readonly aoControle?: (c: ControleGrimorio3D | null) => void;
    readonly hz?: HzForcado;
    /** 'historia' (default) or the plain fade. */
    readonly transicao?: 'historia' | 'fade';
    /** Scene speed during the transition (0.25 = slow motion). */
    readonly velocidade?: number;
    /** Start on the final screen (book open, Seal complete), to rehearse only the closing transition. */
    readonly inicio?: 'final';
    /** Measured cost of the transition, when it ends. */
    readonly aoMedirTransicao?: (m: { p95: number; perdidos: number; custoP95: number; quadros: number; alvoHz: number }) => void;
  };
}

const reduzMovimento = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const temWebGPU = () => typeof navigator !== 'undefined' && 'gpu' in navigator;

/** What the browser tells about the device, for the first guess of the level. */
function capacidades() {
  const nav = typeof navigator === 'undefined' ? undefined : navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  let placa: string | undefined;
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    const info = gl?.getExtension('WEBGL_debug_renderer_info');
    if (gl) placa = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return { webgl2: !!gl, placa, memoria: nav?.deviceMemory, nucleos: nav?.hardwareConcurrency, economia: nav?.connection?.saveData };
  } catch { return { webgl2: false }; }
}

const reducer = (estado: EstadoGrimorio, sinal: SinalGrimorio) => avancar(estado, sinal, TOTAL_ORACOES);

export function GrimorioCena({ at, onSkip, onComplete, bancada, som: somDaPorta = null, semSom = false, coberta = false, ponte, perguntas, aoPerguntar }: GrimorioCenaProps) {
  const momento = useMemo(() => at ?? new Date(), [at]);
  const lua = useMemo(() => lunarSnapshot(momento), [momento]);
  const [nivel, setNivel] = useState<NivelGrimorio>(() => bancada?.nivel ?? nivelInicial({
    movimentoReduzido: reduzMovimento(), webgpu: temWebGPU(), ...capacidades(),
  }));
  const [estado, enviar] = useReducer(reducer, ESTADO_INICIAL);
  const [pronta, setPronta] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [transicao, setTransicao] = useState(false);
  const [somLigado, setSomLigado] = useState(() => !!somDaPorta?.iniciado && !somDaPorta.mudo);
  const [despedida, setDespedida] = useState(false);
  /** Caption of the last sound, in brackets, for ~1.8 s (only while the sound is on). */
  const [legendaSom, setLegendaSom] = useState<{ texto: string; chave: number } | null>(null);
  const legendaTimer = useRef(0);
  const legendar = useCallback((texto: string) => {
    const som = somRef.current;
    if (!som?.iniciado || som.mudo) return;
    window.clearTimeout(legendaTimer.current);
    setLegendaSom((ant) => ({ texto, chave: (ant?.chave ?? 0) + 1 }));
    legendaTimer.current = window.setTimeout(() => setLegendaSom(null), 1800);
  }, []);
  useEffect(() => () => window.clearTimeout(legendaTimer.current), []);
  const somRef = useRef<SomGrimorio | null>(null);
  if (somRef.current === null && somDaPorta) somRef.current = comLegendas(somDaPorta, legendar);
  const palcoRef = useRef<HTMLDivElement | null>(null);
  const cenaRef = useRef<ControleGrimorio3D | null>(null);
  const entregue = useRef(false);

  /* ---------------- 3D sob demanda ---------------- */
  useEffect(() => {
    if (nivel === 'C') return;
    const palco = palcoRef.current;
    if (!palco) return;
    // cada instância 3D tem o próprio canvas: duas montagens seguidas (modo estrito, troca de nível) nunca
    // dividem um contexto; no WebGL2, descartar uma derrubava o contexto da outra
    const canvas = document.createElement('canvas');
    canvas.className = 'grimorio-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    palco.appendChild(canvas);
    let vivo = true;
    let controle: ControleGrimorio3D | null = null;
    const monitor = criarMonitorQuadros();
    let estavel = 0;
    import('./cena')
      .then(({ criarGrimorio3D }) => criarGrimorio3D(canvas, {
        nivel,
        hz: bancada?.hz ?? null,
        lua: { fracao: lua.illuminated, crescente: lua.waxing },
        aoQuadro: (ms, visivel) => {
          // na bancada, um nível escolhido à mão é ensaio daquele nível: sem queda automática
          if (bancada?.nivel || !controle) return;
          // mede só depois do primeiro quadro estável (meio segundo de cena visível)
          if (estavel < 30) { estavel += 1; return; }
          // a queda para C é o último recurso: só conta depois que a qualidade adaptativa esgotou os degraus,
          // e o limite segue o ritmo medido (30 Hz do modo de baixo consumo do iOS não é aparelho lento)
          monitor.definirPeriodo(controle.ritmo.periodoAlvo);
          if (controle.ritmo.escala < 3) { monitor.registrar(ms, false); return; }
          if (monitor.registrar(ms, visivel)) {
            console.warn('[grimório] quadros lentos: passando para a versão estática', monitor.ultimaMediana);
            setNivel('C');
          }
        },
        aoPerder: (motivo) => { if (!vivo) return; console.warn('[grimório]', motivo); setNivel('C'); },
      }))
      .then((c) => {
        if (!vivo) { c.dispose(); return; }
        controle = c; cenaRef.current = c; setPronta(true);
        bancada?.aoControle?.(c);
      })
      .catch((erro) => { console.warn('[grimório] o 3D não carregou; versão estática', erro); if (vivo) setNivel('C'); });
    return () => {
      vivo = false;
      controle?.dispose(); cenaRef.current = null;
      canvas.remove();
      bancada?.aoControle?.(null);
    };
    // o 3D nasce uma vez por nível; a lua não muda durante a cerimônia
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nivel]);

  /* ---------------- o prólogo por cima: a cena espera parada, e as faíscas perguntam onde está o Selo ---------------- */
  useEffect(() => {
    if (!ponte) return;
    ponte.current = { selo: (n) => cenaRef.current?.seloDaCapaNaTela(n) ?? null, pronta: pronta || nivel === 'C' };
  }, [ponte, pronta, nivel]);
  const cobertaAntes = useRef(coberta);
  useEffect(() => {
    if (!pronta) return;
    cenaRef.current?.pausar(coberta);
    if (cobertaAntes.current && !coberta) cenaRef.current?.acenderCapa();
    cobertaAntes.current = coberta;
  }, [coberta, pronta]);

  /* ---------------- alvos acessíveis: posição escrita direto no DOM a partir do laço (sem estado do React) ---------------- */
  const alvoFechoRef = useRef<HTMLButtonElement | null>(null);
  const alvoGestoRef = useRef<HTMLButtonElement | null>(null);

  /* ---------------- entrega (uma vez): "entrar na história" ou o fade curto ---------------- */
  const veuRef = useRef<Veu | null>(null);
  const entregar = useCallback((como: 'pular' | 'concluir') => {
    if (entregue.current) return;
    entregue.current = true;
    const som = somRef.current;
    const c = cenaRef.current;
    const sair = () => { if (como === 'pular') onSkip?.(); else onComplete?.({ soundEnabled: somLigado }); };
    const veu = criarVeu();
    veuRef.current = veu;
    const historia = como === 'concluir' && (bancada?.transicao ?? 'historia') === 'historia' && nivel !== 'C' && !!c && !reduzMovimento();
    if (!historia || !c) {
      // movimento reduzido, nível C, falha do 3D ou Pular: um fade rápido para a noite e de volta (Pular ≈ 300 ms)
      const curto = como === 'pular';
      void som?.encerrar(curto ? 300 : 500);
      void veu.cobrir({ tom: 'noite', ms: curto ? 90 : 220 }).then(() => { sair(); void veu.revelar({ tom: 'noite', ms: curto ? 150 : 320 }); });
      return;
    }
    const lenta = Math.max(0.05, bancada?.velocidade ?? 1);
    const T = TEMPOS_HISTORIA;
    setTransicao(true);
    c.escalaTempo(lenta);
    som?.cue('historia.entrada', { dur: T.pico / lenta });
    const trecho = c.ritmo.trecho();
    let coberto: Promise<void> | null = null;
    let picou = false;
    const pico = () => {
      if (picou) return;
      picou = true;
      window.clearTimeout(seguranca);
      const medida = trecho.fim();
      const alvoHz = c.ritmo.alvoHz;
      bancada?.aoMedirTransicao?.({ ...medida, alvoHz });
      if (import.meta.env.DEV) console.info('[grimório] transição', { ...medida, alvoHz });
      // a luz cobre tudo: a próxima tela monta por baixo (onComplete, uma vez) e o 3D é desmontado
      void som?.encerrar(1600);
      const tSair = performance.now();
      sair();
      if (import.meta.env.DEV) console.info(`[grimório] onComplete devolveu em ${Math.round(performance.now() - tSair)} ms`);
      void veu.revelar({ tom: 'luz', ms: (T.dissolver * 1000) / lenta });
    };
    const cobrir = () => { coberto ??= veu.cobrir({ tom: 'luz', ms: ((T.pico - T.cobrir) * 1000) / lenta }); return coberto; };
    // segurança: se a cena travar no meio, o relógio de parede leva ao pico mesmo assim
    const seguranca = window.setTimeout(() => { void cobrir().then(pico); }, ((T.pico / lenta) * 1000) + 1500);
    c.entrarNaHistoria({ aoCobrir: () => { void cobrir(); }, aoPico: () => { void cobrir().then(pico); } })
      .catch(() => { void cobrir().then(pico); });
  }, [onSkip, onComplete, somLigado, bancada, nivel]);
  useEffect(() => () => { veuRef.current = null; }, []);

  useEffect(() => {
    if (estado.fase === 'pulado') entregar('pular');
    if (estado.fase === 'concluido') entregar('concluir');
  }, [estado.fase, entregar]);

  /* ---------------- abertura ---------------- */
  /** Inside a touch: the sound starts here when nothing started it before. */
  const ligarSom = useCallback(async () => {
    const som = somRef.current ??= comLegendas(criarSomGrimorio(), legendar);
    await som.iniciar();
    som.carregarTrilha();
    void som.prepararVoz('lenda');
    setSomLigado(som.iniciado && !som.mudo);
    return som;
  }, [legendar]);

  const abrir = useCallback(async () => {
    if (estado.fase !== 'poster' || ocupado) return;
    // o primeiro toque é o gesto que o iOS exige: sem prólogo antes, o som nasce aqui, e o próprio trinco já soa
    const iniciando = semSom && !somRef.current ? Promise.resolve() : ligarSom();
    enviar({ tipo: 'abrir' });
    const c = cenaRef.current;
    if (!c) { enviar({ tipo: 'aberto' }); return; }
    setOcupado(true);
    await iniciando;
    await c.abrir((evento, dur) => {
      const som = somRef.current;
      if (!som) return;
      if (evento === 'toque') som.cue('fecho.toque', { pan: 0.35 });
      else if (evento === 'giro') som.cue('fecho.giro', { pan: 0.35 });
      else if (evento === 'capa') som.cue('capa', { dur });
      else if (evento === 'luz') som.cue('luz.sobe');
    });
    setOcupado(false);
    enviar({ tipo: 'aberto' });
  }, [estado.fase, ocupado, semSom, ligarSom]);

  /* ---------------- lenda: a voz conduz a legenda; o toque adianta as duas ----------------
   * Cada oração aparece quando o narrador chega a ela, pelo relógio do próprio áudio (se a aba sai de vista, os dois
   * param juntos). Sem voz, os mesmos tempos correm um pouco mais depressa. */
  useEffect(() => {
    if (estado.fase !== 'lenda') return;
    const { fala, inicio, fim } = tempoDaOracao(estado.oracao);
    const som = somRef.current;
    const agora = som?.posicaoDaFala();
    const jaDizendo = agora?.id === fala && agora.t > inicio - 0.5 && agora.t < fim;
    const comVoz = jaDizendo || !!som?.falar(fala, inicio);
    const proxima = () => enviar({ tipo: 'oracao' });
    if (!comVoz) {
      som?.cue('lenda.linha');
      const id = window.setTimeout(proxima, Math.max(1300, (fim - inicio) * RITMO_SEM_VOZ * 1000));
      return () => window.clearTimeout(id);
    }
    let calou = 0;
    const id = window.setInterval(() => {
      const p = som?.posicaoDaFala();
      if (p?.id === fala) { if (p.t >= fim) proxima(); return; }
      // o narrador terminou o parágrafo: um respiro antes de seguir
      calou ||= performance.now();
      if (performance.now() - calou >= RESPIRO * 1000) proxima();
    }, 60);
    return () => window.clearInterval(id);
  }, [estado.fase, estado.oracao]);

  /** Lines of the other beats: the closing phrase, and silence for whoever hurries ahead. */
  useEffect(() => {
    const som = somRef.current;
    if (!som) return;
    const f = estado.fase;
    if (f === 'gesto' && som.posicaoDaFala()?.id.startsWith('lenda')) som.calar();
    if (f === 'conselho' || f === 'final') void som.prepararVoz('perguntas');
    if (f === 'final') som.falar('final');
  }, [estado.fase]);

  /* ---------------- som: aba oculta suspende; o botão alterna ---------------- */
  useEffect(() => {
    const vis = () => { void (document.hidden ? somRef.current?.suspender() : somRef.current?.retomar()); };
    document.addEventListener('visibilitychange', vis);
    // o som que veio da porta é dela: o modo estrito monta duas vezes, e a cena não pode calar o que não abriu
    return () => { document.removeEventListener('visibilitychange', vis); if (!somDaPorta) void somRef.current?.encerrar(300); };
  }, [somDaPorta]);
  const alternarSom = useCallback(() => {
    const som = somRef.current;
    if (som?.iniciado) { som.definirMudo(!som.mudo); setSomLigado(!som.mudo); return; }
    // quem entrou em silêncio e mudou de ideia: este toque abre o som, e a trilha entra se o livro já está aberto
    void ligarSom().then((novo) => { if (estado.fase !== 'poster') novo.cue('luz.sobe'); });
  }, [ligarSom, estado.fase]);

  const tocarFundo = useCallback(() => {
    // durante a transição, o toque acelera (a cena e o véu juntos)
    if (transicao) { cenaRef.current?.escalaTempo(Math.max(1, bancada?.velocidade ?? 1) * 2.5); veuRef.current?.acelerar(2.5); return; }
    if (estado.fase === 'perguntas') return;
    if (nivel === 'C' && estado.fase === 'poster') { void abrir(); return; }
    if (nivel === 'C') { enviar(avancarPorToqueSinal(estado)); return; }
    if (estado.fase === 'lenda') enviar({ tipo: 'oracao' });
  }, [estado, nivel, transicao, bancada, abrir]);

  /* ---------------- as perguntas, na mesma cena ---------------- */
  const temPerguntas = !!perguntas;
  const perguntar = useCallback((como: 'pular' | 'seguir') => {
    const c = cenaRef.current;
    aoPerguntar?.();
    somRef.current?.calar();
    void somRef.current?.prepararVoz('perguntas');
    if (como === 'seguir') { void c?.irPara('perguntas', 1.8); enviar({ tipo: 'perguntar' }); return; }
    // quem pula cai no livro aberto com o Selo desperto: a noite cobre a mudança
    setOcupado(true);
    const veu = criarVeu();
    void veu.cobrir({ tom: 'noite', ms: 220 }).then(async () => {
      enviar({ tipo: 'perguntar' });
      if (c) await Promise.race([c.prontoParaPerguntas(), new Promise((r) => window.setTimeout(r, 2500))]);
      setOcupado(false);
      await veu.revelar({ tom: 'noite', ms: 420, mesmaCena: true });
    });
  }, [aoPerguntar]);
  const concluirPerguntas = useCallback(() => {
    if (entregue.current) return;
    setDespedida(true);
    const disse = somRef.current?.falar('personagem');
    window.setTimeout(() => enviar({ tipo: 'comecar' }), disse ? 2100 : 1500);
  }, []);
  const falarPergunta = useCallback((id: FalaId) => {
    const som = somRef.current;
    if (!som?.iniciado) return;
    void som.prepararVoz('perguntas').then((ha) => { if (ha && !entregue.current) som.falar(id); });
  }, []);

  const pular = useCallback(() => { if (ocupado && estado.fase !== 'abrindo') return; if (temPerguntas) perguntar('pular'); else enviar({ tipo: 'pular' }); }, [temPerguntas, perguntar, ocupado, estado.fase]);
  const comecar = useCallback(() => {
    if (temPerguntas) { somRef.current?.cue('final.botao'); perguntar('seguir'); return; }
    if (!somRef.current && bancada?.inicio === 'final') {
      // ensaio que começou no final: o toque do Começar é o gesto que libera o áudio
      void ligarSom();
    }
    somRef.current?.cue('final.botao'); enviar({ tipo: 'comecar' });
  }, [bancada, ligarSom, temPerguntas, perguntar]);

  /* ---------------- gestos (níveis A e B): câmera, convite, dedo e alternativa de toque ---------------- */
  const em3D = nivel !== 'C' && pronta;
  const elementoGesto: ElementoCerimonia | null = estado.fase === 'gesto' ? elementoAtual(estado) : null;
  const gesto = useRef<{
    sulco: EstadoSulco; segurar: EstadoSegurar; amostras: Amostra[]; direcao: -1 | 0 | 1; pan: number; levanta: number;
    ponteiro: number | null; t: number; inicio: { x: number; y: number; t: number } | null; arrastou: boolean; ocupado: boolean;
  }>({ sulco: SULCO_INICIAL, segurar: SEGURAR_INICIAL, amostras: [], direcao: 1, pan: 0.35, levanta: 0, ponteiro: null, t: 0, inicio: null, arrastou: false, ocupado: false });
  const superficieAtiva = em3D && !!elementoGesto;
  const superficieRef = useRef<HTMLDivElement | null>(null);

  const despertar = useCallback(async (el: ElementoCerimonia) => {
    const c = cenaRef.current; const g = gesto.current;
    if (g.ocupado) return;
    g.ocupado = true;
    const som = somRef.current;
    som?.continuo('agua', 0); som?.continuo('terra', 0);
    if (c && el === 'agua') { som?.cue('agua.solta'); await c.agua.concluir(c.anima); }
    else if (c && el === 'terra') { c.tremer(0); som?.cue('terra.firma'); await c.terra.concluir(c.anima); }
    else if (c && el === 'ar') {
      som?.continuo('ar', 0.8);
      await c.ar.concluir(c.anima, () => { som?.continuo('ar', 0); som?.cue('ar.assenta'); });
    }
    else if (c && el === 'fogo') {
      som?.cue('fogo.risco', { forca: 1, pan: g.pan });
      await c.fogo.acender(c.anima, g.direcao, () => som?.cue('fogo.assenta'));
    }
    else if (c) await c.revelarTinta(el);
    enviar({ tipo: 'despertou', elemento: el });
  }, []);

  useEffect(() => {
    const c = cenaRef.current;
    if (!em3D || !c || !elementoGesto) return;
    if (estado.indice === 0) void c.irPara('gesto', 1.6);
    gesto.current = { sulco: SULCO_INICIAL, segurar: SEGURAR_INICIAL, amostras: [], direcao: 1, pan: 0.35, levanta: 0, ponteiro: null, t: 0, inicio: null, arrastou: false, ocupado: false };
    if (elementoGesto === 'fogo') { c.fogo.mostrar(); return; }
    if (elementoGesto === 'ar') {
      // a câmera abre um pouco para o canto da página caber no quadro
      c.ar.mostrar(); void c.irPara('gestoAr', 1.2);
      return () => somRef.current?.continuo('ar', 0);
    }
    if (elementoGesto === 'terra') {
      // o segurar anda dentro do laço de render (antesDoQuadro), no mesmo quadro que desenha as pedras
      c.terra.mostrar();
      return () => { c.tremer(0); somRef.current?.continuo('terra', 0); };
    }
    if (elementoGesto !== 'agua') return;
    c.agua.mostrar();
    somRef.current?.cue('gota.convite');
    // a gota volta a chamar a cada 8 s enquanto ninguém a pega; a voz da água se cala se o dedo para
    const convite = window.setInterval(() => {
      const g = gesto.current;
      if (g.sulco.progresso === 0 && g.ponteiro === null && !g.ocupado) somRef.current?.cue('gota.convite');
    }, 8000);
    const silencio = window.setInterval(() => { if (performance.now() - gesto.current.t > 160) somRef.current?.continuo('agua', 0); }, 100);
    return () => { window.clearInterval(convite); window.clearInterval(silencio); somRef.current?.continuo('agua', 0); };
  }, [em3D, elementoGesto, estado.indice, despertar]);

  /** The touch alternative: one tap and the element completes through its own animation. */
  const automatico = useCallback(async () => {
    const c = cenaRef.current; const el = elementoGesto;
    if (!el || gesto.current.ocupado) return;
    if (!c || nivel === 'C') { enviar({ tipo: 'despertou', elemento: el }); return; }
    if (el === 'agua') {
      gesto.current.ocupado = true;
      gesto.current.t = performance.now();
      await c.agua.automatico(c.anima, (_k, vel) => { gesto.current.t = performance.now(); somRef.current?.continuo('agua', Math.min(1, vel * 0.8)); });
      gesto.current.ocupado = false;
    } else if (el === 'ar') {
      // a ponta sobe sozinha até o vento pegar
      gesto.current.ocupado = true;
      await c.anima.animar({ de: gesto.current.levanta, para: 0.7, duracao: 0.55, aplicar: (k) => { c.ar.definir(k); somRef.current?.continuo('ar', k); } });
      gesto.current.ocupado = false;
    } else if (el === 'fogo') {
      // o risco sozinho: faíscas correm o fio de dentro para fora, e ele acende
      gesto.current.ocupado = true;
      await c.anima.animar({ de: 0, para: 1, duracao: 0.28, aplicar: (k) => c.fogo.faisca(TRACO_FOGO.de.x + (TRACO_FOGO.ate.x - TRACO_FOGO.de.x) * k, TRACO_FOGO.de.y + (TRACO_FOGO.ate.y - TRACO_FOGO.de.y) * k, 1) });
      gesto.current.direcao = 1;
      gesto.current.ocupado = false;
    } else if (el === 'terra') {
      // as pedras sobem num tempo só, com o mesmo ronco e tremor do segurar
      gesto.current.ocupado = true;
      const de = gesto.current.segurar.progresso;
      await c.anima.animar({ de, para: 1, duracao: 1.0 * (1 - de) + 0.15, aplicar: (k) => { c.terra.definir(k, true); c.tremer(k); somRef.current?.continuo('terra', k); } });
      gesto.current.ocupado = false;
    }
    await despertar(el);
  }, [elementoGesto, nivel, despertar]);

  /* ---------------- o dedo: fila nativa, aplicada no laço de render antes do quadro ----------------
   * Os eventos de ponteiro só anotam (com todos os pontos agrupados e o ponto previsto); quem age é o laço,
   * no começo do próximo quadro, antes de qualquer movimento ou desenho: o toque aparece no quadro seguinte
   * ao evento, sem passar pelo estado do React. Nada é alocado por evento além do que o navegador entrega. */
  const tocar = useCallback((c: ControleGrimorio3D, x: number, y: number, id: number, t: number) => {
    const g = gesto.current;
    if (g.ocupado || !elementoGesto) return;
    const ponto = c.projetarNaPagina(x, y);
    // resposta visual no contato, antes de qualquer regra do gesto
    if (ponto) c.toque.tocar(ponto.x, ponto.y);
    if (elementoGesto === 'ar') {
      if (g.ponteiro !== null) { g.ponteiro = null; void c.ar.cair(c.anima); somRef.current?.continuo('ar', 0); return; }
      // generoso: o canto e uns 4 cm em volta dele começam o puxar
      if (!ponto || Math.hypot(ponto.x - c.ar.canto.x, ponto.y - c.ar.canto.y) > 0.045) return;
      g.ponteiro = id; g.inicio = { x, y, t }; g.arrastou = false; g.levanta = 0;
      return;
    }
    if (elementoGesto === 'fogo') {
      if (g.ponteiro !== null) { g.ponteiro = null; g.amostras = []; return; }
      if (!ponto) return;
      g.ponteiro = id; g.amostras = [{ x: ponto.x, y: ponto.y, t }]; g.inicio = { x, y, t }; g.arrastou = false;
      c.fogo.faisca(ponto.x, ponto.y, 0.3);
      return;
    }
    if (elementoGesto === 'terra') {
      if (g.ponteiro !== null) { g.segurar = largar(g.segurar); g.ponteiro = null; return; }
      // generoso: qualquer ponto a ~3 cm da pedra (o quadrante inteiro) começa o segurar
      if (!ponto || Math.hypot(ponto.x - c.terra.centro.x, ponto.y - c.terra.centro.y) > 0.032) return;
      g.segurar = pressionar(g.segurar); g.ponteiro = id; g.inicio = { x, y, t }; g.arrastou = false;
      return;
    }
    if (g.ponteiro !== null) {
      // segundo dedo: cancela o gesto, sem perder o que já foi feito
      g.sulco = soltarSulco(g.sulco); g.ponteiro = null; c.agua.definir(g.sulco.progresso, false); somRef.current?.continuo('agua', 0);
      return;
    }
    if (!ponto) return;
    const s = iniciarSulco(g.sulco, ARCO_AGUA, ponto);
    if (!s.ativo) return;
    g.sulco = s; g.ponteiro = id; g.t = t; g.inicio = { x, y, t }; g.arrastou = false;
    c.agua.definir(s.progresso, true);
  }, [elementoGesto]);

  const mover = useCallback((c: ControleGrimorio3D, x: number, y: number, id: number, t: number) => {
    const g = gesto.current;
    if (g.ponteiro !== id) return;
    if (g.inicio && Math.hypot(x - g.inicio.x, y - g.inicio.y) > 8) g.arrastou = true;
    if (elementoGesto === 'ar' && g.inicio) {
      g.levanta = progressoLevantar(y - g.inicio.y, window.innerHeight);
      c.ar.definir(g.levanta);
      somRef.current?.continuo('ar', g.levanta);
      return;
    }
    const ponto = c.projetarNaPagina(x, y);
    if (!ponto) return;
    c.toque.seguir(ponto.x, ponto.y);
    if (elementoGesto === 'fogo') {
      const ant = g.amostras[g.amostras.length - 1];
      const vel = ant ? Math.hypot(ponto.x - ant.x, ponto.y - ant.y) / Math.max(0.004, (t - ant.t) / 1000) : 0;
      g.amostras.push({ x: ponto.x, y: ponto.y, t });
      // as faíscas saem do dedo, mais vivas quanto mais rápido o risco
      c.fogo.faisca(ponto.x, ponto.y, Math.min(1, vel / 0.3));
      g.pan = Math.max(-1, Math.min(1, (x / window.innerWidth) * 2 - 1));
      return;
    }
    if (elementoGesto === 'terra') return;
    const s = moverSulco(g.sulco, ARCO_AGUA, ponto);
    if (s.progresso > g.sulco.progresso) {
      // velocidade em "sulcos por segundo": 1 = o arco inteiro em um segundo
      const vel = (s.progresso - g.sulco.progresso) / Math.max(0.004, (t - g.t) / 1000);
      somRef.current?.continuo('agua', Math.min(1, vel / 1.2));
      g.t = t;
    }
    g.sulco = s;
    c.agua.definir(s.progresso, !s.concluido);
    if (s.concluido) { g.ponteiro = null; void despertar('agua'); }
  }, [despertar, elementoGesto]);

  /** The predicted point (pointer prediction, where the browser offers it) only moves what is drawn, never the rule. */
  const prever = useCallback((c: ControleGrimorio3D, x: number, y: number, id: number) => {
    const g = gesto.current;
    if (g.ponteiro !== id || g.ocupado) return;
    if (elementoGesto === 'ar' && g.inicio) { c.ar.definir(Math.max(g.levanta, progressoLevantar(y - g.inicio.y, window.innerHeight))); return; }
    const ponto = c.projetarNaPagina(x, y);
    if (!ponto) return;
    c.toque.seguir(ponto.x, ponto.y);
    if (elementoGesto === 'agua' && g.sulco.ativo) {
      const s = moverSulco(g.sulco, ARCO_AGUA, ponto);
      // a gota pode ir até um pouco à frente do dedo, nunca concluir por previsão
      if (s.progresso > g.sulco.progresso && !s.concluido) c.agua.definir(Math.min(s.progresso, g.sulco.progresso + 0.06), true);
    }
  }, [elementoGesto]);

  const soltar = useCallback((c: ControleGrimorio3D, x: number, y: number, id: number, t: number, cancelado: boolean) => {
    const g = gesto.current;
    if (g.ponteiro !== id) return;
    g.ponteiro = null;
    const toqueCurto = (ms: number) => !cancelado && !g.arrastou && !!g.inicio && t - g.inicio.t < ms;
    if (elementoGesto === 'ar') {
      if (levantouOSuficiente(g.levanta)) { void despertar('ar'); return; }
      if (toqueCurto(350)) { void automatico(); return; }
      somRef.current?.continuo('ar', 0);
      void c.ar.cair(c.anima);
      return;
    }
    if (elementoGesto === 'fogo') {
      const r = avaliarRisco(TRACO_FOGO, g.amostras);
      g.amostras = [];
      if (r.aceso) { g.direcao = r.direcao; void despertar('fogo'); return; }
      // um toque curto perto da brasa é a alternativa; um risco fraco só faz a brasa piscar
      const ponto = c.projetarNaPagina(x, y);
      const pertoDaBrasa = ponto && Math.hypot(ponto.x - TRACO_FOGO.de.x, ponto.y - TRACO_FOGO.de.y) < 0.022;
      if (pertoDaBrasa && toqueCurto(350)) { void automatico(); return; }
      if (g.arrastou) { c.fogo.falhar(); somRef.current?.cue('fogo.risco', { forca: Math.max(0.2, r.cobertura * 0.6), pan: g.pan }); }
      return;
    }
    if (elementoGesto === 'terra') {
      g.segurar = largar(g.segurar);
      // um toque curto (soltou antes de 300 ms) é a alternativa: as pedras sobem sozinhas
      if (!cancelado && g.inicio && t - g.inicio.t < 300) void automatico();
      return;
    }
    g.sulco = soltarSulco(g.sulco);
    c.agua.definir(g.sulco.progresso, false);
    somRef.current?.continuo('agua', 0);
    // um toque curto na gota (sem arrastar) é a alternativa: ela corre sozinha
    if (toqueCurto(350)) void automatico();
  }, [automatico, elementoGesto, despertar]);

  // a lógica mais recente, lida pelo laço (que é registrado uma vez só)
  const logica = useRef({ tocar, mover, prever, soltar, elementoGesto, estado, em3D });
  logica.current = { tocar, mover, prever, soltar, elementoGesto, estado, em3D };

  /** Pending pointer events: a fixed ring of reusable records (0 down, 1 move, 2 up, 3 cancel). */
  const fila = useRef<{ itens: { tipo: number; id: number; x: number; y: number; t: number }[]; n: number; previsto: { id: number; x: number; y: number } | null }>({
    itens: Array.from({ length: 96 }, () => ({ tipo: 0, id: 0, x: 0, y: 0, t: 0 })), n: 0, previsto: null,
  });

  useEffect(() => {
    const el = superficieRef.current;
    if (!el) return;
    const f = fila.current;
    const anotar = (tipo: number, e: PointerEvent) => {
      // fila cheia: o último movimento é substituído (nunca perde um down ou um up)
      const i = f.n < f.itens.length ? f.n++ : f.itens.length - 1;
      const it = f.itens[i];
      it.tipo = tipo; it.id = e.pointerId; it.x = e.clientX; it.y = e.clientY; it.t = e.timeStamp;
    };
    const baixo = (e: PointerEvent) => {
      if (e.isPrimary) { try { el.setPointerCapture(e.pointerId); } catch { /* ponteiro sintético ou já solto */ } }
      anotar(0, e);
    };
    const move = (e: PointerEvent) => {
      const agrupados = typeof e.getCoalescedEvents === 'function' ? e.getCoalescedEvents() : [];
      if (agrupados.length > 1) for (const a of agrupados) anotar(1, a); else anotar(1, e);
      const previstos = typeof e.getPredictedEvents === 'function' ? e.getPredictedEvents() : [];
      const p = previstos.length ? previstos[previstos.length - 1] : null;
      if (p) { f.previsto ??= { id: 0, x: 0, y: 0 }; f.previsto.id = e.pointerId; f.previsto.x = p.clientX; f.previsto.y = p.clientY; }
      else if (f.previsto) f.previsto.id = -1;
    };
    const cima = (e: PointerEvent) => anotar(2, e);
    const cancela = (e: PointerEvent) => anotar(3, e);
    el.addEventListener('pointerdown', baixo);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', cima);
    el.addEventListener('pointercancel', cancela);
    return () => {
      el.removeEventListener('pointerdown', baixo);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', cima);
      el.removeEventListener('pointercancel', cancela);
      f.n = 0;
    };
  }, [superficieAtiva]);

  /* ---------------- o laço: entrada, Terra e alvos acessíveis, antes de cada quadro ---------------- */
  useEffect(() => {
    const c = cenaRef.current;
    if (!pronta || !c) return;
    let conta = 0;
    const posicionar = (botao: HTMLButtonElement | null, x: number, y: number, lado?: number) => {
      if (!botao) return;
      botao.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      if (lado !== undefined) { botao.style.width = `${lado.toFixed(0)}px`; botao.style.height = `${lado.toFixed(0)}px`; }
      botao.style.visibility = 'visible';
    };
    return c.antesDoQuadro((agora, dtMs) => {
      const L = logica.current;
      const f = fila.current;
      if (f.n > 0) {
        // latência medida do evento mais antigo deste lote até o quadro que o aplica
        c.ritmo.entrada(Math.max(0, agora - f.itens[0].t));
        for (let i = 0; i < f.n; i += 1) {
          const it = f.itens[i];
          if (it.tipo === 0) L.tocar(c, it.x, it.y, it.id, it.t);
          else if (it.tipo === 1) L.mover(c, it.x, it.y, it.id, it.t);
          else L.soltar(c, it.x, it.y, it.id, it.t, it.tipo === 3);
        }
        f.n = 0;
        if (f.previsto && f.previsto.id >= 0) { L.prever(c, f.previsto.x, f.previsto.y, f.previsto.id); f.previsto.id = -1; }
      }
      // Terra: o segurar anda com o tempo real do quadro
      if (L.elementoGesto === 'terra' && L.em3D) {
        const g = gesto.current;
        if (!g.ocupado) {
          g.segurar = passoSegurar(g.segurar, dtMs);
          const k = g.segurar.progresso;
          c.terra.definir(k, g.segurar.segurando);
          c.tremer(g.segurar.segurando ? k : k * 0.3);
          somRef.current?.continuo('terra', k);
          if (g.segurar.concluido) { g.ponteiro = null; void despertar('terra'); }
        }
      }
      // alvos acessíveis (teclado e leitor de tela): a cada 6 quadros basta
      conta = (conta + 1) % 6;
      if (conta !== 0) return;
      if (L.estado.fase === 'poster') {
        const p = c.posicaoNaTela('cabecaFecho');
        if (p) posicionar(alvoFechoRef.current, p.x, p.y, Math.max(56, p.raio * 2.4));
      }
      const el = L.elementoGesto;
      if (el && L.em3D) {
        const p = el === 'agua' ? c.naTela(c.agua.posicaoGota())
          : el === 'terra' ? c.naTela(c.terra.posicaoPedra())
          : el === 'fogo' ? c.naTela(c.fogo.posicaoBrasa())
          : c.naTela(c.ar.posicaoCanto());
        posicionar(alvoGestoRef.current, p.x, p.y);
      }
    });
  }, [pronta, despertar]);

  /* ---------------- Conselho: o Selo se completa e a luz desce ao fecho; depois a tela final ---------------- */
  useEffect(() => {
    if (estado.fase !== 'conselho') return;
    const c = cenaRef.current;
    let vivo = true;
    if (c && em3D) {
      somRef.current?.cue('selo.completo');
      // a câmera visita o fecho enquanto a luz desce e as cavidades acendem; depois recua para o quadro final
      const visita = window.setTimeout(() => { if (vivo) void c.irPara('fecho', 1.1); }, 550);
      void (async () => {
        await c.conselho();
        if (!vivo) return;
        await c.irPara('final', 2.0);
        if (vivo) enviar({ tipo: 'conselhoAssentou' });
      })();
      return () => { vivo = false; window.clearTimeout(visita); };
    }
    enviar({ tipo: 'conselhoAssentou' });
    return () => { vivo = false; };
  }, [estado.fase, em3D]);


  /* ---------------- bancada: começar no quadro final (o livro aberto, o Selo completo) para ensaiar a transição ---------------- */
  useEffect(() => {
    if (bancada?.inicio !== 'final' || !pronta) return;
    const c = cenaRef.current;
    if (!c) return;
    let vivo = true;
    void (async () => {
      c.escalaTempo(14);
      await c.abrir();
      if (!vivo) return;
      for (const el of ORDEM_CERIMONIA) { c.livro.tinta[el].value = 1; c.livro.brilho[el].value = 0.35; c.livro.fecho[el].value = 1; }
      await c.irPara('final', 0.05);
      c.escalaTempo(1);
      if (!vivo) return;
      const sinais: SinalGrimorio[] = [{ tipo: 'abrir' }, { tipo: 'aberto' }, { tipo: 'lendaLida' }, ...ORDEM_CERIMONIA.map((elemento) => ({ tipo: 'despertou', elemento }) as SinalGrimorio), { tipo: 'conselhoAssentou' }];
      for (const sinal of sinais) enviar(sinal);
    })();
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pronta]);

  /* ---------------- a próxima tela já decodificada antes da transição (o fundo das perguntas) ---------------- */
  useEffect(() => {
    if (estado.fase !== 'final') return;
    const img = new Image();
    img.src = '/intro/final-390.webp';
    void img.decode?.().catch(() => undefined);
  }, [estado.fase]);

  /* ---------------- texto na tela ---------------- */
  const lenda = estado.fase === 'lenda' ? oracoesVisiveis(estado.oracao) : null;
  const elemento = elementoAtual(estado);
  const instrucao = estado.fase === 'poster' ? TEXTO.abrir
    : estado.fase === 'gesto' && elemento ? INSTRUCAO[elemento].gesto
    : null;

  return (
    <section className="grimorio" data-fase={estado.fase} data-nivel={nivel} data-pronta={pronta} data-transicao={transicao ? 'historia' : undefined} data-despedida={despedida || undefined} aria-labelledby="grimorio-titulo" inert={coberta}>
      <h2 id="grimorio-titulo" className="sr-only">{TEXTO.titulo}</h2>
      <div className="grimorio-poster" aria-hidden="true" />
      {nivel !== 'C' ? <div ref={palcoRef} className="grimorio-palco" aria-hidden="true" /> : null}
      {nivel === 'C' && !encerrado(estado) && estado.fase !== 'final' && estado.fase !== 'perguntas'
        ? <button type="button" className="grimorio-toque" onClick={tocarFundo} aria-label={estado.fase === 'poster' ? TEXTO.abrirRotulo : elementoAtual(estado) ? INSTRUCAO[elementoAtual(estado)!].alvo : TEXTO.avancar} />
        : <div className="grimorio-toque" onClick={tocarFundo} aria-hidden="true" />}

      {pronta && nivel !== 'C' && estado.fase === 'poster' ? (
        <button
          ref={alvoFechoRef}
          type="button"
          className="grimorio-alvo"
          style={{ left: 0, top: 0, visibility: 'hidden' }}
          onClick={() => void abrir()}
        >
          <span className="sr-only">{TEXTO.abrirRotulo}</span>
        </button>
      ) : null}

      {superficieAtiva ? <div ref={superficieRef} className="grimorio-gesto" aria-hidden="true" /> : null}
      {superficieAtiva && elementoGesto ? (
        <button
          ref={alvoGestoRef}
          type="button"
          className="grimorio-alvo"
          data-passa="sim"
          style={{ left: 0, top: 0, width: 56, height: 56, visibility: 'hidden' }}
          onClick={() => void automatico()}
        >
          <span className="sr-only">{INSTRUCAO[elementoGesto].alvo}</span>
        </button>
      ) : null}

      <div className="grimorio-topo">
        {somDaPorta || semSom || somRef.current ? <button type="button" className="grimorio-pilula" onClick={alternarSom}>{somLigado ? TEXTO.somDesligar : TEXTO.somLigar}</button> : <span />}
        {!encerrado(estado) && estado.fase !== 'final' && estado.fase !== 'perguntas' ? <button type="button" className="grimorio-pilula" onClick={pular}>{TEXTO.pular}</button> : null}
      </div>

      {lenda ? (
        <div className="grimorio-lenda" key={lenda.paragrafo} aria-live="polite">
          <span className="sr-only">{LENDA_INTEIRA[lenda.paragrafo]}</span>
          {/* uma oração por linha, centrada; as que ainda não apareceram já guardam o lugar (nada pula) */}
          <p className="grimorio-oracoes" aria-hidden="true">
            {LENDA[lenda.paragrafo].map((oracao, i) => (
              <span key={oracao} className="grimorio-oracao" data-visivel={i < lenda.ate}>{oracao}</span>
            ))}
          </p>
        </div>
      ) : null}

      {estado.fase === 'perguntas' && !despedida && perguntas ? perguntas({ cena: em3D ? cenaRef.current : null, despertou: estado.despertos.length === ORDEM_CERIMONIA.length, falar: falarPergunta, concluir: concluirPerguntas }) : null}
      {despedida ? <div className="grimorio-lenda grimorio-despedida" role="status"><p className="grimorio-frase">{TEXTO.despedida}</p></div> : null}

      {(estado.fase === 'final' || transicao) && !despedida ? (
        <div className="grimorio-lenda grimorio-final">
          <p className="grimorio-frase">{TEXTO.frase}</p>
          <span className="grimorio-filete" aria-hidden="true" />
          <p className="grimorio-nome">{TEXTO.nome}</p>
        </div>
      ) : null}

      {/* rodapé, de cima para baixo: legenda do som, elemento da vez, o gesto, a alternativa de toque */}
      <div className="grimorio-base">
        {legendaSom ? <p className="grimorio-legenda-som" key={legendaSom.chave} aria-hidden="true">[{legendaSom.texto}]</p> : null}
        {estado.fase === 'gesto' && elemento ? (
          <p className="grimorio-elemento" style={{ color: ELEMENTO[elemento].acento }}>{NOME_ELEMENTO[elemento]}</p>
        ) : null}
        {instrucao ? <p className="grimorio-instrucao" aria-live="polite">{instrucao}</p> : null}
        {estado.fase === 'gesto' && elemento ? <p className="grimorio-alternativa">{INSTRUCAO[elemento].toque}</p> : null}
        {estado.fase === 'lenda' || (nivel === 'C' && !encerrado(estado) && estado.fase !== 'final' && estado.fase !== 'perguntas') ? <p className="grimorio-alternativa">{TEXTO.avancar}</p> : null}
        {(estado.fase === 'final' || transicao) && !despedida ? <button type="button" className="ds-botao grimorio-comecar" data-tipo="primario" onClick={comecar} disabled={transicao}>{TEXTO.comecar}</button> : null}
      </div>
      <p className="sr-only" aria-live="polite">{TEXTO.progresso(estado.despertos.length)}</p>
    </section>
  );
}

/** Wraps the sound so every cue, and every gesture voice as it starts, also shows its caption. */
function comLegendas(som: SomGrimorio, legendar: (texto: string) => void): SomGrimorio {
  const ativos = new Set<string>();
  const embrulho: SomGrimorio = Object.create(som);
  embrulho.cue = (id, p) => {
    som.cue(id, p);
    const texto = id === 'fogo.risco' && (p?.forca ?? 1) < 0.8 ? LEGENDA_RISCO_FRACO : LEGENDA_SOM[id];
    if (texto) legendar(texto);
  };
  embrulho.continuo = (nome, valor) => {
    som.continuo(nome, valor);
    if (valor > 0.05 && !ativos.has(nome)) { ativos.add(nome); legendar(LEGENDA_CONTINUO[nome]); }
    else if (valor <= 0.02) ativos.delete(nome);
  };
  return embrulho;
}

/** The static version moves one beat per tap; this turns that into the signal the reducer expects. */
function avancarPorToqueSinal(estado: EstadoGrimorio): SinalGrimorio {
  const proximo = avancarPorToque(estado, TOTAL_ORACOES);
  if (proximo.fase === 'final' && estado.fase === 'conselho') return { tipo: 'conselhoAssentou' };
  if (estado.fase === 'poster') return { tipo: 'abrir' };
  if (estado.fase === 'abrindo') return { tipo: 'aberto' };
  if (estado.fase === 'lenda') return { tipo: 'lendaLida' };
  const el = elementoAtual(estado);
  if (el) return { tipo: 'despertou', elemento: el };
  return { tipo: 'comecar' };
}

export default GrimorioCena;
