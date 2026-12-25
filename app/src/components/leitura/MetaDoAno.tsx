import { useState } from 'react';
import { leiturasNoAno } from '@/lib/leitura/extras';
import { useAppStore } from '@/stores/appStore';

/** "Quero ler 24 livros este ano": conta as leituras terminadas no ano. Sem pontos. */
export function MetaDoAno() {
  const books = useAppStore(state => state.books);
  const meta = useAppStore(state => state.user.metaDeLivros);
  const [editando, setEditando] = useState(false);
  const [valor, setValor] = useState('');
  const ano = new Date().getFullYear(), feitas = leiturasNoAno(books, ano);

  if (editando) return <form className="biblioteca-citacao biblioteca-meta-form" onSubmit={event => {
    event.preventDefault();
    const quantos = Number(valor);
    useAppStore.getState().updateUser({ metaDeLivros: Number.isInteger(quantos) && quantos > 0 ? quantos : undefined });
    setEditando(false);
  }}>
    <label>Livros em {ano} (vazio tira a meta)<input type="number" inputMode="numeric" min={1} max={1000} value={valor} onChange={event => setValor(event.target.value)} /></label>
    <div className="biblioteca-acoes" data-curto=""><button type="submit" className="ds-botao" data-tipo="secundario">Salvar meta</button>
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setEditando(false)}>Cancelar</button></div>
  </form>;

  return <div className="biblioteca-meta">
    <span>{meta ? `Meta de ${ano}: ${feitas} de ${meta} ${meta === 1 ? 'livro' : 'livros'}` : `${feitas} ${feitas === 1 ? 'livro terminado' : 'livros terminados'} em ${ano}`}</span>
    {meta ? <progress aria-label={`Meta de ${ano}`} max={meta} value={Math.min(feitas, meta)} /> : null}
    <button type="button" className="ds-elo" onClick={() => { setValor(meta ? String(meta) : ''); setEditando(true); }}>{meta ? 'Mudar meta' : 'Definir meta do ano'}</button>
  </div>;
}
