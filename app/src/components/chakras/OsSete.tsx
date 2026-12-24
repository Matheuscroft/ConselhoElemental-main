import type { CSSProperties } from 'react';
import { useTrilhoDeCenas } from '@/components/ui/useTrilhoDeCenas';
import { CHAKRAS, type ChakraId } from '@/lib/chakras/chakras';
import type { LeituraDosChakras } from '@/lib/chakras/leitura';
import { PETALAS } from './desenho';
import { NoApp } from './Paralelos';
import { Rosacea } from './Rosacea';

const IDS = CHAKRAS.map(item => item.id);

/** Uma cena por chakra, de lado, com o índice de rosáceas embaixo. A página continua rolando para cima e para baixo. */
export function OsSete({ aberto, aoAbrir, aoPraticar, ultima }: { aberto?: string; aoAbrir: (id: ChakraId) => void; aoPraticar: (id: ChakraId) => void; ultima?: LeituraDosChakras }) {
  const { trilho, atual, rolou, irPara } = useTrilhoDeCenas(IDS, aberto, aoAbrir);

  return <section className="chak-sete" aria-label="Os sete chakras">
    <div ref={trilho} className="chak-trilho" onScroll={rolou}>
      {CHAKRAS.map((chakra, i) => <article key={chakra.id} id={`chakra-${chakra.id}`} inert={i !== atual} data-atual={i === atual || undefined} style={{ '--chak-cor': chakra.cor } as CSSProperties}>
        <span className="chak-grande"><Rosacea chakra={chakra.id} estado="em-fluxo" /></span>
        <header>
          <h2>{chakra.nome}</h2>
          <p>{chakra.sanscrito} · {chakra.tema}</p>
        </header>
        <dl>
          <div><Rosacea chakra={chakra.id} estado="recolhido" /><dt>Pode aparecer em falta</dt><dd>{chakra.falta}</dd></div>
          <div><Rosacea chakra={chakra.id} estado="em-fluxo" /><dt>Em equilíbrio</dt><dd>{chakra.equilibrio}</dd></div>
          <div><Rosacea chakra={chakra.id} estado="intenso" /><dt>Em excesso</dt><dd>{chakra.excesso}</dd></div>
        </dl>
        <p className="chak-tradicao">Na tradição: {chakra.elemento}, {PETALAS[chakra.id] === 1000 ? 'mil' : PETALAS[chakra.id]} pétalas.</p>
        {i === atual && <dl className="chak-no-app"><NoApp chakra={chakra.id} leitura={ultima} /></dl>}
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoPraticar(chakra.id)}>Ver práticas do {chakra.nome}</button>
      </article>)}
    </div>
    <nav className="chak-indice" aria-label="Escolher o chakra">
      {CHAKRAS.map((chakra, i) => <button key={chakra.id} type="button" aria-label={chakra.nome} aria-current={i === atual || undefined} onClick={() => irPara(i)}><Rosacea chakra={chakra.id} estado="em-fluxo" /></button>)}
    </nav>
  </section>;
}
