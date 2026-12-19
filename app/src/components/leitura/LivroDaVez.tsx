import { Link } from 'react-router-dom';
import { PencilLine, PauseCircle } from 'lucide-react';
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
  const ganho = livro.marcos?.reduce((soma, marco) => soma + marco.pontos, 0) ?? 0, proximo = proximoMarco(livro);
  const andamento = percentualDaPagina(livro.paginaAtual, livro.paginas);
  const partes = [ganho ? `Bônus ganho: ${ganho} pontos` : null, proximo ? (emPercentual(livro) ? `próximo marco em ${proximo.percentual}%` : `próximo marco (${proximo.percentual}%) na página ${proximo.pagina}`) : null].filter(Boolean);
  return <div className="biblioteca-da-vez">
    <div className="vez-capa">
      <Capa capa={livro.capa} titulo={livro.titulo} autor={livro.autores[0]} />
      <span className="estante-marcador" aria-hidden="true" />
    </div>
    <div className="biblioteca-dados">
      <strong className="vez-titulo">{livro.titulo}</strong>
      {livro.autores.length > 0 && <small>{livro.autores.join(', ')}</small>}
      <div className="vez-andamento">
        <progress aria-label={`Progresso de ${livro.titulo}`} max={livro.paginas} value={livro.paginaAtual} />
        <span>{emPercentual(livro) ? `${andamento}% de ${livro.paginas} páginas` : `Página ${livro.paginaAtual} de ${livro.paginas}`}</span>
      </div>
      <small>{!livro.meta ? 'Sem meta: toque em Dias e meta.' : porDia === null ? 'O prazo passou: ajuste a meta.' : `${porDia} ${porDia === 1 ? 'página' : 'páginas'} por dia${prazo ? `, até ${prazo}` : ''}`}</small>
      <small>{resumoDaAgenda({ type: habit.recurrenceType, config: habit.recurrenceConfig })} · {habit.plannedTimeMinutes} min</small>
      {ritmo !== null && porDia !== null && porDia > 0 && <small>{porDia} {porDia === 1 ? 'página' : 'páginas'} ≈ {minutosNoRitmo(porDia, ritmo)} min no seu ritmo</small>}
      {partes.length > 0 && <small>{partes.join(' · ')}</small>}
    </div>
    <div className="vez-rodape">
      <RitmoDoLivro livro={livro} habit={habit} />
      <Link className="ds-botao" data-tipo="primario" to="/ciclos">Ler nos Ciclos</Link>
      <div className="biblioteca-acoes">
        <button type="button" className="ds-elo" onClick={aoAjustar}><PencilLine size={16} aria-hidden="true" />Dias e meta</button>
        <button type="button" className="ds-elo" onClick={aoParar}><PauseCircle size={16} aria-hidden="true" />Tirar dos Ciclos</button>
      </div>
    </div>
  </div>;
}
