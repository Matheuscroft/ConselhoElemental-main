/**
 * Corpo trabalhado (ADR-021): quanto cada músculo foi estimulado num período, separado por tipo.
 *
 * - Força (musculação, calistenia, a lista "trabalha" da yoga): séries × peso, só as séries com esforço 7/10 ou mais.
 *   Sem esforço informado, vale o padrão do treino.
 * - Cardio e esportes: minutos ativos × peso, todos os minutos.
 * - Mobilidade e alongamento: minutos × peso pela lista "alonga" (principal 1, também 0,5).
 * - Relaxamento (Cadáver) fica fora do mapa: só minutos.
 *
 * Tipos diferentes nunca se somam. Puro: sem store, armazenamento nem rede. Não toca em pontuação.
 */
import { coreLevelToDefaultPerceivedExertion } from '@/lib/core/native-workout-reward';
import { periodWindows } from '@/lib/domain/xp-timeline';
import type { Exercise, MuscleGroupId, NativeWorkoutSession, WorkoutExercise, WorkoutExerciseCategory, WorkoutSet } from '@/types/workout';
import { perfilDoExercicio, type MusculoComPeso } from './exercise-muscles';
import { SO_RELAXA } from './pesos-musculares';

export type AbaDoCorpo = 'forca' | 'cardio' | 'alongamento';
export const ABAS_DO_CORPO: readonly AbaDoCorpo[] = ['forca', 'cardio', 'alongamento'];
export const UNIDADE_DA_ABA: Readonly<Record<AbaDoCorpo, 'séries' | 'minutos'>> = { forca: 'séries', cardio: 'minutos', alongamento: 'minutos' };

/** Esforço a partir do qual a série conta na força. */
export const ESFORCO_QUE_CONTA = 7;
/** Até quantos dias para trás a "última vez" olha. */
export const DIAS_DA_ULTIMA_VEZ = 90;
/** Segundos por repetição, quando a série é por repetições (a mesma estimativa do tempo ativo). */
const SEGUNDOS_POR_REPETICAO = 4;

export interface ContaDaAba {
  /** Séries (força) ou minutos (os outros), já multiplicados pelo peso. */
  musculos: Partial<Record<MuscleGroupId, number>>;
  /** Por músculo, quanto cada exercício somou nele, pelo nome. */
  exercicios: Partial<Record<MuscleGroupId, Record<string, number>>>;
  /** Séries ou minutos que contariam, mas o exercício não tem perfil. */
  semPerfil: number;
  /** Séries ou minutos que contaram, sem o peso (cada série ou minuto uma vez). */
  feito: number;
}

export interface Corpo {
  forca: ContaDaAba;
  cardio: ContaDaAba;
  alongamento: ContaDaAba;
  relaxamentoMinutos: number;
}

const contaVazia = (): ContaDaAba => ({ musculos: {}, exercicios: {}, semPerfil: 0, feito: 0 });
export const corpoVazio = (): Corpo => ({ forca: contaVazia(), cardio: contaVazia(), alongamento: contaVazia(), relaxamentoMinutos: 0 });

const FORCA: ReadonlySet<WorkoutExerciseCategory> = new Set(['strength', 'hypertrophy', 'calisthenics']);
const CARDIO: ReadonlySet<WorkoutExerciseCategory> = new Set(['running', 'cycling', 'swimming', 'martial_arts', 'conditioning']);

const feita = (serie: WorkoutSet) => serie.completed && !serie.skipped;
const segundos = (serie: WorkoutSet) => serie.measureMode === 'reps' ? (serie.reps ?? 0) * SEGUNDOS_POR_REPETICAO : serie.durationSeconds ?? 0;

/** O dia que conta para uma sessão: quando terminou (ou começou, se não tiver fim). */
export function momentoDaSessao(sessao: Pick<NativeWorkoutSession, 'completedAt' | 'startedAt'>): number {
  const quando = new Date(sessao.completedAt ?? sessao.startedAt).getTime();
  return Number.isFinite(quando) ? quando : NaN;
}

function somar(conta: ContaDaAba, musculos: readonly MusculoComPeso[], quanto: number, nome: string) {
  if (quanto <= 0) return;
  if (!musculos.length) { conta.semPerfil += quanto; return; }
  conta.feito += quanto;
  for (const { musculo, peso } of musculos) {
    conta.musculos[musculo] = (conta.musculos[musculo] ?? 0) + quanto * peso;
    const porExercicio = conta.exercicios[musculo] ??= {};
    porExercicio[nome] = (porExercicio[nome] ?? 0) + quanto * peso;
  }
}

/** Soma um exercício feito numa sessão. */
function contarExercicio(corpo: Corpo, exercicio: WorkoutExercise<'executed'>, definicao: Exercise | undefined, esforcoPadrao: number) {
  const series = exercicio.sets.filter(feita);
  if (!series.length) return;
  const modalidade = exercicio.modality ?? definicao?.modality ?? 'custom';
  const nome = exercicio.exerciseNameSnapshot || definicao?.name || 'Exercício';
  const minutos = series.reduce((soma, serie) => soma + segundos(serie), 0) / 60;
  const seriesQueContam = series.filter(serie => (serie.perceivedExertion ?? esforcoPadrao) >= ESFORCO_QUE_CONTA).length;
  if (definicao?.legacyId && SO_RELAXA.has(definicao.legacyId)) { corpo.relaxamentoMinutos += minutos; return; }
  const perfil = perfilDoExercicio(definicao, exercicio);

  if (modalidade === 'yoga') {
    // Uma postura sem nenhuma das duas listas não tem perfil: conta como alongamento sem perfil.
    if (perfil.trabalha.length) somar(corpo.forca, perfil.trabalha, seriesQueContam, nome);
    if (perfil.alonga.length || !perfil.trabalha.length) somar(corpo.alongamento, perfil.alonga, minutos, nome);
    return;
  }
  if (modalidade === 'mobility') { somar(corpo.alongamento, perfil.alonga.length ? perfil.alonga : perfil.trabalha, minutos, nome); return; }
  if (FORCA.has(modalidade)) { somar(corpo.forca, perfil.trabalha, seriesQueContam, nome); return; }
  if (CARDIO.has(modalidade)) { somar(corpo.cardio, perfil.trabalha, minutos, nome); return; }
  // Treino misto ou criado pela pessoa: série por repetições conta como força; por tempo, como cardio.
  const porRepeticao = series.filter(serie => serie.measureMode === 'reps');
  const porTempo = series.filter(serie => serie.measureMode !== 'reps');
  somar(corpo.forca, perfil.trabalha, porRepeticao.filter(serie => (serie.perceivedExertion ?? esforcoPadrao) >= ESFORCO_QUE_CONTA).length, nome);
  somar(corpo.cardio, perfil.trabalha, porTempo.reduce((soma, serie) => soma + segundos(serie), 0) / 60, nome);
}

/**
 * Dança do Ateliê (ADR-022, fase 4; ligação opcional): os minutos de prática e ensaio de uma arte de dança entram como cardio, só
 * aqui, no desenho do corpo. Não paga nada (a sessão já pagou no Ateliê) e não vira treino. Os pesos são uma estimativa de
 * trabalho de pernas e tronco, sem estudo por trás: ficam fáceis de ajustar.
 */
export interface DancaDoAtelie { momento: number; minutos: number }
export const NOME_DA_DANCA = 'Dança (Ateliê)';
export const PERFIL_DA_DANCA: readonly MusculoComPeso[] = [
  { musculo: 'quadriceps', peso: 1 }, { musculo: 'glutes', peso: 1 }, { musculo: 'calves', peso: 1 },
  { musculo: 'hamstrings', peso: 0.5 }, { musculo: 'core', peso: 0.5 }, { musculo: 'hip_flexors', peso: 0.5 }, { musculo: 'adductors', peso: 0.5 },
];

/** O corpo trabalhado nas sessões concluídas, opcionalmente só entre `inicio` (incluso) e `fim` (excluso). */
export function contarCorpo(sessoes: readonly NativeWorkoutSession[], catalogo: readonly Exercise[], janela?: { inicio: number; fim: number }, danca: readonly DancaDoAtelie[] = []): Corpo {
  const porId = new Map(catalogo.map(item => [item.id, item]));
  const corpo = corpoVazio();
  for (const sessao of sessoes) {
    if (sessao.status !== 'completed') continue;
    if (janela) {
      const quando = momentoDaSessao(sessao);
      if (!(quando >= janela.inicio && quando < janela.fim)) continue;
    }
    const esforcoPadrao = coreLevelToDefaultPerceivedExertion(sessao.effortLevel ?? 1);
    for (const exercicio of sessao.exerciseResults) contarExercicio(corpo, exercicio, porId.get(exercicio.exerciseId), esforcoPadrao);
  }
  for (const aula of danca) {
    if (janela && !(aula.momento >= janela.inicio && aula.momento < janela.fim)) continue;
    somar(corpo.cardio, PERFIL_DA_DANCA, aula.minutos, NOME_DA_DANCA);
  }
  return corpo;
}

/** Total da aba: a soma de todos os músculos (a base do percentual). */
export const totalDaAba = (conta: ContaDaAba): number => Object.values(conta.musculos).reduce((soma, valor) => soma + (valor ?? 0), 0);

/** O músculo como fatia do total da aba, de 0 a 100. */
export function fatiaDoMusculo(conta: ContaDaAba, musculo: MuscleGroupId): number {
  const total = totalDaAba(conta);
  return total ? ((conta.musculos[musculo] ?? 0) / total) * 100 : 0;
}

export type NivelDoMusculo = 'nada' | 'pouco' | 'medio' | 'muito';

/** Quatro níveis relativos ao músculo mais trabalhado do período, sem meta. */
export function nivelDoMusculo(valor: number, maximo: number): NivelDoMusculo {
  if (!(valor > 0) || !(maximo > 0)) return 'nada';
  const proporcao = valor / maximo;
  return proporcao <= 1 / 3 ? 'pouco' : proporcao <= 2 / 3 ? 'medio' : 'muito';
}

const DIA = 86_400_000;
const somarDias = (momento: number, dias: number) => { const data = new Date(momento); data.setDate(data.getDate() + dias); return data.getTime(); };
const inicioDoDia = (momento: Date) => new Date(momento.getFullYear(), momento.getMonth(), momento.getDate()).getTime();

export interface CorpoDoPeriodo {
  inicio: number;
  /** Fim da janela que conta: o fim do período, ou o fim de hoje se o período está em andamento. */
  fim: number;
  emAndamento: boolean;
  atual: Corpo;
  /** O período anterior, só o mesmo trecho quando o atual está em andamento. */
  anterior: Corpo;
  inicioAnterior: number;
  fimAnterior: number;
  /** Por aba e músculo, o último momento (até 90 dias para trás) em que ele somou algo. */
  ultimaVez: Record<AbaDoCorpo, Partial<Record<MuscleGroupId, number>>>;
}

/**
 * A semana ou o mês de calendário que contém `now`, respeitando o início de semana, comparado com o anterior.
 * Com o período em andamento, a comparação usa o mesmo trecho do anterior (do 1º dia até o dia equivalente a hoje).
 */
export function corpoDoPeriodo(sessoes: readonly NativeWorkoutSession[], catalogo: readonly Exercise[], opcoes: { granularity: 'week' | 'month'; now: Date; weekStartsOn?: 0 | 1; danca?: readonly DancaDoAtelie[] }): CorpoDoPeriodo {
  const [previo, corrente] = periodWindows({ granularity: opcoes.granularity, count: 2, now: opcoes.now, weekStartsOn: opcoes.weekStartsOn });
  const amanha = somarDias(inicioDoDia(opcoes.now), 1);
  const emAndamento = amanha < corrente.end;
  const fim = Math.min(corrente.end, amanha);
  const diasCorridos = Math.round((fim - corrente.start) / DIA);
  const fimAnterior = emAndamento ? Math.min(previo.end, somarDias(previo.start, diasCorridos)) : previo.end;

  const ultimaVez: CorpoDoPeriodo['ultimaVez'] = { forca: {}, cardio: {}, alongamento: {} };
  const desde = somarDias(inicioDoDia(opcoes.now), -DIAS_DA_ULTIMA_VEZ);
  for (const sessao of sessoes) {
    const quando = momentoDaSessao(sessao);
    if (sessao.status !== 'completed' || !(quando >= desde && quando < amanha)) continue;
    const corpo = contarCorpo([sessao], catalogo);
    for (const aba of ABAS_DO_CORPO) {
      for (const [musculo, valor] of Object.entries(corpo[aba].musculos) as Array<[MuscleGroupId, number]>) {
        if (valor > 0 && quando > (ultimaVez[aba][musculo] ?? -Infinity)) ultimaVez[aba][musculo] = quando;
      }
    }
  }

  for (const aula of opcoes.danca ?? []) {
    if (aula.minutos > 0 && aula.momento >= desde && aula.momento < amanha) {
      for (const { musculo } of PERFIL_DA_DANCA) if (aula.momento > (ultimaVez.cardio[musculo] ?? -Infinity)) ultimaVez.cardio[musculo] = aula.momento;
    }
  }

  return {
    inicio: corrente.start, fim, emAndamento,
    atual: contarCorpo(sessoes, catalogo, { inicio: corrente.start, fim }, opcoes.danca),
    anterior: contarCorpo(sessoes, catalogo, { inicio: previo.start, fim: fimAnterior }, opcoes.danca),
    inicioAnterior: previo.start, fimAnterior, ultimaVez,
  };
}
