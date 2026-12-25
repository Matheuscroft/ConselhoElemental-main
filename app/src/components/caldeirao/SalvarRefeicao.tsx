import { useState } from 'react';
import { useAppStore } from '@/stores/appStore';

/** "Meu café de sempre": guarda o que está na refeição para lançar de novo num toque. */
export function SalvarRefeicao({ nome, ids, aoSalvar }: { nome: string; ids: string[]; aoSalvar: (mensagem: string) => void }) {
  const [aberto, setAberto] = useState(false);
  const [titulo, setTitulo] = useState('');
  const [erro, setErro] = useState('');

  if (!aberto) return <button type="button" className="ds-elo" onClick={() => { setTitulo(`${nome} de sempre`.slice(0, 40)); setErro(''); setAberto(true); }}>Salvar como refeição</button>;
  return <form className="caldeirao-form" noValidate onSubmit={event => {
    event.preventDefault();
    try {
      useAppStore.getState().saveSavedMeal(titulo, ids);
      setAberto(false);
      aoSalvar('Refeição salva. Ela aparece na busca de qualquer refeição.');
    } catch (falha) { setErro(falha instanceof Error ? falha.message : 'Não foi possível salvar.'); }
  }}>
    <label className="ds-campo"><span>Nome da refeição salva</span><input value={titulo} maxLength={40} onChange={event => setTitulo(event.target.value)} /></label>
    {erro && <p className="caldeirao-erro" role="alert">{erro}</p>}
    <div className="caldeirao-acoes">
      <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setAberto(false)}>Cancelar</button>
    </div>
  </form>;
}
