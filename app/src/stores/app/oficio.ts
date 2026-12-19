/**
 * Módulo Ofício, fase 1 (ADR-008; Matheus, 09/12/2026): ofícios, exceções e turnos registrados em `workJobs`, `workExceptions` e
 * `workShifts` (uma linha cada, sincronizam por registro). O ciclo `modulo_oficio` (um por ofício) recebe uma conclusão por dia, com a
 * soma dos minutos dos turnos; quem calcula os pontos é `lib/oficio/pontos.ts`, fora de `calculateTaskScore`. Nada pontua antes do
 * cadastro. A autoavaliação nunca muda pontos. É código do módulo: chama as ações do Core, e o Core só lê `prepararConclusaoDoOficio`.
 */
import {
  AREA_PROFISSAO, SUBAREA_OFICIO, chaveDoDia, dataDaChave, jornadaDaVersao, minutosDoDia, naturezaDe, paraEntrada, previstoDoDia, resumoDaJornada, turnosPrevistos, validarDadosDoOficio, validarExcecao, validarOficio, versaoEm,
  type ConclusaoDoOficio, type EntradaExcecao, type EntradaOficio, type Excecao, type Oficio, type TurnoRegistrado,
} from '@/lib/oficio/jornada';
import { pontosDoOficio } from '@/lib/oficio/pontos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import type { Habit } from '@/types';
import { isHabitCompletedOnDate } from './helpers';
import type { StoreGet, StoreSet } from './types';

/** O ciclo de um ofício: o hábito raiz que o módulo criou para ele. */
export const findOficioHabit = (habits: readonly Habit[], oficioId: string): Habit | undefined =>
  habits.find(habit => habit.sourceModule === 'modulo_oficio' && habit.sourceRefId === oficioId && !habit.parentId);

interface EstadoDoOficio { workJobs?: readonly Oficio[]; workExceptions?: readonly Excecao[]; workShifts?: readonly TurnoRegistrado[] }

/**
 * O ciclo do Ofício é devido no dia se há turno previsto (jornada + exceções) ou se o dia já tem trabalho registrado ou concluído.
 * Folga, feriado, férias e afastamento não aparecem pendentes e não quebram nada (decisão 9).
 */
export function oficioDevidoEm(state: EstadoDoOficio, habit: Pick<Habit, 'sourceRefId' | 'completions'>, date: Date): boolean {
  const oficio = state.workJobs?.find(item => item.id === habit.sourceRefId);
  if (!oficio) return false;
  const dia = chaveDoDia(date);
  if (previstoDoDia(oficio, state.workExceptions ?? [], dia).minutos > 0) return true;
  return (state.workShifts ?? []).some(item => item.oficioId === oficio.id && item.dia === dia) || habit.completions.some(item => item.dateKey === dia);
}

const MOTIVOS_DE_FOLGA: ReadonlyArray<string> = ['folga', 'feriado', 'ferias', 'afastamento'];
/**
 * O ofício está de folga hoje por exceção (feriado, folga avulsa, férias, afastamento) e nada foi registrado: nos Ciclos o cartão
 * aparece já preenchido como folga, sem cobrar nada, e nunca conta como falha. Dia comum sem turno (domingo, folga da escala) não aparece.
 */
export function oficioEmFolga(state: EstadoDoOficio, habit: Pick<Habit, 'sourceRefId' | 'completions'>, date: Date): boolean {
  const oficio = state.workJobs?.find(item => item.id === habit.sourceRefId);
  if (!oficio) return false;
  const dia = chaveDoDia(date), previsto = previstoDoDia(oficio, state.workExceptions ?? [], dia);
  if (previsto.minutos > 0 || !previsto.motivo || !MOTIVOS_DE_FOLGA.includes(previsto.motivo)) return false;
  return !(state.workShifts ?? []).some(item => item.oficioId === oficio.id && item.dia === dia) && !habit.completions.some(item => item.dateKey === dia);
}

const ontemEmChave = () => { const ontem = new Date(); ontem.setDate(ontem.getDate() - 1); return dailyDateKey(ontem); };

export function createOficioSlice(set: StoreSet, get: StoreGet) {
  const oficioDe = (id: string) => get().workJobs.find(item => item.id === id);
  const hoje = () => chaveDoDia(new Date());

  /** O que o ciclo diz de si: título, áreas (a primária é sempre Fogo › Profissão), agenda e janela do dia típico. */
  const doCiclo = (oficio: Oficio) => {
    const versao = versaoEm(oficio, hoje()) ?? oficio.versoes.at(-1)!;
    const naturezas = oficio.naturezas.map(id => naturezaDe(id)!);
    const { dias, primeiro, tipico } = resumoDaJornada(jornadaDaVersao(versao));
    return {
      title: oficio.profissao.texto + (oficio.empresa ? ` · ${oficio.empresa}` : ''),
      areaId: AREA_PROFISSAO, subareaId: SUBAREA_OFICIO, elementId: 'fogo' as const,
      areaSecondaryId1: naturezas[0]?.area ?? null, subareaSecondaryId1: null,
      areaTertiaryId1: naturezas[1]?.area ?? null, subareaTertiaryId1: null,
      effortLevel: versao.esforco, plannedTimeMinutes: tipico, plannedPoints: Math.round(pontosDoOficio(tipico, versao.esforco)),
      recurrenceType: 'WEEKLY' as const,
      recurrenceConfig: { daysOfWeek: dias, ...(primeiro ? { time: primeiro } : {}), ...(oficio.encerramento ? { until: oficio.encerramento } : {}) },
    };
  };

  const garantirCiclo = (oficio: Oficio): Habit => {
    const existing = findOficioHabit(get().habits, oficio.id);
    if (existing) return existing;
    const habit = get().addHabit({
      ...doCiclo(oficio), description: 'A jornada de trabalho. Os turnos ficam no módulo Ofício.',
      sourceModule: 'modulo_oficio', sourceRefId: oficio.id, baseValue: 10,
    });
    return get().habits.find(item => item.id === habit.id) ?? habit;
  };

  const atualizarCiclo = (oficio: Oficio) => {
    const habit = findOficioHabit(get().habits, oficio.id);
    if (habit) get().updateHabit(habit.id, doCiclo(oficio));
  };

  const trocar = (oficio: Oficio) => set(state => ({ workJobs: state.workJobs.map(item => item.id === oficio.id ? oficio : item) }));

  /** A conclusão do dia que existe hoje, para guardar a autoavaliação ao refazer. */
  const conclusaoDoDia = (habit: Habit, dia: string) => habit.completions.find(item => item.dateKey === dia);

  /**
   * A conclusão do dia acompanha os turnos registrados: concluir de novo com o tempo corrigido é desfazer e concluir
   * (sem lançamento de estorno, como no resto do motor). A autoavaliação do dia fica.
   */
  const acertarDia = (oficioId: string, dia: string) => {
    const oficio = oficioDe(oficioId), habit = oficio && findOficioHabit(get().habits, oficioId);
    if (!oficio || !habit) return;
    const date = dataDaChave(dia), minutos = minutosDoDia(get().workShifts, oficioId, dia);
    const feita = conclusaoDoDia(habit, dia), completed = isHabitCompletedOnDate(habit, date);
    if (minutos <= 0) { if (completed && feita?.oficio?.origem === 'ponto') get().uncompleteHabit(habit.id, date); return; }
    if (completed && feita?.oficio?.minutos === minutos) return;
    const avaliacao = feita?.oficio ? { foco: feita.oficio.foco, desgaste: feita.oficio.desgaste, nota: feita.oficio.nota } : null;
    if (completed) get().uncompleteHabit(habit.id, date);
    get().completeHabit(habit.id, minutos, date);
    if (avaliacao && (avaliacao.foco !== undefined || avaliacao.desgaste !== undefined || avaliacao.nota)) get().registrarAutoavaliacao(oficioId, dia, avaliacao);
  };

  /** Turno aberto do ofício, se houver. */
  const aberto = (oficioId: string) => get().workShifts.find(item => item.oficioId === oficioId && !item.saida);

  const comTimer = (oficioId: string) => {
    const habit = findOficioHabit(get().habits, oficioId);
    if (!habit) throw new Error('O ciclo desse ofício não foi encontrado.');
    return habit;
  };

  return {
    workJobs: [] as Oficio[],
    workExceptions: [] as Excecao[],
    workShifts: [] as TurnoRegistrado[],

    addOficio: (entrada: EntradaOficio): Oficio => {
      const oficio = validarOficio(entrada, crypto.randomUUID(), hoje(), new Date().toISOString());
      set(state => ({ workJobs: [...state.workJobs, oficio] }));
      garantirCiclo(oficio);
      return oficio;
    },

    /**
     * Mudar a jornada ou o esforço vale a partir de `valeDesde` (hoje, por padrão; pode ser uma data futura): nasce uma versão nova
     * da jornada e o passado não se reescreve. Os dados do ofício (empresa, naturezas, datas) mudam na hora.
     */
    updateOficio: (id: string, entrada: EntradaOficio, valeDesde: string = hoje()): Oficio => {
      const atual = oficioDe(id);
      if (!atual) throw new Error('Ofício não encontrado.');
      const { jornada, esforco, ...dados } = validarDadosDoOficio(entrada);
      if (valeDesde < hoje()) throw new Error('A mudança vale a partir de hoje ou de um dia futuro: o passado não se reescreve.');
      const desde = valeDesde;
      const vigente = versaoEm(atual, desde) ?? atual.versoes.at(-1)!;
      const mudou = JSON.stringify(jornadaDaVersao(vigente)) !== JSON.stringify(jornada) || vigente.esforco !== esforco;
      const versoes = !mudou ? atual.versoes : [...atual.versoes.filter(item => item.valeDesde !== desde), { valeDesde: desde, esforco, ...jornada }];
      const oficio: Oficio = { ...atual, ...dados, versoes };
      if (!dados.cargo) delete oficio.cargo;
      if (!dados.empresa) delete oficio.empresa;
      if (!dados.ramo) delete oficio.ramo;
      if (!dados.cidade) delete oficio.cidade;
      if (!dados.confra) delete oficio.confra;
      trocar(oficio);
      garantirCiclo(oficio); atualizarCiclo(oficio);
      return oficio;
    },

    /** Tira uma versão que ainda não começou (a da jornada que vale de hoje em diante e a primeira nunca saem). */
    removerVersaoFutura: (id: string, valeDesde: string) => {
      const atual = oficioDe(id);
      if (!atual) throw new Error('Ofício não encontrado.');
      if (valeDesde <= hoje()) throw new Error('Só uma mudança que ainda não começou pode ser retirada.');
      trocar({ ...atual, versoes: atual.versoes.filter(item => item.valeDesde !== valeDesde) });
    },

    /** "Saí dessa empresa": o ciclo para no dia, o histórico e os pontos já ganhos ficam. */
    encerrarOficio: (id: string, dia: string) => {
      const atual = oficioDe(id);
      if (!atual) throw new Error('Ofício não encontrado.');
      const versao = versaoEm(atual, hoje()) ?? atual.versoes.at(-1)!;
      get().updateOficio(id, { ...paraEntrada(atual, versao), encerramento: dia });
    },
    reabrirOficio: (id: string) => {
      const atual = oficioDe(id);
      if (!atual) throw new Error('Ofício não encontrado.');
      const versao = versaoEm(atual, hoje()) ?? atual.versoes.at(-1)!;
      get().updateOficio(id, { ...paraEntrada(atual, versao), encerramento: null });
      const habit = findOficioHabit(get().habits, id);
      if (habit?.recurrenceConfig.until) { const resto = { ...habit.recurrenceConfig }; delete resto.until; get().updateHabit(habit.id, { recurrenceConfig: resto }); }
    },

    /** Apagar o ofício tira os registros dele; o ciclo sai da rotina e as conclusões já pagas ficam. */
    removeOficio: (id: string) => {
      const habit = findOficioHabit(get().habits, id);
      if (habit && get().timer.entityId === habit.id) get().stopTimer();
      set(state => ({
        workJobs: state.workJobs.filter(item => item.id !== id),
        workExceptions: state.workExceptions.filter(item => item.oficioId !== id),
        workShifts: state.workShifts.filter(item => item.oficioId !== id),
      }));
      if (habit) get().updateHabit(habit.id, { recurrenceConfig: { ...habit.recurrenceConfig, until: ontemEmChave() } });
    },

    addExcecao: (oficioId: string, entrada: EntradaExcecao): Excecao => {
      if (!oficioDe(oficioId)) throw new Error('Ofício não encontrado.');
      const excecao = validarExcecao(entrada, crypto.randomUUID(), oficioId);
      set(state => ({ workExceptions: [...state.workExceptions, excecao] }));
      return excecao;
    },
    removeExcecao: (id: string) => set(state => ({ workExceptions: state.workExceptions.filter(item => item.id !== id) })),

    // ---------- o ponto: Entrar, Pausa, Voltar, Sair (usa o cronômetro dos Ciclos; a pausa não desconta) ----------

    entrarNoPonto: (oficioId: string, date: Date = new Date()): TurnoRegistrado => {
      const oficio = oficioDe(oficioId);
      if (!oficio) throw new Error('Ofício não encontrado.');
      if (oficio.encerramento && chaveDoDia(date) > oficio.encerramento) throw new Error('Esse ofício foi encerrado.');
      if (aberto(oficioId)) throw new Error('Já há um turno aberto.');
      const habit = comTimer(oficioId);
      if (get().timer.entityId && get().timer.entityId !== habit.id) throw new Error('Outro cronômetro está em andamento. Encerre-o antes de entrar.');
      const dia = chaveDoDia(date);
      // Bater o ponto vale mais que o previsto: o previsto do dia sai e o dia se refaz ao sair.
      const previstos = get().workShifts.filter(item => item.oficioId === oficioId && item.dia === dia && item.origem === 'previsto');
      if (previstos.length) {
        set(state => ({ workShifts: state.workShifts.filter(item => !previstos.some(previsto => previsto.id === item.id)) }));
        if (isHabitCompletedOnDate(habit, dataDaChave(dia))) get().uncompleteHabit(habit.id, dataDaChave(dia));
      }
      const turno: TurnoRegistrado = { id: crypto.randomUUID(), oficioId, dia, entrada: date.toISOString(), saida: null, pausas: [], origem: 'ponto' };
      set(state => ({ workShifts: [...state.workShifts, turno] }));
      if (!get().timer.entityId) get().startTimer(habit.id, 'HABIT', date);
      // Entrada confirmada num horário que já passou: o cronômetro conta dele, não do toque.
      const atraso = Date.now() - date.getTime();
      if (atraso > 0 && get().timer.entityId === habit.id) set(state => ({ timer: { ...state.timer, startedAt: date, elapsedSeconds: Math.floor(atraso / 1000) } }));
      return turno;
    },

    pausarPonto: (oficioId: string, date: Date = new Date()) => {
      const turno = aberto(oficioId);
      if (!turno || turno.pausas.some(item => !item.ate)) return;
      set(state => ({ workShifts: state.workShifts.map(item => item.id === turno.id ? { ...item, pausas: [...item.pausas, { de: date.toISOString(), ate: null }] } : item) }));
      if (get().timer.entityId === comTimer(oficioId).id) get().pauseTimer();
    },

    voltarAoPonto: (oficioId: string, date: Date = new Date()) => {
      const turno = aberto(oficioId);
      if (!turno || !turno.pausas.some(item => !item.ate)) return;
      set(state => ({ workShifts: state.workShifts.map(item => item.id === turno.id ? { ...item, pausas: item.pausas.map(pausa => pausa.ate ? pausa : { ...pausa, ate: date.toISOString() }) } : item) }));
      if (get().timer.entityId === comTimer(oficioId).id) get().resumeTimer();
    },

    /** Fecha o turno. O tempo vai da entrada à saída; o dia é o do início, mesmo que passe da meia-noite. */
    sairDoPonto: (oficioId: string, date: Date = new Date()): TurnoRegistrado | null => {
      const turno = aberto(oficioId);
      if (!turno) return null;
      const fechado: TurnoRegistrado = { ...turno, saida: date.toISOString(), pausas: turno.pausas.map(pausa => pausa.ate ? pausa : { ...pausa, ate: date.toISOString() }) };
      set(state => ({ workShifts: state.workShifts.map(item => item.id === turno.id ? fechado : item) }));
      if (get().timer.entityId === findOficioHabit(get().habits, oficioId)?.id) get().stopTimer();
      acertarDia(oficioId, turno.dia);
      return fechado;
    },

    /**
     * Um turno lançado depois, sem bater o ponto (um show, uma aula dada): o dia, a hora em que começou e quantos minutos durou.
     * Vale como o ponto: tira o previsto do dia e o dia se refaz. É o que o Ateliê usa quando um evento "foi trabalho".
     */
    registrarTurnoAvulso: (oficioId: string, dia: string, inicio: string, minutos: number): TurnoRegistrado => {
      const oficio = oficioDe(oficioId);
      if (!oficio) throw new Error('Ofício não encontrado.');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dia) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(inicio)) throw new Error('Dia ou hora inválidos.');
      if (!Number.isInteger(minutos) || minutos < 1 || minutos > 1440) throw new Error('Informe os minutos trabalhados.');
      if (dia < oficio.cadastro) throw new Error('Esse dia é anterior ao cadastro do ofício.');
      if (oficio.encerramento && dia > oficio.encerramento) throw new Error('Esse ofício já estava encerrado nesse dia.');
      const entrada = new Date(`${dia}T${inicio}:00`);
      const turno: TurnoRegistrado = { id: crypto.randomUUID(), oficioId, dia, entrada: entrada.toISOString(), saida: new Date(entrada.getTime() + minutos * 60000).toISOString(), pausas: [], origem: 'ponto' };
      const habit = findOficioHabit(get().habits, oficioId);
      const previstos = get().workShifts.filter(item => item.oficioId === oficioId && item.dia === dia && item.origem === 'previsto');
      if (previstos.length) {
        set(state => ({ workShifts: state.workShifts.filter(item => !previstos.some(previsto => previsto.id === item.id)) }));
        if (habit && isHabitCompletedOnDate(habit, dataDaChave(dia))) get().uncompleteHabit(habit.id, dataDaChave(dia));
      }
      set(state => ({ workShifts: [...state.workShifts, turno] }));
      acertarDia(oficioId, dia);
      return turno;
    },

    /** Apagar um turno registrado refaz o dia (ou desfaz a conclusão, se nada sobrar). */
    removeTurnoRegistrado: (id: string) => {
      const turno = get().workShifts.find(item => item.id === id);
      if (!turno) return;
      if (!turno.saida && get().timer.entityId === findOficioHabit(get().habits, turno.oficioId)?.id) get().stopTimer();
      set(state => ({ workShifts: state.workShifts.filter(item => item.id !== id) }));
      const habit = findOficioHabit(get().habits, turno.oficioId), date = dataDaChave(turno.dia);
      if (habit && isHabitCompletedOnDate(habit, date) && minutosDoDia(get().workShifts, turno.oficioId, turno.dia) <= 0) get().uncompleteHabit(habit.id, date);
      else acertarDia(turno.oficioId, turno.dia);
    },

    /**
     * Chamado pelo Core ao concluir o ciclo: os minutos que pagam o dia. Com turnos registrados, a soma deles; sem bater ponto,
     * marcar o ciclo credita a jornada prevista do dia (e a registra como "previsto"). Antes do cadastro não há nada.
     */
    prepararConclusaoDoOficio: (habit: Habit, date: Date): { conclusao: ConclusaoDoOficio; previstoMinutos: number } | null => {
      const oficio = oficioDe(habit.sourceRefId ?? '');
      if (!oficio) return null;
      const dia = chaveDoDia(date), versao = versaoEm(oficio, dia);
      const previsto = previstoDoDia(oficio, get().workExceptions, dia);
      let minutos = minutosDoDia(get().workShifts, oficio.id, dia), origem: ConclusaoDoOficio['origem'] = 'ponto';
      if (!versao || dia < oficio.cadastro) return { conclusao: { oficioId: oficio.id, minutos: 0, versao: oficio.cadastro, esforco: oficio.versoes[0].esforco, origem: 'previsto' }, previstoMinutos: 0 };
      if (minutos <= 0) {
        origem = 'previsto';
        minutos = previsto.minutos;
        if (minutos > 0) set(state => ({ workShifts: [...state.workShifts, ...turnosPrevistos(oficio.id, dia, previsto.turnos, () => crypto.randomUUID())] }));
      }
      return { conclusao: { oficioId: oficio.id, minutos, versao: versao.valeDesde, esforco: versao.esforco, origem }, previstoMinutos: previsto.minutos };
    },

    /** Desfazer a conclusão tira o "previsto" do dia (o que veio do ponto fica). */
    soltarPrevistosDoOficio: (habit: Habit, date: Date) => {
      const dia = chaveDoDia(date);
      if (!get().workShifts.some(item => item.oficioId === habit.sourceRefId && item.dia === dia && item.origem === 'previsto')) return;
      set(state => ({ workShifts: state.workShifts.filter(item => !(item.oficioId === habit.sourceRefId && item.dia === dia && item.origem === 'previsto')) }));
    },

    /** Foco e desgaste do dia (1 a 5), com nota opcional. Só serve para ver padrões: nunca mexe nos pontos. */
    registrarAutoavaliacao: (oficioId: string, dia: string, avaliacao: { foco?: number; desgaste?: number; nota?: string }) => {
      const habit = findOficioHabit(get().habits, oficioId), feita = habit && conclusaoDoDia(habit, dia);
      if (!habit || !feita?.oficio) throw new Error('Conclua o dia de trabalho primeiro.');
      const nivel = (valor: number | undefined) => { if (valor === undefined) return undefined; if (!Number.isInteger(valor) || valor < 1 || valor > 5) throw new Error('A avaliação vai de 1 a 5.'); return valor; };
      const foco = nivel(avaliacao.foco), desgaste = nivel(avaliacao.desgaste), nota = avaliacao.nota?.trim().slice(0, 500);
      const oficio: ConclusaoDoOficio = { ...feita.oficio, ...(foco !== undefined ? { foco } : {}), ...(desgaste !== undefined ? { desgaste } : {}), ...(nota ? { nota } : {}) };
      get().updateHabit(habit.id, { completions: habit.completions.map(item => item.id === feita.id ? { ...item, oficio } : item) });
    },
  };
}
