import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Download, Link2Off } from 'lucide-react';
import { AREAS } from '@/constants';
import { exportarIdioma, palavrasEmCsv } from '@/lib/idiomas/conveniencia';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { AREA_COMUNICACAO, SUBAREA_IDIOMAS, topicosDe, type Idioma } from '@/lib/idiomas/idiomas';
import { useAppStore } from '@/stores/appStore';

/** Baixa um texto como arquivo, no próprio aparelho. */
function baixar(nome: string, conteudo: string, tipo: string) {
  const url = URL.createObjectURL(new Blob([conteudo], { type: tipo }));
  const link = document.createElement('a');
  link.href = url; link.download = nome;
  document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Livros da Biblioteca ligados ao idioma e a exportação do que a pessoa guardou. Ligar um livro pode dividir os pontos da leitura (70/30). */
export function LivrosEExportar({ idioma }: { idioma: Idioma }) {
  const id = useId();
  const livros = useAppStore(state => state.books);
  const areasProprias = useAppStore(state => state.customAreas);
  const [escolhido, setEscolhido] = useState('');
  const [dividir, setDividir] = useState(true);
  const [erro, setErro] = useState('');
  const ligados = (idioma.livros ?? []).map(livroId => livros.find(item => item.id === livroId)).filter(item => !!item);
  const livres = livros.filter(item => !(idioma.livros ?? []).includes(item.id));
  const { ligarLivroAoIdioma } = useAppStore.getState();
  const arquivo = (idioma.codigo ?? idioma.nome).toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const divideComIdiomas = (livro: { areaSecundariaId: string | null; subareaSecundariaId: string | null }) => livro.areaSecundariaId === AREA_COMUNICACAO && livro.subareaSecundariaId === SUBAREA_IDIOMAS;
  const livro = livros.find(item => item.id === escolhido);
  const areaAtual = livro?.areaSecundariaId && !divideComIdiomas(livro) ? [...AREAS, ...areasProprias].find(item => item.id === livro.areaSecundariaId)?.name ?? 'outra área' : null;

  return <section aria-labelledby={`${id}-livros`}>
    <div className="ds-secao"><h2 id={`${id}-livros`}>Livros e exportação</h2></div>
    <p className="idiomas-nota">Ligue aqui os livros da Biblioteca que você usa neste idioma. A leitura continua na Leitura, que paga uma vez só; ao ligar, 30% dos pontos de leitura do livro vão para Comunicação › Idiomas e 70% ficam na Leitura.</p>
    {ligados.length > 0 && <ul className="idiomas-topicos">{ligados.map(item => <li key={item.id}>
      <div className="idiomas-dados"><strong>{item.titulo}</strong><small>{[item.autores.join(', '), divideComIdiomas(item) ? '30% dos pontos vão para Idiomas' : 'sem dividir pontos'].filter(Boolean).join(' · ')}</small></div>
      <button type="button" className="ds-elo" aria-label={`Desligar ${item.titulo}`} onClick={() => ligarLivroAoIdioma(idioma.id, item.id, false)}><Link2Off size={16} aria-hidden="true" /></button>
    </li>)}</ul>}
    {livres.length > 0 ? <form className="idiomas-sessao" onSubmit={event => {
      event.preventDefault();
      if (!escolhido) return;
      try { ligarLivroAoIdioma(idioma.id, escolhido, true, dividir); setEscolhido(''); setErro(''); } catch (error) { setErro(error instanceof Error ? error.message : 'Não foi possível ligar.'); }
    }}>
      <label>Ligar um livro<select value={escolhido} onChange={event => setEscolhido(event.target.value)}>
        <option value="">Escolha</option>
        {livres.map(item => <option key={item.id} value={item.id}>{item.titulo}</option>)}
      </select></label>
      <label className="idiomas-dividir"><input type="checkbox" checked={dividir} onChange={event => setDividir(event.target.checked)} />Dividir os pontos da leitura com Idiomas (70/30)</label>
      {dividir && areaAtual && <p className="idiomas-aviso">Este livro já divide os pontos com {areaAtual}. Ligar vai trocar essa área por Idiomas; as sessões já feitas não mudam.</p>}
      {erro && <p className="idiomas-erro" role="alert">{erro}</p>}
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
