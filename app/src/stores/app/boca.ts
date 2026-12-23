/**
 * A boca na Enfermaria (ADR-027; Matheus, 22/12/2026): os dentes, em `saudeItens`, e a rotina, em ciclos comuns com meta no dia.
 *
 * Dente é só registro e nunca paga. Escovar e passar fio pagam pela conclusão do ciclo, uma vez no dia, ao chegar à meta; tanto
 * faz marcar aqui ou nos Ciclos.
 *
 * Fase 2: aparelho e planos também são só registro. O que se repete por causa do aparelho é ciclo comum, sem regra nova.
 * Fase 3: fotos do sorriso, também só registro. Apagar devolve os arquivos, para a tela tirá-los do servidor.
 */
import { dailyDateKey, dailyQuantity } from '@/lib/cycles/daily-tracking';
import { depoisDaIda, idDoDente, prepararDente, registroDoDente, type DadosDoDente, type FeitoNaIda } from '@/lib/enfermaria/dentes';
import {
  aparelhosEmUso, conferirAparelho, conferirPlano, dentesDepoisDoPlano, faseDoAparelho, prepararAparelho, prepararPlano,
} from '@/lib/enfermaria/planos';
import { MODULO_DA_ENFERMARIA, foiNoDia, meioDia, somarDias, type CicloLido } from '@/lib/enfermaria/regras';
import {
  CUIDADOS_DA_BOCA, INTERVALO_MAXIMO, INTERVALO_MINIMO, META_MAXIMA, REF_DO_ALINHADOR, SUBAREA_BUCAL, TROCA_DO_ALINHADOR, UNIDADE_DA_BOCA,
  cicloDoAlinhador, cicloDoCuidado, cuidadoDoCiclo, cuidadosPara, estaLigado, metaDaBoca, metaValida, refDoCuidado, vezesNoDia, type CuidadoDaBocaId,
} from '@/lib/enfermaria/rotina-da-boca';
import { arquivosDoSorriso, conferirFotoDoSorriso } from '@/lib/enfermaria/sorriso';
import { aparelhosDe, fotosDoSorrisoDe, planosDe, type Aparelho, type EtapaDoPlano, type FotoDoSorriso, type Plano, type SituacaoDoPlano } from '@/lib/enfermaria/tipos';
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
  /** Sem histórico, o ciclo é apagado; com histórico, a agenda termina ontem e o que já pagou fica. */
  const encerrar = (habit: Habit) => {
    if (!habit.completions?.length && !habit.dailyEntries?.length) get().deleteHabit(habit.id);
    else get().updateHabit(habit.id, { recurrenceConfig: { ...habit.recurrenceConfig, until: somarDias(dailyDateKey(new Date()), -1) } });
  };
  const exigirPlano = (id: string): Plano => {
    const plano = planosDe(get().saudeItens).find(p => p.id === id);
    if (!plano) throw new Error('Este plano não está mais aqui.');
    return plano;
  };
  /** Sem o aparelho em uso, os cuidados que só existiam por causa dele param. O histórico fica. */
  const pararOsDoAparelho = () => {
    const hoje = dailyDateKey(new Date()), emUso = aparelhosEmUso(get().saudeItens).map(a => a.aparelho), cabem = cuidadosPara(emUso);
    for (const cuidado of CUIDADOS_DA_BOCA) {
      const habit = cicloDoCuidado(get().habits, cuidado.id);
      if (habit && !cabem.includes(cuidado) && estaLigado(habit, hoje)) encerrar(habit);
    }
    const alinhador = cicloDoAlinhador(get().habits);
    if (alinhador && !emUso.includes('alinhador') && estaLigado(alinhador, hoje)) encerrar(alinhador);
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
      encerrar(exigir(id));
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

    /** Cria ou muda um plano. Só registro: não paga nem mexe no dente. */
    guardarPlano: (plano: Plano): void => {
      const erro = conferirPlano(plano);
      if (erro) throw new Error(erro);
      get().guardarItemDaEnfermaria(prepararPlano(plano, dailyDateKey(new Date())));
    },
    mudarSituacaoDoPlano: (id: string, situacao: SituacaoDoPlano): void => get().guardarPlano({ ...exigirPlano(id), situacao, fechadoEm: undefined }),
    mudarEtapaDoPlano: (id: string, etapaId: string, mudanca: Partial<Pick<EtapaDoPlano, 'feita' | 'previsao' | 'atendimentoId'>>): void => {
      const plano = exigirPlano(id);
      get().guardarPlano({ ...plano, etapas: plano.etapas?.map(e => e.id === etapaId ? { ...e, ...mudanca } : e) });
    },
    /** A pessoa confirmou que terminou. Com `anotar`, o resultado entra em cada dente. Não paga. */
    concluirPlano: (id: string, anotar: boolean): void => {
      const plano = exigirPlano(id), hoje = dailyDateKey(new Date());
      if (anotar) for (const { numero, dados } of dentesDepoisDoPlano(get().saudeItens, plano, hoje)) get().guardarDente(numero, dados);
      get().guardarPlano({ ...plano, situacao: 'feito', fechadoEm: hoje });
    },
    /** As idas ligadas às etapas ficam: são atendimentos como os outros. */
    apagarPlano: (id: string): void => set(state => ({ saudeItens: state.saudeItens.filter(item => item.id !== id || !planosDe([item]).length) })),

    /** Aparelho é só registro. Quando nenhum do tipo está mais em uso, os cuidados dele param. */
    guardarAparelho: (aparelho: Aparelho): void => {
      const erro = conferirAparelho(aparelho, dailyDateKey(new Date()));
      if (erro) throw new Error(erro);
      const antes = aparelhosDe(get().saudeItens).find(a => a.id === aparelho.id);
      get().guardarItemDaEnfermaria(prepararAparelho(aparelho));
      if (antes && faseDoAparelho(antes) === 'em_uso') pararOsDoAparelho();
    },
    apagarAparelho: (id: string): void => {
      set(state => ({ saudeItens: state.saudeItens.filter(item => item.id !== id || !aparelhosDe([item]).length) }));
      pararOsDoAparelho();
    },

    guardarFotoDoSorriso: (foto: Pick<FotoDoSorriso, 'sorriso' | 'arquivo' | 'dia'>): void => {
      const erro = conferirFotoDoSorriso(foto, dailyDateKey(new Date()));
      if (erro) throw new Error(erro);
      get().guardarItemDaEnfermaria({ id: `sorriso:${crypto.randomUUID()}`, kind: 'parte', parte: 'boca-dentes', sorriso: foto.sorriso, dia: foto.dia, arquivo: foto.arquivo, criada: new Date().toISOString() });
    },
    apagarFotosDoSorriso: (ids: readonly string[]): string[] => {
      const saem = fotosDoSorrisoDe(get().saudeItens).filter(f => ids.includes(f.id));
      set(state => ({ saudeItens: state.saudeItens.filter(item => !saem.some(f => f.id === item.id)) }));
      return arquivosDoSorriso(saem);
    },

    /** "A cada N dias, da última vez", como ciclo comum. `proxima` só vale enquanto não houve nenhuma troca. */
    ligarTrocaDoAlinhador: (cadaDias: number, proxima?: string): void => {
      if (!Number.isInteger(cadaDias) || cadaDias < INTERVALO_MINIMO || cadaDias > INTERVALO_MAXIMO) throw new Error(`A troca do alinhador vai de ${INTERVALO_MINIMO} a ${INTERVALO_MAXIMO} dias.`);
      const hoje = dailyDateKey(new Date()), existente = cicloDoAlinhador(get().habits), anchor = proxima || existente?.recurrenceConfig?.anchor || somarDias(hoje, cadaDias);
      const recurrenceConfig = { everyDays: cadaDias, fromLast: true, anchor };
      if (existente) get().updateHabit(existente.id, { recurrenceConfig });
      else get().addHabit({
        title: TROCA_DO_ALINHADOR, description: '', areaId: 'area-saude-fisica', subareaId: SUBAREA_BUCAL, elementId: 'terra', recurrenceType: 'INTERVAL', recurrenceConfig,
        sourceModule: MODULO_DA_ENFERMARIA, sourceRefId: REF_DO_ALINHADOR, effortLevel: 1, plannedTimeMinutes: 0, startDate: meioDia(hoje),
      });
    },
    desligarTrocaDoAlinhador: (): void => { const habit = cicloDoAlinhador(get().habits); if (habit) encerrar(habit); },
    /** Troquei, ou desfazer a de hoje. É a mesma conclusão que a caixinha dos Ciclos. */
    trocarAlinhador: (trocou: boolean): void => {
      const habit = cicloDoAlinhador(get().habits), hoje = dailyDateKey(new Date());
      if (!habit) throw new Error('A troca do alinhador não está na sua rotina.');
      const feito = foiNoDia(habit as unknown as CicloLido, hoje);
      if (trocou && !feito) get().completeHabit(habit.id, 0, meioDia(hoje));
      else if (!trocou && feito) get().uncompleteHabit(habit.id, meioDia(hoje));
    },
  };
}
