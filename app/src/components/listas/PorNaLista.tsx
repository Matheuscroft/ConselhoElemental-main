import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ListPlus, ShoppingBasket } from 'lucide-react';
import { tentar } from '@/components/liceu/comum';
import { pedidoDe } from '@/lib/listas/origens';
import { LIMITES, type OrigemDoItem } from '@/lib/listas/tipos';
import { useAppStore } from '@/stores/appStore';
import '@/pages/listas.css';
import { useFontesDasListas } from './fontes';

/** "Pôr na lista" num item de outro módulo. Depois do toque, vira o caminho para o mercado. */
export function PorNaLista({ origem, nome, className = 'ds-elo', tipo }: { origem: OrigemDoItem; nome: string; className?: string; tipo?: string }) {
  const registros = useAppStore(state => state.listasItens), fontes = useFontesDasListas();
  if (pedidoDe(registros, fontes, origem)) return <Link className={className} data-tipo={tipo} to="/listas" aria-label={`${nome} está na lista de mercado. Abrir a lista`}><ShoppingBasket size={16} aria-hidden="true" />Na lista</Link>;
  return <button type="button" className={className} data-tipo={tipo} aria-label={`Pôr na lista: ${nome}`} onClick={() => useAppStore.getState().pedirNaLista(origem)}><ListPlus size={16} aria-hidden="true" />Pôr na lista</button>;
}

/** Na Morada não há estoque: a pessoa escreve a peça do bem ou o produto que acabou. */
export function EscreverNaLista({ bemId, rotulo, exemplo }: { bemId?: string; rotulo: string; exemplo: string }) {
  const [aberto, setAberto] = useState(false), [texto, setTexto] = useState(''), [aviso, setAviso] = useState<{ texto: string; erro?: boolean } | null>(null);
  const enviar = () => {
    let jaEstava = false;
    const falha = tentar(() => { ({ jaEstava } = useAppStore.getState().pedirNaLista({ modulo: 'morada', ...(bemId ? { id: bemId } : {}) }, texto)); });
    setAviso(falha ? { texto: falha, erro: true } : { texto: `${texto.trim()} ${jaEstava ? 'já estava na' : 'foi para a'} lista de mercado.` });
    if (!falha) setTexto('');
  };
  if (!aberto) return <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setAberto(true)}><ListPlus size={16} aria-hidden="true" />{rotulo}</button>;
  return <form className="listas-pedir" onSubmit={evento => { evento.preventDefault(); enviar(); }}>
    <label className="ds-campo"><span>O que falta comprar</span><input autoFocus value={texto} maxLength={LIMITES.nome} placeholder={exemplo} autoComplete="off" enterKeyHint="done" onChange={evento => { setTexto(evento.target.value); setAviso(null); }} /></label>
    <div className="liceu-acoes">
      <button type="submit" className="ds-botao" data-tipo="secundario"><ListPlus size={16} aria-hidden="true" />Pôr na lista</button>
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { setAberto(false); setAviso(null); }}>Fechar</button>
    </div>
    <p className={aviso?.erro ? 'liceu-erro' : 'liceu-nota'} role={aviso?.erro ? 'alert' : 'status'}>{aviso?.texto}</p>
  </form>;
}
