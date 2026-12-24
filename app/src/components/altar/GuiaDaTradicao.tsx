/** Uma tradição por dentro: a vida real primeiro, depois as ideias, as vertentes por época e quem bebeu dela. */
import { Link } from 'react-router-dom';
import { GUIAS, SEQUENCIAS, cenaDoDia, cenaPorId } from '@/lib/altar/guias/hermetismo';
import type { Situacao } from '@/lib/altar/guias/tipos';
import { fichaPorId } from '@/lib/altar/compendio';
import { VERTENTES } from '@/lib/altar/vertentes';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';

const para = (ficha: string, cena?: string) => `/altar?compendio=${ficha}${cena ? `&item=${cena}` : ''}`;
const A_VISTA = 5;

export function GuiaDaTradicao({ id }: { id: string }) {
  const guia = GUIAS[id], vertentes = VERTENTES[id] ?? [], hoje = dailyDateKey(new Date()), comCenas = vertentes.filter(vertente => SEQUENCIAS[vertente.id]);
  const situacao = ({ frase, ficha, cena }: Situacao) => { const alvo = cenaPorId(ficha, cena)!; return <li key={frase}><Link className="altar-pratica" to={para(ficha, cena)}><strong>{frase}</strong><small>{alvo.nome}: {alvo.tema.toLowerCase()}</small></Link></li>; };
  return <>
    <p className="guia-abertura">{guia.abertura}</p>
    <section className="ds-moldura" aria-labelledby="guia-vida">
      <h2 id="guia-vida" className="ds-titulo-ornado">Na sua vida</h2>
      <h3>Para olhar hoje</h3>
      <ul className="liceu-lista liceu-fios">{comCenas.map(({ id: ficha }) => { const cena = cenaDoDia(ficha, hoje); return <li key={ficha}><Link className="altar-pratica" to={para(ficha, cena.id)}><strong>{cena.nome}</strong><small>{SEQUENCIAS[ficha].nome}. {cena.observe}</small></Link></li>; })}</ul>
      <h3>O que você está vivendo?</h3>
      <ul className="liceu-lista liceu-fios">{guia.situacoes.slice(0, A_VISTA).map(situacao)}</ul>
      <details className="altar-grupo"><summary>Outras situações <small>{guia.situacoes.length - A_VISTA}</small></summary><ul className="liceu-lista liceu-fios">{guia.situacoes.slice(A_VISTA).map(situacao)}</ul></details>
    </section>
    <section className="ds-moldura" aria-labelledby="guia-ideias">
      <h2 id="guia-ideias" className="ds-titulo-ornado">As ideias</h2>
      <dl>{guia.ideias.map(ideia => <div key={ideia.nome}><dt>{ideia.nome}</dt><dd>{ideia.texto}</dd></div>)}</dl>
    </section>
    <section className="ds-moldura" aria-labelledby="guia-vertentes">
      <h2 id="guia-vertentes" className="ds-titulo-ornado">Vertentes</h2>
      <ol className="guia-tempo">{vertentes.map(vertente => <li key={vertente.id}><Link className="altar-pratica" to={para(vertente.id)}><small>{vertente.epoca}</small><strong>{fichaPorId(vertente.id)!.nome}</strong>{SEQUENCIAS[vertente.id] && <small>{SEQUENCIAS[vertente.id].nome}</small>}</Link></li>)}</ol>
    </section>
    <section className="ds-moldura" aria-labelledby="guia-legado">
      <h2 id="guia-legado" className="ds-titulo-ornado">Quem bebeu dele</h2>
      <ul className="liceu-lista liceu-fios">{guia.legado.map(item => <li key={item.id}><Link className="altar-pratica" to={para(item.id)}><strong>{fichaPorId(item.id)!.nome}</strong><small>{item.texto}</small></Link></li>)}</ul>
    </section>
  </>;
}
