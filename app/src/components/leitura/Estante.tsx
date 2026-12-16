import { Check } from 'lucide-react';
import { emPercentual, percentualDaPagina, type Livro } from '@/lib/leitura/livros';
import { Capa } from './Capa';

const NOME_DO_ESTADO = { lendo: 'Lendo', 'quero-ler': 'Quero ler', lido: 'Lido', abandonado: 'Abandonado' } as const;

/** A porcentagem lida, de 0 a 100; um livro lido conta inteiro. */
export const andamentoDoLivro = (livro: Livro) => livro.estado === 'lido' ? 100 : percentualDaPagina(livro.paginaAtual, livro.paginas);

/** A estante: as capas em pé sobre a prateleira, três por fila. Tocar numa capa abre a ficha do livro. */
export function Estante({ livros, daVezId, aoAbrir }: { livros: readonly Livro[]; daVezId?: string; aoAbrir: (livro: Livro) => void }) {
  return <ul className="estante">{livros.map(livro => {
    const andamento = andamentoDoLivro(livro);
    return <li key={livro.id}>
      <button type="button" className="estante-livro" data-estado={livro.estado} aria-label={`${livro.titulo}${livro.autores.length ? `, de ${livro.autores.join(', ')}` : ''}. ${NOME_DO_ESTADO[livro.estado]}${andamento > 0 && andamento < 100 ? `, ${andamento}%` : ''}. Abrir a ficha.`} onClick={() => aoAbrir(livro)}>
        <span className="estante-prateleira">
          <Capa capa={livro.capa} titulo={livro.titulo} autor={livro.autores[0]} />
          {daVezId === livro.id && <span className="estante-marcador" aria-hidden="true" />}
          {livro.estado === 'lido' && <span className="estante-selo" aria-hidden="true"><Check size={12} /></span>}
        </span>
        <span className="estante-andamento" aria-hidden="true">{livro.estado !== 'lido' && andamento > 0 && <i style={{ inlineSize: `${andamento}%` }} />}</span>
        <strong>{livro.titulo}</strong>
        {emPercentual(livro) && livro.estado === 'lendo' && andamento > 0 && <small>{andamento}%</small>}
      </button>
    </li>;
  })}</ul>;
}
