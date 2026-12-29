import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { chaveDoLocal, type Local, type Vista } from '@/lib/enfermaria/corpo';
import { TONS, type Aparencia } from '@/lib/enfermaria/aparencia';
import type { CorpoEmCena, Enquadre, MarcasDoCorpo } from './corpo-cena';

const reduzido = () => !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const VOLTA = Math.PI * 2, SEM_FOCO: readonly string[] = [];
/** De que lado se vê o corpo num ângulo. De perfil, direita e esquerda da pessoa não ficam nos lados da tela. */
const ladoVisto = (angulo: number): Vista | 'perfil' => { const c = Math.cos(angulo); return c > .45 ? 'frente' : c < -.45 ? 'costas' : 'perfil'; };

/** Pedido de vista: `n` muda a cada pedido, para o mesmo botão funcionar depois de um arraste. */
export interface PedidoDeVista { vista: Vista; enquadre: Enquadre; n: number }

/**
 * O corpo em 3D. Arrastar gira, tocar escolhe a parte. Para quando sai da tela; com movimento reduzido, desenha só quando
 * algo muda. Sem WebGL ou sem os arquivos, mostra `simples`. É só desenho: o teclado e o leitor de tela usam os botões à parte.
 */
export function CorpoVivo({ marcas, escolhidas, pedido, aparencia, aoTocar, aoVirar, aoFalhar, simples, falhou, foco = SEM_FOCO }: {
  marcas: MarcasDoCorpo; escolhidas: readonly string[]; pedido: PedidoDeVista; aparencia: Aparencia; aoTocar: (local: Local | null) => void;
  aoVirar: (lado: Vista | 'perfil') => void; aoFalhar: () => void; simples: ReactNode; falhou: boolean; /** Para onde vai a câmera quando o pedido é `parte`. Guardada em memória por quem chama. */ foco?: readonly string[];
}) {
  const lugar = useRef<HTMLDivElement>(null), cena = useRef<CorpoEmCena | null>(null), pedir = useRef<() => void>(() => {}), [pronto, setPronto] = useState(false);
  const pose = useRef({ alvo: 0, agora: 0, enquadre: 'corpo' as Enquadre, puxando: false, embalo: 0 }), gesto = useRef<{ x: number; y: number; de: number; antes: number; quando: number; arrastou: boolean } | null>(null);
  const atual = useRef({ marcas, escolhidas, aparencia, aoVirar, aoFalhar, foco });
  useEffect(() => { atual.current = { marcas, escolhidas, aparencia, aoVirar, aoFalhar, foco }; });

  useEffect(() => { cena.current?.marcar(marcas); pedir.current(); }, [marcas]);
  useEffect(() => { cena.current?.focar(foco); pedir.current(); }, [foco]);
  useEffect(() => { cena.current?.escolher(escolhidas); pedir.current(); }, [escolhidas]);
  useEffect(() => { void cena.current?.vestir(aparencia.corpo, TONS.find(t => t.id === aparencia.tom)!.cor, aparencia.cabelo).then(() => pedir.current(), () => {}); }, [aparencia]);
  useEffect(() => {
    const p = pose.current, destino = pedido.vista === 'costas' ? Math.PI : 0;
    // Vai pelo caminho mais curto, de onde estiver.
    p.alvo = destino + Math.round((p.agora - destino) / VOLTA) * VOLTA; p.enquadre = pedido.enquadre; pedir.current();
  }, [pedido]);

  useEffect(() => {
    const no = lugar.current; if (!no || falhou) return;
    const parada = reduzido(), canvas = document.createElement('canvas');
    let vivo = true, quadro = 0, antes = 0, nitidez = 2, lentos = 0, naTela = true, visto: string = 'frente';
    const parar = () => { cancelAnimationFrame(quadro); quadro = 0; antes = 0; };
    const laco = (instante: number) => {
      quadro = 0; if (!cena.current) return;
      // Aparelho que não acompanha: menos pontos na tela, e o movimento volta a correr.
      if (antes) { lentos = Math.max(0, lentos + (instante - antes > 24 ? 1 : -.5)); if (lentos > 40 && nitidez > 1) { nitidez -= .5; lentos = 0; medir(); } }
      const dt = Math.min(.05, antes ? (instante - antes) / 1000 : .016), p = pose.current; antes = instante;
      p.agora = parada ? p.alvo : p.agora + (p.alvo - p.agora) * (1 - Math.exp(-dt * (p.puxando ? 20 : 5)));
      const lado = ladoVisto(p.agora); if (lado !== visto) { visto = lado; atual.current.aoVirar(lado); }
      cena.current.desenhar(parada ? 0 : dt, p.agora + (parada || p.puxando ? 0 : Math.sin(instante / 3800) * .05), p.enquadre);
      if (!parada) seguir();
    };
    const seguir = () => { if (document.hidden || !naTela) parar(); else if (!quadro && cena.current) quadro = requestAnimationFrame(laco); };
    const medir = () => { if (!cena.current || !no.clientWidth || !no.clientHeight) return; cena.current.medir(no.clientWidth, no.clientHeight, Math.min(nitidez, window.devicePixelRatio || 1)); seguir(); };
    const falhar = () => { parar(); canvas.remove(); cena.current = null; if (vivo) atual.current.aoFalhar(); };
    pedir.current = seguir;
    const { corpo, tom, cabelo } = atual.current.aparencia;
    void import('./corpo-cena').then(m => vivo ? m.montarCorpo(canvas, corpo, TONS.find(t => t.id === tom)!.cor, cabelo, parada) : null).then(montada => {
      if (!vivo) { montada?.soltar(); return; }
      if (!montada) { falhar(); return; }
      const agora = atual.current; cena.current = montada; montada.marcar(agora.marcas); montada.focar(agora.foco); montada.escolher(agora.escolhidas);
      if (agora.aparencia.corpo !== corpo || agora.aparencia.tom !== tom || agora.aparencia.cabelo !== cabelo) void montada.vestir(agora.aparencia.corpo, TONS.find(t => t.id === agora.aparencia.tom)!.cor, agora.aparencia.cabelo).then(seguir, () => {});
      canvas.addEventListener('webglcontextlost', () => { if (vivo) falhar(); }, { once: true });
      no.append(canvas); medir(); setPronto(true);
    }, falhar);
    const tamanho = new ResizeObserver(medir); tamanho.observe(no);
    const janela = new IntersectionObserver((avisos) => { const e = avisos[avisos.length - 1]; naTela = e.isIntersecting; seguir(); }); janela.observe(no);
    document.addEventListener('visibilitychange', seguir);
    return () => { vivo = false; pedir.current = () => {}; parar(); tamanho.disconnect(); janela.disconnect(); document.removeEventListener('visibilitychange', seguir); cena.current?.soltar(); cena.current = null; canvas.remove(); setPronto(false); };
  }, [falhou]);

  if (falhou) return <>{simples}</>;
  const largar = () => { const p = pose.current; if (p.puxando) { p.puxando = false; p.alvo = p.agora + p.embalo * .4; } };
  return <div ref={lugar} className="enf-corpo-vivo" aria-hidden="true" data-pronto={pronto || undefined}
    onPointerDown={e => { gesto.current = { x: e.clientX, y: e.clientY, de: pose.current.agora, antes: e.clientX, quando: e.timeStamp, arrastou: false }; }}
    onPointerMove={(e: PointerEvent<HTMLElement>) => {
      const g = gesto.current, p = pose.current; if (!g) return; const dx = e.clientX - g.x;
      if (!p.puxando) { if (Math.abs(dx) < 8 || Math.abs(e.clientY - g.y) > Math.abs(dx)) return; p.puxando = true; g.arrastou = true; e.currentTarget.setPointerCapture?.(e.pointerId); }
      p.embalo = (e.clientX - g.antes) / Math.max(1, e.timeStamp - g.quando) * 4; g.antes = e.clientX; g.quando = e.timeStamp; p.alvo = g.de + dx / 95; pedir.current();
    }}
    onPointerUp={largar} onPointerCancel={() => { largar(); gesto.current = null; }}
    onClick={e => {
      const arrastou = gesto.current?.arrastou; gesto.current = null; if (arrastou || !cena.current) return;
      const r = e.currentTarget.getBoundingClientRect(); aoTocar(cena.current.tocar(e.clientX - r.left, e.clientY - r.top));
    }}>
    {!pronto && <span className="enf-corpo-vem">Trazendo o corpo…</span>}
  </div>;
}

/** Uma chave por parte escolhida: a cabeça inteira acende junta quando se vê o corpo de longe. */
export const chavesDaEscolha = (local: Local | null, cabecaInteira: boolean): string[] => !local ? []
  : local.parte === 'cabeca' && cabecaInteira ? ['cabeca', 'olhos', 'ouvidos', 'nariz-garganta', 'boca-dentes'] : [chaveDoLocal(local)];
