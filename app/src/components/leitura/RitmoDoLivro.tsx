import { FOCOS, type Livro } from '@/lib/leitura/livros';
import { previsaoDeTermino, ritmoDoLivro, sessoesDoRitmo } from '@/lib/leitura/meta';
import type { Habit } from '@/types';

const DIA = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' });
const DIA_E_ANO = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
const QUANTAS = 7;

/** Previsão de término e as últimas sessões, cada uma comparada com a média do próprio livro, com o foco ao lado. */
export function RitmoDoLivro({ livro, habit }: { livro: Livro; habit: Habit }) {
  const agora = new Date();
  const fim = previsaoDeTermino(habit.completions, livro, habit, agora);
  const sessoes = sessoesDoRitmo(habit.completions, livro).slice(-QUANTAS).reverse();
  const media = ritmoDoLivro(habit.completions, livro);
  const porHora = media === null ? null : Math.round(media * 60);

  return <>
    {fim && <small>No ritmo atual, termina em {(fim.getFullYear() === agora.getFullYear() ? DIA : DIA_E_ANO).format(fim)}</small>}
    {sessoes.length > 0 && <details className="biblioteca-ritmo">
      <summary>Seu ritmo{porHora !== null ? `: ${porHora} páginas por hora` : ''}</summary>
      <ul>{sessoes.map(sessao => {
        const nesta = sessao.segundos && media !== null ? sessao.paginas * 60 / sessao.segundos : null;
        // Até 10% de diferença é o mesmo ritmo.
        const comparada = nesta === null || media === null ? '' : nesta > media * 1.1 ? ' (acima da média)' : nesta < media * 0.9 ? ' (abaixo da média)' : ' (na média)';
        return <li key={sessao.dia.toISOString()}>{[
          DIA.format(sessao.dia),
          `${sessao.paginas} ${sessao.paginas === 1 ? 'página' : 'páginas'}`,
          nesta !== null ? `${Math.round(nesta * 60)} por hora${comparada}` : 'sem cronômetro',
          FOCOS.find(item => item.id === sessao.foco)?.nome,
        ].filter(Boolean).join(' · ')}</li>;
      })}</ul>
    </details>}
  </>;
}
