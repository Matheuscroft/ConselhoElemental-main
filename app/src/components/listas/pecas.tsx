import { useState, type ReactNode } from 'react';
import { Plus } from 'lucide-react';
import { tentar } from '@/components/liceu/comum';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { corredorSugerido } from '@/lib/listas/corredores';
import { lerItem } from '@/lib/listas/regras';
import { retratoDoItem } from '@/lib/listas/retratos';
import { CORREDORES, LIMITES, type ItemDeLista } from '@/lib/listas/tipos';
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
export function Acrescentar({ listaId, exemplo, comRetrato, aoEntrar }: { listaId: string; exemplo: string; comRetrato?: boolean; /** Os ids do que acabou de entrar. */ aoEntrar?: (ids: string[]) => void }) {
  const [texto, setTexto] = useState(''), [aviso, setAviso] = useState('');
  const lido = comRetrato ? lerItem(texto) : null, figura = lido && lido.nome.length > 1 ? retratoDoItem({ nome: lido.nome, corredor: corredorSugerido(lido.nome) }) : 'embrulho';
  const acrescentar = (digitado: string) => {
    let repetidos: string[] = [], novos: ItemDeLista[] = [];
    const falha = tentar(() => { ({ novos, repetidos } = useAppStore.getState().addItensNaLista(listaId, digitado)); });
    const onde = novos.length === 1 && novos[0].corredor ? CORREDORES.find(corredor => corredor.id === novos[0].corredor)?.nome : '';
    const entrou = novos.length > 1 ? `${novos.length} itens entraram na lista.` : onde ? `${novos[0].nome} entrou em ${onde}.` : '', ja = repetidos.length === 1 ? `Já estava na lista: ${repetidos[0]}.` : repetidos.length ? `${repetidos.length} itens já estavam na lista.` : '';
    setAviso(falha || [entrou, ja].filter(Boolean).join(' '));
    if (novos.length) aoEntrar?.(novos.map(item => item.id));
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

/** A linha de marcar: o toque vale na linha inteira e a marca fica sempre na ponta. No meio, o que mais a linha tiver. */
export function LinhaDeMarcar({ nome, detalhe, figura, marcado, travado, nova, aoMarcar, children }: { nome: string; detalhe?: ReactNode; figura?: ReactNode; marcado: boolean; travado?: boolean; /** Acabou de entrar: a linha acende por um instante. */ nova?: boolean; aoMarcar: () => void; children?: ReactNode }) {
  return <li className="listas-linha" data-marcado={marcado || undefined} data-nova={nova || undefined}>
    <button type="button" role="checkbox" aria-checked={marcado} disabled={travado} className="listas-marcar" onClick={aoMarcar}>
      <span className="listas-texto">{figura}<span className="listas-nome"><strong><span>{nome}</span></strong>{detalhe && <small>{detalhe}</small>}</span></span>
      <span className="listas-caixa" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M6 12.5l4 4 8-9" pathLength={1} /></svg></span>
    </button>
    {children && <span className="listas-acao">{children}</span>}
  </li>;
}
