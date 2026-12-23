import { useMemo, useRef, type MouseEvent } from 'react';
import { PecaViva, useGiro } from '@/components/foco/PecaViva';
import type { Desejo } from '@/lib/listas/tipos';
import '@/components/foco/palco-do-tempo.css';
import './banca.css';

const POTE = () => import('./pote-cena').then(modulo => modulo.montarPote);
const ALCANCE = 46, PESO = { 'um-dia': 0, medio: 1, muito: 2 } as const;

/** O pote dos desejos em 3D: uma estrela para cada um. Arrastar gira, tocar numa estrela a escolhe. Decorativo para leitores de tela: a lista diz tudo. */
export function PoteVivo({ desejos, escolhido, aoEscolher, aoCriar, rajadas }: { desejos: readonly Desejo[]; escolhido?: string; aoEscolher: (id: string) => void; /** O pote vazio foi tocado. */ aoCriar: () => void; /** Mudou o número, saem faíscas. */ rajadas: number }) {
  const palco = useRef<HTMLDivElement>(null), lugares = useRef<Record<string, { x: number; y: number }>>({});
  const pote = useMemo(() => ({ estrelas: desejos.map(desejo => ({ id: desejo.id, querer: PESO[desejo.querer] })), escolhida: escolhido, lugares }), [desejos, escolhido]);
  const tocar = (evento: MouseEvent<HTMLElement>) => {
    const caixa = evento.currentTarget.getBoundingClientRect(), x = evento.clientX - caixa.left, y = evento.clientY - caixa.top; let qual = '', melhor = ALCANCE;
    for (const { id } of desejos) { const la = lugares.current[id]; if (!la) continue; const longe = Math.hypot(la.x - x, la.y - y); if (longe < melhor) { melhor = longe; qual = id; } }
    if (qual) aoEscolher(qual); else if (!desejos.length) aoCriar();
  };
  const { giro, maos } = useGiro(tocar);
  return <div className="tp-palco li-palco" data-embutido="" data-pote="">
    <div className="tp-peca"><PecaViva carregar={POTE} elemento="agua" fracao={0} correndo palco={palco} giro={giro} pote={pote} rajada={{ n: rajadas, forca: 1 }} simples={<img className="li-simples" src="/listas/pote.webp" alt="" />} /></div>
    <div ref={palco} className="tp-lugar"><button type="button" tabIndex={-1} aria-hidden="true" {...maos} /></div>
  </div>;
}
