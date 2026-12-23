import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { Setas } from './Setas';

export interface Quadro { id: string; rotulo: string; aviso?: string; figura: ReactNode }

const passo = (trilho: HTMLElement) => { const [um, dois] = trilho.children as unknown as HTMLElement[]; return dois ? dois.offsetLeft - um.offsetLeft : 1; };
const rolarAte = (trilho: HTMLElement | null, qual: number) => trilho?.scrollTo({ left: qual * passo(trilho), behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });

/** As fotos num carretel: a do meio de frente e as vizinhas viradas, como um álbum que se folheia. É rolagem nativa: o dedo dá o embalo e ela para na mais próxima. */
export function Carretel({ quadros, escolhido, aoEscolher, aoAbrir }: { quadros: readonly Quadro[]; escolhido: number; aoEscolher: (qual: number) => void; /** Sem isto, a do meio só aparece: tocar nela não faz nada. */ aoAbrir?: (id: string) => void }) {
  const lista = useRef<HTMLUListElement>(null), escolha = useRef(escolhido), avisar = useRef(aoEscolher), /** Para onde uma seta está levando: as do caminho não contam como escolha. */ indo = useRef(-1);
  useEffect(() => { avisar.current = aoEscolher; });
  useLayoutEffect(() => {
    const trilho = lista.current; if (!trilho) return;
    let pedido = 0;
    const vestir = () => {
      pedido = 0; const onde = trilho.scrollLeft / passo(trilho), cartas = [...trilho.children] as HTMLElement[];
      cartas.forEach((carta, i) => { const l = Math.max(-2.4, Math.min(2.4, i - onde)); carta.style.setProperty('--l', l.toFixed(3)); carta.style.setProperty('--a', Math.abs(l).toFixed(3)); carta.style.zIndex = String(20 - Math.round(Math.abs(l) * 4)); });
      const qual = Math.max(0, Math.min(cartas.length - 1, Math.round(onde))); if (indo.current >= 0 && qual !== indo.current) return;
      indo.current = -1; if (qual !== escolha.current) { escolha.current = qual; avisar.current(qual); }
    };
    const rolar = () => { pedido ||= requestAnimationFrame(vestir); };
    trilho.scrollLeft = escolha.current * passo(trilho); vestir(); trilho.addEventListener('scroll', rolar, { passive: true });
    return () => { cancelAnimationFrame(pedido); trilho.removeEventListener('scroll', rolar); };
  }, [quadros.length]);
  const ir = (qual: number) => { indo.current = qual; rolarAte(lista.current, qual); };
  return <div className="ft-carretel">
    <ul ref={lista} onPointerDown={() => { indo.current = -1; }}>{quadros.map((quadro, i) => <li key={quadro.id}><button type="button" aria-label={i === escolhido ? `${aoAbrir ? 'Abrir a foto' : 'Foto'} de ${quadro.rotulo}` : `Ir para a foto de ${quadro.rotulo}`} aria-current={i === escolhido || undefined} onClick={() => { if (i === escolhido) aoAbrir?.(quadro.id); else ir(i); }}>
      <span className="espelho-quadro">{quadro.figura}</span>{quadro.aviso && <em>{quadro.aviso}</em>}</button></li>)}</ul>
    <Setas escolhido={escolhido} ultimo={quadros.length - 1} antes="Foto anterior" depois="Próxima foto" aoEscolher={ir} />
  </div>;
}
