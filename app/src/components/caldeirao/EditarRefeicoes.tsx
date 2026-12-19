import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { LIMITES_DO_LANCAMENTO, type Refeicao } from '@/lib/alimentacao/dia';
import { useAppStore } from '@/stores/appStore';

/** As refeições da pessoa; as principais são as que contam para o dia registrado. */
export function EditarRefeicoes({ refeicoes }: { refeicoes: Refeicao[] }) {
  const [lista, setLista] = useState(refeicoes);
  const [mensagem, setMensagem] = useState(''), [erro, setErro] = useState('');
  const mudar = (indice: number, patch: Partial<Refeicao>) => setLista(atual => atual.map((item, i) => i === indice ? { ...item, ...patch } : item));
  return <form className="caldeirao-form" noValidate onSubmit={event => {
    event.preventDefault();
    try { useAppStore.getState().saveMeals(lista); setErro(''); setMensagem('Refeições salvas.'); }
    catch (falha) { setMensagem(''); setErro(falha instanceof Error ? falha.message : 'Não foi possível salvar.'); }
  }}>
    <p className="caldeirao-dica">O dia fica registrado quando cada refeição principal tem um alimento ou “não comi”, com pelo menos um alimento no dia.</p>
    <ul className="caldeirao-config">{lista.map((item, indice) => <li key={item.id}>
      <input aria-label={`Nome da refeição ${indice + 1}`} value={item.nome} maxLength={30} onChange={event => mudar(indice, { nome: event.target.value })} />
      <label><input type="checkbox" checked={item.principal} onChange={event => mudar(indice, { principal: event.target.checked })} />Principal</label>
      <button type="button" className="ds-elo" aria-label={`Tirar ${item.nome}`} onClick={() => setLista(atual => atual.filter((_, i) => i !== indice))}><Trash2 size={16} aria-hidden="true" /></button>
    </li>)}</ul>
    {erro && <p className="caldeirao-erro" role="alert">{erro}</p>}
    <p className="caldeirao-dica" role="status">{mensagem}</p>
    <div className="caldeirao-acoes">
      {lista.length < LIMITES_DO_LANCAMENTO.refeicoes && <button type="button" className="ds-elo" onClick={() => setLista(atual => [...atual, { id: crypto.randomUUID(), nome: 'Nova refeição', principal: false }])}>Acrescentar</button>}
      <button type="submit" className="ds-botao" data-tipo="primario">Salvar refeições</button>
    </div>
  </form>;
}
