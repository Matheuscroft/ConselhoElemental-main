import { useState, type MouseEvent, type ReactNode } from 'react';
import { Plus } from 'lucide-react';
import { tentar } from '@/components/liceu/comum';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useAcimaDoTeclado } from '@/components/ui/useAcimaDoTeclado';
import { basicoDaLista } from '@/lib/listas/banca';
import { chaveDoNome, corredorSugerido } from '@/lib/listas/corredores';
import { separarItens, sugestoesPara } from '@/lib/listas/escrita';
import { itensComPedidos } from '@/lib/listas/origens';
import { lerItem, lerItens, quantidadeEscrita } from '@/lib/listas/regras';
import { retratoDoItem } from '@/lib/listas/retratos';
import { CORREDORES, ID_DO_MERCADO, LIMITES, type ItemDeLista, type Lista } from '@/lib/listas/tipos';
import { useAppStore } from '@/stores/appStore';
import { useFontesDasListas } from './fontes';
import { Retrato } from './Retrato';
import '@/pages/liceu.css';
import '@/pages/listas.css';
import './banca.css';

/** A folha das Listas: sobe de baixo, no estilo do guia, e fica acima do teclado. */
export function Folha({ titulo, descricao, aoFechar, children }: { titulo: string; descricao: string; aoFechar: () => void; children: ReactNode }) {
  const acima = useAcimaDoTeclado();
  return <Sheet open onOpenChange={aberta => { if (!aberta) aoFechar(); }}>
    <SheetContent side="bottom" style={acima} data-teclado={acima ? '' : undefined} className="elemental-system liceu listas ds-folha listas-folha">
      <SheetHeader><SheetTitle>{titulo}</SheetTitle><SheetDescription>{descricao}</SheetDescription></SheetHeader>
      <div className="listas-folha-corpo">{children}</div>
    </SheetContent>
  </Sheet>;
}

/**
 * Escrever e confirmar. Numa lista de compras a pessoa escreve do jeito dela ("arroz, 2 leites e meia dúzia de ovos"), a figura do item
 * aparece enquanto ela escreve e o app completa a palavra. Colar várias linhas põe um item por linha, sem passar pelo campo.
 */
export function Acrescentar({ lista, exemplo, sempre = [], aoEntrar, children }: { lista: Lista; exemplo: string; /** O que a pessoa costuma comprar: vem antes nas sugestões. */ sempre?: readonly string[]; /** Os ids do que entrou ou mudou de quantidade. */ aoEntrar?: (ids: string[]) => void; /** O que fica embaixo do campo enquanto ninguém escreve. */ children?: ReactNode }) {
  const [texto, setTexto] = useState(''), [aviso, setAviso] = useState(''), compras = lista.tipo === 'compras';
  const partes = compras ? separarItens(texto) : [], ultimo = partes.length ? lerItem(partes[partes.length - 1]) : null;
  const figura = ultimo && ultimo.nome.length > 1 ? retratoDoItem({ nome: ultimo.nome, corredor: corredorSugerido(ultimo.nome) }) : 'embrulho';
  const fontes = useFontesDasListas(), naLista = () => itensComPedidos(useAppStore.getState().listasItens, lista.id, fontes);
  const sugestoes = compras && texto ? sugestoesPara(texto, sempre, naLista().map(item => item.nome), lista.id === ID_DO_MERCADO ? [] : basicoDaLista(lista)) : [];
  const acrescentar = (digitado: string) => {
    let repetidos: string[] = [], novos: ItemDeLista[] = []; const mudaram: ItemDeLista[] = [], linhas = compras ? separarItens(digitado).join('\n') : digitado;
    const falha = tentar(() => {
      ({ novos, repetidos } = useAppStore.getState().addItensNaLista(lista.id, linhas));
      // "2 leite" com leite já na lista: vale a quantidade nova.
      for (const lido of compras ? lerItens(linhas) : []) {
        const chave = chaveDoNome(lido.nome), atual = naLista().find(item => chaveDoNome(item.nome) === chave);
        if (!lido.quantidade || !atual || novos.some(item => item.id === atual.id) || (atual.quantidade === lido.quantidade && atual.unidade === lido.unidade)) continue;
        useAppStore.getState().updateItemDaLista(atual.id, { ...atual, quantidade: lido.quantidade, unidade: lido.unidade });
        mudaram.push({ ...atual, quantidade: lido.quantidade, unidade: lido.unidade });
      }
    });
    const onde = novos.length === 1 && novos[0].corredor ? CORREDORES.find(corredor => corredor.id === novos[0].corredor)?.nome : '';
    const iguais = repetidos.filter(nome => !mudaram.some(item => chaveDoNome(item.nome) === chaveDoNome(nome)));
    setAviso(falha || [
      novos.length > 1 ? `${novos.length} itens entraram na lista.` : onde ? `${novos[0].nome} entrou em ${onde}.` : '',
      ...mudaram.map(item => `${item.nome}: agora ${quantidadeEscrita(item)}.`),
      iguais.length === 1 ? `Já estava na lista: ${iguais[0]}.` : iguais.length ? `${iguais.length} itens já estavam na lista.` : '',
    ].filter(Boolean).join(' '));
    if (novos.length || mudaram.length) aoEntrar?.([...novos, ...mudaram].map(item => item.id));
    if (!falha) setTexto('');
  };
  /** O campo não perde o foco: no celular o teclado continua aberto para o próximo item. */
  const semSairDoCampo = (evento: MouseEvent) => evento.preventDefault();
  return <form className="listas-acrescentar" data-retrato={compras ? '' : undefined} onSubmit={evento => { evento.preventDefault(); acrescentar(texto); }}>
    <label className="ds-campo"><span className="sr-only">Acrescentar</span>
      {compras && <span key={figura} className="li-escrevendo" aria-hidden="true"><Retrato qual={figura} apagado={!ultimo} /></span>}
      <input value={texto} maxLength={compras ? 300 : LIMITES.nome + 20} placeholder={exemplo} autoComplete="off" enterKeyHint="done" onChange={evento => { setTexto(evento.target.value); setAviso(''); }}
        onPaste={evento => {
          const colado = evento.clipboardData.getData('text');
          if (!/\S[\r\n]+\s*\S/.test(colado)) return;
          evento.preventDefault();
          acrescentar(colado);
        }} /></label>
    <button type="submit" className="ds-botao" data-tipo="secundario" aria-label="Acrescentar à lista" onMouseDown={semSairDoCampo}><Plus size={18} aria-hidden="true" /></button>
    <p className="liceu-nota" role="status">{aviso}</p>
    {sugestoes.length > 0 ? <div className="li-sempre" data-sugestoes=""><ul aria-label="Sugestões">{sugestoes.map(({ nome, texto: completo }) => <li key={nome}>
      <button type="button" aria-label={`Pôr ${nome} na lista`} onMouseDown={semSairDoCampo} onClick={() => acrescentar(completo)}><Retrato qual={retratoDoItem({ nome, corredor: corredorSugerido(nome) })} />{nome}</button></li>)}</ul></div> : children}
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
