/** Espíritos e selos (ADR-031, seção 21): os 72 da Ars Goetia. Mora em `/altar?compendio=espiritos`. É só leitura: não ensina evocação e não dá pontos. */
import { useDeferredValue, useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { ESPIRITOS, FONTES_DOS_ESPIRITOS, HISTORIA_DOS_ESPIRITOS, POSTOS, buscarEspiritos, desenhoDaGravura, desenhoDoSelo, nomeDosPostos, type Espirito, type Posto } from '@/lib/altar/espiritos';

export function Espiritos() {
  const pedido = useSearchParams()[0].get('item'), [busca, setBusca] = useState(''), [posto, setPosto] = useState<Posto | ''>(''), achados = buscarEspiritos(useDeferredValue(busca), posto || null);
  useEffect(() => { if (pedido) document.getElementById(`espirito-${pedido}`)?.scrollIntoView({ block: 'start' }); }, [pedido]);
  return <article className="compendio-ficha">
    <header className="ds-topo-guia"><h1>Espíritos e selos</h1><p>Os 72 da Ars Goetia, um livro de magia do século XVII.</p></header>
    <p className="altar-nota altar-aviso">Aqui estão a história e os símbolos. O app não ensina evocação. Voz, visão ou medo que não passa pede cuidado de saúde.</p>
    <div className="espiritos-filtro">
      <label className="ds-campo"><span>Buscar</span><input type="search" value={busca} onChange={evento => setBusca(evento.target.value)} placeholder="Corvo, música" /></label>
      <label className="ds-campo"><span>Posto</span><select value={posto} onChange={evento => setPosto(evento.target.value as Posto | '')}><option value="">Todos</option>{POSTOS.map(item => <option key={item.id} value={item.id}>{item.varios}</option>)}</select></label>
    </div>
    <p className="liceu-nota altar-quieto" role="status">{achados.length === ESPIRITOS.length ? 'Os 72, na ordem do livro.' : achados.length ? `${achados.length} de ${ESPIRITOS.length}` : 'Não achei. Tente outra palavra.'}</p>
    {achados.length > 0 && <div className="ds-moldura compendio-vitrine espiritos-vitrine">{achados.map(espirito => <UmEspirito key={espirito.id} espirito={espirito} aberto={espirito.id === pedido} />)}</div>}
    <section className="ds-moldura" aria-labelledby="espiritos-historia"><h2 id="espiritos-historia" className="ds-titulo-ornado">De onde vêm</h2>
      <dl>{HISTORIA_DOS_ESPIRITOS.map(item => <div key={item.nome}><dt>{item.nome}</dt><dd>{item.texto}</dd></div>)}
        <div><dt>Fontes</dt><dd className="compendio-fontes">{FONTES_DOS_ESPIRITOS.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer noopener">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /><span className="sr-only"> (abre em outra aba)</span></a>)}</dd></div></dl>
    </section>
    <nav className="compendio-ligacoes" aria-label="No app"><Link className="ds-elo" to="/altar?goecia=">A goécia por dentro</Link><Link className="ds-elo" to="/altar?compendio=magia-salomonica">Magia salomônica</Link><Link className="ds-elo" to="/altar?compendio=tema-anjos">Anjos e espíritos com selo</Link></nav>
  </article>;
}

function UmEspirito({ espirito, aberto }: { espirito: Espirito; aberto: boolean }) {
  const { id, numero, nome, outros, legioes, anjo, forma, atribui, antes, selos, gravuras } = espirito;
  return <details id={`espirito-${id}`} open={aberto || undefined}>
    {/* O nome vem sempre ao lado: o selo não precisa ser lido em voz alta. */}
    <summary><img src={desenhoDoSelo(selos[0])} alt="" width={360} height={360} loading="lazy" decoding="async" /><strong>{nome}</strong> <small>{numero}. {nomeDosPostos(espirito)}</small></summary>
    <div>
      {gravuras.length > 0 && <figure className="espiritos-gravura"><div>{gravuras.map(gravura => <img key={gravura} src={desenhoDaGravura(gravura)} alt={`${nome}, na gravura de 1863`} loading="lazy" decoding="async" />)}</div><figcaption>Louis Le Breton, 1863</figcaption></figure>}
      <dl>
        <div><dt>Como aparece</dt><dd>{forma}</dd></div>
        <div><dt>O que o livro lhe atribui</dt><dd>{atribui}</dd></div>
        <div><dt>Legiões</dt><dd>{legioes}</dd></div>
        <div><dt>Anjo que faz par</dt><dd>{anjo}</dd></div>
        {outros && <div><dt>Outros nomes</dt><dd>{outros}</dd></div>}
        {antes && <div><dt>Antes do livro</dt><dd>{antes}</dd></div>}
        {selos[1] && <div><dt>O outro selo</dt><dd><img className="espiritos-segundo" src={desenhoDoSelo(selos[1])} alt={`Segundo selo de ${nome}`} width={360} height={360} loading="lazy" decoding="async" /></dd></div>}
      </dl>
    </div>
  </details>;
}

export default Espiritos;
