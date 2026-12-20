import type { CSSProperties } from 'react';
import { Check } from 'lucide-react';
import { emPercentual, percentualDaPagina, type Livro } from '@/lib/leitura/livros';
import './estante-biblioteca.css';

const NOME_DO_ESTADO = { lendo: 'Lendo', 'quero-ler': 'Quero ler', lido: 'Lido', abandonado: 'Abandonado' } as const;
const POR_PRATELEIRA = 4;

/** A porcentagem lida, de 0 a 100; um livro lido conta inteiro. */
export const andamentoDoLivro = (livro: Livro) => livro.estado === 'lido' ? 100 : percentualDaPagina(livro.paginaAtual, livro.paginas);

/** O mesmo título sempre cai no mesmo couro, entre quatro tons (a mesma conta da capa sem imagem). */
const tomDe = (texto: string) => [...texto].reduce((soma, letra) => (soma * 31 + letra.charCodeAt(0)) % 4, 0);
/** Livro grosso é alto e largo; o fino é baixo e estreito. */
const porte = (paginas: number) => ({ h: Math.min(176, Math.max(128, 112 + paginas / 9)), w: Math.min(60, Math.max(44, 38 + paginas / 22)) });

/**
 * A estante: lombadas em pé numa prateleira de madeira, na mesma linguagem da estante do Liceu. A fita desce até onde a leitura chegou,
 * o livro da vez ganha o marcador de ouro e o livro lido, um selo no pé. Tocar numa lombada abre a ficha do livro.
 */
export function Estante({ livros, daVezId, aoAbrir }: { livros: readonly Livro[]; daVezId?: string; aoAbrir: (livro: Livro) => void }) {
  const prateleiras: Livro[][] = [];
  for (let i = 0; i < livros.length; i += POR_PRATELEIRA) prateleiras.push(livros.slice(i, i + POR_PRATELEIRA));
  return <div className="bb-estante">{prateleiras.map((linha, n) => <div className="bb-nicho" key={n}>
    <ul className="bb-fileira">{linha.map(livro => {
      const andamento = andamentoDoLivro(livro), { h, w } = porte(livro.paginas);
      const estilo = { '--bb-h': `${Math.round(h)}px`, '--bb-w': `${Math.round(w)}px`, '--bb-pct': andamento / 100 } as CSSProperties;
      return <li key={livro.id}>
        <button type="button" className="bb-lombada" data-cor={tomDe(livro.titulo)} data-estado={livro.estado} data-da-vez={daVezId === livro.id || undefined} style={estilo}
          aria-label={`${livro.titulo}${livro.autores.length ? `, de ${livro.autores.join(', ')}` : ''}. ${NOME_DO_ESTADO[livro.estado]}${andamento > 0 && andamento < 100 ? `, ${andamento}%` : ''}. Abrir a ficha.`} onClick={() => aoAbrir(livro)}>
          <span className="bb-titulo" aria-hidden="true" data-longo={livro.titulo.length > 8 ? '' : undefined}><b>{livro.titulo}</b></span>
          {livro.estado !== 'lido' && andamento > 0 && <i className="bb-fita" aria-hidden="true" />}
          {livro.estado === 'lido' && <span className="bb-selo" aria-hidden="true"><Check size={12} /></span>}
          {emPercentual(livro) && <span className="bb-formato" aria-hidden="true" />}
        </button>
      </li>;
    })}</ul>
    <div className="bb-tabua" aria-hidden="true" />
  </div>)}</div>;
}
