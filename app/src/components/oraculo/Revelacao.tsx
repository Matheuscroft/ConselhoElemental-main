import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import { cartaPorId } from '@/lib/oraculo/cartas';
import type { Leitura } from '@/lib/oraculo/leitura';
import { FrenteDaCarta, VersoDaCarta } from './Carta';

/** O olho com três luas em órbita. */
export function Olho() {
  return <svg viewBox="-60 -60 120 120" aria-hidden="true">
    {[0, 60, 120].map((giro, i) => <g key={giro} transform={`rotate(${giro - 30})`}>
      <ellipse rx="52" ry="22" />
      <circle r="3" className="orac-lua-orbita" style={{ offsetPath: "path('M52 0A52 22 0 1 1 -52 0A52 22 0 1 1 52 0')", animationDelay: `${i * -1.1}s` } as CSSProperties} />
    </g>)}
    <path d="M-22 0Q0-18 22 0Q0 18-22 0Z" />
    <circle r="7" />
    <circle r="2.500" className="orac-pupila" />
  </svg>;
}

/** A passagem entre virar as cartas e ler: um olho com três luas em órbita. Um toque pula. */
function Preparando({ aoFim }: { aoFim: () => void }) {
  const parado = useMotionPreference(), fim = useRef(aoFim);
  useEffect(() => { fim.current = aoFim; });
  useEffect(() => { const espera = window.setTimeout(() => fim.current(), parado ? 0 : 2600); return () => window.clearTimeout(espera); }, [parado]);
  return <button type="button" className="orac-preparando" onClick={aoFim} aria-label="Preparando a leitura. Tocar para pular.">
    <Olho />
    <span className="orac-preparando-titulo">Reunindo a sua leitura</span>
    <span>As cartas abertas, uma a uma.</span>
  </button>;
}

/**
 * Uma carta de cada vez: a posição em cima, a carta fechada no meio e a próxima esperando ao lado. Tocar vira.
 * A regra de virar continua em `leitura.ts`; aqui só se mostra.
 */
export function Revelacao({ leitura, aoVirar, aoFim }: { leitura: Leitura; aoVirar: (posicao: string) => void; aoFim: () => void }) {
  const { posicoes } = leitura.tiragem;
  const [indice, setIndice] = useState(() => Math.max(0, posicoes.findIndex(p => !leitura.mesa.find(item => item.posicao === p.id)?.virada)));
  const [preparando, setPreparando] = useState(false);
  const posicao = posicoes[indice], item = leitura.mesa.find(carta => carta.posicao === posicao.id), carta = item && cartaPorId(item.carta);
  if (preparando) return <Preparando aoFim={aoFim} />;
  if (!item || !carta) return null;
  const ultima = indice === posicoes.length - 1;
  return <section className="orac-revelacao" aria-labelledby="orac-revelacao">
    <header className="orac-titulo">
      <h2 id="orac-revelacao">{posicoes.length > 1 ? 'Revele as suas cartas' : 'Revele a sua carta'}</h2>
      <p>{posicao.pergunta}</p>
    </header>
    <p className="orac-etiqueta" key={posicao.id}><span>{String(indice + 1).padStart(2, '0')}</span>{posicao.nome}</p>
    <div className="orac-palco">
      <button type="button" key={posicao.id} className="orac-vira" data-virada={item.virada ? '' : undefined} disabled={item.virada} onClick={() => { navigator.vibrate?.(10); aoVirar(posicao.id); }}
        aria-label={item.virada ? `${posicao.nome}: ${carta.nome}${item.invertida ? ', invertida' : ''}` : `${posicao.nome}: carta fechada. Virar`}>
        <span className="orac-vira-miolo">
          <span className="orac-vira-verso"><VersoDaCarta /></span>
          <span className="orac-vira-frente"><FrenteDaCarta carta={carta} invertida={item.invertida} grande /></span>
        </span>
        {item.virada && <span className="orac-faiscas" aria-hidden="true">{Array.from({ length: 18 }, (_, i) => <i key={i} style={{ '--i': i } as CSSProperties} />)}</span>}
      </button>
      {!ultima && <span className="orac-espera" aria-hidden="true"><VersoDaCarta /></span>}
    </div>
    <p className="orac-nome-da-carta">{item.virada ? `${carta.nome}${item.invertida ? ', invertida' : ''}` : 'Toque na carta para virar'}</p>
    {item.virada && <span className="orac-moldura"><button type="button" className="ds-botao orac-cta" data-tipo="primario"
      onClick={() => ultima ? setPreparando(true) : setIndice(indice + 1)}>{ultima ? 'Ver a leitura' : 'Próxima carta'}</button></span>}
  </section>;
}
