/** De qual caminho é o objeto. Só para quem segue mais de um: o terço se abençoa, a guia se consagra. */
import { verboDe } from '@/lib/altar/meus-caminhos';
import type { Caminho } from '@/lib/altar/tipos';

export function CampoDoCaminho({ caminhos, valor, aoMudar }: { caminhos: readonly Caminho[]; valor?: string; aoMudar: (id?: string) => void }) {
  if (caminhos.length < 2) return null;
  return <fieldset className="ds-campo"><legend>De qual caminho ele é (opcional)</legend>
    <div className="ds-fichas ds-fichas--linha" role="group" aria-label="Caminho do objeto">{caminhos.map(caminho => <button key={caminho.id} type="button" aria-pressed={valor === caminho.id} onClick={() => aoMudar(valor === caminho.id ? undefined : caminho.id)}>{caminho.nome} <small>{verboDe(caminho)}</small></button>)}</div>
  </fieldset>;
}
