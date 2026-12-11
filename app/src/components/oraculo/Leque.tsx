import { useState, type CSSProperties } from 'react';
import { VersoDaCarta } from './Carta';

const ABERTURA = 38; // graus do leque inteiro

/**
 * O leque: passar o dedo (ou as setas) percorre o monte e levanta uma carta; o botão confirma. O controle é um
 * `range` de verdade por cima do desenho, então arrastar, teclado e leitor de tela funcionam sem código próprio.
 */
export function Leque({ quantas, posicao, aoPegar, aoCortar }: {
  quantas: number; /** Para qual posição da tiragem vai a carta. */ posicao: string; aoPegar: (indice: number) => void; /** Só antes da primeira carta. */ aoCortar?: (indice: number) => void;
}) {
  const [escolhida, setEscolhida] = useState(() => Math.floor(quantas / 2));
  const indice = Math.min(escolhida, quantas - 1);
  return <div className="orac-leque-bloco">
    <p className="orac-leque-guia">Para <strong>{posicao}</strong>: deslize pelo leque até sentir qual é.</p>
    <div className="orac-leque">
      <div className="orac-leque-cartas" aria-hidden="true">
        {Array.from({ length: quantas }, (_, i) => <span key={i} data-erguida={i === indice ? '' : undefined}
          style={{ '--angulo': `${quantas > 1 ? (i / (quantas - 1) - .5) * ABERTURA : 0}deg` } as CSSProperties}><VersoDaCarta /></span>)}
      </div>
      <input type="range" min={0} max={quantas - 1} step={1} value={indice} onChange={event => setEscolhida(Number(event.target.value))}
        aria-label={`Leque de cartas fechadas, para ${posicao}`} aria-valuetext={`Carta ${indice + 1} de ${quantas}`} />
    </div>
    <div className="orac-acoes orac-acoes-centro">
      <button type="button" className="ds-botao" data-tipo="primario" onClick={() => aoPegar(indice)}>Pegar esta carta</button>
      {aoCortar && <button type="button" className="ds-elo" disabled={indice === 0} onClick={() => aoCortar(indice)}>Cortar o monte aqui</button>}
    </div>
  </div>;
}
