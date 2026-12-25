import { apagandoSemPerder } from './preservando';
/**
 * Módulo Liceu, fase 1 (ADR-018; Matheus, 16/12/2026). `liceuItens` é o que a pessoa cadastra; `liceuRegistros`, as
 * aulas marcadas e os minutos de estudo (uma linha cada). Há dois ciclos `modulo_liceu` para todos os cursos: "Aulas" e
 * "Estudo", cada um com uma conclusão por dia **calculada a partir dos registros** (`lib/liceu/registros.ts`), por isso
 * dois aparelhos chegam ao mesmo valor. Provas, trabalhos e tarefas são encargos comuns ligados à disciplina.
 */
import {
  AREA_ESTUDOS, disciplinasDe, tipoDe, temaSugerido,
  type Anotacao, type Conteudo, type Curso, type Disciplina, type EstadoDoConteudo, type Horario, type ItemDoLiceu, type Licao, type Marca, type Periodo, type Recesso, type RegistroDeAula, type RegistroDeEstudo, type RegistroDoLiceu,
} from '@/lib/liceu/tipos';
import { aulasDoDia, diasComAula, horaValida, idDaAula, minutosDoHorario } from '@/lib/liceu/grade';
import { grauDe, planejarPeriodos, separarHoras, type MatrizLida } from '@/lib/liceu/estrutura';
import { diaDeAulas, diaDeEstudo, estudosDoDia, type TipoDeEncargo } from '@/lib/liceu/registros';
import { regrasDe, type Regras } from '@/lib/liceu/notas';
import type { HoraComplementar } from '@/lib/liceu/formacao';
import { comEstado, idDaAnotacaoDeAula, revisado } from '@/lib/liceu/conteudos';
import { BASE_DA_SESSAO, REGRA_DO_LICEU, pontosDaAula } from '@/lib/liceu/pontos';
import { applyCycleXpDelta } from '@/lib/cycles/reward-ledger';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { collectLedger, fireSparkOf, goalResonanceBasis, roundXp, RESONANCE } from '@/lib/domain/ledger';
import type { Habit, HabitCompletion, RecurrenceConfig, RecurrenceType, Task } from '@/types';
import { calculateHabitExecutedScore, getScheduledStreak } from './helpers';
import type { StoreGet, StoreSet } from './types';

export const CICLO_DE_AULAS = 'aulas';
export const CICLO_DE_ESTUDO = 'estudo';

/** Os minutos previstos por dia no ciclo de estudo; 30 enquanto a pessoa não disser. */
export const minutosDeEstudo = (habits: readonly Habit[]) => cicloDoLiceu(habits, CICLO_DE_ESTUDO)?.plannedTimeMinutes || 30;
export const cicloDoLiceu = (habits: readonly Habit[], qual: string): Habit | undefined =>
  habits.find(habit => habit.sourceModule === 'modulo_liceu' && habit.sourceRefId === qual && !habit.parentId);

export type EntradaDeCurso = Pick<Curso, 'nome' | 'tipo' | 'modalidade' | 'situacao' | 'esforco'> & Partial<Pick<Curso, 'instituicao' | 'inicio' | 'previsao' | 'cidade' | 'resumoAnterior' | 'grau' | 'titulo' | 'conclusao' | 'nomeDoPeriodo'>>;
/**
 * A estrutura de um curso novo (19/12/2026): quantos períodos, em qual a pessoa está e as datas dele, e a matriz colada.
 * Os períodos anteriores ao atual nascem com as disciplinas concluídas, que não pagam nada (o cursado antes do cadastro).
 */
export interface EstruturaDoCurso { divisao: string; total: number; atual: number; inicioDoAtual?: string; fimDoAtual?: string; matriz?: MatrizLida }
export interface PlanoDoLiceu { recurrenceType: RecurrenceType; recurrenceConfig: RecurrenceConfig; minutos: number }
export interface EntradaDeEncargo { tipo: TipoDeEncargo; titulo: string; dia?: string; esforco?: number }
export type MudancaDaDisciplina = Partial<Pick<Disciplina, 'nome' | 'areaTema' | 'esforco' | 'situacao' | 'idiomaId' | 'arteId' | 'paiId' | 'mediaMinima' | 'limiteDeFaltas' | 'faltasAntes' | 'motivoDaReprovacao'>>;
export interface AnotacaoDeNota { nota?: number; peso?: number; etapa?: number }

const chaveValida = (dia: string) => /^\d{4}-\d{2}-\d{2}$/.test(dia);
const meioDia = (dia: string) => new Date(`${dia}T12:00:00`);
const texto = (valor: string | undefined, limite = 120) => valor?.trim().slice(0, limite) || undefined;
const linhas = (nomes: readonly string[]) => nomes.map(nome => nome.trim().slice(0, 120)).filter(Boolean).slice(0, 200);
const diaRelativo = (soma: number) => { const dia = new Date(); dia.setDate(dia.getDate() + soma); return dailyDateKey(dia); };
const ontem = () => diaRelativo(-1);
/** Tira os campos vazios: o registro salvo não leva `undefined`. */
const limpo = <T extends object>(item: T): T => Object.fromEntries(Object.entries(item).filter(([, valor]) => valor !== undefined && valor !== '')) as T;

export function createLiceuSlice(set: StoreSet, get: StoreGet) {
  const item = <T extends ItemDoLiceu>(id: string, kind: T['kind'], erro: string): T => {
    const achado = get().liceuItens.find((outro): outro is T => outro.id === id && outro.kind === kind);
    if (!achado) throw new Error(erro);
    return achado;
  };
  const curso = (id: string) => item<Curso>(id, 'curso', 'Curso não encontrado.');
  /** Título, conclusão e divisão do curso, conferidos. */
  const doTitulo = (entrada: EntradaDeCurso) => {
    if (entrada.conclusao && !chaveValida(entrada.conclusao)) throw new Error('Confira a data de conclusão.');
    if (entrada.grau && !grauDe(entrada.grau)) throw new Error('Escolha o grau do título.');
    return { grau: entrada.grau || undefined, titulo: texto(entrada.titulo, 160), conclusao: entrada.conclusao || undefined, nomeDoPeriodo: texto(entrada.nomeDoPeriodo, 30) };
  };
  const disciplina = (id: string) => item<Disciplina>(id, 'disciplina', 'Disciplina não encontrada.');
  const trocar = (novo: ItemDoLiceu) => set(state => ({ liceuItens: state.liceuItens.map(outro => outro.id === novo.id ? novo : outro) }));
  const guardar = (...novos: ItemDoLiceu[]) => set(state => ({ liceuItens: [...state.liceuItens, ...novos] }));
  const apagarItens = (ids: ReadonlySet<string>) => apagandoSemPerder(set, [...ids][0] ?? 'liceu', state => ({ liceuItens: state.liceuItens.filter(outro => !ids.has(outro.id)) }));

  const conteudo = (id: string) => item<Conteudo>(id, 'conteudo', 'Conteúdo não encontrado.');
  const DA_DISCIPLINA: ReadonlySet<ItemDoLiceu['kind']> = new Set(['horario', 'licao', 'conteudo', 'anotacao']);
  const textoDaAnotacao = (valor: string) => valor.trim().slice(0, 10000);

  const validarHorario = (entrada: { diaDaSemana: number; inicio: string; fim: string }) => {
    if (!horaValida(entrada.inicio) || !horaValida(entrada.fim) || !minutosDoHorario(entrada.inicio, entrada.fim)) throw new Error('Informe o começo e o fim da aula.');
    if (!Number.isInteger(entrada.diaDaSemana) || entrada.diaDaSemana < 0 || entrada.diaDaSemana > 6) throw new Error('Escolha o dia da semana.');
  };

  // ---------- os dois ciclos ----------

  /** O id é fixo: dois aparelhos sem rede criam o mesmo ciclo, e a junção não paga o dia duas vezes. */
  const criarCiclo = (qual: string, dados: Parameters<ReturnType<StoreGet>['addHabit']>[0]): Habit => {
    const id = `liceu-${qual}`, criado = get().addHabit(dados);
    set(state => ({ habits: state.habits.map(outro => outro.id === criado.id ? { ...outro, id } : outro) }));
    return cicloDoLiceu(get().habits, qual)!;
  };

  const doCiclo = (qual: string) => ({
    title: qual === CICLO_DE_AULAS ? 'Aulas de hoje' : 'Sessão de estudo', sourceRefId: qual, elementId: 'ar' as const,
    areaId: AREA_ESTUDOS, subareaId: 'sub-estudos-cursos', areaSecondaryId1: null, subareaSecondaryId1: null, areaTertiaryId1: null, subareaTertiaryId1: null,
  });

  /** O ciclo de aulas acompanha a grade: os dias da semana com aula. Sem grade, sai da rotina e o histórico fica. */
  const acertarCicloDeAulas = () => {
    const dias = diasComAula(get().liceuItens.filter(outro => outro.kind !== 'horario' || !outro.ate || outro.ate >= dailyDateKey(new Date())));
    const habit = cicloDoLiceu(get().habits, CICLO_DE_AULAS);
    if (!dias.length) {
      if (habit && !habit.recurrenceConfig.until) get().updateHabit(habit.id, { recurrenceConfig: { ...habit.recurrenceConfig, until: ontem() } });
      return habit;
    }
    const agenda = { recurrenceType: 'WEEKLY' as RecurrenceType, recurrenceConfig: { daysOfWeek: dias } };
    if (!habit) return criarCiclo(CICLO_DE_AULAS, { ...doCiclo(CICLO_DE_AULAS), ...agenda, description: 'As aulas da grade dos seus cursos.', sourceModule: 'modulo_liceu', baseValue: 10, plannedPoints: 10, plannedTimeMinutes: 60, effortLevel: 1, startDate: new Date() });
    if (habit.recurrenceConfig.until || JSON.stringify(habit.recurrenceConfig.daysOfWeek) !== JSON.stringify(dias)) get().updateHabit(habit.id, agenda);
    return cicloDoLiceu(get().habits, CICLO_DE_AULAS);
  };

  const cicloDeEstudo = (): Habit => cicloDoLiceu(get().habits, CICLO_DE_ESTUDO)
    ?? criarCiclo(CICLO_DE_ESTUDO, {
      // Sem dias escolhidos, o ciclo nasce encerrado ontem: nunca cobra nada nem entra no Dia Impecável.
      ...doCiclo(CICLO_DE_ESTUDO), recurrenceType: 'WEEKLY', recurrenceConfig: { daysOfWeek: [], until: ontem() },
      description: 'O estudo por conta própria, com os minutos de cada disciplina.', sourceModule: 'modulo_liceu',
      baseValue: BASE_DA_SESSAO, plannedPoints: BASE_DA_SESSAO, plannedTimeMinutes: 60, effortLevel: 1, startDate: new Date(),
    });

  // ---------- a conclusão do dia ----------

  /** Deixa a conclusão do dia igual ao que os registros dizem: cria, troca ou tira. O XP acompanha a diferença. */
  const acertarDia = (qual: string, dia: string, quando?: Date) => {
    const habit = cicloDoLiceu(get().habits, qual);
    if (!habit) return;
    const calculado = qual === CICLO_DE_AULAS
      ? diaDeAulas(get().liceuRegistros, dia)
      : diaDeEstudo(get().liceuRegistros, dia, minutos => calculateHabitExecutedScore({ ...habit, plannedPoints: BASE_DA_SESSAO, childHabits: [], semanticType: null }, minutos));
    const doDia = habit.completions.filter(feita => feita.dateKey === dia);
    const atual = doDia[0];
    if (!calculado && !atual) return;
    if (calculado && doDia.length === 1 && atual.id === `${habit.id}:${dia}` && atual.xpAwarded === calculado.pontos && atual.timeSpentMinutes === calculado.minutos
      && JSON.stringify(atual.xpShares) === JSON.stringify(calculado.parcelas) && JSON.stringify(atual.liceu) === JSON.stringify(calculado.conclusao)) return;
    const nova: HabitCompletion | null = calculado ? {
      id: `${habit.id}:${dia}`, habitId: habit.id, dateKey: dia,
      completionDate: atual?.completionDate ?? quando ?? (dia === dailyDateKey(new Date()) ? new Date() : meioDia(dia)),
      timeSpentMinutes: calculado.minutos, scoreEarned: calculado.pontos, executedScore: calculado.pontos, plannedScoreAtCompletion: calculado.pontos,
      xpAwarded: calculado.pontos, xpElementId: 'ar', xpRuleset: REGRA_DO_LICEU, formulaVersion: REGRA_DO_LICEU,
      xpShares: calculado.parcelas, liceu: calculado.conclusao,
      ...(calculado.pontos > 0 ? { fireSpark: fireSparkOf(calculado.pontos) } : {}),
    } : null;
    set(state => {
      const habits = state.habits.map(outro => {
        if (outro.id !== habit.id) return outro;
        const completions = [...outro.completions.filter(feita => feita.dateKey !== dia), ...(nova ? [nova] : [])];
        return { ...outro, completions, ...getScheduledStreak(state, outro, completions) };
      });
      return { habits, user: applyCycleXpDelta(state.user, state.habits, habits) };
    });
    get().recomputeUserProgress();
  };

  const trocarRegistros = (tirar: (registro: RegistroDoLiceu) => boolean, novos: RegistroDoLiceu[] = []) =>
    set(state => ({ liceuRegistros: [...state.liceuRegistros.filter(registro => !tirar(registro)), ...novos] }));

  const marcaDaAula = (horarioId: string, dia: string, marca: Marca, conteudo?: string): RegistroDeAula => {
    const id = idDaAula(horarioId, dia);
    const anterior = get().liceuRegistros.find((registro): registro is RegistroDeAula => registro.id === id && registro.kind === 'aula');
    const nota = conteudo === undefined ? anterior?.conteudo : texto(conteudo, 500);
    // Área, esforço e minutos ficam como estavam na primeira marcação.
    if (anterior) return limpo({ ...anterior, marca, conteudo: nota });
    const aula = aulasDoDia(get().liceuItens, dia).find(outra => outra.id === id);
    if (!aula) throw new Error('Essa aula não está na grade desse dia.');
    if (dia < aula.curso.cadastro) throw new Error('Aulas de antes do cadastro do curso não contam.');
    return limpo({
      id, kind: 'aula', paiId: aula.disciplina.id, cursoId: aula.curso.id, horarioId, dia, marca, minutos: aula.minutos,
      areaTema: aula.disciplina.areaTema, subarea: tipoDe(aula.curso.tipo).subarea, esforco: aula.disciplina.esforco ?? aula.curso.esforco, conteudo: nota,
      arteSub: subareaDaArte(aula.disciplina.arteId),
    });
  };

  /** A subárea de Fogo da arte ligada, se a arte ainda existe. */
  const subareaDaArte = (arteId: string | undefined) => {
    const dona = arteId ? get().atelieItens.find(outro => outro.id === arteId && outro.kind === 'arte') : undefined;
    return dona?.kind === 'arte' ? dona.subarea : undefined;
  };

  /** Os encargos abertos da disciplina acompanham a arte ligada (ou a falta dela). */
  const acertarArteDosEncargos = (disciplinaId: string, arteId: string | undefined) => {
    const arteSub = subareaDaArte(arteId);
    for (const task of get().tasks) if (task.sourceModule === 'modulo_liceu' && task.sourceRefId === disciplinaId && !task.isCompleted && task.liceu && task.liceu.arteSub !== arteSub) {
      const { arteSub: _antes, ...resto } = task.liceu;
      void _antes;
      get().updateTask(task.id, { liceu: arteSub ? { ...resto, arteSub } : resto });
    }
  };

  /** Os encargos abertos da disciplina acompanham a área do tema nova. */
  const acertarTemaDosEncargos = (disciplinaId: string, areaTema: string) => {
    for (const task of get().tasks) if (task.sourceModule === 'modulo_liceu' && task.sourceRefId === disciplinaId && !task.isCompleted && task.liceu && task.liceu.areaTema !== areaTema) {
      get().updateTask(task.id, { liceu: { ...task.liceu, areaTema } });
    }
  };

  const novaDisciplina = (dono: Curso, nome: string, periodoId: string | null, extra: Partial<Disciplina> = {}): Disciplina => ({
    id: crypto.randomUUID(), kind: 'disciplina', paiId: periodoId ?? dono.id, cursoId: dono.id, nome, areaTema: temaSugerido(nome),
    situacao: dono.situacao === 'pretendo' ? 'pretendo' : dono.situacao === 'concluido' ? 'concluida' : 'cursando', ...extra,
  });

  /** O que o curso rendeu no app: as partes das aulas e do estudo (com a Faísca) e os encargos das disciplinas. */
  const baseDoCurso = (cursoId: string) => {
    let base = 0;
    for (const habit of get().habits) if (habit.sourceModule === 'modulo_liceu') for (const feita of habit.completions) {
      const total = feita.xpAwarded ?? 0;
      const dele = (feita.liceu?.partes ?? []).filter(parte => parte.cursoId === cursoId).reduce((soma, parte) => soma + parte.pontos, 0);
      if (dele > 0 && total > 0) base += dele + (feita.fireSpark ?? 0) * dele / total;
    }
    const disciplinas = new Set(disciplinasDe(get().liceuItens, cursoId).map(outra => outra.id));
    const encargos = new Set(get().tasks.filter(task => task.sourceModule === 'modulo_liceu' && disciplinas.has(task.sourceRefId ?? '')).map(task => task.id));
    return roundXp(base + goalResonanceBasis(collectLedger({ core: get() as unknown as Record<string, unknown> }), encargos));
  };

  return {
    liceuItens: [] as ItemDoLiceu[],
    liceuRegistros: [] as RegistroDoLiceu[],

    addCurso: (entrada: EntradaDeCurso): Curso => {
      const nome = texto(entrada.nome);
      if (!nome) throw new Error('Dê um nome ao curso.');
      const novo: Curso = limpo({
        id: crypto.randomUUID(), kind: 'curso', nome, tipo: entrada.tipo, modalidade: entrada.modalidade, situacao: entrada.situacao, esforco: entrada.esforco,
        instituicao: texto(entrada.instituicao), inicio: entrada.inicio, previsao: entrada.previsao, cidade: entrada.cidade,
        resumoAnterior: texto(entrada.resumoAnterior, 2000), cadastro: dailyDateKey(new Date()),
        cadastradoConcluido: entrada.situacao === 'concluido' ? true : undefined, ...doTitulo(entrada),
      });
      // Curso sem períodos ganha uma disciplina única, que a tela esconde.
      guardar(novo, ...(tipoDe(novo.tipo).periodo ? [] : [novaDisciplina(novo, novo.nome, null, { oculta: true })]));
      return novo;
    },

    /**
     * Cria o curso com os períodos e as disciplinas de uma vez (o cadastro em passos). Os períodos seguem
     * `planejarPeriodos`; as disciplinas da matriz vão para o período do número delas, as sem período para o atual e
     * as optativas ficam fora dos períodos. Nada aqui paga ponto: só aula marcada, estudo e encargo pagam.
     */
    montarCurso: (entrada: EntradaDeCurso, estrutura?: EstruturaDoCurso): Curso => {
      const novo = get().addCurso(entrada);
      if (!estrutura || !tipoDe(novo.tipo).periodo) return novo;
      const divisao = texto(estrutura.divisao, 30) ?? tipoDe(novo.tipo).periodo!;
      const matriz = estrutura.matriz;
      const total = Math.max(Math.round(estrutura.total) || 1, ...(matriz?.periodos.map(periodo => periodo.numero) ?? []));
      if (total > 30) throw new Error('Um curso tem no máximo 30 períodos.');
      if ((estrutura.inicioDoAtual && !chaveValida(estrutura.inicioDoAtual)) || (estrutura.fimDoAtual && !chaveValida(estrutura.fimDoAtual))
        || (estrutura.inicioDoAtual && estrutura.fimDoAtual && estrutura.fimDoAtual < estrutura.inicioDoAtual)) throw new Error('Confira o começo e o fim do período atual.');
      const atual = novo.situacao === 'concluido' ? total + 1 : novo.situacao === 'pretendo' ? 0 : Math.max(1, Math.min(total, Math.round(estrutura.atual) || 1));
      const planos = planejarPeriodos({ divisao, total, atual, inicioDoAtual: estrutura.inicioDoAtual, fimDoAtual: estrutura.fimDoAtual });
      const periodos: Periodo[] = planos.map(plano => limpo({ id: crypto.randomUUID(), kind: 'periodo' as const, paiId: novo.id, nome: plano.nome, ordem: plano.numero, inicio: plano.inicio, fim: plano.fim }));
      const disciplinas: Disciplina[] = [];
      const colocar = (lista: readonly { nome: string; cargaHoraria?: number; optativa?: boolean }[], numero: number | null) => {
        const plano = numero ? planos[numero - 1] : undefined;
        for (const lida of lista) {
          const nome = texto(lida.nome);
          if (!nome) continue;
          disciplinas.push(novaDisciplina(novo, nome, plano ? periodos[numero! - 1].id : null, limpo({
            situacao: plano?.situacao ?? (novo.situacao === 'concluido' ? 'concluida' as const : 'pretendo' as const),
            cargaHoraria: lida.cargaHoraria, optativa: lida.optativa || undefined,
          })));
        }
      };
      for (const periodo of matriz?.periodos ?? []) colocar(periodo.disciplinas, periodo.numero);
      colocar(matriz?.soltas ?? [], atual >= 1 && atual <= total ? atual : null);
      // Num curso já feito não se sabe quais optativas foram cursadas: elas não entram.
      if (novo.situacao !== 'concluido') colocar(matriz?.optativas ?? [], null);
      if (disciplinas.length > 400) throw new Error('A matriz passou de 400 disciplinas. Cole um pedaço de cada vez.');
      const comDatas = limpo({ ...novo, nomeDoPeriodo: divisao === tipoDe(novo.tipo).periodo ? undefined : divisao,
        inicio: novo.inicio ?? periodos[0]?.inicio, previsao: novo.previsao ?? periodos.at(-1)?.fim });
      set(state => ({ liceuItens: [...state.liceuItens.map(outro => outro.id === novo.id ? comDatas : outro), ...periodos, ...disciplinas] }));
      return comDatas;
    },

    updateCurso: (id: string, entrada: EntradaDeCurso) => {
      const atual = curso(id);
      const nome = texto(entrada.nome);
      if (!nome) throw new Error('Dê um nome ao curso.');
      if (entrada.situacao !== atual.situacao && (entrada.situacao === 'concluido' || atual.situacao === 'concluido')) throw new Error('Use "Concluir curso" ou "Reabrir" para isso.');
      trocar(limpo({
        ...atual, nome, tipo: entrada.tipo, modalidade: entrada.modalidade, situacao: entrada.situacao, esforco: entrada.esforco,
        instituicao: texto(entrada.instituicao), inicio: entrada.inicio, previsao: entrada.previsao, cidade: entrada.cidade, resumoAnterior: texto(entrada.resumoAnterior, 2000),
        // Título, conclusão e divisão que a entrada não traz ficam como estavam.
        ...doTitulo({ grau: atual.grau, titulo: atual.titulo, conclusao: atual.conclusao, nomeDoPeriodo: atual.nomeDoPeriodo, ...entrada }),
      }));
      // A disciplina escondida leva o nome do curso.
      for (const outra of disciplinasDe(get().liceuItens, id)) if (outra.oculta && outra.nome !== nome) trocar({ ...outra, nome });
      acertarCicloDeAulas();
    },

    /** Tira o curso e a grade. As aulas e sessões já feitas continuam pagas; os encargos ficam na lista. */
    removerCurso: (id: string) => {
      const disciplinas = new Set(disciplinasDe(get().liceuItens, id).map(outra => outra.id));
      apagarItens(new Set(get().liceuItens.filter(outro => outro.id === id || disciplinas.has(outro.id)
        || ((outro.kind === 'periodo' || outro.kind === 'recesso') && outro.paiId === id)
        || (DA_DISCIPLINA.has(outro.kind) && 'paiId' in outro && disciplinas.has(outro.paiId))).map(outro => outro.id)));
      acertarCicloDeAulas();
    },

    /**
     * Concluir paga só a Fundação da Terra (10% do que foi feito no app dentro do curso), uma vez. Curso cadastrado já
     * concluído não paga. Reabrir tira o bônus, e concluir de novo não paga outra vez (como nas Grandes Obras).
     */
    concluirCurso: (id: string): number => {
      const atual = curso(id);
      if (atual.situacao === 'concluido') return 0;
      const basis = atual.bonusPago || atual.cadastradoConcluido ? 0 : baseDoCurso(id);
      const completedAt = new Date().toISOString();
      const bonus = basis > 0 ? { id: crypto.randomUUID(), amount: roundXp(basis * RESONANCE.goal), elementId: 'terra' as const, basis, completedAt, ruleset: 'goal-resonance-v1' as const } : undefined;
      set(state => ({
        liceuItens: state.liceuItens.map(outro => outro.id === id ? limpo({ ...atual, situacao: 'concluido' as const, conclusao: atual.conclusao ?? dailyDateKey(new Date()), bonus, bonusPago: atual.bonusPago ?? (bonus ? completedAt : undefined) }) : outro),
        user: bonus ? { ...state.user, xp_earth: state.user.xp_earth + bonus.amount } : state.user,
      }));
      acertarCicloDeAulas();
      return bonus?.amount ?? 0;
    },

    reabrirCurso: (id: string) => {
      const atual = curso(id);
      if (atual.situacao !== 'concluido') return;
      // A data de conclusão sai junto: concluir de novo grava a do novo dia.
      const { bonus, conclusao: _conclusao, ...resto } = atual;
      void _conclusao;
      set(state => ({
        liceuItens: state.liceuItens.map(outro => outro.id === id ? { ...resto, situacao: 'cursando' as const } : outro),
        user: bonus ? { ...state.user, xp_earth: Math.max(0, state.user.xp_earth - bonus.amount) } : state.user,
      }));
      acertarCicloDeAulas();
    },

    addPeriodo: (cursoId: string, nome: string): Periodo => {
      curso(cursoId);
      const valor = texto(nome);
      if (!valor) throw new Error('Dê um nome ao período.');
      const ordem = get().liceuItens.filter(outro => outro.kind === 'periodo' && outro.paiId === cursoId).length + 1;
      const periodo: Periodo = { id: crypto.randomUUID(), kind: 'periodo', paiId: cursoId, nome: valor, ordem };
      guardar(periodo);
      return periodo;
    },
    renomearPeriodo: (id: string, nome: string) => {
      const periodo = item<Periodo>(id, 'periodo', 'Período não encontrado.');
      const valor = texto(nome);
      if (!valor) throw new Error('Dê um nome ao período.');
      trocar({ ...periodo, nome: valor });
    },
    /** As disciplinas do período ficam no curso. */
    removerPeriodo: (id: string) => {
      const periodo = item<Periodo>(id, 'periodo', 'Período não encontrado.');
      set(state => ({ liceuItens: state.liceuItens.filter(outro => outro.id !== id).map(outro => outro.kind === 'disciplina' && outro.paiId === id ? { ...outro, paiId: periodo.paiId } : outro) }));
    },

    /** Uma por linha: serve para digitar uma ou colar a lista inteira. */
    addDisciplinas: (cursoId: string, periodoId: string | null, nomes: readonly string[]): number => {
      const dono = curso(cursoId);
      const lidas = nomes.map(separarHoras).flatMap(lida => { const nome = texto(lida.nome); return nome ? [{ nome, cargaHoraria: lida.cargaHoraria }] : []; }).slice(0, 200);
      const novas = lidas.map(({ nome, cargaHoraria }) => novaDisciplina(dono, nome, periodoId, limpo({ cargaHoraria })));
      if (!novas.length) throw new Error('Escreva ao menos uma disciplina.');
      guardar(...novas);
      return novas.length;
    },

    updateDisciplina: (id: string, mudanca: MudancaDaDisciplina) => {
      const atual = disciplina(id);
      const nome = mudanca.nome === undefined ? atual.nome : texto(mudanca.nome);
      if (!nome) throw new Error('Dê um nome à disciplina.');
      if (mudanca.paiId !== undefined && mudanca.paiId !== atual.cursoId
        && item<Periodo>(mudanca.paiId, 'periodo', 'Período não encontrado.').paiId !== atual.cursoId) throw new Error('Esse período é de outro curso.');
      if (mudanca.arteId) {
        if (!subareaDaArte(mudanca.arteId)) throw new Error('Arte não encontrada.');
        if ((mudanca.idiomaId ?? atual.idiomaId)) throw new Error('A disciplina já está ligada a Idiomas. Escolha uma só ligação.');
      }
      if (mudanca.idiomaId && (mudanca.arteId ?? atual.arteId)) throw new Error('A disciplina já está ligada a uma arte. Escolha uma só ligação.');
      for (const valor of [mudanca.mediaMinima, mudanca.limiteDeFaltas, mudanca.faltasAntes]) {
        if (valor !== undefined && !(Number.isFinite(valor) && valor >= 0)) throw new Error('Informe um número a partir de zero.');
      }
      // `esforco: undefined` volta a valer o do curso (`limpo` já tira o campo).
      const nova: Disciplina = limpo({ ...atual, ...mudanca, nome });
      if (nova.situacao !== 'reprovada') delete nova.motivoDaReprovacao;
      trocar(nova);
      // Os encargos abertos que levam o nome da disciplina no título acompanham o nome novo.
      if (nome !== atual.nome) for (const task of get().tasks) {
        if (task.sourceModule !== 'modulo_liceu' || task.sourceRefId !== id || task.isCompleted || !task.title.endsWith(` · ${atual.nome}`)) continue;
        get().updateTask(task.id, { title: `${task.title.slice(0, -atual.nome.length)}${nome}` });
      }
      if (mudanca.areaTema) acertarTemaDosEncargos(id, mudanca.areaTema);
      if ('arteId' in mudanca) acertarArteDosEncargos(id, nova.arteId);
      acertarCicloDeAulas();
    },

    /** Traz para este curso disciplinas já concluídas em outro. Entram como concluídas e não pagam de novo. */
    aproveitarDisciplinas: (cursoId: string, ids: readonly string[]): number => {
      const destino = curso(cursoId);
      const jaTem = new Set(disciplinasDe(get().liceuItens, cursoId).map(outra => outra.aproveitadaDe));
      const novas = ids.filter(id => !jaTem.has(id)).map(disciplina)
        .filter(origem => origem.cursoId !== cursoId && origem.situacao === 'concluida')
        .map(origem => novaDisciplina(destino, origem.nome, null, limpo({ areaTema: origem.areaTema, esforco: origem.esforco, situacao: 'concluida' as const, aproveitadaDe: origem.id })));
      if (!novas.length) throw new Error('Escolha ao menos uma disciplina concluída.');
      guardar(...novas);
      return novas.length;
    },

    removerDisciplina: (id: string) => {
      disciplina(id);
      apagarItens(new Set(get().liceuItens.filter(outro => outro.id === id || (DA_DISCIPLINA.has(outro.kind) && 'paiId' in outro && outro.paiId === id)).map(outro => outro.id)));
      acertarCicloDeAulas();
    },

    addHorario: (disciplinaId: string, entrada: { diaDaSemana: number; inicio: string; fim: string; sala?: string }): Horario => {
      disciplina(disciplinaId);
      validarHorario(entrada);
      const horario: Horario = limpo({ id: crypto.randomUUID(), kind: 'horario', paiId: disciplinaId, diaDaSemana: entrada.diaDaSemana, inicio: entrada.inicio, fim: entrada.fim, sala: texto(entrada.sala, 60), de: dailyDateKey(new Date()) });
      guardar(horario);
      acertarCicloDeAulas();
      return horario;
    },
    /**
     * Só a sala muda no lugar, assim como qualquer correção antes da primeira marcação. Com aulas já marcadas, mudar o
     * dia ou a hora termina o horário antigo e começa outro; se a aula de hoje já foi marcada, o novo vale de amanhã.
     */
    updateHorario: (id: string, entrada: { diaDaSemana: number; inicio: string; fim: string; sala?: string }) => {
      const atual = item<Horario>(id, 'horario', 'Horário não encontrado.');
      validarHorario(entrada);
      const novo: Horario = limpo({ ...atual, diaDaSemana: entrada.diaDaSemana, inicio: entrada.inicio, fim: entrada.fim, sala: texto(entrada.sala, 60) });
      const marcadas = get().liceuRegistros.filter(registro => registro.kind === 'aula' && registro.horarioId === id);
      const mudouAHora = atual.diaDaSemana !== novo.diaDaSemana || atual.inicio !== novo.inicio || atual.fim !== novo.fim;
      if (!mudouAHora || !marcadas.length) trocar(novo);
      else {
        const hojeMarcada = marcadas.some(registro => registro.dia === diaRelativo(0));
        trocar({ ...atual, ate: hojeMarcada ? diaRelativo(0) : ontem() });
        guardar({ ...novo, id: crypto.randomUUID(), de: diaRelativo(hojeMarcada ? 1 : 0) });
      }
      acertarCicloDeAulas();
    },
    /** Com aulas já marcadas, o horário só termina (o histórico fica); sem nenhuma, sai. */
    removerHorario: (id: string) => {
      const horario = item<Horario>(id, 'horario', 'Horário não encontrado.');
      if (get().liceuRegistros.some(registro => registro.kind === 'aula' && registro.horarioId === id)) trocar({ ...horario, ate: ontem() });
      else apagarItens(new Set([id]));
      acertarCicloDeAulas();
    },

    definirRegras: (cursoId: string, regras: Partial<Regras>) => {
      const novo: Curso = limpo({ ...curso(cursoId), ...regras });
      const r = regrasDe(novo);
      if (!(r.notaMaxima > 0 && r.notaMaxima <= 1000)) throw new Error('Informe a nota máxima.');
      if (![r.mediaMinima, r.mediaAposRecuperacao].every(valor => valor >= 0 && valor <= r.notaMaxima)) throw new Error('As médias ficam entre zero e a nota máxima.');
      if (!(r.frequenciaMinima >= 0 && r.frequenciaMinima <= 100)) throw new Error('A frequência vai de 0 a 100%.');
      trocar(novo);
    },
    datasDoPeriodo: (id: string, inicio: string, fim: string) => {
      const periodo = item<Periodo>(id, 'periodo', 'Período não encontrado.');
      if ((inicio && !chaveValida(inicio)) || (fim && !chaveValida(fim)) || (inicio && fim && fim < inicio)) throw new Error('Confira o começo e o fim do período.');
      trocar(limpo({ ...periodo, inicio: inicio || undefined, fim: fim || undefined }));
    },
    /** Nota, peso e etapa moram no encargo. Nada disso dá ponto. */
    anotarNota: (taskId: string, anotacao: AnotacaoDeNota) => {
      const task = get().tasks.find(outra => outra.id === taskId && outra.sourceModule === 'modulo_liceu');
      if (!task?.liceu) throw new Error('Encargo não encontrado.');
      const dona = disciplina(task.sourceRefId!), maxima = regrasDe(curso(dona.cursoId)).notaMaxima;
      const novo = limpo({ ...task.liceu, ...anotacao });
      if (novo.nota !== undefined && !(novo.nota >= 0 && novo.nota <= maxima)) throw new Error(`A nota vai de 0 a ${maxima}.`);
      if (novo.peso !== undefined && !(novo.peso >= 0 && novo.peso <= 1000)) throw new Error('Confira o peso.');
      if (novo.etapa !== undefined && !(Number.isInteger(novo.etapa) && novo.etapa >= 1 && novo.etapa <= 6)) throw new Error('A etapa vai de 1 a 6.');
      get().updateTask(taskId, { liceu: novo });
    },
    /** Outra tentativa de uma disciplina reprovada. A anterior fica no histórico, com as notas, as faltas e os pontos. */
    refazerDisciplina: (id: string, periodoId: string | null): Disciplina => {
      const origem = disciplina(id), dono = curso(origem.cursoId);
      if (origem.situacao !== 'reprovada') throw new Error('Só dá para refazer uma disciplina reprovada.');
      if (get().liceuItens.some(outro => outro.kind === 'disciplina' && outro.tentativaDe === id)) throw new Error('Essa disciplina já está sendo refeita.');
      if (periodoId && item<Periodo>(periodoId, 'periodo', 'Período não encontrado.').paiId !== dono.id) throw new Error('Esse período é de outro curso.');
      const nova = novaDisciplina(dono, origem.nome, periodoId, limpo({
        areaTema: origem.areaTema, esforco: origem.esforco, mediaMinima: origem.mediaMinima, idiomaId: origem.idiomaId, arteId: origem.arteId, situacao: 'cursando' as const, tentativaDe: origem.id,
      }));
      guardar(nova);
      return nova;
    },

    addRecesso: (cursoId: string, entrada: { de: string; ate: string; nome?: string; tipo?: Recesso['tipo'] }) => {
      curso(cursoId);
      if (!chaveValida(entrada.de) || !chaveValida(entrada.ate) || entrada.ate < entrada.de) throw new Error('Informe o começo e o fim do recesso.');
      const nomePadrao = { recesso: 'Recesso', ferias: 'Férias', 'sem-aula': 'Sem aula', evento: 'Evento' }[entrada.tipo ?? 'recesso'];
      const recesso: Recesso = limpo({ id: crypto.randomUUID(), kind: 'recesso', paiId: cursoId, de: entrada.de, ate: entrada.ate, nome: texto(entrada.nome, 60) ?? nomePadrao, tipo: entrada.tipo });
      guardar(recesso);
    },
    removerRecesso: (id: string) => apagarItens(new Set([id])),

    addLicoes: (disciplinaId: string, titulos: readonly string[]): number => {
      disciplina(disciplinaId);
      const inicio = get().liceuItens.filter(outro => outro.kind === 'licao' && outro.paiId === disciplinaId).length;
      const novas: Licao[] = linhas(titulos).map((titulo, i) => ({ id: crypto.randomUUID(), kind: 'licao', paiId: disciplinaId, titulo, ordem: inicio + i + 1 }));
      if (!novas.length) throw new Error('Escreva ao menos uma aula.');
      guardar(...novas);
      return novas.length;
    },
    /** Marcar uma videoaula não paga nada: o que paga é o tempo da sessão de estudo. */
    marcarLicao: (id: string, assistida: boolean) => {
      const licao = item<Licao>(id, 'licao', 'Aula não encontrada.');
      const { assistidaEm: _antes, ...resto } = licao;
      void _antes;
      trocar(assistida ? { ...resto, assistidaEm: dailyDateKey(new Date()) } : resto);
    },
    removerLicao: (id: string) => apagarItens(new Set([id])),

    addConteudos: (disciplinaId: string, titulos: readonly string[]): number => {
      disciplina(disciplinaId);
      const jaTem = get().liceuItens.filter((outro): outro is Conteudo => outro.kind === 'conteudo' && outro.paiId === disciplinaId);
      const nomes = new Set(jaTem.map(outro => outro.titulo.toLowerCase()));
      const inicio = jaTem.reduce((maior, outro) => Math.max(maior, outro.ordem), 0);
      const novos: Conteudo[] = linhas(titulos).filter(titulo => !nomes.has(titulo.toLowerCase()) && !!nomes.add(titulo.toLowerCase()))
        .map((titulo, i) => ({ id: crypto.randomUUID(), kind: 'conteudo', paiId: disciplinaId, titulo, ordem: inicio + i + 1, estado: 'nao-vi' }));
      if (!novos.length) throw new Error('Escreva um conteúdo que ainda não esteja na lista.');
      guardar(...novos);
      return novos.length;
    },
    estadoDoConteudo: (id: string, estado: EstadoDoConteudo) => trocar(comEstado(conteudo(id), estado, dailyDateKey(new Date()))),
    revisarConteudo: (id: string, lembrou: boolean) => trocar(revisado(conteudo(id), lembrou, dailyDateKey(new Date()))),
    removerConteudo: (id: string) => apagarItens(new Set([id])),

    addMarco: (cursoId: string, nome: string, data?: string) => {
      const atual = curso(cursoId), novo = texto(nome);
      if (!novo) throw new Error('Dê um nome ao marco.');
      if (data && !chaveValida(data)) throw new Error('Data inválida.');
      trocar({ ...atual, marcos: [...(atual.marcos ?? []), limpo({ id: crypto.randomUUID(), nome: novo, data })] });
    },
    marcarMarco: (cursoId: string, id: string, feito: boolean) => {
      const atual = curso(cursoId);
      trocar({ ...atual, marcos: (atual.marcos ?? []).map(marco => marco.id === id ? { ...marco, feito } : marco) });
    },
    addHoraComplementar: (cursoId: string, entrada: Omit<HoraComplementar, 'id'>) => {
      const atual = curso(cursoId), nome = texto(entrada.nome);
      if (!nome) throw new Error('Diga qual foi a atividade.');
      if (!Number.isFinite(entrada.horas) || entrada.horas <= 0 || entrada.horas > 1000) throw new Error('Informe quantas horas, até 1000.');
      if (!chaveValida(entrada.dia)) throw new Error('Data inválida.');
      trocar({ ...atual, horas: [...(atual.horas ?? []), { id: crypto.randomUUID(), nome, horas: entrada.horas, dia: entrada.dia }] });
    },
    addDocumento: (cursoId: string, nome: string, data?: string) => {
      const atual = curso(cursoId), novo = texto(nome);
      if (!novo) throw new Error('Dê um nome ao documento.');
      if (data && !chaveValida(data)) throw new Error('Data inválida.');
      trocar({ ...atual, documentos: [...(atual.documentos ?? []), limpo({ id: crypto.randomUUID(), nome: novo, data })] });
    },
    /** Guarda a referência da foto enviada; `undefined` tira. */
    fotoDoDocumento: (cursoId: string, id: string, foto: string | undefined) => {
      const atual = curso(cursoId);
      if (!(atual.documentos ?? []).some(item => item.id === id)) throw new Error('Documento não encontrado.');
      trocar({ ...atual, documentos: atual.documentos!.map(item => item.id === id ? limpo({ ...item, foto }) : item) });
    },
    removerDaFormacao: (cursoId: string, lista: 'marcos' | 'horas' | 'documentos', id: string) => {
      const atual = curso(cursoId);
      trocar({ ...atual, [lista]: (atual[lista] ?? []).filter(item => item.id !== id) });
    },
    /** Orientador, horas exigidas e as ligações. Só muda o que vier; vazio tira. */
    ligarCurso: (cursoId: string, mudanca: Partial<Pick<Curso, 'orientador' | 'horasExigidas' | 'mensalidadeId' | 'estagioId'>>) => {
      const horas = mudanca.horasExigidas;
      if (horas !== undefined && (!Number.isFinite(horas) || horas <= 0 || horas > 10000)) throw new Error('Informe as horas exigidas.');
      trocar(limpo({ ...curso(cursoId), ...mudanca, ...('orientador' in mudanca ? { orientador: texto(mudanca.orientador) } : {}) }));
    },
    ligarLivroADisciplina: (disciplinaId: string, livroId: string, ligado: boolean) => {
      const atual = disciplina(disciplinaId);
      const outros = (atual.livros ?? []).filter(item => item !== livroId);
      trocar({ ...atual, livros: ligado ? [...outros, livroId] : outros });
    },

    addAnotacao: (disciplinaId: string, escrito: string) => {
      disciplina(disciplinaId);
      const novo = textoDaAnotacao(escrito);
      if (!novo) throw new Error('Escreva a anotação.');
      guardar({ id: crypto.randomUUID(), kind: 'anotacao', paiId: disciplinaId, dia: dailyDateKey(new Date()), texto: novo });
    },
    /** Vazio apaga. */
    updateAnotacao: (id: string, escrito: string) => {
      const atual = item<Anotacao>(id, 'anotacao', 'Anotação não encontrada.');
      const novo = textoDaAnotacao(escrito);
      if (novo) trocar({ ...atual, texto: novo }); else apagarItens(new Set([id]));
    },
    /** A anotação de uma aula da grade, marcada ou não. Vazio apaga. */
    anotarAula: (horarioId: string, dia: string, disciplinaId: string, escrito: string) => {
      disciplina(disciplinaId);
      if (!chaveValida(dia)) throw new Error('Dia inválido.');
      const id = idDaAnotacaoDeAula(horarioId, dia), novo = textoDaAnotacao(escrito);
      const existe = get().liceuItens.some(outro => outro.id === id);
      if (!novo) { if (existe) apagarItens(new Set([id])); return; }
      const anotacao: Anotacao = { id, kind: 'anotacao', paiId: disciplinaId, dia, horarioId, texto: novo };
      if (existe) trocar(anotacao); else guardar(anotacao);
    },

    /** Fui, faltei ou não teve; `null` tira a marca. */
    marcarAula: (horarioId: string, dia: string, marca: Marca | null, conteudo?: string) => {
      if (dia > dailyDateKey(new Date())) throw new Error('Essa aula ainda não aconteceu.');
      const id = idDaAula(horarioId, dia);
      trocarRegistros(registro => registro.id === id, marca ? [marcaDaAula(horarioId, dia, marca, conteudo)] : []);
      acertarCicloDeAulas();
      acertarDia(CICLO_DE_AULAS, dia);
    },

    registrarEstudoDoLiceu: (dia: string, disciplinaId: string | null, minutos: number) => {
      if (!chaveValida(dia) || dia > dailyDateKey(new Date())) throw new Error('Escolha um dia até hoje.');
      if (!Number.isFinite(minutos) || minutos < 1 || minutos > 1440) throw new Error('Informe os minutos estudados.');
      const escolhida = disciplinaId ? disciplina(disciplinaId) : null;
      if (escolhida?.idiomaId) throw new Error('Essa disciplina está ligada a Idiomas: registre a sessão no ciclo de Idiomas, que paga uma vez só.');
      if (escolhida?.arteId && subareaDaArte(escolhida.arteId)) throw new Error('Essa disciplina está ligada a uma arte: registre a sessão no Ateliê, que paga uma vez só.');
      const dono = escolhida ? curso(escolhida.cursoId) : null;
      if (dono && dia < dono.cadastro) throw new Error('Estudo de antes do cadastro do curso não conta.');
      const registro: RegistroDeEstudo = limpo({
        id: crypto.randomUUID(), kind: 'estudo', paiId: escolhida?.id, cursoId: dono?.id, dia, minutos: Math.round(minutos),
        areaTema: escolhida?.areaTema, subarea: dono ? tipoDe(dono.tipo).subarea : undefined,
      });
      cicloDeEstudo();
      trocarRegistros(() => false, [registro]);
      acertarDia(CICLO_DE_ESTUDO, dia);
    },
    removerEstudo: (id: string) => {
      const registro = get().liceuRegistros.find(outro => outro.id === id && outro.kind === 'estudo');
      if (!registro) return;
      trocarRegistros(outro => outro.id === id);
      acertarDia(CICLO_DE_ESTUDO, registro.dia);
    },

    /** Os dias e os minutos previstos do estudo. Só com dias escolhidos o ciclo aparece na rotina. */
    planejarEstudo: (plano: PlanoDoLiceu | null) => {
      const habit = cicloDeEstudo();
      if (!plano) return get().updateHabit(habit.id, { recurrenceConfig: { ...habit.recurrenceConfig, until: ontem() } });
      if (!Number.isInteger(plano.minutos) || plano.minutos < 1 || plano.minutos > 600) throw new Error('Informe os minutos de estudo por dia.');
      get().updateHabit(habit.id, { recurrenceType: plano.recurrenceType, recurrenceConfig: plano.recurrenceConfig, plannedTimeMinutes: plano.minutos });
    },

    /** Marcar o ciclo (ou parar o cronômetro) em Ciclos: "aulas" é ter ido a todas as sem marca; "estudo", o tempo feito ou o previsto. */
    concluirCicloDoLiceu: (habit: Habit, date: Date, minutos: number, cronometrado: boolean): number => {
      const dia = dailyDateKey(date), antes = get().user.totalScore;
      if (habit.sourceRefId === CICLO_DE_AULAS) {
        const marcadas = new Set(get().liceuRegistros.map(registro => registro.id));
        const novas = aulasDoDia(get().liceuItens, dia).filter(aula => !marcadas.has(aula.id) && dia >= aula.curso.cadastro && dia <= dailyDateKey(new Date()))
          .map(aula => marcaDaAula(aula.horario.id, dia, 'fui'));
        if (novas.length) trocarRegistros(() => false, novas);
      } else {
        const jaTem = estudosDoDia(get().liceuRegistros, dia).length > 0;
        const total = minutos > 0 ? minutos : habit.plannedTimeMinutes;
        if ((!jaTem || cronometrado) && total >= 1 && dia <= dailyDateKey(new Date())) {
          trocarRegistros(() => false, [{ id: crypto.randomUUID(), kind: 'estudo', dia, minutos: Math.round(total) }]);
        }
      }
      acertarDia(habit.sourceRefId!, dia, date);
      return Math.max(0, get().user.totalScore - antes);
    },

    /** Desmarcar o ciclo tira os "fui" do dia (faltas e "não teve" ficam) ou os minutos de estudo do dia. */
    desfazerCicloDoLiceu: (habit: Habit, date: Date) => {
      const dia = dailyDateKey(date);
      trocarRegistros(registro => registro.dia === dia && (habit.sourceRefId === CICLO_DE_AULAS
        ? registro.kind === 'aula' && registro.marca === 'fui' : registro.kind === 'estudo'));
      acertarDia(habit.sourceRefId!, dia);
    },

    /** Depois de abrir ou de sincronizar: cada dia volta a valer o que a união dos registros diz (dois aparelhos). */
    acertarLiceu: () => {
      if (!get().liceuRegistros.length) return;
      for (const [qual, kind] of [[CICLO_DE_AULAS, 'aula'], [CICLO_DE_ESTUDO, 'estudo']] as const) {
        const habit = cicloDoLiceu(get().habits, qual);
        if (!habit) continue;
        const dias = new Set([...get().liceuRegistros.filter(registro => registro.kind === kind).map(registro => registro.dia), ...habit.completions.flatMap(feita => feita.dateKey ? [feita.dateKey] : [])]);
        dias.forEach(dia => acertarDia(qual, dia));
      }
    },

    /** Prova, trabalho ou tarefa de casa: um encargo de verdade, ligado à disciplina. A data mora nele. */
    addEncargoDoLiceu: (disciplinaId: string, entrada: EntradaDeEncargo): Task => {
      const dona = disciplina(disciplinaId), dono = curso(dona.cursoId);
      const titulo = texto(entrada.titulo);
      if (!titulo) throw new Error('Dê um nome.');
      const subarea = tipoDe(dono.tipo).subarea;
      const novo = get().addTask({
        title: dona.oculta ? titulo : `${titulo} · ${dona.nome}`, areaId: AREA_ESTUDOS, subareaId: subarea,
        ...(entrada.dia ? { dueDate: entrada.dia } : {}), ...(entrada.esforco ? { effortLevel: entrada.esforco } : {}),
      });
      get().updateTask(novo.id, { sourceModule: 'modulo_liceu', sourceRefId: disciplinaId, liceu: { tipo: entrada.tipo, areaTema: dona.areaTema, subarea, ...(subareaDaArte(dona.arteId) ? { arteSub: subareaDaArte(dona.arteId) } : {}) } });
      return get().tasks.find(task => task.id === novo.id)!;
    },
  };
}

/** Os pontos que as aulas de um dia valem se a pessoa for a todas. */
export const previstoDasAulas = (aulas: ReadonlyArray<{ minutos: number; disciplina: Disciplina; curso: Curso }>) =>
  roundXp(aulas.reduce((soma, aula) => soma + pontosDaAula(aula.minutos, aula.disciplina.esforco ?? aula.curso.esforco), 0));

/** O cartão do ciclo de aulas mostra o previsto daquele dia: as aulas da grade, em pontos e em tempo. */
export function cicloNoDia(state: { liceuItens?: readonly ItemDoLiceu[] }, habit: Habit, date: Date): Habit {
  const aulas = aulasDoDia(state.liceuItens ?? [], dailyDateKey(date));
  return aulas.length ? { ...habit, plannedPoints: previstoDasAulas(aulas), plannedTimeMinutes: aulas.reduce((soma, aula) => soma + aula.minutos, 0) } : habit;
}

/** O ciclo de aulas é devido nos dias com aula na grade ou com alguma marca. */
export function liceuDevidoEm(state: { liceuItens?: readonly ItemDoLiceu[]; liceuRegistros?: readonly RegistroDoLiceu[] }, habit: Pick<Habit, 'completions'>, date: Date): boolean {
  const dia = dailyDateKey(date);
  return aulasDoDia(state.liceuItens ?? [], dia).length > 0 || (state.liceuRegistros ?? []).some(registro => registro.kind === 'aula' && registro.dia === dia)
    || habit.completions.some(feita => feita.dateKey === dia);
}
