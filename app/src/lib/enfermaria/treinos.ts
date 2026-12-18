/**
 * Enfermaria (ADR-020, fase 4): o lembrete no Treinos. Puro.
 *
 * Um lembrete, e não uma orientação: o app não sabe o que a pessoa pode fazer. Diz só a parte do corpo, sem o nome do
 * problema, e não bloqueia, não troca exercício nem muda pontos.
 */
import { chaveDoLocal, mesmoLocal, nomeDoLocal, type Local, type ParteId } from './corpo';
import type { Problema, SituacaoDoProblema } from './tipos';

/** As situações que lembram (Matheus, 18/12/2026: investigando também). */
export const SITUACOES_QUE_LEMBRAM: ReadonlySet<SituacaoDoProblema> = new Set(['ativo', 'recuperacao', 'investigando']);

/**
 * Parte do boneco → músculos do Treinos que a movem ou carregam. Sem lado: o exercício não tem lado, e o lado vem do
 * problema. Pele, mente, corpo todo, cabeça e o rosto ficam de fora: nenhum treino os "usa" pelos músculos.
 */
export const MUSCULOS_DA_PARTE: Readonly<Partial<Record<ParteId, readonly string[]>>> = {
  ombro: ['shoulders', 'rear_delts', 'chest', 'lats'],
  braco: ['biceps', 'triceps'],
  cotovelo: ['biceps', 'triceps', 'forearms'],
  antebraco: ['forearms'],
  'punho-mao': ['forearms'],
  peito: ['chest', 'serratus'],
  barriga: ['core', 'abs', 'obliques'],
  pescoco: ['traps'],
  'coluna-cervical': ['traps', 'upper_back'],
  'coluna-toracica': ['upper_back', 'lats', 'rhomboids'],
  costas: ['upper_back', 'lats', 'rhomboids', 'traps'],
  'coluna-lombar': ['lower_back', 'core', 'glutes', 'hamstrings'],
  gluteos: ['glutes', 'abductors'],
  quadril: ['glutes', 'adductors', 'abductors'],
  coxa: ['quadriceps', 'hamstrings', 'adductors'],
  joelho: ['quadriceps', 'hamstrings'],
  perna: ['calves', 'tibialis'],
  'tornozelo-pe': ['calves', 'tibialis'],
};

const PERNAS: readonly ParteId[] = ['quadril', 'coxa', 'joelho', 'perna', 'tornozelo-pe', 'coluna-lombar'];
/** Treino sem músculos informados: vale a modalidade. As outras não lembram sem músculos. */
export const PARTES_DA_MODALIDADE: Readonly<Record<string, readonly ParteId[]>> = {
  running: PERNAS,
  cycling: PERNAS,
  swimming: ['ombro', 'coluna-lombar'],
};

export interface ExercicioDoTreino {
  primaryMuscles?: readonly string[];
  muscleDistribution?: readonly { muscleId: string; percentage: number }[];
  /** A distribuição que a pessoa ajustou no treino vale antes de tudo. */
  muscleDistributionOverride?: readonly { muscleId: string; percentage: number }[];
}

/** Menor fatia da distribuição que conta, igual à figura do Treinos. Secundários não contam. */
const FATIA_MINIMA = 25;

/** Os músculos que um exercício usa de verdade: o ajuste da pessoa, os primários ou as fatias de 25% ou mais. */
export function musculosDoExercicio(exercicio: ExercicioDoTreino): string[] {
  const fatias = (lista: ExercicioDoTreino['muscleDistribution']) => (lista ?? []).filter(m => m.percentage >= FATIA_MINIMA).map(m => m.muscleId);
  if (exercicio.muscleDistributionOverride?.length) return fatias(exercicio.muscleDistributionOverride);
  if (exercicio.primaryMuscles?.length) return [...exercicio.primaryMuscles];
  return fatias(exercicio.muscleDistribution);
}

/** As partes do boneco que um treino usa. Sem músculo nenhum, a modalidade decide. */
export function partesDoTreino(exercicios: readonly ExercicioDoTreino[], modalidade?: string): Set<ParteId> {
  const musculos = new Set(exercicios.flatMap(musculosDoExercicio));
  if (!musculos.size) return new Set(PARTES_DA_MODALIDADE[modalidade ?? ''] ?? []);
  const partes = new Set<ParteId>();
  for (const [parte, lista] of Object.entries(MUSCULOS_DA_PARTE) as Array<[ParteId, readonly string[]]>) {
    if (lista.some(m => musculos.has(m))) partes.add(parte);
  }
  return partes;
}

export interface Lembrete { locais: Local[]; problemas: string[] }

/**
 * O que lembrar ao abrir um treino: os lugares com problema que lembra e que o treino usa, pelo lugar do problema e
 * pelas partes que ele também afeta. Sem repetir lugar; o primeiro problema de cada lugar é o do link.
 */
export function lembreteDoTreino(problemas: readonly Problema[], exercicios: readonly ExercicioDoTreino[], modalidade?: string): Lembrete | null {
  return lembreteDosTreinos(problemas, [{ exercicios, modalidade }]);
}

/** O mesmo, para vários treinos de uma vez (o plano do dia): vale a soma das partes de cada um. */
export function lembreteDosTreinos(problemas: readonly Problema[], treinos: ReadonlyArray<{ exercicios: readonly ExercicioDoTreino[]; modalidade?: string }>): Lembrete | null {
  const usadas = new Set(treinos.flatMap(t => [...partesDoTreino(t.exercicios, t.modalidade)]));
  if (!usadas.size) return null;
  const locais: Local[] = [], ids: string[] = [];
  for (const problema of problemas) {
    if (!SITUACOES_QUE_LEMBRAM.has(problema.situacao)) continue;
    for (const local of [problema.local, ...problema.afeta]) {
      if (!usadas.has(local.parte) || locais.some(l => mesmoLocal(l, local))) continue;
      locais.push(local);
      if (!ids.includes(problema.id)) ids.push(problema.id);
    }
  }
  return locais.length ? { locais, problemas: ids } : null;
}

const NA: ReadonlySet<ParteId> = new Set(['coxa', 'perna', 'barriga', 'pelve', 'coluna-cervical', 'coluna-toracica', 'coluna-lombar', 'cabeca', 'boca-dentes', 'pele', 'mente']);
const NOS: ReadonlySet<ParteId> = new Set(['gluteos', 'olhos', 'ouvidos']);
const artigo = (parte: ParteId) => parte === 'costas' ? 'nas' : NOS.has(parte) ? 'nos' : NA.has(parte) ? 'na' : 'no';

/** "no ombro direito", "no ombro direito e na perna esquerda", "na coxa direita, nos glúteos e na coluna lombar". */
export function ondeLembrar(locais: readonly Local[]): string {
  const pedacos = locais.map(local => { const nome = nomeDoLocal(local); return `${artigo(local.parte)} ${nome.charAt(0).toLowerCase()}${nome.slice(1)}`; });
  return pedacos.length <= 1 ? pedacos.join('') : `${pedacos.slice(0, -1).join(', ')} e ${pedacos[pedacos.length - 1]}`;
}

/** A marca do que já foi dispensado nesta sessão do navegador: muda quando aparece um lugar novo. */
export const marcaDoLembrete = (lembrete: Lembrete) => lembrete.locais.map(chaveDoLocal).sort().join('|');
