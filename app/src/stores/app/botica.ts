/**
 * Módulo Botica, fase 1: itens, compras, usos avulsos e pulos em `user.botica` (perfil);
 * as doses tomadas são `dailyEntries` do ciclo do item (um modelo de hábito, uma persistência).
 * Todas as doses do dia marcadas concluem o ciclo pelas regras comuns; desmarcar uma desfaz.
 * É código do módulo: chama as ações do Core, e o Core não importa nada daqui.
 */
import {
  UNIDADE_DOSE, readBoticaSettings, validarItem, validarDose, validarQuantidade,
  pausadoAgora, frascoAberto, formaDe, type BoticaSettings, type FrascoBotica, type EntradaItem, type ItemBotica,
} from '@/lib/botica/itens';
import { chaveDaDose, chaveDoUso, diaAceitaLancamento } from '@/lib/alimentacao/da-botica';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { useMesaStore } from '../mesaStore';
import { dateFromInput } from '@/lib/temporal/recurrence';
import { agendaDoCiclo, dosesPorDia, pontosDoItem } from '@/lib/botica/itens';
import { horariosNoDia } from '@/lib/botica/fases';
import type { Habit, HabitDailyEntry } from '@/types';
import { isHabitCompletedOnDate } from './helpers';
import type { StoreGet, StoreSet } from './types';

/** O ciclo do item: o primeiro hábito raiz que o módulo criou para ele. */
export const findBoticaHabit = (habits: readonly Habit[], itemId: string): Habit | undefined =>
  habits.find(habit => habit.sourceModule === 'modulo_botica' && habit.sourceRefId === itemId && !habit.parentId);

const dateFromKey = (key: string) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d, 12); };

export function createBoticaSlice(_set: StoreSet, get: StoreGet) {
  const settings = (): BoticaSettings => readBoticaSettings(get().user.botica);
  const save = (next: BoticaSettings) => get().updateUser({ botica: next });
  const itemOf = (id: string): ItemBotica => {
    const item = settings().itens.find(entry => entry.id === id);
    if (!item) throw new Error('Item não encontrado.');
    return item;
  };

  /** Ciclos criados antes da regra (ou vindos de um aparelho antigo) passam a valer o que o item vale. Conclusões passadas não mudam. */
  const alinharPontos = () => {
    for (const item of settings().itens) {
      const habit = findBoticaHabit(get().habits, item.id);
      if (!habit || item.necessario) continue;
      const pontos = pontosDoItem(item);
      if (habit.plannedPoints !== pontos || habit.baseValue !== pontos) get().updateHabit(habit.id, { plannedPoints: pontos, baseValue: pontos });
    }
  };

  /** Item ligado ao Caldeirão: a tela pergunta se lança. Nada entra sozinho. */
  const perguntarDaMesa = (item: ItemBotica, chave: string, dia: string) => {
    if (item.mesa && diaAceitaLancamento(dia) && !get().foodEntries.some(entry => entry.dose === chave)) {
      useMesaStore.getState().perguntar({ chave, itemId: item.id, dia });
    }
  };
  const tirarDaMesa = (chave: string) => {
    useMesaStore.getState().descartar(chave);
    get().removeDoseFoods(chave);
  };

  /** Conclusão acompanha as doses: todas marcadas concluem o dia; desmarcar uma desfaz. */
  const settleDay = (itemId: string, date: Date) => {
    alinharPontos();
    const habit = findBoticaHabit(get().habits, itemId);
    if (!habit?.dailyTracking) return;
    const key = dailyDateKey(date);
    const taken = (habit.dailyEntries ?? []).filter(entry => entry.dateKey === key && entry.unit === UNIDADE_DOSE).length;
    const completed = isHabitCompletedOnDate(habit, date);
    if (taken >= habit.dailyTracking.target && taken > 0 && !completed) get().completeHabit(habit.id, 0, date);
    else if (taken < habit.dailyTracking.target && completed) get().uncompleteHabit(habit.id, date);
  };

  /** Cria ou atualiza o ciclo do item agendado; "quando necessário" não tem ciclo. Nunca apaga o ciclo. */
  const syncHabit = (item: ItemBotica) => {
    const existing = findBoticaHabit(get().habits, item.id);
    if (item.necessario) return;
    // Arquivar ou pausar encerra a agenda ontem: o ciclo sai da rotina sem apagar o histórico de conclusões.
    const ontem = new Date(); ontem.setDate(ontem.getDate() - 1);
    const patch = {
      title: item.nome, areaId: item.areaId, subareaId: item.subareaId, recurrenceType: item.recurrenceType,
      recurrenceConfig: item.arquivado || pausadoAgora(item) ? { ...agendaDoCiclo(item), until: dailyDateKey(ontem) } : agendaDoCiclo(item), startDate: dateFromInput(item.inicio) ?? new Date(),
      dailyTracking: { target: dosesPorDia(item), step: 1, unit: UNIDADE_DOSE },
      plannedPoints: pontosDoItem(item), baseValue: pontosDoItem(item),
    };
    if (existing) { get().updateHabit(existing.id, patch); return; }
    const habit = get().addHabit({
      ...patch, description: 'Doses marcadas na Botica.', sourceModule: 'modulo_botica', sourceRefId: item.id, effortLevel: 1,
    });
    get().updateHabit(habit.id, { dailyTracking: patch.dailyTracking });
  };

  return {
    boticaSettings: settings,
    alinharPontosDaBotica: alinharPontos,

    saveBoticaItem: (entrada: EntradaItem, id?: string): ItemBotica => {
      const current = settings();
      const previous = id ? current.itens.find(entry => entry.id === id) : undefined;
      if (id && !previous) throw new Error('Item não encontrado.');
      if (previous && previous.necessario !== entrada.necessario) throw new Error('Para trocar entre agenda e "quando necessário", crie outro item.');
      const valid = validarItem(entrada, () => crypto.randomUUID());
      const item: ItemBotica = { ...valid, id: previous?.id ?? crypto.randomUUID(), ...(previous?.arquivado ? { arquivado: true, ...(previous.arquivadoEm ? { arquivadoEm: previous.arquivadoEm } : {}) } : {}), ...(previous?.pausas ? { pausas: previous.pausas } : {}) };
      save({ ...current, itens: previous ? current.itens.map(entry => entry.id === item.id ? item : entry) : [...current.itens, item] });
      syncHabit(item);
      return item;
    },

    setBoticaItemArchived: (itemId: string, arquivado: boolean) => {
      const current = settings();
      const item = { ...itemOf(itemId), ...(arquivado ? { arquivado: true, arquivadoEm: dailyDateKey(new Date()) } : {}) };
      if (!arquivado) { delete item.arquivado; delete item.arquivadoEm; }
      save({ ...current, itens: current.itens.map(entry => entry.id === itemId ? item : entry) });
      syncHabit(item);
    },

    /** Pausa o tratamento a partir de hoje (as doses somem da rotina) ou retoma. O histórico anterior fica como está. */
    setBoticaItemPaused: (itemId: string, pausar: boolean) => {
      const current = settings();
      const item = itemOf(itemId);
      if (item.necessario || item.arquivado) throw new Error('Só um item com agenda e ativo pode ser pausado.');
      const hoje = dailyDateKey(new Date());
      const ontem = new Date(); ontem.setDate(ontem.getDate() - 1);
      let pausas = [...(item.pausas ?? [])];
      if (pausar) {
        if (pausadoAgora(item)) throw new Error('Este item já está pausado.');
        pausas.push({ de: hoje });
      } else {
        const aberta = pausas.findIndex(p => p.ate === undefined);
        if (aberta < 0) throw new Error('Este item não está pausado.');
        // Pausa aberta hoje mesmo e desfeita hoje não deixa rastro.
        if (pausas[aberta].de >= hoje) pausas = pausas.filter((_, i) => i !== aberta);
        else pausas[aberta] = { de: pausas[aberta].de, ate: dailyDateKey(ontem) };
      }
      const next: ItemBotica = { ...item, ...(pausas.length ? { pausas } : {}) };
      if (!pausas.length) delete next.pausas;
      save({ ...current, itens: current.itens.map(entry => entry.id === itemId ? next : entry) });
      syncHabit(next);
    },

    /** Marca a dose do dia. `recordedAt` permite "tomei em outro horário". Marcar de novo a mesma dose não duplica. */
    takeBoticaDose: (itemId: string, doseId: string, date: Date = new Date(), recordedAt?: Date): string => {
      const item = itemOf(itemId), horario = horariosNoDia(item, dailyDateKey(date)).find(entry => entry.id === doseId);
      const habit = findBoticaHabit(get().habits, itemId);
      if (!horario || !habit || item.arquivado || pausadoAgora(item)) throw new Error('Esta dose não está na agenda.');
      const key = dailyDateKey(date);
      const already = habit.dailyEntries?.find(entry => entry.dateKey === key && entry.doseId === doseId);
      if (already) return already.id;
      const entry: HabitDailyEntry = {
        id: crypto.randomUUID(), dateKey: key, quantity: 1, unit: UNIDADE_DOSE, recordedAt: (recordedAt ?? new Date()).toISOString(),
        doseId, amount: horario.dose,
      };
      get().updateHabit(habit.id, { dailyEntries: [...(habit.dailyEntries ?? []), entry] });
      const current = settings();
      if (current.pulos.some(p => p.itemId === itemId && p.doseId === doseId && p.dateKey === key)) {
        save({ ...current, pulos: current.pulos.filter(p => !(p.itemId === itemId && p.doseId === doseId && p.dateKey === key)) });
      }
      settleDay(itemId, date);
      perguntarDaMesa(item, chaveDaDose(itemId, doseId, key), key);
      return entry.id;
    },

    undoBoticaDose: (itemId: string, doseId: string, date: Date = new Date()) => {
      const habit = findBoticaHabit(get().habits, itemId), key = dailyDateKey(date);
      if (habit) get().updateHabit(habit.id, { dailyEntries: (habit.dailyEntries ?? []).filter(entry => !(entry.dateKey === key && entry.doseId === doseId)) });
      const current = settings();
      save({ ...current, pulos: current.pulos.filter(p => !(p.itemId === itemId && p.doseId === doseId && p.dateKey === key)) });
      settleDay(itemId, date);
      tirarDaMesa(chaveDaDose(itemId, doseId, key));
    },

    /** Pular não conta como dose: registra no histórico, não conclui nem desconta do estoque. */
    skipBoticaDose: (itemId: string, doseId: string, date: Date = new Date()) => {
      const item = itemOf(itemId), key = dailyDateKey(date);
      if (!item.horarios.some(entry => entry.id === doseId)) throw new Error('Esta dose não está na agenda.');
      get().undoBoticaDose(itemId, doseId, date);
      const current = settings();
      save({ ...current, pulos: [...current.pulos, { id: crypto.randomUUID(), itemId, doseId, dateKey: key, recordedAt: new Date().toISOString() }] });
    },

    /** Uso avulso ("quando necessário"): desconta do estoque, entra no histórico, não pontua. */
    useBoticaAsNeeded: (itemId: string, dose: number, date: Date = new Date()): string => {
      const item = itemOf(itemId);
      if (!item.necessario) throw new Error('Este item tem agenda; marque as doses no dia.');
      const valid = validarDose(dose, item.forma);
      const current = settings(), uso = { id: crypto.randomUUID(), itemId, dose: valid, dateKey: dailyDateKey(date), recordedAt: new Date().toISOString() };
      save({ ...current, usos: [...current.usos, uso] });
      perguntarDaMesa(item, chaveDoUso(uso.id), uso.dateKey);
      return uso.id;
    },
    undoBoticaUse: (usoId: string) => { const current = settings(); save({ ...current, usos: current.usos.filter(u => u.id !== usoId) }); tirarDaMesa(chaveDoUso(usoId)); },

    /** `validade` (YYYY-MM-DD) é a da embalagem comprada e passa a ser a do item; sem ela, a que estava fica. */
    addBoticaPurchase: (itemId: string, quantidade: number, date: Date = new Date(), validade?: string) => {
      itemOf(itemId);
      if (validade && !dateFromInput(validade)) throw new Error('Escolha uma data de validade válida.');
      const current = settings();
      save({ ...current, itens: validade ? current.itens.map(item => item.id === itemId ? { ...item, validade } : item) : current.itens, lancamentos: [...current.lancamentos, { id: crypto.randomUUID(), itemId, tipo: 'compra', quantidade: validarQuantidade(quantidade), dateKey: dailyDateKey(date), recordedAt: new Date().toISOString() }] });
    },
    /** Acerto manual do estoque: lança a diferença (positiva ou negativa), nunca sobrescreve o histórico. */
    adjustBoticaStock: (itemId: string, diferenca: number, date: Date = new Date()) => {
      itemOf(itemId);
      const current = settings();
      save({ ...current, lancamentos: [...current.lancamentos, { id: crypto.randomUUID(), itemId, tipo: 'ajuste', quantidade: validarQuantidade(diferenca, true), dateKey: dailyDateKey(date), recordedAt: new Date().toISOString() }] });
    },

    /** Frasco novo de um item não contável. Se havia um aberto, ele acaba hoje (e conta na média). */
    openBoticaBottle: (itemId: string, date: Date = new Date()) => {
      const item = itemOf(itemId);
      if (formaDe(item.forma).contavel) throw new Error('Este item tem estoque contado; use "Comprei".');
      const current = settings(), hoje = dailyDateKey(date);
      const aberto = frascoAberto(item, current);
      if (aberto && aberto.abertoEm > hoje) throw new Error('O frasco aberto começou depois de hoje.');
      const novo = { id: crypto.randomUUID(), itemId, abertoEm: hoje, recordedAt: new Date().toISOString() };
      const frascos = current.frascos.map(f => aberto && f.id === aberto.id ? { ...f, acabouEm: hoje, fechadoPor: novo.id } : f);
      save({ ...current, frascos: [...frascos, novo] });
    },
    /** O frasco aberto acabou hoje. */
    finishBoticaBottle: (itemId: string, date: Date = new Date()) => {
      const item = itemOf(itemId), current = settings(), hoje = dailyDateKey(date);
      const aberto = frascoAberto(item, current);
      if (!aberto) throw new Error('Não há frasco aberto para este item.');
      if (aberto.abertoEm > hoje) throw new Error('O frasco aberto começou depois de hoje.');
      save({ ...current, frascos: current.frascos.map(f => f.id === aberto.id ? { ...f, acabouEm: hoje } : f) });
    },
    /** Desfaz o último passo: apaga o frasco aberto (e reabre o que ele fechou) ou reabre o último que acabou. */
    undoBoticaBottle: (itemId: string) => {
      const item = itemOf(itemId), current = settings();
      const reabrir = (f: FrascoBotica): FrascoBotica => { const copia = { ...f }; delete copia.acabouEm; delete copia.fechadoPor; return copia; };
      const aberto = frascoAberto(item, current);
      if (aberto) {
        save({ ...current, frascos: current.frascos.filter(f => f.id !== aberto.id).map(f => f.fechadoPor === aberto.id ? reabrir(f) : f) });
        return;
      }
      const ultimo = current.frascos.filter(f => f.itemId === itemId && f.acabouEm !== undefined)
        .sort((a, b) => (b.acabouEm as string).localeCompare(a.acabouEm as string) || b.recordedAt.localeCompare(a.recordedAt))[0];
      if (!ultimo) throw new Error('Nada para desfazer.');
      save({ ...current, frascos: current.frascos.map(f => f.id === ultimo.id ? reabrir(f) : f) });
    },
    boticaDateFromKey: dateFromKey,
  };
}
