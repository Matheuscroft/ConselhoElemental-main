import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { Livro } from '@/lib/leitura/livros';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { useAppStore } from '@/stores/appStore';

const dataBr = (dia: string) => dia.split('-').reverse().join('/');

/** Um trecho que a pessoa quer guardar do livro, com a data e, se informada, a página. */
export function NovaCitacao({ livro }: { livro: Livro }) {
  const [texto, setTexto] = useState('');
  const [pagina, setPagina] = useState('');
  const [erro, setErro] = useState('');
  return <form className="biblioteca-citacao" onSubmit={event => {
    event.preventDefault();
    if (!texto.trim()) return;
    try {
      const nova = { id: crypto.randomUUID(), texto: texto.trim(), dia: dailyDateKey(new Date()), ...(pagina.trim() ? { pagina: Number(pagina) } : {}) };
      useAppStore.getState().updateBook(livro.id, { citacoes: [...(livro.citacoes ?? []), nova] });
      setTexto(''); setPagina(''); setErro('');
    } catch (error) { setErro(error instanceof Error ? error.message : 'Não foi possível guardar.'); }
  }}>
    <label>Citação<textarea rows={3} maxLength={1000} value={texto} onChange={event => setTexto(event.target.value)} /></label>
    <label>Página (opcional)<input type="number" inputMode="numeric" min={1} max={livro.paginas} value={pagina} onChange={event => setPagina(event.target.value)} /></label>
    <button type="submit" className="ds-botao" data-tipo="secundario" data-curto="" disabled={!texto.trim()}>Guardar citação</button>
    {erro && <p className="biblioteca-erro" role="alert">{erro}</p>}
  </form>;
}

/** Na estante, o que se guarda de cada livro: os trechos e com quem ele está. */
export function CitacoesEEmprestimo({ livro }: { livro: Livro }) {
  const [quem, setQuem] = useState('');
  const citacoes = livro.citacoes ?? [];
  const guardar = (parte: Parameters<ReturnType<typeof useAppStore.getState>['updateBook']>[1]) => useAppStore.getState().updateBook(livro.id, parte);

  return <details className="biblioteca-ritmo">
    <summary>Citações{citacoes.length ? ` (${citacoes.length})` : ''} e empréstimo</summary>
    {citacoes.length > 0 && <ul>{citacoes.map(citacao => <li key={citacao.id} className="biblioteca-trecho">
      <blockquote>{citacao.texto}</blockquote>
      <span>{citacao.pagina ? `Página ${citacao.pagina} · ` : ''}{dataBr(citacao.dia)}</span>
      <button type="button" className="ds-elo" aria-label={`Apagar a citação: ${citacao.texto.slice(0, 40)}`} onClick={() => guardar({ citacoes: citacoes.filter(item => item.id !== citacao.id) })}><Trash2 size={16} aria-hidden="true" />Apagar</button>
    </li>)}</ul>}
    <NovaCitacao livro={livro} />
    {livro.emprestimo
      ? <p>Emprestado para {livro.emprestimo.quem} desde {dataBr(livro.emprestimo.desde)}.{' '}
        <button type="button" className="ds-elo" onClick={() => guardar({ emprestimo: undefined })}>Devolveram</button></p>
      : <form className="biblioteca-citacao" onSubmit={event => {
        event.preventDefault();
        if (!quem.trim()) return;
        guardar({ emprestimo: { quem: quem.trim(), desde: dailyDateKey(new Date()) } });
        setQuem('');
      }}>
        <label>Emprestei para<input maxLength={80} value={quem} onChange={event => setQuem(event.target.value)} /></label>
        <button type="submit" className="ds-botao" data-tipo="secundario" data-curto="" disabled={!quem.trim()}>Anotar</button>
      </form>}
  </details>;
}
