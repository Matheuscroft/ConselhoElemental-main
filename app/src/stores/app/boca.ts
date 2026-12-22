/**
 * A boca na Enfermaria (ADR-027; Matheus, 22/12/2026): os dentes, em `saudeItens`, e a rotina, em ciclos comuns com meta no dia.
 *
 * Dente é só registro e nunca paga. Escovar e passar fio pagam pela conclusão do ciclo, uma vez no dia, ao chegar à meta; tanto
 * faz marcar aqui ou nos Ciclos.
 */
import { dailyDateKey, dailyQuantity } from '@/lib/cycles/daily-tracking';
import { depoisDaIda, idDoDente, prepararDente, registroDoDente, type DadosDoDente, type FeitoNaIda } from '@/lib/enfermaria/dentes';
import { MODULO_DA_ENFERMARIA, meioDia, somarDias } from '@/lib/enfermaria/regras';
import {
  CUIDADOS_DA_BOCA, META_MAXIMA, SUBAREA_BUCAL, UNIDADE_DA_BOCA, cicloDoCuidado, cuidadoDoCiclo, metaDaBoca, metaValida, refDoCuidado, vezesNoDia, type CuidadoDaBocaId,
} from '@/lib/enfermaria/rotina-da-boca';
import type { Habit } from '@/types';
import { isHabitCompletedOnDate } from './helpers';
import type { StoreGet, StoreSet } from './types';

export function createBocaSlice(set: StoreSet, get: StoreGet) {
  const ler = (id: string) => get().habits.find(h => h.id === id);
  const exigir = (id: CuidadoDaBocaId): Habit => {
    const habit = cicloDoCuidado(get().habits, id);
    if (!habit) throw new Error('Este hábito não está na sua rotina.');
    return habit;
  };
  /** A conclusão acompanha a meta do dia: chegar conclui, voltar abaixo desfaz. */
  const acertar = (habitId: string, dia: Date) => {
    const habit = ler(habitId);
    if (!habit) return;
    const chegou = vezesNoDia(habit, dia) >= metaDaBoca(habit, dia), feito = isHabitCompletedOnDate(habit, dia);
    if (chegou && !feito) get().completeHabit(habit.id, 0, dia);
    else if (!chegou && feito) get().uncompleteHabit(habit.id, dia);
  };
  const somar = (habit: Habit, dia: Date, vezes = 1, doCiclo = false) => get().recordHabitQuantity(habit.id, dia, { quantity: vezes, target: metaDaBoca(habit, dia), ...(doCiclo ? { fromCheck: true } : {}) });

  return {
    /** Põe o hábito na rotina ou muda quantas vezes. Vale de hoje em diante; ligar de novo reabre o mesmo ciclo. */
    ligarCuidadoDaBoca: (id: CuidadoDaBocaId, meta: number): void => {
      const cuidado = CUIDADOS_DA_BOCA.find(c => c.id === id);
      if (!cuidado || !metaValida(meta)) throw new Error(`Escolha de 1 a ${META_MAXIMA} vezes por dia.`);
      const hoje = new Date(), dailyTracking = { target: meta, step: 1, unit: UNIDADE_DA_BOCA }, existente = cicloDoCuidado(get().habits, id);
      if (!existente) {
        const novo = get().addHabit({
          title: cuidado.nome, description: '', areaId: 'area-saude-fisica', subareaId: SUBAREA_BUCAL, elementId: 'terra', recurrenceType: 'DAILY',
          sourceModule: MODULO_DA_ENFERMARIA, sourceRefId: refDoCuidado(id), effortLevel: 1, plannedTimeMinutes: 0, startDate: meioDia(dailyDateKey(hoje)),
        });
        get().updateHabit(novo.id, { dailyTracking });
        return;
      }
      const recurrenceConfig = { ...existente.recurrenceConfig }, chave = dailyDateKey(hoje);
      delete recurrenceConfig.until;
      get().updateHabit(existente.id, { recurrenceConfig, dailyTracking,
        dailyEntries: (existente.dailyEntries ?? []).map(e => e.dateKey === chave && e.target !== undefined ? { ...e, target: meta } : e) });
      // Uma meta menor pode já estar cumprida; uma maior não tira o que o dia já concluiu.
      const agora = ler(existente.id)!;
      if (vezesNoDia(agora, hoje) >= meta && !isHabitCompletedOnDate(agora, hoje)) get().completeHabit(agora.id, 0, hoje);
    },

    /** Sai da rotina. Sem histórico, o ciclo é apagado; com histórico, a agenda termina ontem e o que já pagou fica. */
    desligarCuidadoDaBoca: (id: CuidadoDaBocaId): void => {
      const habit = exigir(id);
      if (!habit.completions?.length && !habit.dailyEntries?.length) { get().deleteHabit(habit.id); return; }
      get().updateHabit(habit.id, { recurrenceConfig: { ...habit.recurrenceConfig, until: somarDias(dailyDateKey(new Date()), -1) } });
    },

    /** Mais uma vez no dia. */
    marcarCuidadoDaBoca: (id: CuidadoDaBocaId, dia: Date = new Date()): void => {
      const habit = exigir(id);
      somar(habit, dia);
      acertar(habit.id, dia);
    },

    /** Tira a última do dia. */
    desmarcarCuidadoDaBoca: (id: CuidadoDaBocaId, dia: Date = new Date()): void => {
      const habit = exigir(id), ultima = dailyQuantity(habit.dailyEntries ?? [], dia, UNIDADE_DA_BOCA).items.at(-1);
      if (!ultima) { if (isHabitCompletedOnDate(habit, dia)) get().uncompleteHabit(habit.id, dia); return; }
      get().removeHabitQuantity(habit.id, ultima.id);
      // O que a caixinha dos Ciclos somou de uma vez sai uma por uma.
      if (ultima.quantity > 1) get().recordHabitQuantity(habit.id, dia, { quantity: ultima.quantity - 1, target: ultima.target, fromCheck: true });
      acertar(habit.id, dia);
    },

    /** A caixinha do cartão nos Ciclos: marca de uma vez o que falta para a meta. */
    concluirCicloDaBoca: (habitId: string, dia: Date, minutos: number, medido?: { timedSeconds?: number }): void => {
      const habit = ler(habitId);
      if (!habit || !cuidadoDoCiclo(habit)) return;
      const falta = metaDaBoca(habit, dia) - vezesNoDia(habit, dia);
      if (falta > 0) somar(habit, dia, falta, true);
      if (!isHabitCompletedOnDate(ler(habitId)!, dia)) get().completeHabit(habitId, minutos, dia, medido);
    },

    /** Desmarcar no cartão: sai o que a caixinha somou; se a meta ainda se cumpre só com o que foi marcado à mão, sai a última. */
    desfazerCicloDaBoca: (habitId: string, dia: Date): void => {
      const habit = ler(habitId);
      if (!habit || !cuidadoDoCiclo(habit)) return;
      const doDia = dailyQuantity(habit.dailyEntries ?? [], dia, UNIDADE_DA_BOCA).items, meta = metaDaBoca(habit, dia);
      doDia.filter(e => e.fromCheck).forEach(e => get().removeHabitQuantity(habitId, e.id));
      const aMao = doDia.filter(e => !e.fromCheck);
      while (aMao.length >= meta) get().removeHabitQuantity(habitId, aMao.pop()!.id);
      if (isHabitCompletedOnDate(ler(habitId)!, dia)) get().uncompleteHabit(habitId, dia);
    },

    /** O estado de um dente. Sem nada a dizer, o registro sai. Não paga. */
    guardarDente: (numero: number, dados: DadosDoDente): void => {
      const registro = prepararDente(numero, dados), id = idDoDente(numero);
      if (registro) get().guardarItemDaEnfermaria(registro);
      else set(state => ({ saudeItens: state.saudeItens.filter(item => item.id !== id) }));
    },

    /** "Fizeram algo nestes dentes?": entra em cada um, com o dia e a ida. Não paga: a ida já pagou no "Fui". */
    anotarFeitosDaIda: (dentes: readonly number[], feitos: readonly FeitoNaIda[], dia: string, atendimentoId: string): void => {
      if (feitos.length) for (const numero of dentes) get().guardarDente(numero, depoisDaIda(registroDoDente(get().saudeItens, numero), feitos, dia, atendimentoId));
    },
  };
}
