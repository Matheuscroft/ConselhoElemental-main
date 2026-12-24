/** O Compêndio (ADR-031, fase 8): fichas das tradições e temas. Mora em `/altar?compendio=…`; vazio é a lista. Ler não dá pontos. */
import { useDeferredValue, useEffect, useState } from 'react';
import { ArrowLeft, Check, ExternalLink, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { GRUPOS_DE_CAMINHO } from '@/lib/altar/caminhos';
import { NIVEIS, buscarNoCompendio, fichaPorId, nomeDoGrupo, temaPorId, type Ficha, type Fonte, type Ligacao, type Tema } from '@/lib/altar/compendio';
import { caminhosDe, idDoCaminho } from '@/lib/altar/tipos';
import { useAppStore } from '@/stores/appStore';
import { DesenhoSagrado } from './DesenhoSagrado';
import { fazer } from './fazer';

const para = (id: string) => `/altar?compendio=${id}`;

export function Compendio({ aberto }: { aberto: string }) {
  const ficha = fichaPorId(aberto), tema = aberto.startsWith('tema-') ? temaPorId(aberto.slice(5)) : undefined, [busca, setBusca] = useState('');
  useEffect(() => { window.scrollTo({ top: 0 }); }, [aberto]);
  return <>
    <nav className="ds-trilha" aria-label="Navegação do Compêndio"><Link className="ds-elo" to={ficha || tema ? '/altar?compendio' : '/altar?aba=caminhos'}><ArrowLeft size={16} aria-hidden="true" />{ficha || tema ? 'Compêndio' : 'Altar'}</Link></nav>
    {ficha ? <FichaAberta ficha={ficha} /> : tema ? <TemaAberto tema={tema} /> : <Indice busca={busca} aoBuscar={setBusca} />}
  </>;
}

function Indice({ busca, aoBuscar }: { busca: string; aoBuscar: (texto: string) => void }) {
  const alvo = useDeferredValue(busca), buscando = !!alvo.trim(), { fichas, temas } = buscarNoCompendio(alvo);
  return <>
    <header className="ds-topo-guia"><h1>Compêndio</h1><p>De onde vem cada tradição e no que ela acredita.</p></header>
    <label className="ds-campo"><span>Buscar</span><input type="search" value={busca} onChange={evento => aoBuscar(evento.target.value)} placeholder="Candomblé, runas, lua" /></label>
    {temas.length > 0 && <section className="ds-moldura" aria-labelledby="compendio-temas"><h2 id="compendio-temas" className="ds-titulo-ornado">Temas</h2>
      <ul className="liceu-lista liceu-fios">{temas.map(tema => <li key={tema.id}><Link className="altar-pratica" to={para(`tema-${tema.id}`)}><strong>{tema.nome}</strong></Link></li>)}</ul></section>}
    {fichas.length > 0 && <section className="ds-moldura" aria-labelledby="compendio-tradicoes"><h2 id="compendio-tradicoes" className="ds-titulo-ornado">Tradições</h2>
      {buscando ? <Lista fichas={fichas} comGrupo /> : GRUPOS_DE_CAMINHO.map(grupo => { const daqui = fichas.filter(item => item.grupo === grupo.id); return <details key={grupo.id} className="altar-grupo"><summary>{grupo.nome} <small>{daqui.length}</small></summary><Lista fichas={daqui} /></details>; })}</section>}
    {!fichas.length && !temas.length && <p className="liceu-nota altar-quieto" role="status">Não achei. Tente outra palavra.</p>}
    <p className="liceu-nota altar-quieto">Religião não é tipo de magia: aqui ela aparece como religião. Nada disto substitui tratamento de saúde.</p>
  </>;
}
const Lista = ({ fichas, comGrupo }: { fichas: readonly Ficha[]; comGrupo?: boolean }) => <ul className="liceu-lista liceu-fios">{fichas.map(ficha => <li key={ficha.id}><Link className="altar-pratica" to={para(ficha.id)}><strong>{ficha.nome}</strong>{comGrupo && <small>{nomeDoGrupo(ficha.grupo)}</small>}</Link></li>)}</ul>;

function FichaAberta({ ficha }: { ficha: Ficha }) {
  const escolhido = caminhosDe(useAppStore(state => state.altarItens)).some(caminho => caminho.id === idDoCaminho(ficha.id));
  return <article className="compendio-ficha">
    <header className="ds-topo-guia"><h1>{ficha.nome}</h1><p>{nomeDoGrupo(ficha.grupo)}</p></header>
    <div className="ds-moldura">
      <p>{ponto(ficha.texto)}</p>
      <dl>
        {ficha.praticas && <div><dt>Práticas e objetos</dt><dd>{ponto(ficha.praticas)}</dd></div>}
        <div><dt>{NIVEIS[ficha.nivel].nome}</dt><dd>{NIVEIS[ficha.nivel].oQue}</dd></div>
        <Fontes fontes={ficha.fontes} />
      </dl>
      {ficha.emRevisao && <p className="altar-nota altar-aviso">Ficha em revisão: {ficha.nivel === 'R' ? 'falta o olhar de quem vive esta tradição.' : 'falta uma fonte melhor.'}</p>}
    </div>
    <Ligacoes ligacoes={ficha.ligacoes} />
    <div className="liceu-acoes liceu-acoes-centro"><button type="button" className="ds-botao" data-tipo="secundario" aria-pressed={escolhido} onClick={() => fazer(() => useAppStore.getState().alternarCaminho(ficha.id))}>{escolhido ? <Check size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}{escolhido ? 'Está nos seus caminhos' : 'Pôr nos meus caminhos'}</button></div>
  </article>;
}

function TemaAberto({ tema }: { tema: Tema }) {
  return <article className="compendio-ficha">
    <header className="ds-topo-guia"><h1>{tema.nome}</h1><p>{tema.abertura}</p></header>
    {tema.aviso && <p className="altar-nota altar-aviso">{tema.aviso}</p>}
    <div className="ds-moldura"><ul className="liceu-lista liceu-fios compendio-itens">{tema.itens.map(item => <li key={item.nome}>
      <h2>{item.nome}</h2><DesenhoSagrado nome={item.nome} /><p>{ponto(item.texto)}</p>
      <dl><Fontes fontes={item.fontes} /></dl>{item.duvida && <p className="altar-nota">Em revisão: falta uma fonte melhor.</p>}
    </li>)}</ul></div>
    <Ligacoes ligacoes={tema.ligacoes ?? []} />
  </article>;
}

const ponto = (texto: string) => /[.!?]$/.test(texto) ? texto : `${texto}.`;
const Fontes = ({ fontes }: { fontes: readonly Fonte[] }) => fontes.length > 0 && <div><dt>Fontes</dt><dd className="compendio-fontes">{fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer noopener">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /><span className="sr-only"> (abre em outra aba)</span></a>)}</dd></div>;
const Ligacoes = ({ ligacoes }: { ligacoes: readonly Ligacao[] }) => ligacoes.length > 0 && <nav className="compendio-ligacoes" aria-label="No app">{ligacoes.map(item => <Link key={item.rotulo} className="ds-elo" to={item.para}>{item.rotulo}</Link>)}</nav>;

export default Compendio;
