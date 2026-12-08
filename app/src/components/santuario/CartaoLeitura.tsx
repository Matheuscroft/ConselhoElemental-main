import { Link } from 'react-router-dom';
import { ArrowUpRight, BookOpen, Check } from 'lucide-react';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { completionDay } from '@/lib/cycles/completion-day';
import { percentualDaPagina, emPercentual } from '@/lib/leitura/livros';
import { paginasPorDia } from '@/lib/leitura/meta';
import { findReadingHabit, livroDaVez } from '@/stores/app/reading';
import { useAppStore } from '@/stores/appStore';
import type { TamanhoCartao } from '@/lib/santuario/painel';

/** O atalho da leitura no painel do Santuário: o livro da vez e se o dia está feito. Marcar continua em Ciclos. */
export function CartaoLeitura({ tamanho }: { tamanho: TamanhoCartao }) {
  const habits = useAppStore(state => state.habits), books = useAppStore(state => state.books);
  const agora = new Date();
  const livro = livroDaVez(habits, books, agora), habit = findReadingHabit(habits);
  const feito = !!livro && !!habit?.completions.some(item => completionDay(item).toDateString() === agora.toDateString());
  const hoje = !!livro && useAppStore.getState().getHabitsForDate(agora).some(item => item.id === habit?.id);
  const porDia = livro?.meta && habit ? paginasPorDia(livro, livro.meta, habit, agora) : null;
  const percentual = livro ? percentualDaPagina(livro.paginaAtual, livro.paginas) : 0;

  const nome = livro?.titulo ?? (books.length ? 'Escolha o livro da vez' : 'Nenhum livro ainda');
  const onde = !livro ? '' : emPercentual(livro) ? `${percentual}% lido` : `Página ${livro.paginaAtual} de ${livro.paginas}`;
  const situacao = !livro ? '' : feito ? 'Lido hoje' : !hoje ? 'Sem leitura hoje'
    : porDia ? `Hoje: ${porDia} ${porDia === 1 ? 'página' : 'páginas'}` : 'Falta ler hoje';

  const cabeca = <header className="sp-cabeca"><ArcaneIcon name="livro" size={22} className="sp-sigilo" />
    <h3><Link className="sp-esticado" to="/biblioteca" aria-label={[`Leitura: ${nome}`, onde, situacao].filter(Boolean).join('. ') + '.'}>Leitura</Link></h3>
    {tamanho === '2x2' && <ArrowUpRight size={16} aria-hidden="true" className="sp-seta" />}
  </header>;
  const selo = <span className="sp-treino-selo" data-feito={feito ? '' : undefined} aria-hidden="true">{feito ? <Check size={26} /> : <BookOpen size={26} />}</span>;
  const texto = <div className="sp-treino-texto"><strong>{nome}</strong>{situacao && <small>{situacao}</small>}</div>;
  const progresso = livro && <progress className="sp-leitura-progresso" aria-label={`Progresso de ${livro.titulo}`} max={livro.paginas} value={livro.paginaAtual} />;
  const botao = livro && hoje && !feito && <Link className="ds-elo sp-marcar sp-treino-botao" to="/ciclos"><BookOpen size={14} aria-hidden="true" />Ler</Link>;

  if (tamanho === '1x1') return <div className="sp-corpo" data-tamanho={tamanho}>{cabeca}{selo}
    <p className="sp-treino-legenda">{feito ? 'Lido hoje' : nome}</p></div>;

  if (tamanho === '2x1') return <div className="sp-corpo" data-tamanho={tamanho}>{cabeca}
    <div className="sp-linha-larga">{selo}{texto}{botao}</div>{progresso}{onde && <p className="sp-treino-mais">{onde}</p>}</div>;

  return <div className="sp-corpo" data-tamanho={tamanho}>{cabeca}
    <div className={tamanho === '1x2' ? 'sp-treino-topo' : 'sp-linha-larga'}>{selo}{texto}</div>
    {progresso}{onde && <p className="sp-treino-mais">{onde}</p>}{botao}</div>;
}
