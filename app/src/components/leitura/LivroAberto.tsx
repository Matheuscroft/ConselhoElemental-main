import { useState, type CSSProperties } from 'react';
import { emPercentual, percentualDaPagina, type Livro } from '@/lib/leitura/livros';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import { Capa } from './Capa';
import './livro-aberto.css';

const FOLHAS = [0, 1, 2];

/**
 * O livro da vez em 3D leve: fechado mostra a capa com lombada e a borda das páginas; tocar (ou Enter, Espaço) vira a capa
 * como dobradiça e algumas folhas em sequência, e o livro fica aberto em duas páginas. Só transform e opacity.
 * Com movimento reduzido, nasce aberto e parado. Quando a página avança, uma folha vira.
 */
export function LivroAberto({ livro }: { livro: Livro }) {
  const reduzido = useMotionPreference();
  const [aberto, setAberto] = useState<boolean | null>(null);
  const [virada, setVirada] = useState(0);
  const estaAberto = aberto ?? reduzido;

  // Uma folha vira sempre que o número de página aumenta, com o livro aberto (compara o valor anterior com o atual).
  const [vista, setVista] = useState(livro.paginaAtual);
  if (livro.paginaAtual !== vista) {
    setVista(livro.paginaAtual);
    if (livro.paginaAtual > vista && estaAberto && !reduzido) setVirada(n => n + 1);
  }

  const percentual = emPercentual(livro);
  const andamento = percentualDaPagina(livro.paginaAtual, livro.paginas);
  const faltam = Math.max(0, livro.paginas - livro.paginaAtual);
  const fracao = Math.min(1, Math.max(0, livro.paginaAtual / livro.paginas));
  const estilo = { '--lv-fita': fracao, '--lv-falta': livro.paginas ? faltam / livro.paginas : 0 } as CSSProperties;
  const autor = livro.autores.join(', ');
  const rotulo = `${livro.titulo}, ${percentual ? `${andamento}%` : `página ${livro.paginaAtual}`} de ${livro.paginas}${percentual ? ' páginas' : ''}. Toque para ${estaAberto ? 'fechar' : 'abrir'}`;

  return <div className="lv-cena">
    <button type="button" className="lv-toque" data-aberto={estaAberto || undefined} aria-expanded={estaAberto} aria-label={rotulo} style={estilo} onClick={() => setAberto(!estaAberto)}>
      <span className="lv-livro">
      <span className="lv-direita" aria-hidden="true">
        <span className="lv-fita" />
        <small>{percentual ? 'Lido' : 'Página'}</small>
        <b>{percentual ? `${andamento}%` : livro.paginaAtual}</b>
        <small>{percentual ? `de ${livro.paginas} páginas` : `de ${livro.paginas}`}</small>
      </span>
      <span className="lv-pilha" aria-hidden="true" />
      {FOLHAS.map(i => <span key={i} className="lv-folha" aria-hidden="true" style={{ '--i': i } as CSSProperties} />)}
      {virada > 0 && <span key={virada} className="lv-folha lv-folha-extra" aria-hidden="true" />}
      <span className="lv-capa" aria-hidden="true">
        <span className="lv-frente"><Capa capa={livro.capa} titulo={livro.titulo} autor={livro.autores[0]} /></span>
        <span className="lv-costas">
          <strong>{livro.titulo}</strong>
          {autor && <em>{autor}</em>}
        </span>
      </span>
      </span>
    </button>
  </div>;
}
