import type { CSSProperties } from 'react';
import { cartaPorId } from '@/lib/oraculo/cartas';
import type { Leitura } from '@/lib/oraculo/leitura';
import { FrenteDaCarta, VersoDaCarta } from './Carta';
import { desenhoDaMesa, PROPORCAO } from './mesa-geometria';

/**
 * A mesa com o desenho da tiragem. Tocar numa carta fechada a vira; numa aberta, leva ao texto dela. No celular a
 * carta é pequena demais para ler: cada posição aparece de novo, com nome e texto, na lista logo abaixo.
 */
export function Mesa({ leitura, atual, aoTocar }: { leitura: Leitura; /** A posição que espera carta. */ atual?: string; aoTocar: (posicao: string) => void }) {
  const { tiragem, mesa } = leitura, desenho = desenhoDaMesa(tiragem.id, tiragem.posicoes);
  return <ol
    className="orac-mesa" aria-label={`Mesa: ${tiragem.nome}`}
    style={{ '--colunas': desenho.colunas, '--linhas': desenho.linhas, aspectRatio: `${desenho.colunas * PROPORCAO.largura} / ${desenho.linhas * PROPORCAO.altura}` } as CSSProperties}
  >
    {tiragem.posicoes.map((posicao, i) => {
      const lugar = desenho.lugares[posicao.id], item = mesa.find(carta => carta.posicao === posicao.id), carta = item && cartaPorId(item.carta);
      const estado = !item ? 'vazia' : item.virada ? 'aberta' : 'fechada';
      const rotulo = !item || !carta ? `${posicao.nome}: sem carta` : item.virada ? `${posicao.nome}: ${carta.nome}${item.invertida ? ', invertida' : ''}. Ver o texto` : `${posicao.nome}: carta fechada. Virar`;
      return <li key={posicao.id} data-deitada={lugar.deitada ? '' : undefined} style={{ '--x': lugar.x, '--y': lugar.y } as CSSProperties}>
        <button type="button" className="orac-lugar" data-estado={estado} data-atual={posicao.id === atual ? '' : undefined} aria-label={rotulo}
          disabled={!item && leitura.modo === 'virtual'} onClick={() => aoTocar(posicao.id)}>
          {item && carta ? <span className="orac-giro">
            <span className="orac-giro-verso"><VersoDaCarta /></span>
            {item.virada && <span className="orac-giro-frente"><FrenteDaCarta carta={carta} invertida={item.invertida} /></span>}
          </span> : <span className="orac-lugar-numero" aria-hidden="true">{i + 1}</span>}
        </button>
      </li>;
    })}
  </ol>;
}
