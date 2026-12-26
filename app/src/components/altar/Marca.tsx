/** O símbolo que marca um ritual ou um objeto, como um selo no cartão. Só visual. */
import { sigilosDe } from '@/lib/altar/camada';
import { GRUPOS_DE_SELOS } from '@/lib/altar/selos';
import { SIMBOLOS, desenhoDaMarca, marcaDoSelo, marcaDoSigilo, marcaDoSimbolo } from '@/lib/altar/simbolos';
import { useAppStore } from '@/stores/appStore';
import { DesenhoDoSigilo } from './DesenhoDoSigilo';

export function Marca({ marca }: { marca?: string }) {
  const desenho = desenhoDaMarca(marca, useAppStore(state => state.altarItens));
  return desenho ? <span className="altar-marca">{desenho.imagem ? <img src={desenho.imagem} alt={desenho.nome} decoding="async" /> : desenho.tracos && <DesenhoDoSigilo tracos={desenho.tracos} nome={desenho.nome} />}</span> : null;
}

export function EscolhaDaMarca({ valor, aoMudar }: { valor?: string; aoMudar: (marca?: string) => void }) {
  const sigilos = sigilosDe(useAppStore(state => state.altarItens));
  const opcoes = [...sigilos.map(item => ({ id: marcaDoSigilo(item.id), nome: item.nome, tracos: item.tracos })), ...SIMBOLOS.map(item => ({ ...item, id: marcaDoSimbolo(item.id) }))];
  const trocar = (id: string) => aoMudar(valor === id ? undefined : id);
  return <fieldset className="ds-campo altar-marcas"><legend>Símbolo (opcional)</legend>
    <div role="group" aria-label="Símbolo">{opcoes.map(item => <button key={item.id} type="button" title={item.nome} aria-label={item.nome} aria-pressed={valor === item.id} onClick={() => trocar(item.id)}><DesenhoDoSigilo tracos={item.tracos} /></button>)}</div>
    {/* Abre sozinho só quando o ritual já traz um selo. */}
    <details className="altar-grupo escolha-selos" open={valor?.startsWith(marcaDoSelo('')) || undefined}><summary>Selos de anjos e planetas</summary>
      <p className="liceu-nota">Copiados de livros antigos. Aqui eles são símbolo: o app não ensina evocação.</p>
      {GRUPOS_DE_SELOS.map(grupo => <section key={grupo.id} role="group" aria-label={grupo.nome}><h4>{grupo.nome}</h4>
        <div>{grupo.selos.map(selo => { const id = marcaDoSelo(selo.id); return <button key={id} type="button" aria-pressed={valor === id} onClick={() => trocar(id)}><img src={selo.imagem} alt="" loading="lazy" decoding="async" /><span>{selo.nome}</span></button>; })}</div></section>)}
    </details>
    <small>Aparece como um selo no cartão. Para usar um desenho seu, faça um sigilo.</small>
  </fieldset>;
}
