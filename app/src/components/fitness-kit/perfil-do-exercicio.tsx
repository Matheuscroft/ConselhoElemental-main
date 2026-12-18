/**
 * Corpo trabalhado (ADR-021): os músculos de um exercício, pela mesma conta do mapa (`perfilDoExercicio`).
 * Diz "série inteira", "meia série" e "também participa", e não um percentual. Só apresentação.
 */
import { perfilDoExercicio, type ExercicioComMusculos, type InstanciaComMusculos } from '@/lib/workout/exercise-muscles';
import { MUSCLE_LABELS } from '@/lib/workout/workout-labels';
import type { MuscleGroupId } from '@/types/workout';

const EM_MINUTOS = new Set(['running', 'cycling', 'swimming', 'martial_arts', 'conditioning']);
const nomes = (ids: readonly MuscleGroupId[]) => ids.map((id) => MUSCLE_LABELS[id]).join(', ');

export function PerfilDoExercicio({ definicao, instancia, modalidade }: {
  definicao?: ExercicioComMusculos; instancia?: InstanciaComMusculos; modalidade?: string;
}) {
  const perfil = perfilDoExercicio(definicao, instancia);
  const minutos = EM_MINUTOS.has(modalidade ?? '');
  const linhas: Array<[string, MuscleGroupId[]]> = [
    [minutos ? 'Minuto inteiro' : 'Série inteira', perfil.trabalha.filter((m) => m.peso >= 1).map((m) => m.musculo)],
    [minutos ? 'Meio minuto' : 'Meia série', perfil.trabalha.filter((m) => m.peso < 1).map((m) => m.musculo)],
    ['Também participa', [...perfil.participa]],
    ['Alonga', perfil.alonga.filter((m) => m.peso >= 1).map((m) => m.musculo)],
    ['Alonga também', perfil.alonga.filter((m) => m.peso < 1).map((m) => m.musculo)],
  ];
  const comMusculos = linhas.filter(([, ids]) => ids.length);
  if (!comMusculos.length) return <p className="text-sm text-fitness-muted">Perfil muscular não informado.</p>;
  return <div>
    <h4 className="font-sans text-base font-semibold">Músculos</h4>
    <dl className="mt-2 space-y-1.5 text-sm leading-relaxed">
      {comMusculos.map(([rotulo, ids]) => <div key={rotulo}>
        <dt className="inline font-medium text-fitness-text-soft">{rotulo}: </dt>
        <dd className="inline text-fitness-muted">{nomes(ids)}</dd>
      </div>)}
    </dl>
    {perfil.origem === 'ajuste' && <p className="mt-1.5 text-sm text-fitness-muted">Pelo ajuste que você fez neste treino.</p>}
  </div>;
}
