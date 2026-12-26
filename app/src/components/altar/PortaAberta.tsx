/** Uma porta por dentro (`/altar?porta=…`): o que é próprio dela, o que não confundir, as páginas com desenho, as fichas e as pontes. */
import { useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link, Navigate } from 'react-router-dom';
import { CAMINHOS } from '@/lib/altar/caminhos';
import { caminhosDaParte, pontesDaPorta, portaPorId } from '@/lib/altar/explorar';
import { caminhosDe, idDoCaminho } from '@/lib/altar/tipos';
import { useAppStore } from '@/stores/appStore';
import { DesenhoDaPorta } from './DesenhoDaPorta';
import { Capas, Pontes } from './PecasDoExplorar';

const NOMES = new Map(CAMINHOS.map(caminho => [caminho.id, caminho.nome]));

export default function PortaAberta({ aberta }: { aberta: string }) {
  const porta = portaPorId(aberta), meus = new Set(caminhosDe(useAppStore(state => state.altarItens)).map(caminho => caminho.id));
  useEffect(() => { window.scrollTo({ top: 0 }); }, [aberta]);
  if (!porta) return <Navigate to="/altar?aba=explorar" replace />;
  return <div className="porta-aberta" data-porta={porta.id}>
    <nav className="ds-trilha" aria-label="Navegação da porta"><Link className="ds-elo" to="/altar?aba=explorar"><ArrowLeft size={16} aria-hidden="true" />Explorar</Link></nav>
    <header className="ds-topo-guia"><span className="porta-medalha"><DesenhoDaPorta id={porta.id} /></span><h1>{porta.nome}</h1></header>
    <div className="ds-moldura"><dl className="porta-dizeres"><div><dt>O que é próprio daqui</dt><dd>{porta.proprio}</dd></div><div><dt>Não confunda</dt><dd>{porta.confunda}</dd></div></dl></div>
    <section className="ds-moldura" aria-labelledby="porta-dentro"><h2 id="porta-dentro" className="ds-titulo-ornado">Por dentro</h2>
      {porta.paginas.length ? <Capas ids={porta.paginas} /> : <p className="liceu-nota altar-quieto">Ainda não há página com desenho aqui: ela pede a leitura de quem vive essas tradições. As fichas já contam a história de cada uma.</p>}</section>
    <section className="ds-moldura" aria-labelledby="porta-tradicoes"><h2 id="porta-tradicoes" className="ds-titulo-ornado">As tradições</h2>
      <p className="liceu-nota altar-quieto">Toque num nome para ler e pôr nos seus caminhos. O que pede iniciação se aprende com quem pode ensinar.</p>
      {porta.partes.map((parte, i) => <div key={parte.nome} className="porta-parte"><h3 id={`porta-parte-${i}`}>{parte.nome}</h3><ul aria-labelledby={`porta-parte-${i}`}>{caminhosDaParte(parte).map(id => <li key={id}><Link to={`/altar?compendio=${id}`} data-meu={meus.has(idDoCaminho(id)) || undefined}>{NOMES.get(id)}{meus.has(idDoCaminho(id)) && <span className="sr-only">, nos seus caminhos</span>}</Link></li>)}</ul></div>)}</section>
    <section className="ds-moldura" aria-labelledby="porta-pontes"><h2 id="porta-pontes" className="ds-titulo-ornado">Pontes daqui</h2>
      <p className="liceu-nota altar-quieto">Assuntos que outras portas também contam.</p><Pontes pontes={pontesDaPorta(porta.id)} rotulo="Pontes desta porta" /></section>
  </div>;
}
