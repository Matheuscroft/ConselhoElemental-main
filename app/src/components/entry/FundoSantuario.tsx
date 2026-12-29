import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import { useParalaxe } from '@/components/sanctuary/useCenaViva';
import { CRISTAIS, horaDoAltar } from '@/lib/sanctuary/altar';
import type { ElementId } from '@/types';
import type { AltarVivo } from './altar-vivo';
import './altar.css';

const BASE = '/sanctuary/altar';
/** Quanto a cena parada espera pela viva antes de aparecer sozinha, em milissegundos. */
const PACIENCIA = 1_800;

/** `espera`: a viva está chegando. `viva`: a tela desenha. `parada`: ficam as imagens. */
type Estado = 'espera' | 'viva' | 'parada';

export interface FundoSantuarioProps {
  /** Quem recebe o dedo: a raiz da tela que mostra a cena. */
  readonly cenaRef: RefObject<HTMLElement | null>;
  /** O elemento em destaque: o cristal dele vem à frente, ele o olha e os outros baixam. */
  readonly foco?: ElementId | null;
  /** Um toque num elemento. Muda a cada toque, mesmo no mesmo elemento. */
  readonly toque?: { readonly elemento: ElementId; readonly vez: number } | null;
  /** `inteiro` é a tela de boas-vindas; `alto` é a do acesso, com ele menor e os cristais em volta do chapéu. */
  readonly enquadre?: 'inteiro' | 'alto';
  /** Acende do escuro. Sem isto a cena já aparece acesa. */
  readonly chegada?: boolean;
  /** O que fica no lugar dos cristais e se toca: os nomes dos elementos. */
  readonly children?: ReactNode;
}

/** A imagem em AVIF, com reserva em WebP. O `<img>` não leva `src` de propósito: com ele o navegador baixaria as duas. */
function Camada({ nome, imagemRef }: { nome: string; imagemRef: RefObject<HTMLImageElement | null> }) {
  return <picture>
    <source type="image/avif" srcSet={`${BASE}/${nome}.avif`} />
    <source type="image/webp" srcSet={`${BASE}/${nome}.webp`} />
    <img ref={imagemRef} alt="" decoding="async" fetchPriority="high" />
  </picture>;
}

/**
 * O mago de mãos abertas, a galáxia atrás dele e os quatro cristais: o lugar por trás de toda a entrada. As imagens vêm
 * primeiro e bastam; quando o aparelho desenha, a cena ganha luz, respiração e olhar (ver `altar-vivo.ts`).
 */
export function FundoSantuario({ cenaRef, foco = null, toque = null, enquadre = 'inteiro', chegada = true, children }: FundoSantuarioProps) {
  const reduzido = useMotionPreference();
  const caixaRef = useRef<HTMLDivElement>(null), figuraRef = useRef<HTMLDivElement>(null), telaRef = useRef<HTMLDivElement>(null);
  const galaxiaRef = useRef<HTMLImageElement>(null), magoRef = useRef<HTMLImageElement>(null);
  const altar = useRef<AltarVivo | null>(null), focoAgora = useRef<ElementId | null>(foco);
  const [estado, setEstado] = useState<Estado>('espera');
  /** A parada já apareceu por causa da demora: a viva se desfaz nela, em vez de começar do escuro. */
  const [tarde, setTarde] = useState(false);
  const [estilo] = useState(() => ({ '--altar-hora': `${-horaDoAltar().toFixed(2)}s` }) as CSSProperties);

  const olhar = useCallback((x: number, y: number) => { altar.current?.olhar(x, y); }, []);
  useParalaxe(cenaRef, !reduzido, olhar);

  useEffect(() => {
    const caixa = caixaRef.current, figura = figuraRef.current, moldura = telaRef.current, galaxia = galaxiaRef.current, mago = magoRef.current;
    if (reduzido || !caixa || !figura || !moldura || !galaxia || !mago) return;
    let vale = true, demorou = false, naTela = true;
    const desistir = window.setTimeout(() => { demorou = true; if (vale && !altar.current) { setTarde(true); setEstado('parada'); } }, PACIENCIA);
    const ritmo = () => altar.current?.correr(naTela && !document.hidden);
    /** Os lugares saem da própria tela: a folha manda, e a cena viva pousa em cima da parada. */
    const medir = () => {
      const fora = caixa.getBoundingClientRect(), dentro = figura.getBoundingClientRect(), u = dentro.width / 1024;
      if (!u) return;
      const cristais = [...figura.querySelectorAll('.altar-cristal')].map((no) => { const { left, top } = getComputedStyle(no); return { x: parseFloat(left) / u, y: parseFloat(top) / u }; });
      altar.current?.tamanho({ largura: fora.width, altura: fora.height, x: dentro.left - fora.left, y: dentro.top - fora.top, u, cristais });
    };
    const medida = new ResizeObserver(medir);
    const vista = new IntersectionObserver((avisos) => { const e = avisos[avisos.length - 1]; naTela = e?.isIntersecting ?? true; ritmo(); });
    const imagem = (nome: string) => { const i = new Image(); i.decoding = 'async'; i.src = `${BASE}/${nome}`; return i; };

    void (async () => {
      try {
        await Promise.all([galaxia.decode(), mago.decode()]);
        const cristais = imagem(/\.avif$/.test(mago.currentSrc) ? 'cristais-v1.avif' : 'cristais-v1.webp'), relevo = imagem('relevo-v1.webp');
        const [{ montarAltar }] = await Promise.all([import('./altar-vivo'), cristais.decode(), relevo.decode()]);
        if (!vale) return;
        const tela = document.createElement('canvas');
        const montado = montarAltar(tela, { galaxia, mago, cristais, relevo }, { chegada: chegada && !demorou, aoColo: enquadre === 'inteiro', aoPerder: () => { if (vale) setEstado('parada'); } });
        if (!montado) { setEstado('parada'); return; }
        altar.current = montado;
        moldura.replaceChildren(tela);
        montado.foco(focoAgora.current); medir();
        medida.observe(caixa); vista.observe(caixa); document.addEventListener('visibilitychange', ritmo);
        ritmo(); setEstado('viva');
      } catch { if (vale) setEstado('parada'); } // sem rede ou sem WebGL: ficam as imagens
      finally { window.clearTimeout(desistir); }
    })();

    return () => {
      vale = false; window.clearTimeout(desistir); medida.disconnect(); vista.disconnect(); document.removeEventListener('visibilitychange', ritmo);
      altar.current?.desmontar(); altar.current = null; moldura.replaceChildren(); setTarde(false); setEstado('espera');
    };
  }, [reduzido, chegada, enquadre]);

  useEffect(() => { focoAgora.current = foco; altar.current?.foco(foco); }, [foco]);
  useEffect(() => { if (toque) altar.current?.tocar(toque.elemento); }, [toque]);

  return (
    <div className="altar" data-enquadre={enquadre} data-estado={reduzido ? 'parada' : estado} data-acesa={chegada && !tarde ? undefined : ''} data-foco={foco ?? undefined} style={estilo}>
      <div className="altar-caixa" ref={caixaRef}>
        <div className="altar-disco" aria-hidden="true"><Camada nome="galaxia-v1" imagemRef={galaxiaRef} /></div>
        <div className="altar-figura" ref={figuraRef} aria-hidden="true">
          <div className="altar-mago"><Camada nome="mago-v1" imagemRef={magoRef} /></div>
          {CRISTAIS.map((id) => <span key={id} className="altar-cristal" data-e={id} data-ativo={foco === id ? '' : undefined}><i /></span>)}
        </div>
        <div className="altar-tela" ref={telaRef} aria-hidden="true" />
        {children && <div className="altar-figura">{children}</div>}
      </div>
    </div>
  );
}

export default FundoSantuario;
