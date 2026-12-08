import { Link } from 'react-router-dom';
import { ArrowUpRight, PencilLine, PauseCircle } from 'lucide-react';
import { resumoDaAgenda } from '@/components/cycles/RecurrenceEditor';
import { emPercentual, percentualDaPagina, type Livro } from '@/lib/leitura/livros';
import { minutosNoRitmo, paginasPorDia, ritmoDoLivro } from '@/lib/leitura/meta';
import { proximoMarco } from '@/lib/leitura/marcos';
import { useAppStore } from '@/stores/appStore';
import { findReadingHabit } from '@/stores/app/reading';
import { Capa } from './Capa';
import { RitmoDoLivro } from './RitmoDoLivro';

export function LivroDaVez({ livro, aoAjustar, aoParar }: { livro: Livro; aoAjustar: () => void; aoParar: () => void }) {
  const habits = useAppStore(state => state.habits);
  const habit = findReadingHabit(habits);
  if (!habit) return null;
  const porDia = livro.meta ? paginasPorDia(livro, livro.meta, habit, new Date()) : null;
  const prazo = livro.meta && 'ate' in livro.meta ? livro.meta.ate.split('-').reverse().join('/') : null;
  const ritmo = ritmoDoLivro(habit.completions, livro);
  return <div className="biblioteca-da-vez">
    <Capa capa={livro.capa} />
    <div className="biblioteca-dados">
      <strong>{livro.titulo}</strong>
      <small>{emPercentual(livro) ? `${percentualDaPagina(livro.paginaAtual, livro.paginas)}% de ${livro.paginas} páginas` : `Página ${livro.paginaAtual} de ${livro.paginas}`}</small>
      <progress aria-label={`Progresso de ${livro.titulo}`} max={livro.paginas} value={livro.paginaAtual} />
      <small>{!livro.meta ? 'Sem meta: toque em Dias e meta.' : porDia === null ? 'O prazo passou: ajuste a meta.' : `${porDia} ${porDia === 1 ? 'página' : 'páginas'} por dia${prazo ? `, até ${prazo}` : ''}`}</small>
      <small>{resumoDaAgenda({ type: habit.recurrenceType, config: habit.recurrenceConfig })} · {habit.plannedTimeMinutes} min</small>
      {ritmo !== null && porDia !== null && porDia > 0 && <small>{porDia} {porDia === 1 ? 'página' : 'páginas'} ≈ {minutosNoRitmo(porDia, ritmo)} min no seu ritmo</small>}
      {(() => {
        const ganho = livro.marcos?.reduce((soma, marco) => soma + marco.pontos, 0) ?? 0, proximo = proximoMarco(livro);
        const partes = [ganho ? `Bônus ganho: ${ganho} pontos` : null, proximo ? (emPercentual(livro) ? `próximo marco em ${proximo.percentual}%` : `próximo marco (${proximo.percentual}%) na página ${proximo.pagina}`) : null].filter(Boolean);
        return partes.length ? <small>{partes.join(' · ')}</small> : null;
      })()}
      <RitmoDoLivro livro={livro} habit={habit} />
      <div className="biblioteca-acoes">
        <Link className="ds-elo" to="/ciclos">Ver em Ciclos<ArrowUpRight size={16} aria-hidden="true" /></Link>
        <button type="button" className="ds-elo" onClick={aoAjustar}><PencilLine size={16} aria-hidden="true" />Dias e meta</button>
        <button type="button" className="ds-elo" onClick={aoParar}><PauseCircle size={16} aria-hidden="true" />Tirar dos Ciclos</button>
      </div>
    </div>
  </div>;
}
