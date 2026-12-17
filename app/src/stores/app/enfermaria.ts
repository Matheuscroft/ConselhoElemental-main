/**
 * Enfermaria, fase 1 (ADR-020; Matheus, 17/12/2026). Problemas e profissionais em `saudeItens`; atendimentos, dias
 * dos ciclos e notas em `saudeRegistros`.
 *
 * Pontos só pelas regras que já existem: o atendimento único que paga (consulta, retorno, exame, sessão) tem um
 * encargo comum; o que se repete tem um ciclo comum de base 5, sem tempo previsto. "Fui" conclui um ou outro.
 * Problema, nota, procedimento e pronto atendimento não pagam. Nada aqui mexe em Prana.
 */
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import {
  BASE_DA_CONSULTA, MODULO_DA_ENFERMARIA, areaDoAtendimento, cicloDoAtendimento, encargoDe, foiNoDia, meioDia,
  pagaComPontos, semProblema, semProfissional, somarDias, tituloDoAtendimento, type CicloLido,
} from '@/lib/enfermaria/regras';
import {
  atendimentosDe, ehDiaDoCiclo, idDoDiaDoCiclo, problemasDe,
  type Atendimento, type DiaDoCiclo, type ItemDaEnfermaria, type Nota, type RegistroDaEnfermaria,
} from '@/lib/enfermaria/tipos';
import type { Habit, RecurrenceConfig, RecurrenceType } from '@/types';
import type { StoreGet, StoreSet } from './types';

export type RespostaDoAtendimento = 'fui' | 'nao_fui' | 'cancelado';
export interface AgendaDoAtendimento { type: RecurrenceType; config: RecurrenceConfig }

const hoje = () => dailyDateKey(new Date());
const trocar = <T extends { id: string }>(lista: readonly T[], novo: T) =>
  lista.some(item => item.id === novo.id) ? lista.map(item => item.id === novo.id ? novo : item) : [...lista, novo];
/** Tira os campos vazios: o registro salvo não leva `undefined` nem texto vazio. */
const limpo = <T extends object>(item: T): T =>
  Object.fromEntries(Object.entries(item).filter(([, valor]) => valor !== undefined && valor !== '')) as T;

export const ciclosDaEnfermaria = (habits: readonly Habit[]) => habits.filter(h => h.sourceModule === MODULO_DA_ENFERMARIA && !h.parentId);

export function createEnfermariaSlice(set: StoreSet, get: StoreGet) {
  const ciclos = () => get().habits as unknown as CicloLido[];
  const atendimento = (id: string) => atendimentosDe(get().saudeRegistros).find(a => a.id === id);
  const guardarRegistro = (registro: RegistroDaEnfermaria) => set(state => ({ saudeRegistros: trocar(state.saudeRegistros, limpo(registro)) }));
  const tirarRegistros = (ids: ReadonlySet<string>) => set(state => ({ saudeRegistros: state.saudeRegistros.filter(r => !ids.has(r.id)) }));

  /** O encargo aberto sai; o concluído fica, com os pontos que já pagou. */
  const soltarEncargo = (a: Atendimento) => {
    const encargo = encargoDe(get().tasks, a);
    if (encargo && !encargo.isCompleted) get().deleteTask(encargo.id);
  };
  /** Sem nenhuma conclusão, o ciclo sai; com histórico, a agenda termina ontem e o que já pagou fica. */
  const encerrarCiclo = (ciclo: CicloLido) => {
    if (!ciclo.completions.length) return get().deleteHabit(ciclo.id);
    const ontem = somarDias(hoje(), -1);
    if (!ciclo.recurrenceConfig.until || ciclo.recurrenceConfig.until > ontem) {
      get().updateHabit(ciclo.id, { recurrenceConfig: { ...ciclo.recurrenceConfig, until: ontem } });
    }
  };

  const criarEncargo = (a: Atendimento, dia: string) => {
    const area = areaDoAtendimento(a, problemasDe(get().saudeItens));
    const novo = get().addTask({ title: tituloDoAtendimento(a), dueDate: dia, ...area });
    get().updateTask(novo.id, { sourceModule: MODULO_DA_ENFERMARIA, sourceRefId: a.id });
    return novo.id;
  };

  /** Acerta o encargo ou o ciclo do atendimento com o que ele é agora. Devolve o atendimento com o `encargoId` certo. */
  const ligarAosPontos = (a: Atendimento, agenda?: AgendaDoAtendimento): Atendimento => {
    const ciclo = cicloDoAtendimento(ciclos(), a.id);
    const area = areaDoAtendimento(a, problemasDe(get().saudeItens));
    const paga = pagaComPontos(a);
    if (paga && a.repete) {
      soltarEncargo(a);
      const atual = ciclo ? { type: (ciclo as unknown as Habit).recurrenceType, config: ciclo.recurrenceConfig } : undefined;
      const escolhida = agenda ?? atual;
      if (!escolhida) throw new Error('Escolha quando se repete.');
      const config: RecurrenceConfig = { ...escolhida.config, ...(a.hora ? { time: a.hora } : {}) };
      delete config.until;
      if (ciclo) get().updateHabit(ciclo.id, { title: tituloDoAtendimento(a), ...area, recurrenceType: escolhida.type, recurrenceConfig: config });
      else get().addHabit({
        title: tituloDoAtendimento(a), description: '', ...area, recurrenceType: escolhida.type, recurrenceConfig: config,
        sourceModule: MODULO_DA_ENFERMARIA, sourceRefId: a.id, effortLevel: 1, baseValue: BASE_DA_CONSULTA, plannedPoints: BASE_DA_CONSULTA,
        plannedTimeMinutes: 0, startDate: meioDia(a.dia ?? hoje()),
      });
      return { ...a, encargoId: undefined };
    }
    if (ciclo) encerrarCiclo(ciclo);
    const encargo = encargoDe(get().tasks, a);
    if (paga && a.dia && (a.situacao === 'marcado' || a.situacao === 'aconteceu')) {
      if (encargo) {
        if (!encargo.isCompleted) get().updateTask(encargo.id, { title: tituloDoAtendimento(a), dueDate: a.dia, ...area });
        if (a.situacao === 'aconteceu' && !encargo.isCompleted) get().completeTask(encargo.id);
        return a;
      }
      const encargoId = criarEncargo(a, a.dia);
      if (a.situacao === 'aconteceu') get().completeTask(encargoId);
      return { ...a, encargoId };
    }
    soltarEncargo(a);
    return { ...a, encargoId: encargo?.isCompleted ? a.encargoId : undefined };
  };

  /** Apaga o atendimento, os dias do ciclo dele, o encargo aberto e encerra o ciclo. */
  const desfazerDoCore = (a: Atendimento) => {
    soltarEncargo(a);
    const ciclo = cicloDoAtendimento(ciclos(), a.id);
    if (ciclo) encerrarCiclo(ciclo);
  };

  return {
    saudeItens: [] as ItemDaEnfermaria[],
    saudeRegistros: [] as RegistroDaEnfermaria[],

    guardarItemDaEnfermaria: (item: ItemDaEnfermaria) => set(state => ({ saudeItens: trocar(state.saudeItens, limpo(item)) })),

    /** Cria ou edita, e põe nos Ciclos ou nos Encargos quando paga. */
    guardarAtendimento: (a: Atendimento, agenda?: AgendaDoAtendimento): Atendimento => {
      const ligado = ligarAosPontos(limpo(a), agenda);
      guardarRegistro(ligado);
      return ligado;
    },

    /** "Fui", "Não fui" ou "Foi cancelada". Num que se repete, vale para o dia. */
    responderAtendimento: (id: string, resposta: RespostaDoAtendimento, dia?: string) => {
      const a = atendimento(id);
      if (!a) return;
      if (a.repete) {
        const ciclo = cicloDoAtendimento(ciclos(), a.id);
        if (!ciclo || !dia) return;
        const registroId = idDoDiaDoCiclo(a.id, dia);
        if (resposta === 'fui') {
          tirarRegistros(new Set([registroId]));
          if (!foiNoDia(ciclo, dia)) get().completeHabit(ciclo.id, 0, meioDia(dia));
        } else {
          if (foiNoDia(ciclo, dia)) get().uncompleteHabit(ciclo.id, meioDia(dia));
          guardarRegistro({ id: registroId, kind: 'atendimento', de: a.id, dia, situacao: resposta } satisfies DiaDoCiclo);
        }
        return;
      }
      const encargo = encargoDe(get().tasks, a);
      if (resposta === 'fui') {
        if (encargo) {
          if (!encargo.isCompleted) get().completeTask(encargo.id);
          guardarRegistro({ ...a, situacao: 'aconteceu' });
        } else guardarRegistro(ligarAosPontos({ ...a, situacao: 'aconteceu', dia: a.dia ?? hoje() }));
        return;
      }
      if (encargo) {
        if (encargo.isCompleted) get().uncompleteTask(encargo.id);
        get().deleteTask(encargo.id);
      }
      guardarRegistro({ ...a, situacao: resposta, encargoId: undefined });
    },

    /** Desfaz a resposta: o atendimento volta a "marcado". */
    voltarAtendimento: (id: string, dia?: string) => {
      const a = atendimento(id);
      if (!a) return;
      if (a.repete) {
        const ciclo = cicloDoAtendimento(ciclos(), a.id);
        if (!ciclo || !dia) return;
        tirarRegistros(new Set([idDoDiaDoCiclo(a.id, dia)]));
        if (foiNoDia(ciclo, dia)) get().uncompleteHabit(ciclo.id, meioDia(dia));
        return;
      }
      const encargo = encargoDe(get().tasks, a);
      if (encargo?.isCompleted) get().uncompleteTask(encargo.id);
      guardarRegistro(ligarAosPontos({ ...a, situacao: a.dia ? 'marcado' : 'a_marcar' }));
    },

    remarcarAtendimento: (id: string, dia: string, hora?: string) => {
      const a = atendimento(id);
      if (!a || a.repete) return;
      const encargo = encargoDe(get().tasks, a);
      if (encargo?.isCompleted) get().uncompleteTask(encargo.id);
      guardarRegistro(ligarAosPontos(limpo({ ...a, situacao: 'marcado', dia, hora, prazo: undefined })));
    },

    apagarAtendimentoDaEnfermaria: (id: string) => {
      const a = atendimento(id);
      if (a) desfazerDoCore(a);
      set(state => ({ saudeRegistros: state.saudeRegistros.filter(r => r.id !== id && !(ehDiaDoCiclo(r) && r.de === id)) }));
    },

    guardarNotaDaEnfermaria: (nota: Nota) => guardarRegistro(nota),
    apagarNotaDaEnfermaria: (id: string) => tirarRegistros(new Set([id])),

    /** Os atendimentos ligados só a ele vão junto se a pessoa escolher; senão, ficam sem a ligação. */
    apagarProblemaDaEnfermaria: (id: string, levarAtendimentos: boolean) => {
      const fica = semProblema({ itens: get().saudeItens, registros: get().saudeRegistros }, id, levarAtendimentos);
      fica.removidos.forEach(desfazerDoCore);
      set({ saudeItens: fica.itens, saudeRegistros: fica.registros });
    },

    apagarProfissionalDaEnfermaria: (id: string) => {
      const fica = semProfissional({ itens: get().saudeItens, registros: get().saudeRegistros }, id);
      set({ saudeItens: fica.itens, saudeRegistros: fica.registros });
    },

    /** Tudo sai de todos os aparelhos. Os encargos concluídos e o histórico dos ciclos ficam, com os pontos já ganhos. */
    apagarTudoDaEnfermaria: () => {
      atendimentosDe(get().saudeRegistros).forEach(desfazerDoCore);
      set({ saudeItens: [], saudeRegistros: [] });
    },
  };
}
