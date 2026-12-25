import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, PencilLine } from 'lucide-react';
import { Seletor } from '@/components/ui/Seletor';
import type { Habit, HabitCompletion } from '@/types';
import { completionDay } from '@/lib/cycles/completion-day';
import { emPercentual, FOCOS, paginaDoPercentual, percentualDaPagina, type FocoDaLeitura, type Livro } from '@/lib/leitura/livros';
import { useAppStore } from '@/stores/appStore';
import { EscreverAprendizado } from './Aprendizados';
import { NovaCitacao } from './CitacoesEEmprestimo';
import '@/pages/biblioteca.css';

const erroDe = (error: unknown) => error instanceof Error ? error.message : 'Não foi possível salvar.';

/** "Parei na página" e foco da sessão feita. Nada aqui muda os pontos; dá para pular e preencher depois. */
function Sessao({ sessao, livro, date }: { sessao: HabitCompletion; livro: Livro; date: Date }) {
  const salvo = sessao.leitura;
  const feito = salvo?.pagina !== undefined || salvo?.foco !== undefined;
  const [editando, setEditando] = useState(false);
  const percentual = emPercentual(livro);
  const naTela = (pagina: number) => percentual ? percentualDaPagina(pagina, livro.paginas) : pagina;
  const [pagina, setPagina] = useState(salvo?.pagina !== undefined ? String(naTela(salvo.pagina)) : '');
  const [foco, setFoco] = useState<FocoDaLeitura | undefined>(salvo?.foco);
  const [erro, setErro] = useState('');

  if (feito && !editando) return <div className="biblioteca-sessao">
    <span>{[salvo?.pagina !== undefined ? (percentual ? `Parou em ${naTela(salvo.pagina)}%` : `Parou na página ${salvo.pagina}`) : null, FOCOS.find(item => item.id === salvo?.foco)?.nome].filter(Boolean).join(' · ')}</span>
    <button type="button" className="ds-elo" onClick={() => setEditando(true)}><PencilLine size={16} aria-hidden="true" />Editar</button>
  </div>;

  return <form className="biblioteca-sessao" onSubmit={event => {
    event.preventDefault();
    try {
      const informado = pagina.trim() ? Number(pagina) : undefined;
      useAppStore.getState().registrarLeitura(date, { pagina: informado !== undefined && percentual ? paginaDoPercentual(informado, livro.paginas) : informado, foco });
      setErro(''); setEditando(false);
    } catch (error) { setErro(erroDe(error)); }
  }}>
    <label>{percentual ? 'Parei em (%)' : 'Parei na página'}<input type="number" inputMode="numeric" min={0} max={percentual ? 100 : livro.paginas} placeholder={String(naTela(livro.paginaAtual))} value={pagina} onChange={event => setPagina(event.target.value)} /></label>
    <div role="group" aria-label="Foco da leitura" className="ds-fichas ds-fichas--linha">
      {FOCOS.map(item => <button key={item.id} type="button" aria-pressed={foco === item.id} onClick={() => setFoco(atual => atual === item.id ? undefined : item.id)}>{item.nome}</button>)}
    </div>
    <button type="submit" className="ds-botao" data-tipo="secundario" data-curto="" disabled={!pagina.trim() && !foco}>Salvar</button>
    {erro && <p className="biblioteca-erro" role="alert">{erro}</p>}
  </form>;
}

/** Em Ciclos, o ciclo de leitura deixa escolher o livro, registra a página e abre a Biblioteca. */
export function LeituraDoCiclo({ habit, date }: { habit: Habit; date: Date }) {
  const books = useAppStore(state => state.books);
  const [erro, setErro] = useState('');
  const livro = books.find(item => item.id === habit.sourceRefId);
  const sessao = habit.completions.find(item => completionDay(item).toDateString() === date.toDateString());
  const lido = books.find(item => item.id === sessao?.leitura?.bookId);
  const opcoes = books.filter(item => item.id === habit.sourceRefId || (item.estado !== 'lido' && item.paginaAtual < item.paginas));

  return <div className="biblioteca-ciclo biblioteca">
    <label>{sessao ? 'Próxima leitura' : 'Livro'}
      <Seletor rotulo={sessao ? 'Próxima leitura' : 'Livro'} vazio="Escolha um livro" value={livro?.id ?? ''} opcoes={opcoes.map(item => ({ valor: item.id, rotulo: item.titulo }))} onChange={valor => {
        try { useAppStore.getState().trocarLivroDaVez(valor); setErro(''); } catch (error) { setErro(erroDe(error)); }
      }} />
    </label>
    {erro && <p className="biblioteca-erro" role="alert">{erro}</p>}
    {sessao && lido && <>
      <small>Lido neste dia: {lido.titulo}</small>
      <Sessao key={sessao.id} sessao={sessao} livro={lido} date={date} />
      <details className="biblioteca-ritmo"><summary>Anotar o que aprendi</summary><EscreverAprendizado key={lido.id} livro={lido} /></details>
      <details className="biblioteca-ritmo"><summary>Guardar uma citação</summary><NovaCitacao key={lido.id} livro={lido} /></details>
    </>}
    <div className="biblioteca-acoes">
      {livro && <span>{emPercentual(livro) ? `${percentualDaPagina(livro.paginaAtual, livro.paginas)}%` : `Página ${livro.paginaAtual} de ${livro.paginas}`}</span>}
      <Link className="ds-elo" to="/biblioteca">Abrir Biblioteca<ArrowUpRight size={16} aria-hidden="true" /></Link>
    </div>
  </div>;
}
