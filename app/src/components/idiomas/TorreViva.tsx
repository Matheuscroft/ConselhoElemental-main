import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { TorreSimples } from './TorreSimples';
import type { TorreEmCena } from './torre-cena';
import type { EstadoDoTopico } from '@/lib/idiomas/idiomas';

const reduzido = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const densidade = () => Math.min(2, window.devicePixelRatio || 1);
const GIRO_MAXIMO = .72;

/**
 * A torre viva: as janelas acendem de baixo para cima, as luzes tremulam e arrastar para os lados gira a torre, que depois
 * volta sozinha. Para fora da tela e com a aba escondida. Com movimento reduzido fica parada e só muda quando algo muda;
 * sem WebGL, mostra o desenho simples. `children` fica por cima (os nomes dos andares).
 */
export function TorreViva({ codigo, andares, desvio = 0, rotulo, className = '', children }: {
  codigo: string | null; andares: readonly (readonly EstadoDoTopico[])[]; desvio?: number; rotulo?: string; className?: string; children?: ReactNode;
}) {
  const palco = useRef<HTMLDivElement>(null), dados = useRef(andares), mudou = useRef(false);
  const gesto = useRef<{ x: number; y: number; arrastando: boolean } | null>(null), giro = useRef({ alvo: 0, agora: 0 }), arrastou = useRef(false), pedir = useRef<() => void>(() => {});
  const [semWebgl, setSemWebgl] = useState(false);
  const chave = andares.map(item => item.join()).join('|'), quantos = andares.length;
  useEffect(() => { dados.current = andares; mudou.current = true; pedir.current(); /* a chave resume as janelas */ // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave]);

  useEffect(() => {
    const no = palco.current;
    if (!no) return;
    const parada = reduzido();
    let vivo = true, quadro = 0, antes = 0, tempo = 0, visivel = true, nasceu = false, torre: TorreEmCena | null = null, canvas: HTMLCanvasElement | null = null;
    const laco = (instante: number) => {
      quadro = 0;
      if (!torre) return;
      const dt = Math.min(.05, antes ? (instante - antes) / 1000 : .016); antes = instante;
      tempo += dt;
      if (mudou.current || !nasceu) { torre.trocar(dados.current, tempo, parada ? 'prontas' : nasceu ? 'mudadas' : 'todas'); mudou.current = false; nasceu = true; }
      const g = giro.current;
      g.agora = parada ? g.alvo : g.agora + (g.alvo - g.agora) * (1 - Math.exp(-dt * (gesto.current?.arrastando ? 16 : 4)));
      torre.desenhar(parada ? 50 : tempo, g.agora + (parada ? 0 : Math.sin(tempo * .32) * .07));
      if (!parada) seguir();
    };
    const parar = () => { cancelAnimationFrame(quadro); quadro = 0; antes = 0; };
    const seguir = () => { if (!visivel || document.hidden) parar(); else if (!quadro && torre) quadro = requestAnimationFrame(laco); };
    const medir = () => { if (torre && no.clientWidth && no.clientHeight) { torre.medir(no.clientWidth, no.clientHeight, densidade()); seguir(); } };
    pedir.current = seguir;

    void import('./torre-cena').then(({ montarTorre }) => {
      if (!vivo) return;
      canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true');
      torre = montarTorre(canvas, codigo, quantos, desvio);
      if (!torre) { setSemWebgl(true); return; }
      canvas.addEventListener('webglcontextlost', () => { parar(); canvas?.remove(); if (vivo) setSemWebgl(true); }, { once: true });
      no.prepend(canvas); medir();
    }, () => { if (vivo) setSemWebgl(true); });
    const tamanho = new ResizeObserver(medir); tamanho.observe(no);
    const olho = new IntersectionObserver((avisos) => { const item = avisos[avisos.length - 1]; visivel = item.isIntersecting; seguir(); }); olho.observe(no);
    document.addEventListener('visibilitychange', seguir);
    return () => { vivo = false; pedir.current = () => {}; parar(); tamanho.disconnect(); olho.disconnect(); document.removeEventListener('visibilitychange', seguir); torre?.soltar(); canvas?.remove(); };
  }, [codigo, quantos, desvio]);

  const puxar = (evento: PointerEvent) => {
    const g = gesto.current;
    if (!g) return;
    const dx = evento.clientX - g.x, dy = evento.clientY - g.y;
    if (!g.arrastando) { if (Math.abs(dx) < 10 || Math.abs(dy) > Math.abs(dx)) return; g.arrastando = true; arrastou.current = true; evento.currentTarget.setPointerCapture(evento.pointerId); }
    giro.current.alvo = Math.max(-GIRO_MAXIMO, Math.min(GIRO_MAXIMO, dx / evento.currentTarget.clientWidth * 2)); pedir.current();
  };
  const largar = () => { gesto.current = null; giro.current.alvo = 0; pedir.current(); };
  return <div ref={palco} className={`idi-torre ${className}`} {...(rotulo ? { role: 'img', 'aria-label': rotulo } : {})}
    onPointerDown={evento => { arrastou.current = false; gesto.current = { x: evento.clientX, y: evento.clientY, arrastando: false }; }} onPointerMove={puxar} onPointerUp={largar} onPointerCancel={largar}
    onClickCapture={evento => { if (arrastou.current) { evento.preventDefault(); evento.stopPropagation(); arrastou.current = false; } }}>
    {semWebgl && <TorreSimples andares={andares} desvio={desvio} />}{children}
  </div>;
}

/** A miniatura: a mesma torre, numa foto parada. */
export function TorreFoto({ codigo, andares }: { codigo: string | null; andares: readonly (readonly EstadoDoTopico[])[] }) {
  const palco = useRef<HTMLSpanElement>(null), [semWebgl, setSemWebgl] = useState(false), chave = andares.map(item => item.join()).join('|');
  useEffect(() => {
    const no = palco.current;
    if (!no) return;
    let vivo = true;
    void import('./torre-cena').then(({ fotografarTorre }) => fotografarTorre(codigo, andares, no.clientWidth || 104, no.clientHeight || 176, densidade())).then(foto => {
      if (!vivo) return;
      if (!foto) { setSemWebgl(true); return; }
      const tela = document.createElement('canvas'); tela.width = foto.width; tela.height = foto.height; tela.getContext('2d')?.drawImage(foto, 0, 0); no.replaceChildren(tela);
    }, () => { if (vivo) setSemWebgl(true); });
    return () => { vivo = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [codigo, chave]);
  return <span ref={palco} className="idi-torre-foto" aria-hidden="true">{semWebgl && <TorreSimples andares={andares} />}</span>;
}
