/** Uma tradição por dentro: a vida real primeiro, depois as ideias, as vertentes por época e quem bebeu dela. */
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { GUIAS, SEQUENCIAS, cenaDoDia, cenaPorId } from '@/lib/altar/guias';
import type { Situacao } from '@/lib/altar/guias/tipos';
import { MESMO_LUGAR } from '@/components/layout/discovery-scroll';
import { MODELOS } from '@/lib/altar/modelos';
import { fichaPorId } from '@/lib/altar/compendio';
import { VERTENTES } from '@/lib/altar/vertentes';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { FICHA_DAS_FASES } from '@/lib/altar/guias/fases';
import { Cenas } from './Cenas';
import { ComparacaoComOApp } from './CincoFases';
import { SinalDaCena } from './DesenhoDaCena';

const para = (ficha: string, cena?: string) => `/altar?compendio=${ficha}${cena ? `&item=${cena}` : ''}`;
const A_VISTA = 5;
const maiuscula = (texto: string) => texto[0].toUpperCase() + texto.slice(1);

export function GuiaDaTradicao({ id }: { id: string }) {
  const guia = GUIAS[id], vertentes = VERTENTES[id] ?? [], hoje = dailyDateKey(new Date()), comCenas = [id, ...vertentes.map(vertente => vertente.id)].filter(ficha => SEQUENCIAS[ficha]), roteiro = guia.roteiro, passos = MODELOS.find(modelo => modelo.id === roteiro?.modelo)?.passos ?? [];
  // As telas detalhadas das vertentes ficam no alto, em cartões (Matheus, 24/12/2026: estava difícil achar).
  const portas = Object.keys(SEQUENCIAS).filter(ficha => SEQUENCIAS[ficha].convite && vertentes.some(vertente => vertente.id === ficha));
  // Na própria página, o elo só anda até a cena (`Cenas`).
  const elo = (ficha: string, cena: string) => ({ to: para(ficha, cena), ...(ficha === id && { state: { ...MESMO_LUGAR, cena }, replace: true }) });
  const situacao = ({ frase, ficha, cena }: Situacao) => { const alvo = cenaPorId(ficha, cena)!; return <li key={frase}><Link className="altar-pratica" {...elo(ficha, cena)}><strong>{frase}</strong><small>{alvo.nome}: {alvo.tema.toLowerCase()}</small></Link></li>; };
  return <>
    <p className="guia-abertura">{guia.abertura}</p>
    {SEQUENCIAS[id] && <Cenas ficha={id} sequencia={SEQUENCIAS[id]} />}
    {portas.length > 0 && <nav className="guia-portas" aria-label="Comece por aqui">{portas.map(ficha => { const { nome, tipo, convite, cenas } = SEQUENCIAS[ficha]; return <Link key={ficha} className="ds-moldura" to={para(ficha)}>
      {(tipo === 'leis' || tipo === 'esferas') && <span className="guia-porta-sinais" aria-hidden="true">{cenas.map(cena => <SinalDaCena key={cena.id} tipo={tipo} id={cena.id} />)}</span>}
      <strong>{nome}</strong><span>{convite}</span><em>Abrir uma por uma<ArrowRight size={16} aria-hidden="true" /></em>
    </Link>; })}</nav>}
    <section className="ds-moldura" aria-labelledby="guia-vida">
      <h2 id="guia-vida" className="ds-titulo-ornado">Na sua vida</h2>
      <h3>Para olhar hoje</h3>
      <ul className="liceu-lista liceu-fios">{comCenas.map(ficha => { const cena = cenaDoDia(ficha, hoje); return <li key={ficha}><Link className="altar-pratica" {...elo(ficha, cena.id)}><strong>{cena.nome}</strong><small>{SEQUENCIAS[ficha].nome}. {cena.observe}</small></Link></li>; })}</ul>
      <h3>O que você está vivendo?</h3>
      <ul className="liceu-lista liceu-fios">{guia.situacoes.slice(0, A_VISTA).map(situacao)}</ul>
      <details className="altar-grupo"><summary>Outras situações <small>{guia.situacoes.length - A_VISTA}</small></summary><ul className="liceu-lista liceu-fios">{guia.situacoes.slice(A_VISTA).map(situacao)}</ul></details>
    </section>
    {id === FICHA_DAS_FASES && <ComparacaoComOApp cenas={SEQUENCIAS[id].cenas} />}
    {roteiro && <section className="ds-moldura" aria-labelledby="guia-roteiro">
      <h2 id="guia-roteiro" className="ds-titulo-ornado">{roteiro.nome}</h2>
      <p>{roteiro.texto}</p>
      <ol className="guia-tempo guia-passos">{passos.map(passo => { const [nome, pergunta] = passo.texto.split(': '); return <li key={nome}><strong>{nome}</strong><span>{maiuscula(pergunta)}</span></li>; })}</ol>
      <div className="liceu-acoes liceu-acoes-centro"><Link className="ds-botao" data-tipo="secundario" to={`/altar?aba=rituais&modelo=${roteiro.modelo}`}>Fazer como ritual</Link></div>
    </section>}
    <section className="ds-moldura" aria-labelledby="guia-ideias">
      <h2 id="guia-ideias" className="ds-titulo-ornado">As ideias</h2>
      <dl>{guia.ideias.map(ideia => <div key={ideia.nome}><dt>{ideia.nome}</dt><dd>{ideia.texto}</dd></div>)}</dl>
      {id === 'hermetismo' && <nav className="compendio-ligacoes" aria-label="As palavras do Corpus"><Link className="ds-elo" to="/altar?compendio=corpus-hermeticum&palavra=nous">Nous, gnose e outras palavras gregas</Link></nav>}
    </section>
    {vertentes.length > 0 && <section className="ds-moldura" aria-labelledby="guia-vertentes">
      <h2 id="guia-vertentes" className="ds-titulo-ornado">Vertentes</h2>
      <ol className="guia-tempo">{vertentes.map(vertente => <li key={vertente.id}><Link className="altar-pratica" to={para(vertente.id)}><small>{vertente.epoca}</small><strong>{fichaPorId(vertente.id)!.nome}</strong>{SEQUENCIAS[vertente.id] && <small>{SEQUENCIAS[vertente.id].nome}</small>}</Link></li>)}</ol>
    </section>}
    {guia.origem && <section className="ds-moldura" aria-labelledby="guia-origem">
      <h2 id="guia-origem" className="ds-titulo-ornado">{guia.origem.titulo}</h2>
      <p>{guia.origem.texto}</p>
      <ol className="guia-tempo">{guia.origem.itens.map(item => <li key={item.id}>{item.id === id ? <span className="altar-pratica" aria-current="page"><small>{item.epoca}</small><strong>{fichaPorId(item.id)!.nome}</strong><small>Você está aqui</small></span> : <Link className="altar-pratica" to={para(item.id)}><small>{item.epoca}</small><strong>{fichaPorId(item.id)!.nome}</strong></Link>}</li>)}</ol>
    </section>}
    <section className="ds-moldura" aria-labelledby="guia-legado">
      <h2 id="guia-legado" className="ds-titulo-ornado">{guia.legadoTitulo ?? 'Quem bebeu dele'}</h2>
      <ul className="liceu-lista liceu-fios">{guia.legado.map(item => <li key={item.id}><Link className="altar-pratica" to={para(item.id)}><strong>{fichaPorId(item.id)!.nome}</strong><small>{item.texto}</small></Link></li>)}</ul>
    </section>
  </>;
}
