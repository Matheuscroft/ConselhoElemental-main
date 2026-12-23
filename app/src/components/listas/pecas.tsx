import { useState, type ReactNode } from 'react';
import { Check, Plus } from 'lucide-react';
import { tentar } from '@/components/liceu/comum';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { corredorSugerido } from '@/lib/listas/corredores';
import { lerItem } from '@/lib/listas/regras';
import { retratoDoItem } from '@/lib/listas/retratos';
import { LIMITES } from '@/lib/listas/tipos';
import { useAppStore } from '@/stores/appStore';
import { Retrato } from './Retrato';
import '@/pages/liceu.css';
import '@/pages/listas.css';
import './banca.css';

/** A folha das Listas: sobe de baixo, no estilo do guia. */
export function Folha({ titulo, descricao, aoFechar, children }: { titulo: string; descricao: string; aoFechar: () => void; children: ReactNode }) {
  return <Sheet open onOpenChange={aberta => { if (!aberta) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu listas ds-folha listas-folha">
      <SheetHeader><SheetTitle>{titulo}</SheetTitle><SheetDescription>{descricao}</SheetDescription></SheetHeader>
      <div className="listas-folha-corpo">{children}</div>
    </SheetContent>
  </Sheet>;
}

/** Escrever e confirmar. Colar várias linhas põe um item por linha, sem passar pelo campo. Numa lista de compras, a figura do item aparece enquanto se escreve. */
export function Acrescentar({ listaId, exemplo, comRetrato }: { listaId: string; exemplo: string; comRetrato?: boolean }) {
  const [texto, setTexto] = useState(''), [aviso, setAviso] = useState('');
  const lido = comRetrato ? lerItem(texto) : null, figura = lido && lido.nome.length > 1 ? retratoDoItem({ nome: lido.nome, corredor: corredorSugerido(lido.nome) }) : 'embrulho';
  const acrescentar = (digitado: string) => {
    let repetidos: string[] = [];
    const falha = tentar(() => { repetidos = useAppStore.getState().addItensNaLista(listaId, digitado).repetidos; });
    setAviso(falha || (repetidos.length === 1 ? `Já estava na lista: ${repetidos[0]}.` : repetidos.length ? `${repetidos.length} itens já estavam na lista.` : ''));
    if (!falha) setTexto('');
  };
  return <form className="listas-acrescentar" data-retrato={comRetrato ? '' : undefined} onSubmit={evento => { evento.preventDefault(); acrescentar(texto); }}>
    <label className="ds-campo"><span className="sr-only">Acrescentar</span>
      {comRetrato && <span key={figura} className="li-escrevendo" aria-hidden="true"><Retrato qual={figura} apagado={!lido} /></span>}
      <input value={texto} maxLength={LIMITES.nome + 20} placeholder={exemplo} autoComplete="off" enterKeyHint="done" onChange={evento => { setTexto(evento.target.value); setAviso(''); }}
        onPaste={evento => {
          const colado = evento.clipboardData.getData('text');
          if (!/\S[\r\n]+\s*\S/.test(colado)) return;
          evento.preventDefault();
          acrescentar(colado);
        }} /></label>
    <button type="submit" className="ds-botao" data-tipo="secundario" aria-label="Acrescentar à lista"><Plus size={18} aria-hidden="true" /></button>
    <p className="liceu-nota" role="status">{aviso}</p>
  </form>;
}

/** A linha de marcar: o toque vale na linha inteira. À direita, o que mais a linha tiver. */
export function LinhaDeMarcar({ nome, detalhe, quanto, figura, marcado, travado, aoMarcar, children }: { nome: string; detalhe?: ReactNode; /** "2 kg", à direita do nome. */ quanto?: string; figura?: ReactNode; marcado: boolean; travado?: boolean; aoMarcar: () => void; children?: ReactNode }) {
  return <li className="listas-linha" data-marcado={marcado || undefined}>
    <button type="button" role="checkbox" aria-checked={marcado} disabled={travado} className="listas-marcar" onClick={aoMarcar}>
      {figura}
      <span className="listas-nome"><strong>{nome}</strong>{detalhe && <small>{detalhe}</small>}</span>
      {quanto && <span className="li-quanto">{quanto}</span>}
      <span className="listas-caixa" aria-hidden="true">{marcado && <Check size={16} />}</span>
    </button>
    {children}
  </li>;
}
