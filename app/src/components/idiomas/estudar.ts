import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { completionDay } from '@/lib/cycles/completion-day';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { estadoDe, topicosDe, type Idioma } from '@/lib/idiomas/idiomas';
import { proximoTopico } from '@/lib/idiomas/torre';
import { useMapas } from '@/lib/idiomas/useMapas';
import { findStudyHabit, idiomaDaVez, sequenciaDe } from '@/stores/app/idiomas';
import { useAppStore } from '@/stores/appStore';

/** O tópico escolhido em "Estudar agora", só neste aparelho: serve para sugerir quando a pessoa conta o que estudou. */
const CHAVE = 'idiomas-topico-da-vez';
const guardarTopico = (idiomaId: string, topicoId: string | undefined, dia: string) => {
  try { if (topicoId) localStorage.setItem(CHAVE, JSON.stringify({ idiomaId, topicoId, dia })); else localStorage.removeItem(CHAVE); } catch { /* sem armazenamento: só perde a sugestão */ }
};
export function topicoDaVez(idiomaId: string, dia: string): string | null {
  try { const guardado = JSON.parse(localStorage.getItem(CHAVE) ?? 'null') as { idiomaId?: string; topicoId?: string; dia?: string } | null; return guardado?.idiomaId === idiomaId && guardado.dia === dia ? guardado.topicoId ?? null : null; } catch { return null; }
}

export type SituacaoDoEstudo = 'sem-ciclo' | 'feito' | 'livre' | 'rodando' | 'pronto';

/** Como está o estudo de hoje: fora dos Ciclos, já feito, dia livre, com o cronômetro rodando ou pronto para começar. */
export function useEstudoDeHoje() {
  const habits = useAppStore(state => state.habits), idiomas = useAppStore(state => state.idiomas), timer = useAppStore(state => state.timer.entityId);
  const agora = new Date(), habit = findStudyHabit(habits), daVez = idiomaDaVez(habits, idiomas, agora);
  const sessao = habit?.completions.find(item => completionDay(item).toDateString() === agora.toDateString());
  const agendado = !!habit && useAppStore.getState().getHabitsForDate(agora).some(item => item.id === habit.id);
  const situacao: SituacaoDoEstudo = sessao ? 'feito' : !habit || !daVez ? 'sem-ciclo' : timer === habit.id ? 'rodando' : agendado ? 'pronto' : 'livre';
  return { situacao, habit, daVez, sessao, sequencia: daVez ? sequenciaDe(idiomas) : [], estudado: idiomas.find(item => item.id === sessao?.estudo?.idiomaId) ?? null };
}

/**
 * "Estudar agora": põe o idioma na vez, liga o cronômetro do ciclo de estudo e abre em Ciclos, onde a sessão se conclui e paga
 * como sempre. Um tópico que a pessoa ainda não viu passa a "estudando"; marcar não dá pontos. Devolve `false` sem ciclo.
 */
export function useEstudar() {
  const navigate = useNavigate(), { situacao, habit, daVez } = useEstudoDeHoje();
  return (idioma: Idioma, topicoId?: string): boolean => {
    if (situacao === 'feito') { toast('O estudo de hoje já está feito.'); return true; }
    if (situacao === 'sem-ciclo' || !habit) return false;
    if (situacao === 'livre') { toast('Hoje não é dia de estudo no seu ciclo.'); return true; }
    const loja = useAppStore.getState(), dia = dailyDateKey(new Date()), outro = loja.timer.entityId && loja.timer.entityId !== habit.id;
    if (outro) { toast('Há outro cronômetro rodando em Ciclos.', { action: { label: 'Ver', onClick: () => navigate('/ciclos') } }); return true; }
    if (daVez?.id !== idioma.id) loja.trocarIdiomaDaVez(idioma.id);
    if (topicoId && estadoDe(idioma, topicoId) === 'nao-vi') loja.marcarTopicos(idioma.id, [topicoId], 'estudando');
    guardarTopico(idioma.id, topicoId, dia);
    const comEtapas = habit.childHabits.length > 0;
    if (!comEtapas && situacao !== 'rodando') loja.startTimer(habit.id, 'HABIT', new Date());
    navigate(`/ciclos?atividade=${encodeURIComponent(habit.id)}&data=${dia}${comEtapas ? '' : '&cronometro=1'}`);
    return true;
  };
}

/** "Inglês · Present perfect": o que aparece embaixo do título na tela de foco. Só carrega os mapas com `ligado`. */
export function useDetalheDoEstudo(ligado: boolean): string | undefined {
  const { daVez } = useEstudoDeHoje(), pronto = useMapas([ligado ? daVez?.codigo ?? null : null]);
  if (!ligado || !daVez) return undefined;
  const escolhido = topicoDaVez(daVez.id, dailyDateKey(new Date())), topico = pronto ? topicosDe(daVez).find(item => item.id === escolhido) ?? proximoTopico(daVez) : null;
  return [daVez.nome, topico?.nome].filter(Boolean).join(' · ');
}
