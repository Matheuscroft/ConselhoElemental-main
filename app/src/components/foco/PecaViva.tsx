import { useCallback, useEffect, useRef, useState, type MouseEvent, type PointerEvent, type ReactNode, type RefObject } from 'react';
import type { ElementId } from '@/types';
import type { AmpulhetaEmCena, EstadoDaAmpulheta, Veio } from './cena-comum';
import type { Tinta } from '@/lib/atelie/tintas';

const reduzido = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
/** As três colunas se repetem a cada terço de volta: solta, ela para na pose mais próxima. */
const TERCO = Math.PI * 2 / 3;

export interface Giro { alvo: number; agora: number; puxando: boolean; impulso: number }

/** Arrastar para os lados gira a ampulheta; soltar deixa o embalo levar até a pose mais próxima (`passo`), e `aoParar` diz qual foi. Um toque parado é `aoTocar`. */
export function useGiro(aoTocar: (evento: MouseEvent<HTMLElement>) => void, passo = TERCO, aoParar?: (alvo: number) => void) {
  const giro = useRef<Giro>({ alvo: 0, agora: 0, puxando: false, impulso: 0 }), gesto = useRef<{ x: number; y: number; de: number; antes: number; quando: number } | null>(null), arrastou = useRef(false);
  const largar = () => { const g = giro.current; gesto.current = null; if (!g.puxando) return; g.puxando = false; g.alvo = Math.round((g.agora + g.impulso * .35) / passo) * passo; aoParar?.(g.alvo); };
  const maos = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => { arrastou.current = false; gesto.current = { x: e.clientX, y: e.clientY, de: giro.current.agora, antes: e.clientX, quando: e.timeStamp }; },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const m = gesto.current, g = giro.current; if (!m) return;
      const dx = e.clientX - m.x;
      if (!g.puxando) { if (Math.abs(dx) < 8 || Math.abs(e.clientY - m.y) > Math.abs(dx)) return; g.puxando = true; arrastou.current = true; e.currentTarget.setPointerCapture?.(e.pointerId); }
      g.impulso = (e.clientX - m.antes) / Math.max(1, e.timeStamp - m.quando) * 8; m.antes = e.clientX; m.quando = e.timeStamp; g.alvo = m.de + dx / 110;
    },
    onPointerUp: largar, onPointerCancel: largar,
    onClick: (e: MouseEvent<HTMLElement>) => { if (arrastou.current) arrastou.current = false; else aoTocar(e); },
  };
  /** Gira por conta própria: recebe onde está e devolve para onde ir. */
  const girar = useCallback((para: (agora: number) => number) => { giro.current.alvo = para(giro.current.alvo); }, []);
  return { giro, maos, girar };
}

export type Montar = (canvas: HTMLCanvasElement, elemento: ElementId) => AmpulhetaEmCena | null;

/**
 * Uma peça do tempo em 3D, num canvas do tamanho da tela: `palco` diz onde ela fica. Para com a aba escondida; com movimento
 * reduzido desenha só quando algo muda; sem WebGL, mostra `simples`. `carregar` precisa ser sempre a mesma função.
 */
export function PecaViva({ carregar, simples, forca: feito = 0, elemento, fracao, correndo, cumprido = false, palco, segurar, giro, rajada, viradas = 0, entraVirando = false, tintas, veio, hora, objeto, escrito, toque, nevoa, prateleira, guarda, ilha, feira, pote, ceu, estufa }: {
  carregar: () => Promise<Montar>; simples: ReactNode; /** Quanto do trabalho já foi feito, 0 a 1. */ forca?: number; elemento: ElementId; fracao: number; correndo: boolean; cumprido?: boolean; palco: RefObject<HTMLElement | null>; segurar?: RefObject<number>; giro?: RefObject<Giro>;
  rajada?: { n: number; forca: number }; /** Mudou o número, ela vira. */ viradas?: number; entraVirando?: boolean; /** Guardadas em memória por quem chama: mudou a lista, a tinta muda. */ tintas?: readonly Tinta[]; veio?: Veio; /** O instante que os ponteiros mostram na pausa. */ hora?: number; objeto?: string; escrito?: string; toque?: EstadoDaAmpulheta['toque']; nevoa?: number; prateleira?: EstadoDaAmpulheta['prateleira']; guarda?: EstadoDaAmpulheta['guarda']; ilha?: EstadoDaAmpulheta['ilha']; feira?: EstadoDaAmpulheta['feira']; pote?: EstadoDaAmpulheta['pote']; ceu?: EstadoDaAmpulheta['ceu']; estufa?: EstadoDaAmpulheta['estufa'];
}) {
  const lugar = useRef<HTMLDivElement>(null), cena = useRef<AmpulhetaEmCena | null>(null), pedir = useRef<() => void>(() => {}), [semWebgl, setSemWebgl] = useState(false);
  const estado = useRef<EstadoDaAmpulheta>({ fracao, correndo, cumprido, segurar: 0, forca: feito, tintas, veio, hora, objeto, escrito, toque, nevoa, prateleira, guarda, ilha, feira, pote, ceu, estufa }), entrada = useRef(entraVirando);
  useEffect(() => { estado.current = { ...estado.current, fracao, correndo, cumprido, forca: feito, tintas, veio, hora, objeto, escrito, toque, nevoa, prateleira, guarda, ilha, feira, pote, ceu, estufa }; pedir.current(); }, [fracao, correndo, cumprido, feito, tintas, veio, hora, objeto, escrito, toque, nevoa, prateleira, guarda, ilha, feira, pote, ceu, estufa]);
  const { n = 0, forca = 1 } = rajada ?? {};
  useEffect(() => { if (n && !reduzido()) cena.current?.rajada(forca); }, [n, forca]);
  const viradasVistas = useRef(viradas);
  useEffect(() => { if (viradas === viradasVistas.current) return; viradasVistas.current = viradas; if (!reduzido()) cena.current?.virar(); pedir.current(); }, [viradas]);

  useEffect(() => {
    const no = lugar.current;
    if (!no) return;
    const parada = reduzido();
    let vivo = true, visivel = true, quadro = 0, antes = 0, canvas: HTMLCanvasElement | null = null;
    const laco = (instante: number) => {
      quadro = 0;
      if (!cena.current) return;
      const dt = Math.min(.05, antes ? (instante - antes) / 1000 : .016), g = giro?.current; antes = instante;
      if (g) g.agora = parada ? g.alvo : g.agora + (g.alvo - g.agora) * (1 - Math.exp(-dt * (g.puxando ? 18 : 3.2)));
      cena.current.desenhar(parada ? 0 : dt, (g?.agora ?? 0) + (parada ? .12 : Math.sin(instante / 4200) * .13), { ...estado.current, segurar: segurar?.current ?? 0 });
      if (!parada) seguir();
    };
    const parar = () => { cancelAnimationFrame(quadro); quadro = 0; antes = 0; };
    const seguir = () => { if (document.hidden || !visivel) parar(); else if (!quadro && cena.current) quadro = requestAnimationFrame(laco); };
    const medir = () => {
      const p = palco.current, base = no.getBoundingClientRect();
      if (!cena.current || !p || !no.clientWidth || !no.clientHeight) return;
      // A tela entra com escala: mede em proporção, para o palco cair no lugar certo já no primeiro quadro.
      const r = p.getBoundingClientRect(), e = no.clientWidth / (base.width || 1);
      cena.current.medir(no.clientWidth, no.clientHeight, Math.min(2, window.devicePixelRatio || 1), { x: (r.left - base.left) * e, y: (r.top - base.top) * e, largura: p.clientWidth, altura: p.clientHeight });
      seguir();
    };
    pedir.current = seguir;
    void carregar().then(montar => {
      if (!vivo) return;
      canvas = document.createElement('canvas'); canvas.className = 'foco-canvas';
      cena.current = montar(canvas, elemento);
      if (!cena.current) { setSemWebgl(true); return; }
      canvas.addEventListener('webglcontextlost', () => { parar(); canvas?.remove(); cena.current = null; if (vivo) setSemWebgl(true); }, { once: true });
      if (entrada.current && !parada) cena.current.virar();
      no.append(canvas); medir(); void cena.current.depois?.then(() => { if (vivo) seguir(); });
    }, () => { if (vivo) setSemWebgl(true); });
    const tamanho = new ResizeObserver(medir); tamanho.observe(no); if (palco.current) tamanho.observe(palco.current);
    // Fora da vista (a página rolou), ela descansa. Vários avisos podem chegar juntos: vale o último.
    const vista = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver(avisos => { visivel = avisos[avisos.length - 1].isIntersecting; seguir(); }); vista?.observe(no);
    document.addEventListener('visibilitychange', seguir);
    return () => { vivo = false; pedir.current = () => {}; parar(); tamanho.disconnect(); vista?.disconnect(); document.removeEventListener('visibilitychange', seguir); cena.current?.soltar(); cena.current = null; canvas?.remove(); };
  }, [carregar, elemento, palco, segurar, giro]);

  return <div ref={lugar} className="foco-cena" aria-hidden="true">{semWebgl && simples}</div>;
}
