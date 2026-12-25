/** O que é dos caminhos da pessoa, antes do resto (ADR-031, seção 1), e o filtro de quem segue mais de um. */
import { MODELOS, type Modelo } from '@/lib/altar/modelos';
import { modelosDosCaminhos, praticasDosCaminhos } from '@/lib/altar/meus-caminhos';
import { praticaPorId, type Pratica } from '@/lib/altar/praticas';
import type { Caminho } from '@/lib/altar/tipos';

export function FiltroDosCaminhos({ caminhos, visto, aoVer }: { caminhos: readonly Caminho[]; visto?: string; aoVer: (id?: string) => void }) {
  if (caminhos.length < 2) return null;
  return <div className="ds-fichas ds-fichas--linha altar-filtro" role="group" aria-label="Ver o Altar por caminho">
    <button type="button" aria-pressed={!visto} onClick={() => aoVer(undefined)}>Todos</button>
    {caminhos.map(caminho => <button key={caminho.id} type="button" aria-pressed={visto === caminho.id} onClick={() => aoVer(caminho.id)}>{caminho.nome}</button>)}
  </div>;
}

const PRATICAS = 5, RITUAIS = 2;
export function DosCaminhos({ caminhos, aoPraticar, aoUsar }: { caminhos: readonly Caminho[]; aoPraticar: (pratica: Pratica) => void; aoUsar: (modelo: Modelo) => void }) {
  const praticas = praticasDosCaminhos(caminhos).slice(0, PRATICAS).flatMap(id => praticaPorId(id) ?? []), modelos = modelosDosCaminhos(caminhos).slice(0, RITUAIS).flatMap(id => MODELOS.find(modelo => modelo.id === id) ?? []);
  if (!praticas.length) return null;
  return <section className="ds-moldura" aria-labelledby="altar-dos-caminhos">
    <h2 id="altar-dos-caminhos" className="ds-titulo-ornado">{caminhos.length > 1 ? 'Dos seus caminhos' : 'Do seu caminho'}</h2>
    <p className="liceu-nota altar-quieto">{caminhos.map(caminho => caminho.nome).join(' · ')}</p>
    <ul className="liceu-lista liceu-fios">
      {praticas.map(pratica => <li key={pratica.id}><button type="button" className="altar-pratica" onClick={() => aoPraticar(pratica)}><strong>{pratica.nome}</strong><small>{pratica.descricao}</small></button></li>)}
      {modelos.map(modelo => <li key={modelo.id} className="altar-linha"><div><strong>{modelo.nome}</strong><small>Ritual · {modelo.resumo}</small></div><button type="button" className="ds-botao" data-tipo="secundario" aria-label={`Usar o modelo ${modelo.nome}`} onClick={() => aoUsar(modelo)}>Usar</button></li>)}
    </ul>
    <p className="liceu-nota">Um ponto de partida. Todas as práticas continuam mais abaixo.</p>
  </section>;
}
