import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { PecaViva, useGiro } from '@/components/foco/PecaViva';
import { caixotesDaBanca } from '@/lib/listas/banca';
import type { ItemDeLista, Lista } from '@/lib/listas/tipos';
import '@/components/foco/palco-do-tempo.css';
import './banca.css';

const BANCA = () => import('./feira-cena').then(modulo => modulo.montarFeira);
/** O dedo acerta um caixote, a cesta ou a lousa a até esta distância, em pixels. */
const ALCANCE = 58;
/** Um passo que ninguém alcança: solta, a banca volta a ficar de frente. */
const DE_FRENTE = 40;
const agora = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };

/**
 * A banca da lista em 3D: cada item é uma peça no caixote do corredor dele, e marcar a leva para a cesta. Arrastar vira a banca; tocar num
 * caixote, na cesta ou na lousa chama `aoTocar`. Decorativa para leitores de tela: a lista da página diz e faz tudo.
 */
export function FeiraViva({ lista, itens, placa, perto = false, rajadas, aoTocar }: {
  lista: Lista; itens: readonly ItemDeLista[]; /** O que a lousa diz. */ placa: readonly [string, string]; /** Só a cesta e a lousa, para o modo de compras. */ perto?: boolean; /** Mudou o número, a cesta solta faíscas. */ rajadas: number; aoTocar?: (onde: string) => void;
}) {
  const palco = useRef<HTMLDivElement>(null), lugares = useRef<Record<string, { x: number; y: number }>>({}), [hora, setHora] = useState(agora), [salto, setSalto] = useState({ id: '', n: 0 });
  useEffect(() => { const relogio = setInterval(() => setHora(agora()), 5 * 60_000); return () => clearInterval(relogio); }, []);
  const [alto, dia] = placa, caixotes = useMemo(() => caixotesDaBanca(lista, itens), [lista, itens]);
  const feira = useMemo(() => ({ caixotes, placa: [alto, dia] as const, hora, perto, salto, lugares }), [caixotes, alto, dia, hora, perto, salto]);
  const tocar = (evento: MouseEvent<HTMLElement>) => {
    const caixa = evento.currentTarget.getBoundingClientRect(), x = evento.clientX - caixa.left, y = evento.clientY - caixa.top; let qual = '', melhor = ALCANCE;
    for (const id of [...caixotes.map(caixote => caixote.id), 'cesta', 'placa']) { const la = lugares.current[id]; if (!la) continue; const longe = Math.hypot(la.x - x, la.y - y); if (longe < melhor) { melhor = longe; qual = id; } }
    if (!qual) return; setSalto(antes => ({ id: qual, n: antes.n + 1 })); aoTocar?.(qual);
  };
  const { giro, maos } = useGiro(tocar, DE_FRENTE);
  return <div className="tp-palco li-palco" data-embutido="" data-perto={perto ? '' : undefined}>
    <div className="tp-peca"><PecaViva carregar={BANCA} elemento="terra" fracao={0} correndo palco={palco} giro={giro} feira={feira} rajada={{ n: rajadas, forca: 1 }}
      simples={<img className="li-simples" src="/listas/banca.webp" alt="" />} /></div>
    <div ref={palco} className="tp-lugar"><button type="button" tabIndex={-1} aria-hidden="true" {...maos} /></div>
  </div>;
}
