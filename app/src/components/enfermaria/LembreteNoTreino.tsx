/**
 * Enfermaria, fase 4 (ADR-020): a linha que o Treinos mostra antes de iniciar um treino que usa uma parte com registro.
 * Diz só a parte do corpo. Não bloqueia, não troca exercício, não notifica e não muda pontos.
 * O interruptor fica na Privacidade da Enfermaria e é guardado só neste aparelho.
 */
import { useMemo, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { lembreteDosTreinos, marcaDoLembrete, ondeLembrar, type ExercicioDoTreino } from '@/lib/enfermaria/treinos';
import type { Exercise, WorkoutTemplate } from '@/types/workout';
import { problemasDe } from '@/lib/enfermaria/tipos';
import { useAppStore } from '@/stores/appStore';
import { useWorkoutStore } from '@/stores/workoutStore';
import { enderecoDoProblema } from './comum';
import './lembrete-no-treino.css';

const DESLIGADO = 'enfermaria-lembrar-no-treinos';
const MUDOU = 'enfermaria-lembrar-mudou';
const DISPENSADO = 'enfermaria-lembrete-dispensado';

export function lembrarNoTreinos(): boolean {
  try { return localStorage.getItem(DESLIGADO) !== 'nao'; } catch { return true; }
}
export function mudarLembrarNoTreinos(ligado: boolean) {
  try { if (ligado) localStorage.removeItem(DESLIGADO); else localStorage.setItem(DESLIGADO, 'nao'); } catch { /* sem armazenamento: vale nesta visita */ }
  window.dispatchEvent(new Event(MUDOU));
}
export function useLembrarNoTreinos(): boolean {
  return useSyncExternalStore(avisar => { window.addEventListener(MUDOU, avisar); return () => window.removeEventListener(MUDOU, avisar); }, lembrarNoTreinos, () => true);
}

/** Os músculos de cada exercício de um treino: o ajuste da pessoa, os primários do catálogo ou a distribuição. */
export function exerciciosDoModelo(template: Pick<WorkoutTemplate, 'exercises'>, catalogo: readonly Exercise[]): ExercicioDoTreino[] {
  return template.exercises.map(exercicio => {
    const definicao = catalogo.find(item => item.id === exercicio.exerciseId);
    return { primaryMuscles: definicao?.primaryMuscles, muscleDistribution: exercicio.muscleDistribution ?? definicao?.muscleDistribution, muscleDistributionOverride: exercicio.muscleDistributionOverride };
  });
}

let dispensadoNaTela = '';
const dispensado = () => { try { return sessionStorage.getItem(DISPENSADO) ?? dispensadoNaTela; } catch { return dispensadoNaTela; } };
const DISPENSOU = 'enfermaria-lembrete-dispensou';
/** Dispensar num cartão some com o lembrete em todos os cartões da tela. */
const useDispensado = () => useSyncExternalStore(avisar => { window.addEventListener(DISPENSOU, avisar); return () => window.removeEventListener(DISPENSOU, avisar); }, dispensado, () => '');

/**
 * Antes de iniciar: na prévia, no cartão do treino e no plano do dia. Dispensado, só volta nesta sessão do navegador
 * se aparecer um lugar novo.
 */
export function LembreteNoTreino({ templates, className }: { templates: ReadonlyArray<Pick<WorkoutTemplate, 'exercises' | 'modality'>>; className?: string }) {
  const catalogo = useWorkoutStore(state => state.nativeCatalog);
  const itens = useAppStore(state => state.saudeItens);
  const ligado = useLembrarNoTreinos();
  const fora = useDispensado();
  const lembrete = useMemo(() => ligado ? lembreteDosTreinos(problemasDe(itens), templates.map(t => ({ exercicios: exerciciosDoModelo(t, catalogo), modalidade: t.modality }))) : null, [ligado, itens, templates, catalogo]);
  if (!lembrete || fora === marcaDoLembrete(lembrete)) return null;
  const dispensar = () => {
    const marca = marcaDoLembrete(lembrete);
    dispensadoNaTela = marca;
    try { sessionStorage.setItem(DISPENSADO, marca); } catch { /* vale nesta tela */ }
    window.dispatchEvent(new Event(DISPENSOU));
  };
  return <aside className={`treino-lembrete ${className ?? ''}`} aria-label="Lembrete da Enfermaria">
    <p>Você tem um registro {ondeLembrar(lembrete.locais)}. O app só lembra: quem sabe o que você pode fazer é quem te acompanha.{' '}
      <Link to={lembrete.problemas.length === 1 ? enderecoDoProblema(lembrete.problemas[0]) : '/enfermaria'}>Ver na Enfermaria</Link>
    </p>
    <button type="button" aria-label="Dispensar o lembrete" onClick={dispensar}><X size={18} aria-hidden="true" /></button>
  </aside>;
}

/** O interruptor, na Privacidade da Enfermaria. */
export function InterruptorDoTreinos() {
  const ligado = useLembrarNoTreinos();
  return <label className="enf-marcar">
    <input type="checkbox" checked={ligado} onChange={e => mudarLembrarNoTreinos(e.target.checked)} />
    <span>Lembrar no Treinos<small>Antes de um treino que usa uma parte com problema ativo, em recuperação ou investigando, uma linha lembra a parte, sem o nome do problema. Vale só neste aparelho.</small></span>
  </label>;
}
