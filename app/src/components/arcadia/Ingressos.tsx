import { useEffect, useRef } from 'react';
import { Setas } from '@/components/espelho/Setas';
import { useFila } from '@/components/espelho/useFila';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { lugarDaSubarea, retratoDoLugar } from '@/lib/arcadia/lugares';
import { tipoDaFila, type ItemDaFila } from '@/lib/arcadia/tipos';
import '@/components/espelho/espelho-vivo.css';
import './ingressos.css';

const SITUACOES = { quero: 'Quando der', andamento: 'Em andamento', feito: 'Já fiz' } as const;

/** Um item da fila como ingresso: o retrato do lugar, o título e, abaixo do picote, o canhoto. */
export function Ingresso({ item }: { item: ItemDaFila }) {
  const tipo = tipoDaFila(item.tipo);
  return <span className="ing" data-situacao={item.situacao}><span className="ing-papel">
    <span className="ing-foto"><img src={retratoDoLugar(lugarDaSubarea(tipo.subarea).id)} alt="" width={480} height={480} decoding="async" draggable={false} /></span>
    <span className="ing-tipo">{tipo.nome}</span><strong>{item.titulo}</strong>
    <span className="ing-canhoto"><ArcaneIcon name="arcadia" size={20} /><small>{SITUACOES[item.situacao]}</small></span>
  </span></span>;
}

/** Os ingressos em leque na mão: o dedo passa as cartas em volta da dobradiça e a do meio se levanta. Cada um é um botão, com nome e posição. */
export function Ingressos({ itens, escolhido, aoEscolher, aoAbrir }: { itens: readonly ItemDaFila[]; escolhido: number; aoEscolher: (qual: number) => void; aoAbrir: (item: ItemDaFila) => void }) {
  const lista = useRef<HTMLUListElement>(null), tocado = useRef<number | null>(null), agora = useRef(escolhido), mexer = useRef<() => void>(() => {});
  const tocar = () => { const qual = tocado.current; tocado.current = null; if (qual === null) return; if (qual === escolhido) aoAbrir(itens[qual]); else aoEscolher(qual); };
  const { onde, maos } = useFila(escolhido, itens.length - 1, aoEscolher, tocar, .24);
  useEffect(() => {
    const leque = lista.current; if (!leque) return;
    const parado = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches; let quadro = 0, antes = 0;
    const vestir = (instante: number) => {
      const dt = Math.min(.05, antes ? (instante - antes) / 1000 : .016), falta = onde.current - agora.current; antes = instante;
      const chegou = parado || Math.abs(falta) < .003; agora.current = chegou ? onde.current : agora.current + falta * (1 - Math.exp(-dt * 13));
      ([...leque.children] as HTMLElement[]).forEach((carta, i) => { const l = i - agora.current, a = Math.abs(l); carta.style.setProperty('--l', Math.max(-4, Math.min(4, l)).toFixed(3)); carta.style.setProperty('--perto', Math.max(0, 1 - a).toFixed(3)); carta.style.zIndex = String(30 - Math.round(a * 4)); carta.toggleAttribute('data-longe', a > 3.4); });
      // Nas pontas, a mão chega para o lado e o leque continua no meio.
      leque.style.setProperty('--vaga', `${((Math.min(2, agora.current) - Math.min(2, itens.length - 1 - agora.current)) * 13).toFixed(1)}px`);
      quadro = chegou ? 0 : requestAnimationFrame(vestir); if (chegou) antes = 0;
    };
    mexer.current = () => { quadro ||= requestAnimationFrame(vestir); };
    vestir(0); return () => { cancelAnimationFrame(quadro); mexer.current = () => {}; };
  }, [itens.length, onde]);
  useEffect(() => { mexer.current(); }, [escolhido]);
  const comDedo = { ...maos, onPointerMove: (e: Parameters<typeof maos.onPointerMove>[0]) => { maos.onPointerMove(e); mexer.current(); }, onPointerUp: () => { maos.onPointerUp(); mexer.current(); }, onPointerCancel: () => { maos.onPointerCancel(); mexer.current(); } };
  return <div className="ing-leque">
    <ul ref={lista} {...comDedo}>{itens.map((item, i) => <li key={item.id}><button type="button" aria-current={i === escolhido || undefined} aria-label={`${i === escolhido ? 'Abrir' : 'Ir para'} ${item.titulo}, ${tipoDaFila(item.tipo).nome}, ${i + 1} de ${itens.length}`} onClick={() => { tocado.current = i; }}><Ingresso item={item} /></button></li>)}</ul>
    <Setas escolhido={escolhido} ultimo={itens.length - 1} antes="Ingresso anterior" depois="Próximo ingresso" aoEscolher={aoEscolher} />
  </div>;
}

/** Terminou: o ingresso é destacado no picote e as duas partes caem. Só enfeite. */
export const IngressoRasgado = ({ item }: { item: ItemDaFila }) => <div className="ing-rasgo" aria-hidden="true"><i><Ingresso item={{ ...item, situacao: 'feito' }} /></i><i><Ingresso item={{ ...item, situacao: 'feito' }} /></i></div>;
