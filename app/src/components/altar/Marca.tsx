/** O símbolo que marca um ritual ou um objeto, como um selo no cartão. Só visual. */
import { sigilosDe } from '@/lib/altar/camada';
import { SIMBOLOS, desenhoDaMarca, marcaDoSigilo, marcaDoSimbolo } from '@/lib/altar/simbolos';
import { useAppStore } from '@/stores/appStore';
import { DesenhoDoSigilo } from './DesenhoDoSigilo';

export function Marca({ marca }: { marca?: string }) {
  const desenho = desenhoDaMarca(marca, useAppStore(state => state.altarItens));
  return desenho ? <span className="altar-marca"><DesenhoDoSigilo tracos={desenho.tracos} nome={desenho.nome} /></span> : null;
}

export function EscolhaDaMarca({ valor, aoMudar }: { valor?: string; aoMudar: (marca?: string) => void }) {
  const sigilos = sigilosDe(useAppStore(state => state.altarItens));
  const opcoes = [...sigilos.map(item => ({ id: marcaDoSigilo(item.id), nome: item.nome, tracos: item.tracos })), ...SIMBOLOS.map(item => ({ ...item, id: marcaDoSimbolo(item.id) }))];
  return <fieldset className="ds-campo altar-marcas"><legend>Símbolo (opcional)</legend>
    <div role="group" aria-label="Símbolo">{opcoes.map(item => <button key={item.id} type="button" title={item.nome} aria-label={item.nome} aria-pressed={valor === item.id} onClick={() => aoMudar(valor === item.id ? undefined : item.id)}><DesenhoDoSigilo tracos={item.tracos} /></button>)}</div>
    <small>Aparece como um selo no cartão. Para usar um desenho seu, faça um sigilo.</small>
  </fieldset>;
}
