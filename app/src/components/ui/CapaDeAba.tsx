import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { CAPAS, type Capa, type CapaChave } from '@/lib/design/capas';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import './capa-de-aba.css';

export interface CapaDeAbaProps {
  readonly capa: CapaChave;
  /** O nome mágico da aba. O h1 real é o da HUD; aqui é só visual (aria-hidden). */
  readonly titulo: string;
  /** O nome funcional, em uma frase. */
  readonly subtitulo?: string;
  /** Slot opcional à direita, no pé da capa (ex.: o botão principal). */
  readonly acao?: ReactNode;
  /** 'foto' (padrão): a arte sangra de borda a borda. 'difusa': cartão de manchas desfocadas com a arte num quadrado à direita. */
  readonly variante?: 'foto' | 'difusa';
}

/**
 * Capa cinematográfica de topo de aba. A arte sangra de borda a borda sob a HUD,
 * com Ken Burns lento e paralaxe leve pela rolagem; o placeholder é um gradiente
 * CSS do tom médio da arte e a imagem sobe quando carrega, sem pulo de layout.
 * A arte é decorativa (alt vazio): o nome e o subtítulo estão no texto.
 */
export function CapaDeAba({ capa, titulo, subtitulo, acao, variante = 'foto' }: CapaDeAbaProps) {
  const { src, foco, tom, quadro } = CAPAS[capa] as Capa;
  const raiz = useRef<HTMLElement>(null);
  const reduzido = useMotionPreference();

  // O Ken Burns só trabalha com a capa à vista e a aba visível.
  useEffect(() => {
    const no = raiz.current;
    if (!no) return undefined;
    let visivel = true;
    const aplicar = () => { no.dataset.pausa = visivel && !document.hidden ? 'nao' : 'sim'; };
    const olho = new IntersectionObserver(([entrada]) => { visivel = entrada.isIntersecting; aplicar(); });
    olho.observe(no);
    document.addEventListener('visibilitychange', aplicar);
    aplicar();
    return () => { olho.disconnect(); document.removeEventListener('visibilitychange', aplicar); };
  }, []);

  if (variante === 'difusa') {
    return (
      <header
        ref={raiz}
        className="capa-aba capa-difusa"
        data-capa={capa}
        data-variante="difusa"
        data-reduzido={reduzido ? '' : undefined}
        style={{ '--capa-foco': foco } as CSSProperties}
      >
        <div className="capa-manchas" aria-hidden="true">
          <span className="capa-mancha" />
          <span className="capa-mancha" />
          <span className="capa-mancha" />
          <span className="capa-mancha" />
        </div>
        <div className="capa-texto">
          <div className="capa-titulo" aria-hidden="true"><span className="capa-inicial">{titulo.charAt(0)}</span>{titulo.slice(1)}</div>
          {subtitulo && <p className="capa-subtitulo">{subtitulo}</p>}
        </div>
        <div className="capa-quadro" aria-hidden="true">
          <img className="capa-quadro-img" src={quadro ?? src} alt="" width={1170} height={quadro ? 1170 : 1755} decoding="async" draggable={false} />
        </div>
        {acao && <div className="capa-acao">{acao}</div>}
      </header>
    );
  }

  return (
    <header
      ref={raiz}
      className="capa-aba"
      data-capa={capa}
      data-reduzido={reduzido ? '' : undefined}
      style={{ '--capa-tom': tom, '--capa-foco': foco } as CSSProperties}
    >
      <div className="capa-moldura" aria-hidden="true">
        <div className="capa-par">
          <img
            ref={(no) => { if (no?.complete && no.naturalWidth > 0) no.dataset.pronta = ''; }}
            className="capa-imagem"
            src={src}
            alt=""
            width={1170}
            height={1755}
            decoding="async"
            draggable={false}
            onLoad={(evento) => { evento.currentTarget.dataset.pronta = ''; }}
          />
        </div>
      </div>
      <div className="capa-grao" aria-hidden="true" />
      <div className="capa-pe">
        <div className="capa-texto">
          <div className="capa-titulo" aria-hidden="true">{titulo}</div>
          {subtitulo && <p className="capa-subtitulo">{subtitulo}</p>}
        </div>
        {acao && <div className="capa-acao">{acao}</div>}
      </div>
    </header>
  );
}
