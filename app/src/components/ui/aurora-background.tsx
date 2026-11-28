import { useSyncExternalStore, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Fundo do app: base azul-marinho, neblina cinza-azulada que deriva devagar, uma lavagem
 * de cor da area, poeira de estrelas parada e vinheta. Os estilos moram em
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
  const [raiz, sub, id] = partes;
  if ((raiz === 'santuario' || raiz === 'previa-elemental') && sub === 'elementos' && id && ELEMENTOS.has(id)) {
    return { area: 'elemento', elemento: id as FundoElemento };
  }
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

const caminhoAtual = () => window.location.pathname;
const caminhoServidor = () => '/';

/** Decorative, fixed canvas. Content keeps normal scrolling and accessible semantics. */
export default function AuroraBackground({ className, children, starCount = 12 }: AuroraBackgroundProps) {
  const caminho = useSyncExternalStore(assinar, caminhoAtual, caminhoServidor);
  const { area, elemento } = areaDoFundo(caminho);
  const count = Number.isFinite(starCount) ? Math.min(24, Math.max(0, Math.floor(starCount))) : 12;
  return <>
    <div aria-hidden="true" className={cn('aurora-background fundo', className)}
      data-area={area} data-element={elemento}>
      <div className="fundo-nevoa fundo-nevoa-a" />
      <div className="fundo-nevoa fundo-nevoa-b" />
      <div className="fundo-nevoa fundo-nevoa-c" />
      {(['terra', 'fogo', 'agua', 'ar', 'ouro', 'prata'] as const).map((tom) => <div key={tom} className="fundo-lavagem" data-tom={tom} />)}
      <div className="fundo-poeira">
        {Array.from({ length: count }, (_, i) => <span key={i} style={{
          left: `${(i * 61.803 + 7) % 100}%`, top: `${(i * 37.719 + 13) % 100}%`,
        }} />)}
      </div>
      <div className="fundo-vinheta" />
    </div>
    {children}
  </>;
}
