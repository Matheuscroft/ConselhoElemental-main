/** Tudo o que a busca do Altar acha: páginas, portas, pontes, runas, pedras, ervas, espíritos, anjos, temas e tradições. Serve à aba Explorar e ao Compêndio. */
import { Link } from 'react-router-dom';
import { buscarAnjos } from '@/lib/altar/anjos';
import { buscarNoCompendio, desenhoDoNatural, fichaPorId, nomeDoGrupo } from '@/lib/altar/compendio';
import { buscarEspiritos, desenhoDoSelo } from '@/lib/altar/espiritos';
import { buscarNoExplorar, type PaginaId } from '@/lib/altar/explorar';
import { buscarQuemAcompanha, desenhoDaGuarda } from '@/lib/altar/guarda';
import { buscarRunas, desenhoDaRuna } from '@/lib/altar/runas';
import { paiDaVertente } from '@/lib/altar/vertentes';
import { Capas, Medalha, Pontes } from './PecasDoExplorar';

const para = (id: string) => `/altar?compendio=${id}`;

export default function Achados({ busca: alvo }: { busca: string }) {
  const { paginas, portas, pontes } = buscarNoExplorar(alvo), { fichas, temas, naturais } = buscarNoCompendio(alvo), espiritos = buscarEspiritos(alvo, null, true), anjos = buscarAnjos(alvo), companhias = buscarQuemAcompanha(alvo), runas = buscarRunas(alvo);
  const quantos = paginas.length + portas.length + pontes.length + fichas.length + temas.length + naturais.length + espiritos.length + anjos.length + companhias.length + runas.length;
  return <>
    <p className="liceu-nota altar-quieto" role="status">{!quantos ? 'Não achei. Tente outra palavra. Se for um caminho seu, dá para criar em Caminhos.' : quantos === 1 ? 'Achei 1.' : `Achei ${quantos}.`}</p>
    {paginas.length > 0 && <section className="ds-moldura" aria-labelledby="achados-paginas"><h2 id="achados-paginas" className="ds-titulo-ornado">Páginas</h2><Capas ids={paginas.map(pagina => pagina.id as PaginaId)} /></section>}
    {portas.length > 0 && <section className="ds-moldura" aria-labelledby="achados-portas"><h2 id="achados-portas" className="ds-titulo-ornado">Portas</h2><div className="portas">{portas.map(porta => <Medalha key={porta.id} porta={porta} />)}</div></section>}
    {pontes.length > 0 && <section className="ds-moldura" aria-labelledby="achados-pontes"><h2 id="achados-pontes" className="ds-titulo-ornado">Pontes</h2><Pontes pontes={pontes} rotulo="Pontes achadas" /></section>}
    {runas.length > 0 && <section className="ds-moldura" aria-labelledby="achados-runas"><h2 id="achados-runas" className="ds-titulo-ornado">Runas</h2>
      <ul className="liceu-lista liceu-fios">{runas.map(runa => <li key={runa.id}><Link className="altar-pratica compendio-achado" to={`${para('runas')}&item=${runa.id}`}><img src={desenhoDaRuna(runa.id)} alt="" width={320} height={320} loading="lazy" decoding="async" /><strong>{runa.nome}</strong><small>{runa.sentido}</small></Link></li>)}</ul></section>}
    {naturais.length > 0 && <section className="ds-moldura" aria-labelledby="compendio-naturais"><h2 id="compendio-naturais" className="ds-titulo-ornado">Pedras e ervas</h2>
      <ul className="liceu-lista liceu-fios">{naturais.map(({ acervo, item }) => <li key={`${acervo.id}-${item.id}`}><Link className="altar-pratica compendio-achado" to={`${para(acervo.id)}&item=${item.id}`}><img src={desenhoDoNatural(acervo, item)} alt="" width={320} height={320} loading="lazy" decoding="async" /><strong>{item.nome}</strong><small>{acervo.nome}</small></Link></li>)}</ul></section>}
    {espiritos.length > 0 && <section className="ds-moldura" aria-labelledby="compendio-espiritos"><h2 id="compendio-espiritos" className="ds-titulo-ornado">Espíritos e selos</h2>
      <ul className="liceu-lista liceu-fios">{espiritos.map(item => <li key={item.id}><Link className="altar-pratica compendio-achado" to={`${para('espiritos')}&item=${item.id}`}><img src={desenhoDoSelo(item.selos[0])} alt="" width={360} height={360} loading="lazy" decoding="async" /><strong>{item.nome}</strong><small>Ars Goetia</small></Link></li>)}</ul></section>}
    {companhias.length > 0 && <section className="ds-moldura" aria-labelledby="compendio-guarda"><h2 id="compendio-guarda" className="ds-titulo-ornado">Quem acompanha</h2>
      <ul className="liceu-lista liceu-fios">{companhias.map(item => <li key={item.id}><Link className="altar-pratica compendio-achado" to={`${para('guarda')}&item=${item.id}`}><img src={desenhoDaGuarda(item.id)} alt="" width={960} height={720} loading="lazy" decoding="async" /><strong>{item.nome}</strong><small>{item.de}</small></Link></li>)}</ul></section>}
    {anjos.length > 0 && <section className="ds-moldura" aria-labelledby="compendio-anjos"><h2 id="compendio-anjos" className="ds-titulo-ornado">Anjos</h2>
      <ul className="liceu-lista liceu-fios">{anjos.map(item => <li key={item.id}><Link className="altar-pratica" to={`${para('anjos')}&parte=${item.parte}&item=${item.item}`}><strong>{item.nome}</strong><small>{item.onde}</small></Link></li>)}</ul></section>}
    {temas.length > 0 && <section className="ds-moldura" aria-labelledby="compendio-temas"><h2 id="compendio-temas" className="ds-titulo-ornado">Temas</h2>
      <ul className="liceu-lista liceu-fios">{temas.map(tema => <li key={tema.id}><Link className="altar-pratica" to={para(`tema-${tema.id}`)}><strong>{tema.nome}</strong></Link></li>)}</ul></section>}
    {fichas.length > 0 && <section className="ds-moldura" aria-labelledby="compendio-tradicoes"><h2 id="compendio-tradicoes" className="ds-titulo-ornado">Tradições</h2>
      <ul className="liceu-lista liceu-fios">{fichas.map(ficha => <li key={ficha.id}><Link className="altar-pratica" to={para(ficha.id)}><strong>{ficha.nome}</strong><small>{fichaPorId(paiDaVertente(ficha.id))?.nome ?? nomeDoGrupo(ficha.grupo)}</small></Link></li>)}</ul></section>}
  </>;
}
