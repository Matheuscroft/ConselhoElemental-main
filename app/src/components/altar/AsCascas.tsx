/**
 * As cascas, ou "árvore da morte", na ficha da Árvore da Vida (Matheus, 26/12/2026): a árvore de cabeça para baixo, em que cada esfera mostra a qualidade que passou
 * da medida. Usa o "Quando sobra" que cada sefirá já tem. Sem nomes de demônio, chamado nem rito: quem quer cuidar disso vai às Sombras.
 */
import { useState, type CSSProperties } from 'react';
import { ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ARVORE, CAMINHOS_DA_ARVORE, TEXTOS_DAS_CASCAS, type SefiraId } from '@/lib/altar/guias/cabala';
import type { Cena } from '@/lib/altar/guias/tipos';

const L = 200, A = 300;

export function AsCascas({ cenas }: { cenas: readonly Cena[] }) {
  const [id, setId] = useState('chesed'), cena = cenas.find(item => item.id === id)!;
  return <section className="ds-moldura cascas" aria-labelledby="cascas-titulo">
    <h2 id="cascas-titulo" className="ds-titulo-ornado">A árvore ao contrário</h2>
    <p>{TEXTOS_DAS_CASCAS.abertura}</p>
    <div className="cascas-arvore" role="group" aria-label="Escolher a casca">
      <svg viewBox={`0 0 ${L} ${A}`} aria-hidden="true">{CAMINHOS_DA_ARVORE.map(({ carta, de, ate }) => { const a = ARVORE[de], b = ARVORE[ate]; return <line key={carta} x1={a.x} y1={A - a.y} x2={b.x} y2={A - b.y} data-aceso={de === id || ate === id || undefined} />; })}</svg>
      {cenas.map(item => { const { x, y } = ARVORE[item.id as SefiraId]; return <button key={item.id} type="button" aria-pressed={item.id === id} style={{ insetInlineStart: `${x / L * 100}%`, insetBlockStart: `${(A - y) / A * 100}%` } as CSSProperties} onClick={() => setId(item.id)}><i aria-hidden="true" /><span>{item.nome}</span></button>; })}
    </div>
    <div role="status" className="elemental-hoje">
      <h3>{cena.nome}</h3><p className="altar-frase">{cena.tema}</p>
      <dl><div><dt>Quando vira casca</dt><dd>{cena.sobra}</dd></div><div><dt>O miolo dela</dt><dd>{cena.diz}</dd></div></dl>
      <nav className="compendio-ligacoes" aria-label="Cuidar disso"><Link className="ds-elo" to="/altar?aba=diario">Cuidar disso nas Sombras</Link></nav>
    </div>
    <dl>{TEXTOS_DAS_CASCAS.linhas.map(([nome, texto]) => <div key={nome}><dt>{nome}</dt><dd>{texto}</dd></div>)}</dl>
    <p className="liceu-nota">{TEXTOS_DAS_CASCAS.deOnde}</p>
    <p className="compendio-fontes"><a className="ds-elo" href={TEXTOS_DAS_CASCAS.fonte.url} target="_blank" rel="noreferrer noopener">{TEXTOS_DAS_CASCAS.fonte.nome}<ExternalLink size={14} aria-hidden="true" /><span className="sr-only"> (abre em outra aba)</span></a></p>
  </section>;
}
