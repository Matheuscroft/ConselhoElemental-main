import { Check, Plus, X } from 'lucide-react';
import { createElement, useState, type ReactNode } from 'react';
import type { Grupo, Pessoa } from '@/lib/lacos/tipos';
import { iconeDo } from './comum';

/** Todas as pessoas são o mesmo ponto de luz: nada nele diz quem importa mais. */
export function Ponto({ pessoa }: { pessoa: Pessoa }) {
  return <span className="lacos-ponto" aria-hidden="true">{pessoa.apelido.charAt(0).toUpperCase()}</span>;
}

/** Lista vazia: um convite no centro, com o medalhão de latão, a frase e a ação. */
export function Convite({ icone, texto, acao, aoAgir }: { icone: ReactNode; texto: string; acao: string; aoAgir: () => void }) {
  return <div className="ds-convite">
    <span className="ds-convite-medalhao" aria-hidden="true">{icone}</span>
    <p>{texto}</p>
    <button type="button" className="ds-botao" data-tipo="primario" onClick={aoAgir}>{acao}</button>
  </div>;
}

export function Simbolo({ grupo }: { grupo: Grupo }) {
  return <span className="lacos-simbolo" aria-hidden="true" style={{ color: grupo.cor, borderColor: `${grupo.cor}66` }}>
    {createElement(iconeDo(grupo.simbolo), { size: 20 })}
  </span>;
}

interface OpcaoDeEscolha { id: string; nome: string; icone?: ReactNode }

/** Fichas sobre botões de rádio ou caixas nativos; a marca evita que a cor seja a única pista. */
export function Escolha({ legenda, opcoes, marcadas, aoAlternar, varias, semLegenda }: {
  legenda: string; opcoes: OpcaoDeEscolha[]; marcadas: string[]; aoAlternar: (id: string) => void; varias?: boolean; semLegenda?: boolean;
}) {
  return <fieldset className="lacos-escolha">
    <legend className={semLegenda ? 'sr-only' : undefined}>{legenda}</legend>
    <div className="ds-fichas ds-fichas--linha">{opcoes.map(opcao => {
      const marcada = marcadas.includes(opcao.id);
      return <label key={opcao.id} data-marcada={marcada || undefined}>
        <input type={varias ? 'checkbox' : 'radio'} checked={marcada} onChange={() => aoAlternar(opcao.id)} />
        {marcada ? <Check size={16} aria-hidden="true" /> : opcao.icone}{opcao.nome}
      </label>;
    })}</div>
  </fieldset>;
}

/** Linhas curtas anotadas e tiradas no lugar ("Para lembrar"). */
export function ParaLembrar({ itens, exemplo, aoMudar }: { itens: string[]; exemplo: string; aoMudar: (itens: string[]) => void }) {
  const [texto, setTexto] = useState('');
  return <>
    {itens.length === 0 && <p className="lacos-nota">Nada anotado ainda.</p>}
    <ul className="lacos-lista">{itens.map((item, i) => <li key={`${item}-${i}`} className="lacos-linha">
      <span>{item}</span>
      <button type="button" className="lacos-icone" aria-label={`Tirar: ${item}`} onClick={() => aoMudar(itens.filter((_, j) => j !== i))}><X size={18} aria-hidden="true" /></button>
    </li>)}</ul>
    <form className="lacos-somar" onSubmit={evento => {
      evento.preventDefault();
      if (!texto.trim()) return;
      aoMudar([...itens, texto.trim()]);
      setTexto('');
    }}>
      <input className="ds-campo-controle" aria-label="Algo para lembrar" placeholder={exemplo} value={texto} maxLength={120} onChange={e => setTexto(e.target.value)} />
      <button type="submit" className="ds-botao" data-tipo="secundario" aria-label="Anotar"><Plus size={20} aria-hidden="true" /></button>
    </form>
  </>;
}
