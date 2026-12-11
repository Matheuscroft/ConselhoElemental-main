import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Download, Link2Off } from 'lucide-react';
import { exportarIdioma, palavrasEmCsv } from '@/lib/idiomas/conveniencia';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { topicosDe, type Idioma } from '@/lib/idiomas/idiomas';
import { useAppStore } from '@/stores/appStore';

/** Baixa um texto como arquivo, no próprio aparelho. */
function baixar(nome: string, conteudo: string, tipo: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  const link = document.createElement('a');
  link.href = url; link.download = nome;
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Livros da Biblioteca ligados ao idioma e a exportação do que a pessoa guardou. Ligar um livro não muda a Leitura nem os pontos. */
export function LivrosEExportar({ idioma }: { idioma: Idioma }) {
  const id = useId();
  const livros = useAppStore(state => state.books);
  const [escolhido, setEscolhido] = useState('');
  const ligados = (idioma.livros ?? []).map(livroId => livros.find(item => item.id === livroId)).filter(item => !!item);
  const livres = livros.filter(item => !(idioma.livros ?? []).includes(item.id));
  const { ligarLivroAoIdioma } = useAppStore.getState();
  const arquivo = (idioma.codigo ?? idioma.nome).toLowerCase().replace(/[^a-z0-9]+/g, '-');

  return <section aria-labelledby={`${id}-livros`}>
    <div className="ds-secao"><h2 id={`${id}-livros`}>Livros e exportação</h2></div>
    <p className="idiomas-nota">Ligue aqui os livros da Biblioteca que você usa neste idioma. Só liga: a leitura e os pontos continuam na Leitura.</p>
    {ligados.length > 0 && <ul className="idiomas-topicos">{ligados.map(livro => <li key={livro.id}>
      <div className="idiomas-dados"><strong>{livro.titulo}</strong>{livro.autores.length > 0 && <small>{livro.autores.join(', ')}</small>}</div>
      <button type="button" className="ds-elo" aria-label={`Desligar ${livro.titulo}`} onClick={() => ligarLivroAoIdioma(idioma.id, livro.id, false)}><Link2Off size={16} aria-hidden="true" /></button>
    </li>)}</ul>}
    {livres.length > 0 ? <form className="idiomas-sessao" onSubmit={event => { event.preventDefault(); if (escolhido) { ligarLivroAoIdioma(idioma.id, escolhido, true); setEscolhido(''); } }}>
      <label>Ligar um livro<select value={escolhido} onChange={event => setEscolhido(event.target.value)}>
        <option value="">Escolha</option>
        {livres.map(livro => <option key={livro.id} value={livro.id}>{livro.titulo}</option>)}
      </select></label>
      <button type="submit" className="ds-elo" disabled={!escolhido}>Ligar</button>
    </form> : <p className="idiomas-nota">{livros.length ? 'Todos os seus livros já estão ligados.' : 'Você ainda não tem livros na Biblioteca.'}</p>}
    <div className="idiomas-acoes"><Link className="ds-elo" to="/biblioteca">Abrir a Biblioteca<ArrowUpRight size={16} aria-hidden="true" /></Link></div>

    <div className="ds-secao"><h3>Exportar</h3></div>
    <p className="idiomas-nota">Um arquivo seu, com o mapa, as habilidades, as palavras, as provas e os livros deste idioma.</p>
    <div className="idiomas-acoes">
      <button type="button" className="ds-elo" onClick={() => baixar(`idioma-${arquivo}.json`, JSON.stringify(exportarIdioma(idioma, topicosDe(idioma), livros, dailyDateKey(new Date())), null, 2), 'application/json')}><Download size={16} aria-hidden="true" />Tudo (JSON)</button>
      <button type="button" className="ds-elo" disabled={!(idioma.palavras ?? []).length} onClick={() => baixar(`palavras-${arquivo}.csv`, palavrasEmCsv(idioma), 'text/csv;charset=utf-8')}><Download size={16} aria-hidden="true" />Palavras (CSV)</button>
    </div>
  </section>;
}
