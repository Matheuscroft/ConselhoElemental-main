import { useEffect, useRef, useSyncExternalStore, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Fundo do app em tres planos: estrelas distantes paradas, poeira de luz media que deriva e uma
 * nevoa proxima mais larga (as duas ultimas com paralaxe minima a rolagem), alem de base
 * azul-marinho, halo atras do heroi da area, lavagem de cor, grao e vinheta. Os estilos moram em
 * elemental-theme.css (secao "Fundo por area"); a area sai da rota e vai em data-area.
 */
export type FundoArea = 'santuario' | 'elemento' | 'pilares' | 'trilhas' | 'lua' | 'treinos';
export type FundoElemento = 'terra' | 'fogo' | 'agua' | 'ar';

export interface AuroraBackgroundProps {
  className?: string;
  children?: ReactNode;
  /** Quantidade de estrelas da poeira (padrao 12). */
  starCount?: number;
  /** Legado, ignorado: as cores agora vêm das custom properties por area. */
  gradientColors?: [string, string];
  /** Legado, ignorado. */
  pulseDuration?: number;
}

const ELEMENTOS = new Set<string>(['terra', 'fogo', 'agua', 'ar']);

/** Area do fundo para um caminho. Rotas sem regra caem na neutra do Santuario. */
export function areaDoFundo(path: string): { area: FundoArea; elemento?: FundoElemento } {
  const partes = path.split('/').filter(Boolean);
  const [raiz, sub] = partes;
  // Inside Pilares the background takes the colour of the element you are in (its areas included).
  if (raiz === 'pilares' && sub && ELEMENTOS.has(sub)) return { area: 'elemento', elemento: sub as FundoElemento };
  if (raiz === 'pilares') return { area: 'pilares' };
  if (raiz === 'jornadas' || raiz === 'grandes-obras') return { area: 'trilhas' };
  if (raiz === 'lua') return { area: 'lua' };
  if (raiz === 'treinos' || raiz === 'fitness') return { area: 'treinos' };
  return { area: 'santuario' };
}

const EVENTO = 'fundo:rota';
let historicoObservado = false;

/** O fundo vive fora do BrowserRouter: observa o historico em vez de usar useLocation. */
function observarHistorico() {
  if (historicoObservado || typeof window === 'undefined') return;
  historicoObservado = true;
  for (const metodo of ['pushState', 'replaceState'] as const) {
    const original = window.history[metodo].bind(window.history);
    window.history[metodo] = (...args: Parameters<History['pushState']>) => {
      original(...args);
      window.dispatchEvent(new Event(EVENTO));
    };
  }
}

function assinar(aviso: () => void) {
  observarHistorico();
  window.addEventListener('popstate', aviso);
  window.addEventListener(EVENTO, aviso);
  return () => {
    window.removeEventListener('popstate', aviso);
    window.removeEventListener(EVENTO, aviso);
  };
}

const HALOS = ['ouro', 'terra', 'fogo', 'agua', 'ar', 'prata', 'tocha', 'misto'] as const;
/** Paralaxe a rolagem: pixels de deslocamento por pixel rolado, e o limite em pixels. */
const PARALAXE = { media: 0.03, proxima: 0.06, limite: 28 };

const caminhoAtual = () => window.location.pathname;
const caminhoServidor = () => '/';

/** Decorative, fixed canvas. Content keeps normal scrolling and accessible semantics. */
export default function AuroraBackground({ className, children, starCount = 12 }: AuroraBackgroundProps) {
  const caminho = useSyncExternalStore(assinar, caminhoAtual, caminhoServidor);
  const { area, elemento } = areaDoFundo(caminho);
  const media = useRef<HTMLDivElement>(null);
  const proxima = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let quadro = 0;
    let rolagem = 0;
    const aplicar = () => {
      quadro = 0;
      const desloca = (no: HTMLDivElement | null, fator: number) => {
        if (no) no.style.transform = `translate3d(0, ${-Math.min(PARALAXE.limite, rolagem * fator)}px, 0)`;
      };
      desloca(media.current, PARALAXE.media);
      desloca(proxima.current, PARALAXE.proxima);
    };
    const aoRolar = (e: Event) => {
      const alvo = e.target;
      rolagem = alvo instanceof Element ? alvo.scrollTop : window.scrollY;
      if (!quadro) quadro = requestAnimationFrame(aplicar);
    };
    document.addEventListener('scroll', aoRolar, { passive: true, capture: true });
    return () => {
      document.removeEventListener('scroll', aoRolar, true);
      if (quadro) cancelAnimationFrame(quadro);
    };
  }, []);
  const count = Number.isFinite(starCount) ? Math.min(24, Math.max(0, Math.floor(starCount))) : 12;
  return <>
    <div aria-hidden="true" className={cn('aurora-background fundo', className)}
      data-area={area} data-element={elemento}>
      <div className="fundo-tom" />
      <div className="fundo-nevoa fundo-nevoa-a" />
      <div className="fundo-nevoa fundo-nevoa-b" />
      <div className="fundo-nevoa fundo-nevoa-c" />
      {HALOS.map((tom) => <div key={tom} className="fundo-halo" data-tom={tom} />)}
      {(['terra', 'fogo', 'agua', 'ar', 'ouro', 'prata'] as const).map((tom) => <div key={tom} className="fundo-lavagem" data-tom={tom} />)}
      <div className="fundo-poeira">
        {Array.from({ length: count }, (_, i) => <span key={i} style={{
          left: `${(i * 61.803 + 7) % 100}%`, top: `${(i * 37.719 + 13) % 100}%`,
        }} />)}
      </div>
      <div ref={media} className="fundo-plano fundo-plano-media">
        <div className="fundo-luz">
          {Array.from({ length: 9 }, (_, i) => <span key={i} style={{
            left: `${(i * 47.31 + 11) % 96}%`, top: `${(i * 29.17 + 5) % 96}%`,
          }} />)}
        </div>
      </div>
      <div className="fundo-grao" />
      <div ref={proxima} className="fundo-plano fundo-plano-proxima">
        <div className="fundo-nevoa-proxima" />
      </div>
      <div className="fundo-vinheta" />
    </div>
    {children}
  </>;
}
