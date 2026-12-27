/** As práticas por elemento (ADR-031, seção 64): o quadro das quatro paisagens, dentro de Explorar, e a página de cada uma, em `/altar?elemento=…`. */
import { useEffect, useState } from 'react';
import { ArrowLeft, ExternalLink } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import { ELEMENTOS_DO_ALTAR, COMO_SEPARAMOS, elementoDoAltar, type CartaoDoElemento } from '@/lib/altar/por-elemento';
import { feiticoPorId } from '@/lib/altar/feiticos';
import { LUTAS_POR_ELEMENTO } from '@/lib/altar/lutas';
import { modeloPorId } from '@/lib/altar/modelos';
import { praticaPorId, type Pratica } from '@/lib/altar/praticas';
import { praticaDoSopro } from '@/lib/sopro/praticas';
import { FolhaDaPratica } from './FolhaDaPratica';
import './por-elemento.css';

const EXPLORAR = '/altar?aba=explorar&por=elemento';
const desenho = (cena: string) => `/compendio/${cena}.webp`;

/** As quatro paisagens encostadas, com o éter no meio. */
export const QuadroDosElementos = () => <nav className="elementos-quadro" aria-label="Escolher o elemento">
  {ELEMENTOS_DO_ALTAR.map(item => <Link key={item.id} to={`/altar?elemento=${item.id}`} data-lugar={item.id}>
    <img src={desenho(item.cena)} alt="" width={960} height={720} decoding="async" /><span><strong>{item.nome}</strong><small>{item.verbo}</small></span>
  </Link>)}
</nav>;

export const ComoSeparamos = () => <details className="altar-grupo"><summary>{COMO_SEPARAMOS.titulo}</summary>
  <ol className="elementos-regras">{COMO_SEPARAMOS.regras.map(regra => <li key={regra.nome}><strong>{regra.nome}</strong><p>{regra.texto}</p></li>)}</ol>
  <p className="liceu-nota">{COMO_SEPARAMOS.base}</p>
  <p className="liceu-nota">{COMO_SEPARAMOS.pontos}</p>
  <p className="compendio-fontes">{COMO_SEPARAMOS.fontes.map(fonte => <a key={fonte.url} className="ds-elo" href={fonte.url} target="_blank" rel="noreferrer">{fonte.nome}<ExternalLink size={14} aria-hidden="true" /></a>)}</p>
</details>;

export default function PorElemento({ aberto }: { aberto: string }) {
  const folha = elementoDoAltar(aberto), [pratica, setPratica] = useState<Pratica | null>(null);
  useEffect(() => { window.scrollTo({ top: 0 }); }, [aberto]);
  if (!folha) return <Navigate to={EXPLORAR} replace />;
  const de = { para: `/altar?elemento=${folha.id}`, nome: folha.nome }, lutas = folha.id === 'centro' ? [] : LUTAS_POR_ELEMENTO[folha.id];
  return <div className="elemento-aberto" data-lugar={folha.id}>
    <nav className="ds-trilha" aria-label="Navegação do elemento"><Link className="ds-elo" to={EXPLORAR}><ArrowLeft size={16} aria-hidden="true" />Explorar</Link></nav>
    <header className="elemento-capa"><img src={desenho(folha.cena)} alt="" width={960} height={720} decoding="async" /><div><h1>{folha.nome}</h1><p>{folha.verbo}</p></div></header>
    <p className="elemento-abertura">{folha.abertura}</p>
    <dl className="elemento-regra"><div><dt>O que se usa</dt><dd>{folha.usa}</dd></div><div><dt>O que se faz</dt><dd>{folha.faz}</dd></div></dl>

    <section className="ds-moldura" aria-labelledby="elemento-praticar"><h2 id="elemento-praticar" className="ds-titulo-ornado">Praticar</h2>
      <Cartoes itens={folha.praticas} aoAbrir={id => setPratica(praticaPorId(id) ?? null)} /></section>

    <section className="ds-moldura" aria-labelledby="elemento-guia"><h2 id="elemento-guia" className="ds-titulo-ornado">Com guia, no Sopro</h2>
      <ul className="elemento-fichas">{folha.sopro.map(id => <li key={id}><Link to={`/sopro?pratica=${id}`} state={{ de }}>{praticaDoSopro(id)?.nome}</Link></li>)}</ul></section>

    <section className="ds-moldura" aria-labelledby="elemento-rituais"><h2 id="elemento-rituais" className="ds-titulo-ornado">{folha.feiticos.length ? 'Rituais e feitiços' : 'Rituais'}</h2>
      <ul className="elemento-fichas">{folha.rituais.map(id => <li key={id}><Link to={`/altar?aba=rituais&modelo=${id}`}>{modeloPorId(id)?.nome}</Link></li>)}</ul>
      {folha.feiticos.length > 0 && <><h3 className="elemento-sub">Do livro de feitiços</h3><ul className="elemento-fichas">{folha.feiticos.map(id => <li key={id}><Link to={`/altar?livro=${id}`}>{feiticoPorId(id)?.nome}</Link></li>)}</ul></>}</section>

    <section className="ds-moldura" aria-labelledby="elemento-adivinhar"><h2 id="elemento-adivinhar" className="ds-titulo-ornado">Adivinhar</h2>
      <p className="liceu-nota altar-quieto">História e símbolo. Serve para pensar, e não para decidir por você.</p><Cartoes itens={folha.adivinhar} /></section>

    {lutas.length > 0 && <section className="ds-moldura" aria-labelledby="elemento-lutar"><h2 id="elemento-lutar" className="ds-titulo-ornado">Lutar</h2>
      <p>{lutas.join(', ')}.</p><p className="liceu-nota">É a sugestão do app. No treino, você escolhe o elemento.</p><p className="liceu-acoes liceu-acoes-centro"><Link className="ds-elo" to="/treinos">Abrir os Treinos</Link></p></section>}

    <nav className="compendio-ligacoes" aria-label="Ler mais">{folha.lerMais.map(item => <Link key={item.para} className="ds-elo" to={item.para}>{item.rotulo}</Link>)}</nav>
    <nav className="elemento-outros" aria-label="Outros elementos">{ELEMENTOS_DO_ALTAR.filter(item => item !== folha).map(item => <Link key={item.id} to={`/altar?elemento=${item.id}`}><img src={desenho(item.cena)} alt="" width={960} height={720} loading="lazy" decoding="async" /><span>{item.nome}</span></Link>)}</nav>
    <ComoSeparamos />
    {pratica && <FolhaDaPratica pratica={pratica} aoFechar={() => setPratica(null)} />}
  </div>;
}

/** Cartões com desenho. O que tem registro abre a folha da prática aqui mesmo. */
function Cartoes({ itens, aoAbrir }: { itens: readonly CartaoDoElemento[]; aoAbrir?: (id: string) => void }) {
  return <ul className="capas elemento-cartoes">{itens.map(item => {
    const nome = item.nome ?? praticaPorId(item.pratica)?.nome, dentro = <><img src={desenho(item.cena)} alt="" width={960} height={720} loading="lazy" decoding="async" /><strong>{nome}</strong><small>{item.uma}</small>{item.toca && <small className="elemento-toca">{item.toca}</small>}</>;
    return <li key={nome}>{item.pratica ? <button type="button" onClick={() => aoAbrir?.(item.pratica!)}>{dentro}</button> : <Link to={item.para!}>{dentro}</Link>}</li>;
  })}</ul>;
}
