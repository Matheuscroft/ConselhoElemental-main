import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from 'react';
import { Contagem } from '@/components/motion/Contagem';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import { Mago } from '@/components/personagem/Mago';
import { tocarToque } from '@/lib/audio';
import { AURA } from '@/lib/design/palette';
import {
  ANEL,
  CARTAO_INICIO,
  CARTAO_PASSO,
  CARTOES,
  CENTRO_DO_MAGO,
  ROTEIRO,
  TOQUES,
  cartoesEm,
  elementoDominante,
  fracaoAntesValida,
  fracaoDoAnelEm,
  nivelEm,
  niveisDosElementos,
} from '@/lib/cerimonia/nivel';
import { lerPersonagem } from '@/lib/personagem/personagem';
import { HEXAGONO } from '@/components/quests/BrasaoDaTrilha';
import { useAppStore } from '@/stores/appStore';
import type { CenaDaAscensao, LayoutDaAscensao } from './ascensao-cena';
import './cerimonia-de-nivel.css';

export interface CerimoniaDeNivelProps {
  readonly de: number;
  readonly para: number;
  /** Mastery title of the new level. */
  readonly titulo: string;
  /** How far through the new level the mage already is (0..1). */
  readonly fracao: number;
  /** How far through the level just beaten the mage was before the gain (0..1); the ring starts here. */
  readonly fracaoAntes?: number;
  /** XP still missing for the next level. */
  readonly faltam: number;
  readonly onFechar: () => void;
}

type ModoDoWebgl = 'carregando' | 'webgl' | 'css';

/** The ring of the sanctuary (`AnelXp`): same ellipse, same path, normalised to a length of 1. */
const CAMINHO_DO_ANEL = 'M100 30A98 14 0 1 1 100 2A98 14 0 1 1 100 30';
const BRILHO = 0.07;
const PONTA = 0.012;
/** The loop (the ring, the ticks and the WebGL light) runs until the cards are in. */
const FIM_DO_LOOP = ROTEIRO.cartoes;
const OURO = '#ffd45a';

/**
 * The portrait's gothic arch (ogival top, straight base) as points in percent of
 * its box. `escala` grows it around the centre: the wipe opens from a bigger copy
 * of the same polygon, so the two interpolate point by point.
 */
const PONTOS_DO_ARCO = (() => {
  const mola = 38;
  const ay = mola / Math.sin(Math.PI / 3);
  const passos = 9;
  const direita = Array.from({ length: passos }, (_, i) => {
    const o = (i / (passos - 1)) * (Math.PI / 3);
    return { x: 100 * Math.cos(o), y: mola - ay * Math.sin(o) };
  });
  const esquerda = direita.map((q) => ({ x: 100 - q.x, y: q.y }));
  // Left side up, left arc to the apex, right arc down, right side down.
  return [{ x: 0, y: 100 }, ...esquerda, ...direita.slice(0, -1).reverse(), { x: 100, y: 100 }];
})();
const poligono = (escala: number) =>
  `polygon(${PONTOS_DO_ARCO.map((q) => `${(50 + (q.x - 50) * escala).toFixed(2)}% ${(50 + (q.y - 50) * escala).toFixed(2)}%`).join(', ')})`;
const ARCO = poligono(1);
const ARCO_ABERTO = poligono(1.6);
const caminhoDoArco = (escala: number) =>
  `M${PONTOS_DO_ARCO.map((q) => `${(50 + (q.x - 50) * escala).toFixed(2)} ${(50 + (q.y - 50) * escala).toFixed(2)}`).join('L')}Z`;
const CAMINHO_ARCO = caminhoDoArco(1);
const CAMINHO_ARCO_INTERNO = caminhoDoArco(0.93);

/** Deterministic noise: the same ceremony always looks the same. */
const ruido = (i: number, k: number) => ((Math.sin((i + 1) * k) * 43758.5453) % 1 + 1) % 1;

/** Gold motes thrown from both sides. */
const CORES_DO_CONFETE = [OURO, '#fff1c2', '#e9c880', '#d5b66f', '#fff8e6'] as const;
const CONFETES = Array.from({ length: 30 }, (_, i) => {
  const lado = i % 2 ? 1 : -1;
  return {
    lado,
    dx: lado * (50 + ruido(i, 12.9898) * 150),
    sobe: -(110 + ruido(i, 78.233) * 190),
    cai: 60 + ruido(i, 37.719) * 160,
    giro: (ruido(i, 4.581) - 0.5) * 900,
    tam: 3 + Math.round(ruido(i, 9.131) * 4),
    cor: CORES_DO_CONFETE[i % CORES_DO_CONFETE.length],
    atraso: Math.round(ruido(i, 21.17) * 420),
  };
});

/** Sparks of the CSS version of the burst (no WebGL): direction in degrees, distance in px. */
const FAISCAS_CSS = Array.from({ length: 16 }, (_, i) => ({ ang: (360 / 16) * i + (i % 2 ? 7 : -7), dist: 120 + ruido(i, 31.3) * 140 }));

/** The slow gold dust of the final frame (CSS only, so it needs no loop). */
const POEIRA = Array.from({ length: 16 }, (_, i) => ({
  x: 4 + ruido(i, 17.3) * 92,
  y: 8 + ruido(i, 53.9) * 84,
  tam: 2 + Math.round(ruido(i, 8.7) * 2),
  sobe: 40 + ruido(i, 29.1) * 90,
  lado: (ruido(i, 3.3) - 0.5) * 30,
  ciclo: 5 + ruido(i, 61.7) * 5,
  atraso: ruido(i, 13.7) * 6,
}));

const ms = (n: number) => `${n}ms`;

interface TracosDoAnel {
  readonly fioRef: RefObject<SVGPathElement | null>;
  readonly recorteRef: RefObject<SVGPathElement | null>;
  readonly pontaRef: RefObject<SVGPathElement | null>;
}

/** The ring as an SVG: track, fill, glint (seen only through the fill) and tip. `fracao` is only the first paint; the loop moves it. */
function AnelSvg({ fracao, mascara, fioRef, recorteRef, pontaRef }: TracosDoAnel & { fracao: number; mascara: string }) {
  return (
    <svg className="cn-anel" viewBox="0 0 200 32" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <defs>
        <mask id={mascara} maskUnits="userSpaceOnUse" x={-4} y={-4} width={208} height={40}>
          <path ref={recorteRef} className="cn-anel__recorte" pathLength={1} d={CAMINHO_DO_ANEL}
            strokeDasharray="1 1" strokeDashoffset={1 - fracao} />
        </mask>
      </defs>
      <path className="cn-anel__trilho" pathLength={1} d={`${CAMINHO_DO_ANEL}Z`} />
      <path ref={fioRef} className="cn-anel__fio" pathLength={1} d={CAMINHO_DO_ANEL}
        strokeDasharray="1 1" strokeDashoffset={1 - fracao} />
      <g mask={`url(#${mascara})`}>
        <path className="cn-anel__brilho" pathLength={1} d={CAMINHO_DO_ANEL}
          strokeDasharray={`${BRILHO} ${1 - BRILHO}`} />
      </g>
      <path ref={pontaRef} className="cn-anel__ponta" pathLength={1} d={CAMINHO_DO_ANEL}
        strokeDasharray={`${PONTA} ${1 - PONTA}`} strokeDashoffset={PONTA - fracao} />
    </svg>
  );
}

/** The hexagonal level seal: deep navy enamel, an embossed gold frame, an inner fillet and the number. */
function Selo({ numero, novo, grande }: { numero: number; novo: boolean; grande?: boolean }) {
  const id = `cn-selo-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const vertices = [[80, 10], [140, 45], [140, 115], [80, 150], [20, 115], [20, 45]] as const;
  const recuo = (k: number) => `translate(80 80) scale(${k}) translate(-80 -80)`;
  return (
    <div className="cn-selo" data-grande={grande ? 'true' : 'false'} aria-hidden="true">
      <div key={numero} className="cn-selo__giro" data-novo={novo}>
        <svg className="cn-selo__svg" viewBox="8 2 144 156" focusable="false">
          <defs>
            <linearGradient id={`${id}-latao`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#fff1c2" />
              <stop offset="0.28" stopColor="#e2c27a" />
              <stop offset="0.6" stopColor="#a87b2c" />
              <stop offset="1" stopColor="#5e4015" />
            </linearGradient>
            <linearGradient id={`${id}-bisel`} x1="1" y1="1" x2="0" y2="0">
              <stop offset="0" stopColor="#f6dc9a" />
              <stop offset="0.5" stopColor="#8a6120" />
              <stop offset="1" stopColor="#3f2a0c" />
            </linearGradient>
            <radialGradient id={`${id}-esmalte`} cx="0.5" cy="0.3" r="0.8">
              <stop offset="0" stopColor="#2c4f86" />
              <stop offset="0.55" stopColor="#16305a" />
              <stop offset="1" stopColor="#0a1730" />
            </radialGradient>
            <linearGradient id={`${id}-brilho`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#fff" stopOpacity="0" />
              <stop offset="0.5" stopColor="#fffbe6" stopOpacity="0.85" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <clipPath id={`${id}-forma`}><path d={HEXAGONO} /></clipPath>
          </defs>
          <path className="cn-selo__sombra" d={HEXAGONO} transform="translate(0 5)" />
          <path d={HEXAGONO} fill={`url(#${id}-latao)`} />
          <path d={HEXAGONO} transform={recuo(0.9)} fill={`url(#${id}-bisel)`} />
          <path d={HEXAGONO} transform={recuo(0.83)} fill={`url(#${id}-esmalte)`} />
          <path className="cn-selo__filete" d={HEXAGONO} transform={recuo(0.76)} />
          <path className="cn-selo__luz" d="M22 112V47L80 13" />
          {vertices.map(([x, y]) => <circle key={`${x}-${y}`} className="cn-selo__rebite" cx={x} cy={y} r={3.2} />)}
          <g clipPath={`url(#${id}-forma)`}>
            <rect className="cn-selo__varre" x={-60} y={0} width={60} height={160} fill={`url(#${id}-brilho)`} />
          </g>
          {novo ? <path className="cn-selo__onda" d={HEXAGONO} /> : null}
        </svg>
        <span className="cn-selo__miolo">
          <span className="cn-selo__rotulo">Nível</span>
          <span className="cn-selo__numero" data-d={String(numero).length}>{numero}</span>
        </span>
      </div>
    </div>
  );
}

/**
 * The ceremony for the mage's level, in the beat of a "perfect lesson" screen:
 * a diagonal band cuts across with the mage and the title, a burst of light
 * (WebGL god rays, a ring of runes and wand-trail sparks) clears the screen, a circular wipe closes on the
 * mage (in a gothic gold arch), who rises while the XP ring fills, closes and
 * starts again, the heraldic level seal turns on its Y axis to the new number, and three stat cards pop in. The script lives in `ROTEIRO`.
 *
 * Every element is drawn in its final place; the intro and the entrances only
 * animate towards that, all started by the CSS at mount from the same custom
 * properties. One wall clock (`requestAnimationFrame`) moves the ring, ticks
 * the sounds and feeds the WebGL scene (`ascensao-cena`, imported on demand,
 * never in the entry bundle); if WebGL is missing or fails, the burst is CSS.
 * A tap or Esc skips to the end state; only the button closes from there.
 * Reduced motion (and server rendering) show the end state at once.
 */
export function CerimoniaDeNivel({ de, para, titulo, fracao, fracaoAntes, faltam, onFechar }: CerimoniaDeNivelProps) {
  const reduced = useMotionPreference();
  const [pulado, setPulado] = useState(false);
  const [terminou, setTerminou] = useState(false);
  const [modo, setModo] = useState<ModoDoWebgl>('carregando');
  const [nivelVisto, setNivelVisto] = useState(de);
  const [cartoesVistos, setCartoesVistos] = useState(0);
  const raizRef = useRef<HTMLDivElement>(null);
  const palcoRef = useRef<HTMLDivElement>(null);
  const anelRef = useRef<HTMLDivElement>(null);
  const botaoRef = useRef<HTMLButtonElement>(null);
  const retratoRef = useRef<HTMLDivElement>(null);
  const fioRef = useRef<SVGPathElement>(null);
  const recorteRef = useRef<SVGPathElement>(null);
  const pontaRef = useRef<SVGPathElement>(null);
  const user = useAppStore((estado) => estado.user);
  const mago = useMemo(() => lerPersonagem(user?.personagem), [user]);
  const elemento = useMemo(() => elementoDominante(niveisDosElementos(user)), [user]);
  const inicio = fracaoAntesValida(fracaoAntes);
  const final = Math.min(1, Math.max(0, fracao));
  const mascara = `cn-anel-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  // What the loop plays is fixed when the ceremony opens: a store update mid-way must not restart it.
  const fixos = useRef({ de, para, inicio, final, cor: AURA[elemento] });

  const fim = reduced || pulado;
  const pronto = fim || terminou;
  const proximo = para + 1;
  const rotulo = `Nível ${para}: ${titulo}`;
  const nivelNoNumero = fim ? para : nivelVisto;
  const nCartoes = fim ? CARTOES : cartoesVistos;

  // The big intro pose is measured from where the portrait really sits (the column is centred).
  useLayoutEffect(() => {
    const posicionar = () => {
      const raiz = raizRef.current;
      const retrato = retratoRef.current;
      if (!raiz || !retrato) return;
      const meio = retrato.offsetTop + retrato.offsetHeight / 2;
      raiz.style.setProperty('--dy', `${(raiz.clientHeight * CENTRO_DO_MAGO - meio).toFixed(1)}px`);
    };
    posicionar();
    window.addEventListener('resize', posicionar);
    return () => window.removeEventListener('resize', posicionar);
  }, []);

  // Focus goes in and comes back to where it was.
  useEffect(() => {
    const anterior = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    raizRef.current?.focus();
    return () => anterior?.focus?.();
  }, []);

  useEffect(() => {
    if (pronto) botaoRef.current?.focus();
  }, [pronto]);

  // The end of the script arrives on its own timer: the loop below only paints.
  useEffect(() => {
    if (fim) return undefined;
    const espera = window.setTimeout(() => setTerminou(true), ROTEIRO.cartoes);
    return () => window.clearTimeout(espera);
  }, [fim]);

  const encerrar = useCallback(() => {
    if (pronto) onFechar();
    else setPulado(true);
  }, [pronto, onFechar]);

  useEffect(() => {
    const aoTeclar = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') {
        evento.preventDefault();
        encerrar();
      } else if (evento.key === 'Tab') {
        // The dialog has one control; keep focus on it (or on the dialog until it shows).
        evento.preventDefault();
        (pronto ? botaoRef.current : raizRef.current)?.focus();
      }
    };
    document.addEventListener('keydown', aoTeclar);
    return () => document.removeEventListener('keydown', aoTeclar);
  }, [encerrar, pronto]);

  // The wall clock: paints the ring, ticks the sounds, flips the number, reveals the cards and feeds WebGL.
  useEffect(() => {
    if (fim) return undefined;
    const { de, para, inicio, final, cor } = fixos.current;
    let ativo = true;
    let desistiu = false;
    let raf = 0;
    let cena3d: CenaDaAscensao | null = null;
    let proximoToque = 0;
    let medidoEm = -1;
    let nivelAtual = de;
    let cartoesAtuais = 0;
    const zero = performance.now();

    const medir = () => {
      const raiz = raizRef.current;
      const anel = anelRef.current;
      if (!raiz || !anel || !cena3d) return;
      const o = raiz.getBoundingClientRect();
      const a = anel.getBoundingClientRect();
      const layout: LayoutDaAscensao = {
        largura: o.width,
        altura: o.height,
        anel: { x: a.left - o.left + a.width / 2, y: a.top - o.top + a.height / 2, rx: a.width * 0.49, ry: a.height * 0.4375 },
        mago: { x: o.width / 2, y: o.height * CENTRO_DO_MAGO },
      };
      cena3d.medir(layout);
    };

    const pintar = (f: number) => {
      const falta = String(1 - f);
      fioRef.current?.setAttribute('stroke-dashoffset', falta);
      recorteRef.current?.setAttribute('stroke-dashoffset', falta);
      pontaRef.current?.setAttribute('stroke-dashoffset', String(PONTA - f));
    };

    const parar = () => {
      cancelAnimationFrame(raf);
      cena3d?.desmontar();
      cena3d = null;
    };

    const quadro = (agora: number) => {
      const t = agora - zero;
      if (t >= FIM_DO_LOOP) {
        pintar(final);
        parar();
        return;
      }
      raf = requestAnimationFrame(quadro);
      const f = fracaoDoAnelEm(t, inicio, final);
      pintar(f);
      // A tick that was missed by a long while (a hidden tab) stays missed.
      while (proximoToque < TOQUES.length && t >= TOQUES[proximoToque]) {
        if (t - TOQUES[proximoToque] < 400) tocarToque();
        proximoToque += 1;
      }
      const numero = nivelEm(t, de, para);
      if (numero !== nivelAtual) {
        nivelAtual = numero;
        setNivelVisto(numero);
      }
      const cartoes = cartoesEm(t);
      if (cartoes !== cartoesAtuais) {
        cartoesAtuais = cartoes;
        setCartoesVistos(cartoes);
      }
      // The ring settles into its place once its entrance has begun.
      if (cena3d && medidoEm < 0 && t >= ROTEIRO.circulo) {
        medidoEm = t;
        medir();
      }
      cena3d?.desenhar(t, f);
    };
    raf = requestAnimationFrame(quadro);

    const passarParaCss = () => {
      cena3d?.desmontar();
      cena3d = null;
      if (ativo) setModo('css');
    };

    // The burst needs the chunk by the time it goes off; after that the CSS version stands.
    const espera = window.setTimeout(() => {
      if (cena3d) return;
      desistiu = true;
      setModo('css');
    }, ROTEIRO.faixa);

    import('./ascensao-cena')
      .then(({ criarCenaDaAscensao }) => {
        if (!ativo || desistiu) return;
        const palco = palcoRef.current;
        const criada = palco ? criarCenaDaAscensao({ palco, cor, aoPerder: passarParaCss }) : null;
        window.clearTimeout(espera);
        if (criada) {
          cena3d = criada;
          setModo('webgl');
          medir();
        } else {
          setModo('css');
        }
      })
      .catch(() => {
        window.clearTimeout(espera);
        if (ativo && !desistiu) setModo('css');
      });

    window.addEventListener('resize', medir);
    return () => {
      ativo = false;
      window.clearTimeout(espera);
      window.removeEventListener('resize', medir);
      parar();
    };
  }, [fim]);

  const estilo = {
    '--cn-cor': AURA[elemento],
    '--cy': CENTRO_DO_MAGO,
    '--t-fundo': ms(ROTEIRO.fundo),
    '--t-faixa': ms(ROTEIRO.faixa),
    '--t-explosao': ms(ROTEIRO.explosao),
    '--t-circulo': ms(ROTEIRO.circulo),
    '--t-resultado': ms(ROTEIRO.resultado),
    '--t-fecha': ms(ANEL.fecha),
    '--t-cartao': ms(CARTAO_INICIO),
    '--t-passo': ms(CARTAO_PASSO),
    '--t-pronto': ms(ROTEIRO.cartoes),
    '--arco': ARCO,
    '--arco-aberto': ARCO_ABERTO,
  } as CSSProperties;

  const cartoes = [
    { rotulo: 'Nível', tipo: 'nivel', legenda: 'alcançado' },
    { rotulo: 'Maestria', tipo: 'maestria', legenda: 'seu título' },
    { rotulo: 'Próximo', tipo: 'proximo', legenda: `faltam para o nível ${proximo}` },
  ] as const;

  return (
    <div
      ref={raizRef}
      className="cerimonia-nivel"
      role="dialog"
      aria-modal="true"
      aria-label={rotulo}
      tabIndex={-1}
      data-fim={fim}
      data-reduzido={reduced}
      data-modo={modo}
      style={estilo}
      onClick={pronto ? undefined : encerrar}
    >
      <p className="sr-only" role="status">
        Novo nível! {rotulo}. {Math.round(final * 100)}% do caminho até o nível {proximo}. Faltam {faltam} XP para o nível {proximo}.
      </p>

      {/* The intro: band, title, confetti and the light. It is clipped away by the circular wipe. */}
      <div className="cn-intro" aria-hidden="true">
        <div className="cn-clarao" />
        {modo === 'webgl' ? null : (
          <div className="cn-explosao-css">
            <i className="cn-explosao-css__raios" />
            {FAISCAS_CSS.map((f, k) => (
              <i key={k} className="cn-faisca" style={{ '--ang': `${f.ang}deg`, '--dist': `${f.dist}px` } as CSSProperties} />
            ))}
          </div>
        )}
        <div className="cn-faixa cn-faixa--sombra" />
        <div className="cn-faixa">
          <i className="cn-faixa__borda cn-faixa__borda--cima" />
          <i className="cn-faixa__borda cn-faixa__borda--baixo" />
          <i className="cn-faixa__po" />
        </div>
        <h2 className="cn-titulo">Novo nível!</h2>
        {CONFETES.map((c, i) => (
          <i
            key={i}
            className="cn-confete"
            data-lado={c.lado}
            style={{
              '--dx': `${c.dx.toFixed(0)}px`,
              '--sobe': `${c.sobe.toFixed(0)}px`,
              '--cai': `${c.cai.toFixed(0)}px`,
              '--giro': `${c.giro.toFixed(0)}deg`,
              '--lado': `${c.tam}px`,
              '--confete': c.cor,
              '--atraso': ms(c.atraso),
            } as CSSProperties}
          />
        ))}
      </div>

      <div className="cn-palco" ref={palcoRef} aria-hidden="true" />

      <div className="cn-poeira" aria-hidden="true">
        {POEIRA.map((m, i) => (
          <i
            key={i}
            style={{
              '--x': `${m.x.toFixed(1)}%`,
              '--y': `${m.y.toFixed(1)}%`,
              '--tam': `${m.tam}px`,
              '--sobe': `${m.sobe.toFixed(0)}px`,
              '--lado': `${m.lado.toFixed(0)}px`,
              '--ciclo': `${m.ciclo.toFixed(2)}s`,
              '--atraso': `${m.atraso.toFixed(2)}s`,
            } as CSSProperties}
          />
        ))}
      </div>

      <div className="cn-resultado">
        <header className="cn-estandarte">
          <div className="cn-estandarte__linha">
            <i className="cn-estandarte__filete cn-estandarte__filete--e" />
            <h2 className="cn-estandarte__titulo">Novo nível!</h2>
            <i className="cn-estandarte__filete cn-estandarte__filete--d" />
          </div>
          <p className="cn-estandarte__sub" aria-hidden="true">Nível {para} alcançado</p>
        </header>

        <div className="cn-retrato" ref={retratoRef} data-selo={!mago}>
          {mago ? (
            <>
              <div className="cn-retrato__corte">
                <div className="cn-retrato__disco" />
                <Mago escolhas={mago} quadro="busto" rotulo={`${user?.name ?? 'Seu'}, seu mago`} className="cn-mago" />
              </div>
              <svg className="cn-moldura" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
                <defs>
                  <linearGradient id={`${mascara}-ouro`} x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0" stopColor="#fff1c2" />
                    <stop offset="0.45" stopColor="#d5b66f" />
                    <stop offset="1" stopColor="#7a5418" />
                  </linearGradient>
                </defs>
                <path className="cn-moldura__sombra" d={CAMINHO_ARCO} />
                <path className="cn-moldura__ouro" d={CAMINHO_ARCO} stroke={`url(#${mascara}-ouro)`} />
                <path className="cn-moldura__fio" d={CAMINHO_ARCO_INTERNO} />
              </svg>
              <i className="cn-floreio cn-floreio--topo" aria-hidden="true" />
              <i className="cn-floreio cn-floreio--e" aria-hidden="true" />
              <i className="cn-floreio cn-floreio--d" aria-hidden="true" />
            </>
          ) : (
            <Selo numero={nivelNoNumero} novo={nivelNoNumero === para} grande />
          )}
        </div>

        <div className="cn-anel-caixa" ref={anelRef}>
          <div
            className="cn-anel-aparece"
            role="img"
            aria-label={`${Math.round(final * 100)}% do caminho até o nível ${proximo}`}
          >
            <AnelSvg
              fracao={fim ? final : inicio}
              mascara={mascara}
              fioRef={fioRef}
              recorteRef={recorteRef}
              pontaRef={pontaRef}
            />
          </div>
        </div>

        {mago ? (
          <div className="cn-nivel">
            <Selo numero={nivelNoNumero} novo={nivelNoNumero === para} />
          </div>
        ) : null}

        <ul className="cn-cartoes">
          {cartoes.map((c, i) => (
            <li key={c.rotulo} className="cn-cartao ds-pane" data-tipo-cartao={c.tipo} style={{ '--i': i } as CSSProperties}>
              <span className="cn-cartao__rotulo">{c.rotulo}</span>
              <span className="cn-cartao__valor" data-tipo={i === 1 ? 'texto' : 'numero'}>
                {i === 0 ? <Contagem valor={nCartoes >= 1 ? para : de} /> : null}
                {i === 1 ? titulo : null}
                {i === 2 ? <><Contagem valor={nCartoes >= 3 ? faltam : 0} /> <small>XP</small></> : null}
              </span>
              <span className="cn-cartao__legenda">{c.legenda}</span>
            </li>
          ))}
        </ul>
      </div>

      <button
        type="button"
        className="ds-botao cn-continuar"
        data-tipo="primario"
        data-forma="fita"
        ref={botaoRef}
        data-pronto={pronto}
        onClick={encerrar}
        tabIndex={pronto ? 0 : -1}
      >
        Continuar
      </button>
    </div>
  );
}

export default CerimoniaDeNivel;
