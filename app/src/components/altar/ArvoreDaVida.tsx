/** A Árvore da Vida que se toca: dez esferas, 22 caminhos. A escolhida acende, com os caminhos dela. O desenho é o índice das cenas. */
import type { CSSProperties, ReactNode } from 'react';
import { GlifoAstro } from '@/components/astrologia/Glifos';
import { ARVORE, CAMINHOS_DA_ARVORE, DAATH, caminhosDaSefira, type SefiraId } from '@/lib/altar/guias/cabala';
import type { Cena } from '@/lib/altar/guias/tipos';

const L = 200, A = 300;
/** As três que não têm um dos sete planetas: a coroa, a roda do zodíaco e a Terra. */
const SINAIS: Partial<Record<SefiraId, ReactNode>> = {
  kether: <path d="M4 18h16M4 18L3 8l5 4 4-7 4 7 5-4-1 10" />,
  chokmah: <><circle cx={12} cy={12} r={9} /><circle cx={12} cy={12} r={3.5} />{Array.from({ length: 12 }, (_, i) => <path key={i} d="M12 3V5.6" transform={`rotate(${i * 30} 12 12)`} />)}</>,
  malkuth: <><circle cx={12} cy={12} r={9} /><path d="M12 3V21M3 12H21" /></>,
};
const Sinal = ({ id }: { id: SefiraId }) => {
  const { astro } = ARVORE[id];
  return astro ? <GlifoAstro astro={astro} size={22} /> : <svg width={22} height={22} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{SINAIS[id]}</svg>;
};
export const corDaSefira = (id: string) => ({ '--sefira': ARVORE[id as SefiraId].cor }) as CSSProperties;

export function ArvoreDaVida({ cenas, atual, aoEscolher }: { cenas: readonly Cena[]; atual: number; aoEscolher: (indice: number) => void }) {
  const escolhida = cenas[atual].id;
  return <nav className="arvore" aria-label="Escolher a sefirá" style={corDaSefira(escolhida)}>
    <svg viewBox={`0 0 ${L} ${A}`} aria-hidden="true">
      {CAMINHOS_DA_ARVORE.map(({ carta, de, ate }) => { const a = ARVORE[de], b = ARVORE[ate]; return <line key={carta} x1={a.x} y1={a.y} x2={b.x} y2={b.y} data-aceso={de === escolhida || ate === escolhida || undefined} />; })}
    </svg>
    {cenas.map((cena, i) => { const { x, y } = ARVORE[cena.id as SefiraId]; return <button key={cena.id} type="button" aria-current={i === atual || undefined} style={{ ...corDaSefira(cena.id), insetInlineStart: `${x / L * 100}%`, insetBlockStart: `${y / A * 100}%` }} onClick={() => aoEscolher(i)}>
      <i aria-hidden="true"><Sinal id={cena.id as SefiraId} /></i><span>{cena.nome}</span>
    </button>; })}
    <a className="arvore-daath" href="#daath" aria-label="Daath, fora da conta das dez: ver o canto dela" style={{ insetInlineStart: `${DAATH.x / L * 100}%`, insetBlockStart: `${DAATH.y / A * 100}%` }} onClick={evento => { evento.preventDefault(); document.getElementById('daath')?.scrollIntoView({ block: 'start' }); }}><i aria-hidden="true" /><span>Daath</span></a>
  </nav>;
}

/** Os caminhos que saem da sefirá: a carta, a letra e para onde leva. Tocar vai até lá. */
export function CaminhosDaqui({ id, cenas, aoEscolher }: { id: string; cenas: readonly Cena[]; aoEscolher: (indice: number) => void }) {
  const caminhos = caminhosDaSefira(id);
  return <details className="altar-grupo arvore-caminhos"><summary>Caminhos daqui <small>{caminhos.length}</small></summary>
    <ul className="liceu-lista liceu-fios">{caminhos.map(item => { const indice = cenas.findIndex(cena => cena.id === item.outra); return <li key={item.carta}><button type="button" className="altar-pratica" onClick={() => aoEscolher(indice)}>
      <b lang="he" aria-hidden="true">{item.letra}</b><span><strong>{item.nome}</strong><small>{item.uso}</small><small>Letra {item.nomeDaLetra}. Leva a {cenas[indice].nome}</small></span>
    </button></li>; })}</ul>
  </details>;
}
