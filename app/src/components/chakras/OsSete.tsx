import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { useTrilhoDeCenas } from '@/components/ui/useTrilhoDeCenas';
import { CHAKRAS, type ChakraId } from '@/lib/chakras/chakras';
import type { LeituraDosChakras } from '@/lib/chakras/leitura';
import { AVISO_DA_COR, PELA_COR } from '@/lib/chakras/pela-cor';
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
        <PelaCor chakra={chakra.id} />
        {i === atual && <dl className="chak-no-app"><NoApp chakra={chakra.id} leitura={ultima} /></dl>}
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => aoPraticar(chakra.id)}>Ver práticas do {chakra.nome}</button>
      </article>)}
    </div>
    <nav className="chak-indice" aria-label="Escolher o chakra">
      {CHAKRAS.map((chakra, i) => <button key={chakra.id} type="button" aria-label={chakra.nome} aria-current={i === atual || undefined} onClick={() => irPara(i)}><Rosacea chakra={chakra.id} estado="em-fluxo" /></button>)}
    </nav>
  </section>;
}

/** Pedras e comidas da cor dele. Fechado: é leitura moderna, e fica depois do que é da tradição. */
function PelaCor({ chakra }: { chakra: ChakraId }) {
  const { cor, pedras, comidas } = PELA_COR[chakra];
  return <details className="chak-pela-cor">
    <summary>Pedras e comidas, pela cor</summary>
    <div>
      <p><strong>{cor}</strong></p>
      <ul>{pedras.map(pedra => <li key={pedra.id}><Link to={`/altar?compendio=pedras&item=${pedra.id}`}><img src={`/compendio/pedras/${pedra.id}.webp`} alt="" width={320} height={320} loading="lazy" decoding="async" /><span>{pedra.nome}</span></Link></li>)}</ul>
      <p>{comidas}.</p>
      <p className="chak-tradicao">{AVISO_DA_COR}</p>
    </div>
  </details>;
}
