import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import { CHAKRAS, type ChakraId } from '@/lib/chakras/chakras';
import type { LeituraDosChakras } from '@/lib/chakras/leitura';
import { PETALAS } from './desenho';
import { NoApp } from './Paralelos';
import { Rosacea } from './Rosacea';

const indiceDe = (id?: string) => Math.max(0, CHAKRAS.findIndex(item => item.id === id));

/** Uma cena por chakra, de lado, com o índice de rosáceas embaixo. A página continua rolando para cima e para baixo. */
export function OsSete({ aberto, aoAbrir, aoPraticar, ultima }: { aberto?: string; aoAbrir: (id: ChakraId) => void; aoPraticar: (id: ChakraId) => void; ultima?: LeituraDosChakras }) {
  const parado = useMotionPreference();
  const trilho = useRef<HTMLDivElement>(null);
  const [atual, setAtual] = useState(() => indiceDe(aberto));
  const avisar = useRef(aoAbrir);
  useEffect(() => { avisar.current = aoAbrir; });
  const espera = useRef(0);
  useEffect(() => () => window.clearTimeout(espera.current), []);

  // Chega já na cena pedida, sem passar pelas outras.
  useEffect(() => {
    const no = trilho.current;
    if (no) no.scrollTo({ left: indiceDe(aberto) * no.clientWidth, behavior: 'instant' });
    // Só na chegada: depois disso quem manda é o dedo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rolou = () => {
    const no = trilho.current;
    if (!no?.clientWidth) return;
    const novo = Math.min(CHAKRAS.length - 1, Math.max(0, Math.round(no.scrollLeft / no.clientWidth)));
    if (novo === atual) return;
    setAtual(novo);
    // O endereço muda só quando o dedo para: mudar a cada cena refaz a página no meio do movimento.
    window.clearTimeout(espera.current);
    espera.current = window.setTimeout(() => avisar.current(CHAKRAS[novo].id), 200);
  };
  const irPara = (indice: number) => {
    const no = trilho.current;
    no?.scrollTo({ left: indice * no.clientWidth, behavior: parado ? 'instant' : 'smooth' });
  };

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
