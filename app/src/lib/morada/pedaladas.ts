/**
 * As pedaladas do Treinos que alimentam o km da bike (ADR-026, fase 3b). A Morada só lê: pedalar paga no Treinos. Só entra a
 * pedalada ao ar livre com distância informada; bicicleta ergométrica e spinning ficam de fora. Com uma bike, o km entra sozinho;
 * com mais de uma, a pessoa escolhe a bike na Garagem (`RegistroDePedalada`). Puro.
 */
import { dailyDateKey } from '../cycles/daily-tracking';
import type { NativeWorkoutSession } from '@/types/workout';
import type { Bem, RegistroDaMorada, RegistroDePedalada } from './tipos';

export interface Pedalada { ref: string; dia: string; km: number; nome: string }
export interface PedaladaDaBike { dia: string; km: number }

const EM_CASA = /ergom[eé]tric|indoor|spinning|estacion[aá]ri|rolo|simulador/i;

/** As pedaladas ao ar livre das sessões concluídas, com o km informado nas séries feitas. */
export function pedaladasDoTreino(sessoes: readonly Pick<NativeWorkoutSession, 'id' | 'status' | 'startedAt' | 'completedAt' | 'exerciseResults'>[] | undefined): Pedalada[] {
  const lista: Pedalada[] = [];
  for (const sessao of sessoes ?? []) {
    if (sessao.status !== 'completed') continue;
    const quando = new Date(sessao.completedAt ?? sessao.startedAt);
    if (Number.isNaN(quando.getTime())) continue;
    for (const exercicio of sessao.exerciseResults ?? []) {
      if (exercicio.modality !== 'cycling' || EM_CASA.test(exercicio.exerciseNameSnapshot ?? '')) continue;
      const metros = (exercicio.sets ?? []).reduce((soma, serie) => soma + (serie.completed && !serie.skipped && serie.distanceMeters && serie.distanceMeters > 0 ? serie.distanceMeters : 0), 0);
      if (metros > 0) lista.push({ ref: `${sessao.id}:${exercicio.id}`, dia: dailyDateKey(quando), km: Math.round(metros) / 1000, nome: exercicio.exerciseNameSnapshot });
    }
  }
  return lista.sort((a, b) => a.dia < b.dia ? -1 : a.dia > b.dia ? 1 : a.ref < b.ref ? -1 : 1);
}

export const bikesDe = (itens: readonly { kind: string }[]): Bem[] =>
  (itens as readonly Partial<Bem>[]).filter((item): item is Bem => item.kind === 'bem' && item.tipo === 'bike' && !item.arquivado);

export const atribuicoes = (registros: readonly RegistroDaMorada[]): Map<string, RegistroDePedalada> =>
  new Map(registros.filter((item): item is RegistroDePedalada => item.kind === 'pedalada').map(item => [item.ref, item]));

/**
 * Os km que contam para uma bike: com uma bike só, todas as pedaladas depois do cadastro; com mais de uma, as que a pessoa
 * atribuiu a ela (a atribuição vale para qualquer dia).
 */
export function pedaladasDaBike(pedaladas: readonly Pedalada[], registros: readonly RegistroDaMorada[], bikes: readonly Bem[], bem: Pick<Bem, 'id' | 'cadastro'>): PedaladaDaBike[] {
  if (bikes.length <= 1) return pedaladas.filter(pedalada => pedalada.dia >= bem.cadastro).map(({ dia, km }) => ({ dia, km }));
  const dadas = atribuicoes(registros);
  return pedaladas.filter(pedalada => dadas.get(pedalada.ref)?.paiId === bem.id).map(({ dia, km }) => ({ dia, km }));
}

/** As pedaladas que esperam uma bike: só existem quando há mais de uma. Das mais novas para as mais antigas. */
export function pedaladasSemBike(pedaladas: readonly Pedalada[], registros: readonly RegistroDaMorada[], bikes: readonly Bem[]): Pedalada[] {
  if (bikes.length <= 1) return [];
  const dadas = atribuicoes(registros), desde = bikes.map(bike => bike.cadastro).sort()[0];
  return pedaladas.filter(pedalada => pedalada.dia >= desde && !dadas.has(pedalada.ref)).sort((a, b) => a.dia < b.dia ? 1 : a.dia > b.dia ? -1 : 0);
}

/** O que a bike andou de pedalada: km por dia nos últimos 60 dias, para projetar o vencimento. */
export function kmPorDiaDaBike(pedaladas: readonly PedaladaDaBike[], hoje: string, janela = 60): number | null {
  const inicio = new Date(`${hoje}T12:00:00Z`); inicio.setUTCDate(inicio.getUTCDate() - janela);
  const corte = inicio.toISOString().slice(0, 10);
  const km = pedaladas.filter(pedalada => pedalada.dia > corte && pedalada.dia <= hoje).reduce((soma, pedalada) => soma + pedalada.km, 0);
  return km > 0 ? km / janela : null;
}
