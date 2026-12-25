/**
 * Módulo Ateliê, fase 1 (ADR-022; Matheus, 18/12/2026). `atelieItens` é o que a pessoa cadastra (artes, obras, ideias);
 * `atelieRegistros`, as sessões (uma linha cada). Há **um ciclo `modulo_atelie` por arte** (`sourceRefId` = id da arte,
 * id fixo `atelie-<arte>`), com uma conclusão por dia **calculada a partir das sessões** (`lib/atelie/registros.ts`):
 * dois aparelhos chegam ao mesmo valor. Eventos, plano de ensino e evolução são das fases seguintes.
 */
import { idDoTopicoDoMapa, mapaDe, mapasDoTipo } from '@/lib/atelie/mapas';
import { comEstado, revisado } from '@/lib/atelie/plano';
import { diaDeArte, sessoesDoDia } from '@/lib/atelie/registros';
import { BASE_DA_SESSAO, REGRA_DO_ATELIE } from '@/lib/atelie/pontos';
import { atividadeDe } from '@/lib/atelie/atividades';
import {
  AREA_ARTE, AREA_TECNICA, PAPEIS_NO_EVENTO, TIPOS_DE_EVENTO, TIPOS_DE_SESSAO, tipoDe,
  type Arte, type Esforco, type Evento, type Midia, type EstadoDoTopico, type PapelNoEvento, type TipoDeEvento, type Ideia, type ItemDoAtelie, type NivelDoTopico, type Obra, type RegistroDeSessao, type RegistroDoAtelie, type SituacaoDaArte, type SituacaoDaObra, type TipoDeSessao, type Topico,
} from '@/lib/atelie/tipos';
import { applyCycleXpDelta } from '@/lib/cycles/reward-ledger';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { fireSparkOf } from '@/lib/domain/ledger';
import type { Habit, HabitCompletion, RecurrenceType, Task } from '@/types';
import { calculateHabitExecutedScore, getScheduledStreak } from './helpers';
import type { StoreGet, StoreSet } from './types';

export const MODULO_DO_ATELIE = 'modulo_atelie' as const;

export const cicloDaArte = (habits: readonly Habit[], arteId: string): Habit | undefined =>
  habits.find(habit => habit.sourceModule === MODULO_DO_ATELIE && habit.sourceRefId === arteId && !habit.parentId);

/** As metas com data de uma arte: os encargos do Ateliê que apontam para a própria arte (os do Palco apontam para o evento). */
export const metasDaArte = (tasks: readonly Task[], arteId: string): Task[] =>
  tasks.filter(task => task.sourceModule === MODULO_DO_ATELIE && task.sourceRefId === arteId)
    .sort((a, b) => String(a.dueDate ?? '').localeCompare(String(b.dueDate ?? '')) || a.id.localeCompare(b.id));

export interface EntradaDeArte {
  nome: string; tipo: string; situacao: SituacaoDaArte; esforco: Esforco;
  musa?: string; subarea?: string; dias?: number[]; minutos?: number; grupo?: string; resumoAnterior?: string; campos?: Record<string, string>;
}
export interface EntradaDeEvento {
  titulo: string; tipo: TipoDeEvento; dia: string; hora?: string; local?: string; papel: PapelNoEvento; obraIds?: string[]; minutos: number; esforco?: Esforco; foiTrabalho?: boolean; projetoId?: string;
}
/** `atividade`, quando vem, decide o tipo (`lib/atelie/atividades.ts`). A pessoa não escolhe para onde vão os 30%. */
export interface EntradaDeSessao { dia: string; tipo: TipoDeSessao; atividade?: string; minutos: number; obraId?: string; topicoId?: string; eventoId?: string; foco?: string }
/** Uma meta com data (fase 5): vira um encargo comum ligado à arte, em Fogo › Arte na subárea da arte. */
export interface EntradaDeMeta { titulo: string; dia: string; obraId?: string }
export interface EntradaDeMidia { tipo: 'foto' | 'link'; dia: string; titulo?: string; ref: string }
export interface EntradaDeTopico { titulo: string; nivel: NivelDoTopico; trilha?: string }
export interface EntradaDeObra { titulo: string; situacao?: SituacaoDaObra; notas?: string; links?: string[] }

const NIVEIS_VALIDOS: ReadonlySet<string> = new Set(['base', 'intermediario', 'avancado']);
const chaveValida = (dia: string) => /^\d{4}-\d{2}-\d{2}$/.test(dia);
const meioDia = (dia: string) => new Date(`${dia}T12:00:00`);
const texto = (valor: string | undefined, limite = 120) => valor?.trim().slice(0, limite) || undefined;
const ontem = () => { const dia = new Date(); dia.setDate(dia.getDate() - 1); return dailyDateKey(dia); };
/** Tira os campos vazios: o registro salvo não leva `undefined`. */
const limpo = <T extends object>(item: T): T => Object.fromEntries(Object.entries(item).filter(([, valor]) => valor !== undefined && valor !== '')) as T;
const diasValidos = (dias: readonly number[] | undefined) => [...new Set((dias ?? []).filter(dia => Number.isInteger(dia) && dia >= 0 && dia <= 6))].sort();

export function createAtelieSlice(set: StoreSet, get: StoreGet) {
  const item = <T extends ItemDoAtelie>(id: string, kind: T['kind'], erro: string): T => {
    const achado = get().atelieItens.find((outro): outro is T => outro.id === id && outro.kind === kind);
    if (!achado) throw new Error(erro);
    return achado;
  };
  const arte = (id: string) => item<Arte>(id, 'arte', 'Arte não encontrada.');
  const trocar = (novo: ItemDoAtelie) => set(state => ({ atelieItens: state.atelieItens.map(outro => outro.id === novo.id ? novo : outro) }));
  const guardar = (...novos: ItemDoAtelie[]) => set(state => ({ atelieItens: [...state.atelieItens, ...novos] }));
  const trocarRegistros = (tirar: (registro: RegistroDoAtelie) => boolean, novos: RegistroDoAtelie[] = []) =>
    set(state => ({ atelieRegistros: [...state.atelieRegistros.filter(registro => !tirar(registro)), ...novos] }));

  /** O encargo do evento: um encargo comum da área Arte, na subárea da arte, com a data, o tempo de palco e o esforço. */
  const dadosDoEncargo = (dona: Arte, evento: Evento) => ({
    title: `${evento.titulo} · ${dona.nome}`, areaId: AREA_ARTE, subareaId: dona.subarea, dueDate: evento.dia,
    effortLevel: evento.esforco, plannedTimeMinutes: evento.minutos,
  });
  const criarEncargo = (dona: Arte, evento: Evento): string => {
    const novo = get().addTask({ ...dadosDoEncargo(dona, evento), ...(evento.projetoId ? { parentId: evento.projetoId } : {}) });
    get().updateTask(novo.id, { sourceModule: MODULO_DO_ATELIE, sourceRefId: evento.id });
    // Dentro de uma Jornada ou Grande Obra que já existe: o bônus de concluir é o dela, sem bônus do Ateliê.
    const dentro = get().tasks.find(task => task.id === novo.id)!;
    if (evento.projetoId) set(state => ({
      quests: state.quests.map(quest => quest.id === evento.projetoId ? { ...quest, tasks: [...quest.tasks, dentro], itemOrder: [...quest.itemOrder, dentro.id] } : quest),
      projects: state.projects.map(projeto => projeto.id === evento.projetoId ? { ...projeto, tasks: [...projeto.tasks, dentro] } : projeto),
    }));
    return novo.id;
  };
  const validarEvento = (arteId: string, entrada: EntradaDeEvento) => {
    const titulo = texto(entrada.titulo, 160);
    if (!titulo) throw new Error('Dê um nome ao evento.');
    if (!TIPOS_DE_EVENTO.some(tipo => tipo.id === entrada.tipo)) throw new Error('Escolha o tipo do evento.');
    if (!PAPEIS_NO_EVENTO.some(papel => papel.id === entrada.papel)) throw new Error('Escolha o seu papel.');
    if (!chaveValida(entrada.dia)) throw new Error('Informe a data do evento.');
    if (entrada.hora && !/^([01]\d|2[0-3]):[0-5]\d$/.test(entrada.hora)) throw new Error('Hora inválida.');
    if (!Number.isInteger(entrada.minutos) || entrada.minutos < 1 || entrada.minutos > 1440) throw new Error('Informe o tempo de palco, em minutos.');
    const esforco = (entrada.esforco ?? arte(arteId).esforco) as Esforco;
    if (![1, 2, 3, 4, 5].includes(esforco)) throw new Error('Esforço inválido.');
    const obras = new Set(get().atelieItens.filter(outro => outro.kind === 'obra' && outro.paiId === arteId).map(outro => outro.id));
    const obraIds = [...new Set(entrada.obraIds ?? [])].filter(id => obras.has(id));
    if (entrada.projetoId && !get().quests.some(q => q.id === entrada.projetoId) && !get().projects.some(p => p.id === entrada.projetoId)) throw new Error('Grande Obra ou Jornada não encontrada.');
    return { titulo, esforco, obraIds };
  };
  const guardarEvento = (novo: Evento) => set(state => ({ atelieItens: state.atelieItens.map(outro => outro.id === novo.id ? novo : outro) }));
  const descolarDaGrandeObra = (taskId: string) => set(state => ({
    quests: state.quests.map(quest => quest.tasks.some(task => task.id === taskId) ? { ...quest, tasks: quest.tasks.filter(task => task.id !== taskId), itemOrder: quest.itemOrder.filter(outro => outro !== taskId) } : quest),
    projects: state.projects.map(projeto => projeto.tasks.some(task => task.id === taskId) ? { ...projeto, tasks: projeto.tasks.filter(task => task.id !== taskId) } : projeto),
  }));

  /** O id é fixo: dois aparelhos sem rede criam o mesmo ciclo, e a junção não paga o dia duas vezes. */
  const criarCiclo = (dados: Parameters<ReturnType<StoreGet>['addHabit']>[0], arteId: string): Habit => {
    const id = `atelie-${arteId}`, criado = get().addHabit(dados);
    set(state => ({ habits: state.habits.map(outro => outro.id === criado.id ? { ...outro, id } : outro) }));
    return cicloDaArte(get().habits, arteId)!;
  };

  /** Só uma arte "praticando" com dias escolhidos aparece na rotina. Sem isso o ciclo fica encerrado, e o histórico fica. */
  const acertarCiclo = (dona: Arte): Habit => {
    const cobrada = dona.situacao === 'praticando' && !!dona.dias?.length;
    const habit = cicloDaArte(get().habits, dona.id);
    const agenda = cobrada
      ? { recurrenceType: 'WEEKLY' as RecurrenceType, recurrenceConfig: { daysOfWeek: dona.dias! }, plannedTimeMinutes: dona.minutos ?? 30 }
      : { recurrenceType: 'WEEKLY' as RecurrenceType, recurrenceConfig: { daysOfWeek: habit?.recurrenceConfig.daysOfWeek ?? [], until: ontem() }, plannedTimeMinutes: habit?.plannedTimeMinutes ?? dona.minutos ?? 30 };
    if (!habit) {
      return criarCiclo({
        ...agenda, title: dona.nome, description: `Prática de ${dona.nome}.`, sourceModule: MODULO_DO_ATELIE, sourceRefId: dona.id, elementId: 'fogo',
        areaId: AREA_ARTE, subareaId: dona.subarea, areaSecondaryId1: null, subareaSecondaryId1: null, areaTertiaryId1: null, subareaTertiaryId1: null,
        // O esforço da arte vale para os eventos (fase 3); a sessão é a base 5 com a régua de tempo, como Idiomas.
        baseValue: BASE_DA_SESSAO, plannedPoints: BASE_DA_SESSAO, effortLevel: 1, startDate: new Date(),
      }, dona.id);
    }
    const mudou = habit.title !== dona.nome || habit.subareaId !== dona.subarea || habit.plannedTimeMinutes !== agenda.plannedTimeMinutes
      || JSON.stringify(habit.recurrenceConfig) !== JSON.stringify(agenda.recurrenceConfig) || habit.recurrenceType !== agenda.recurrenceType;
    if (mudou) get().updateHabit(habit.id, { ...agenda, title: dona.nome, subareaId: dona.subarea });
    return cicloDaArte(get().habits, dona.id)!;
  };

  /** Deixa a conclusão do dia igual ao que as sessões dizem: cria, troca ou tira. O XP acompanha a diferença. */
  const acertarDia = (arteId: string, dia: string, quando?: Date) => {
    const habit = cicloDaArte(get().habits, arteId);
    if (!habit) return;
    const calculado = diaDeArte(get().atelieRegistros, arteId, dia, minutos => calculateHabitExecutedScore({ ...habit, plannedPoints: BASE_DA_SESSAO, childHabits: [], semanticType: null }, minutos));
    const doDia = habit.completions.filter(feita => feita.dateKey === dia);
    const atual = doDia[0];
    if (!calculado && !atual) return;
    if (calculado && doDia.length === 1 && atual.id === `${habit.id}:${dia}` && atual.xpAwarded === calculado.pontos && atual.timeSpentMinutes === calculado.minutos
      && JSON.stringify(atual.xpShares) === JSON.stringify(calculado.parcelas) && JSON.stringify(atual.atelie) === JSON.stringify(calculado.conclusao)) return;
    const nova: HabitCompletion | null = calculado ? {
      id: `${habit.id}:${dia}`, habitId: habit.id, dateKey: dia,
      completionDate: atual?.completionDate ?? quando ?? (dia === dailyDateKey(new Date()) ? new Date() : meioDia(dia)),
      timeSpentMinutes: calculado.minutos, scoreEarned: calculado.pontos, executedScore: calculado.pontos, plannedScoreAtCompletion: calculado.pontos,
      xpAwarded: calculado.pontos, xpElementId: 'fogo', xpRuleset: REGRA_DO_ATELIE, formulaVersion: REGRA_DO_ATELIE,
      xpShares: calculado.parcelas, atelie: calculado.conclusao,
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

  const nomeDoTipo = (id: string) => tipoDe(id).nome;

  const validarArte = (entrada: EntradaDeArte) => {
    const nome = texto(entrada.nome) ?? texto(nomeDoTipo(entrada.tipo));
    if (!nome) throw new Error('Dê um nome à arte.');
    const minutos = entrada.minutos;
    if (minutos !== undefined && !(Number.isInteger(minutos) && minutos >= 1 && minutos <= 600)) throw new Error('Informe os minutos previstos por dia, de 1 a 600.');
    return nome;
  };
  const camposDe = (tipo: string, campos: Record<string, string> | undefined) => {
    const aceitos = new Set(tipoDe(tipo).campos.map(campo => campo.id));
    const lista = Object.entries(campos ?? {}).filter(([id, valor]) => aceitos.has(id) && valor.trim()).map(([id, valor]) => [id, valor.trim().slice(0, 500)] as const);
    return lista.length ? Object.fromEntries(lista) : undefined;
  };

  return {
    atelieItens: [] as ItemDoAtelie[],
    atelieRegistros: [] as RegistroDoAtelie[],

    addArte: (entrada: EntradaDeArte): Arte => {
      const nome = validarArte(entrada), tipo = tipoDe(entrada.tipo);
      const nova: Arte = limpo({
        id: crypto.randomUUID(), kind: 'arte', nome, tipo: tipo.id, musa: entrada.musa ?? tipo.musa, subarea: entrada.subarea ?? tipo.subarea,
        situacao: entrada.situacao, esforco: entrada.esforco, dias: diasValidos(entrada.dias).length ? diasValidos(entrada.dias) : undefined, minutos: entrada.minutos,
        grupo: texto(entrada.grupo), resumoAnterior: texto(entrada.resumoAnterior, 2000), campos: camposDe(tipo.id, entrada.campos), cadastro: dailyDateKey(new Date()),
      });
      guardar(nova);
      acertarCiclo(nova);
      return nova;
    },

    updateArte: (id: string, entrada: EntradaDeArte) => {
      const atual = arte(id), nome = validarArte(entrada), tipo = tipoDe(entrada.tipo);
      const nova: Arte = limpo({
        ...atual, nome, tipo: tipo.id, musa: entrada.musa, subarea: entrada.subarea ?? tipo.subarea, situacao: entrada.situacao, esforco: entrada.esforco,
        dias: diasValidos(entrada.dias).length ? diasValidos(entrada.dias) : undefined, minutos: entrada.minutos,
        grupo: texto(entrada.grupo), resumoAnterior: texto(entrada.resumoAnterior, 2000), campos: camposDe(tipo.id, entrada.campos),
      });
      if (!entrada.musa) delete nova.musa;
      if (!nova.dias) delete nova.dias;
      trocar(nova);
      acertarCiclo(nova);
    },

    /** Tira a arte, as obras e as ideias. As sessões já feitas continuam pagas; o ciclo sai da rotina e o histórico fica. */
    removerArte: (id: string) => {
      // As metas ainda abertas saem com a arte; as concluídas ficam, como qualquer encargo pago.
      metasDaArte(get().tasks, id).filter(task => !task.isCompleted).forEach(task => get().deleteTask(task.id));
      get().atelieItens.forEach(outro => { if (outro.kind === 'evento' && outro.paiId === id && outro.encargoId) { get().deleteTask(outro.encargoId); descolarDaGrandeObra(outro.encargoId); } });
      const dona = arte(id), obras = new Set(get().atelieItens.filter(outro => outro.kind === 'obra' && outro.paiId === id).map(outro => outro.id));
      acertarCiclo({ ...dona, situacao: 'deixei' });
      set(state => ({ atelieItens: state.atelieItens.filter(outro => outro.id !== id && !('paiId' in outro && (outro.paiId === id || obras.has(outro.paiId)))) }));
    },

    addObra: (arteId: string, entrada: EntradaDeObra): Obra => {
      arte(arteId);
      const titulo = texto(entrada.titulo, 160);
      if (!titulo) throw new Error('Dê um título à obra.');
      const nova: Obra = limpo({ id: crypto.randomUUID(), kind: 'obra', paiId: arteId, titulo, situacao: entrada.situacao ?? 'quero', notas: texto(entrada.notas, 5000), links: entrada.links?.map(link => link.trim()).filter(Boolean).slice(0, 20) });
      guardar(nova);
      return nova;
    },
    updateObra: (id: string, entrada: EntradaDeObra) => {
      const atual = item<Obra>(id, 'obra', 'Obra não encontrada.');
      const titulo = texto(entrada.titulo, 160);
      if (!titulo) throw new Error('Dê um título à obra.');
      trocar(limpo({ ...atual, titulo, situacao: entrada.situacao ?? atual.situacao, notas: texto(entrada.notas, 5000), links: entrada.links?.map(link => link.trim()).filter(Boolean).slice(0, 20) }));
    },
    /** As ideias da obra voltam para a arte; as sessões que a citavam ficam sem obra (o pagamento não muda). */
    removerObra: (id: string) => {
      const obra = item<Obra>(id, 'obra', 'Obra não encontrada.');
      set(state => ({
        atelieItens: state.atelieItens.filter(outro => outro.id !== id && !(outro.kind === 'midia' && outro.paiId === id)).map(outro => outro.kind === 'ideia' && outro.paiId === id ? { ...outro, paiId: obra.paiId } : outro),
        atelieRegistros: state.atelieRegistros.map(registro => registro.obraId === id ? Object.fromEntries(Object.entries(registro).filter(([nome]) => nome !== 'obraId')) as RegistroDoAtelie : registro),
      }));
      for (const registro of get().atelieRegistros.filter(outro => outro.paiId === obra.paiId)) acertarDia(obra.paiId, registro.dia);
    },

    /** Uma ideia rápida, ligada à arte ou à obra, para não perder a inspiração. Não paga. */
    addIdeia: (paiId: string, textoDaIdeia: string): Ideia => {
      const dono = get().atelieItens.find(outro => outro.id === paiId && (outro.kind === 'arte' || outro.kind === 'obra'));
      if (!dono) throw new Error('Arte ou obra não encontrada.');
      const valor = texto(textoDaIdeia, 2000);
      if (!valor) throw new Error('Escreva a ideia.');
      const nova: Ideia = { id: crypto.randomUUID(), kind: 'ideia', paiId, texto: valor, dia: dailyDateKey(new Date()) };
      guardar(nova);
      return nova;
    },
    /** Corrige o texto, prende no alto ou liga a uma obra da mesma arte (sem obra, volta para a arte). O dia da ideia não muda. */
    updateIdeia: (id: string, mudancas: { texto?: string; fixada?: boolean; obraId?: string }) => {
      const atual = item<Ideia>(id, 'ideia', 'Ideia não encontrada.'), valor = mudancas.texto === undefined ? atual.texto : texto(mudancas.texto, 2000);
      if (!valor) throw new Error('Escreva a ideia.');
      const obraAtual = get().atelieItens.find((outro): outro is Obra => outro.id === atual.paiId && outro.kind === 'obra'), arteId = obraAtual?.paiId ?? atual.paiId;
      let paiId = atual.paiId;
      if (mudancas.obraId === '') paiId = arteId;
      else if (mudancas.obraId) {
        if (item<Obra>(mudancas.obraId, 'obra', 'Obra não encontrada.').paiId !== arteId) throw new Error('Essa obra é de outra arte.');
        paiId = mudancas.obraId;
      }
      trocar(limpo<Ideia>({ ...atual, texto: valor, paiId, fixada: (mudancas.fixada ?? atual.fixada) || undefined }));
    },
    /** A ideia vira uma obra que a pessoa quer fazer e continua guardada, ligada a ela. Não paga. */
    ideiaViraObra: (id: string, titulo: string): Obra => {
      const ideia = item<Ideia>(id, 'ideia', 'Ideia não encontrada.');
      if (get().atelieItens.some(outro => outro.id === ideia.paiId && outro.kind === 'obra')) throw new Error('Essa ideia já está ligada a uma obra.');
      const nova = get().addObra(ideia.paiId, { titulo });
      trocar({ ...ideia, paiId: nova.id });
      return nova;
    },
    removerIdeia: (id: string) => {
      item<Ideia>(id, 'ideia', 'Ideia não encontrada.');
      set(state => ({ atelieItens: state.atelieItens.filter(outro => outro.id !== id) }));
    },

    // ---------- evolução (fase 4): fotos e links de uma obra; nada aqui paga ----------

    addMidia: (paiId: string, entrada: EntradaDeMidia): Midia => {
      const dono = get().atelieItens.find(outro => outro.id === paiId && (outro.kind === 'arte' || outro.kind === 'obra'));
      if (!dono) throw new Error('Obra ou arte não encontrada.');
      if (!chaveValida(entrada.dia) || entrada.dia > dailyDateKey(new Date())) throw new Error('Escolha um dia até hoje.');
      const ref = entrada.ref.trim();
      if (entrada.tipo === 'foto') { if (!/^foto:[\w-]+\/[\w.-]+$/.test(ref)) throw new Error('Foto inválida.'); }
      else if (entrada.tipo === 'link') {
        let endereco: URL | null = null;
        try { endereco = new URL(ref); } catch { endereco = null; }
        if (!endereco || !['http:', 'https:'].includes(endereco.protocol)) throw new Error('Cole um endereço que comece com http:// ou https://.');
      } else throw new Error('Escolha foto ou link.');
      const nova: Midia = limpo({ id: crypto.randomUUID(), kind: 'midia' as const, paiId, tipo: entrada.tipo, dia: entrada.dia, titulo: texto(entrada.titulo, 120), ref: ref.slice(0, 1000) });
      guardar(nova);
      return nova;
    },
    removerMidia: (id: string) => {
      item<Midia>(id, 'midia', 'Item não encontrado.');
      set(state => ({ atelieItens: state.atelieItens.filter(outro => outro.id !== id) }));
    },

    // ---------- Palco (fase 3): o evento é um encargo comum; "foi trabalho" não paga aqui ----------

    addEvento: (arteId: string, entrada: EntradaDeEvento): Evento => {
      const dona = arte(arteId), { titulo, esforco, obraIds } = validarEvento(arteId, entrada);
      const evento: Evento = limpo({
        id: crypto.randomUUID(), kind: 'evento' as const, paiId: arteId, titulo, tipo: entrada.tipo, dia: entrada.dia, hora: entrada.hora, local: texto(entrada.local, 160), papel: entrada.papel,
        obraIds: obraIds.length ? obraIds : undefined, minutos: entrada.minutos, esforco, foiTrabalho: entrada.foiTrabalho ? true : undefined, projetoId: entrada.foiTrabalho ? undefined : entrada.projetoId,
      });
      guardar(evento);
      if (!evento.foiTrabalho) trocar({ ...evento, encargoId: criarEncargo(dona, evento) });
      return get().atelieItens.find(outro => outro.id === evento.id) as Evento;
    },
    /** Mudar o evento muda o encargo junto. Um evento já concluído não se edita: desfaça o encargo antes. */
    updateEvento: (id: string, entrada: EntradaDeEvento) => {
      const atual = item<Evento>(id, 'evento', 'Evento não encontrado.'), dona = arte(atual.paiId);
      const tarefa = atual.encargoId ? get().tasks.find(task => task.id === atual.encargoId) : undefined;
      if (tarefa?.isCompleted) throw new Error('Esse evento já foi concluído. Desfaça o encargo para editar.');
      if (atual.turnoId && get().workShifts.some(turno => turno.id === atual.turnoId)) throw new Error('Esse evento já foi lançado no Ofício. Apague o turno para editar.');
      const { titulo, esforco, obraIds } = validarEvento(atual.paiId, entrada);
      const novo: Evento = limpo({
        ...atual, titulo, tipo: entrada.tipo, dia: entrada.dia, hora: entrada.hora, local: texto(entrada.local, 160), papel: entrada.papel, obraIds: obraIds.length ? obraIds : undefined,
        minutos: entrada.minutos, esforco, foiTrabalho: entrada.foiTrabalho ? true : undefined, projetoId: entrada.foiTrabalho ? undefined : entrada.projetoId, encargoId: undefined,
        oficioId: entrada.foiTrabalho ? atual.oficioId : undefined, turnoId: entrada.foiTrabalho ? atual.turnoId : undefined,
      });
      if (tarefa) { get().deleteTask(tarefa.id); descolarDaGrandeObra(tarefa.id); }
      guardarEvento(novo);
      if (!novo.foiTrabalho) trocar({ ...novo, encargoId: criarEncargo(dona, novo) });
    },
    removerEvento: (id: string) => {
      const evento = item<Evento>(id, 'evento', 'Evento não encontrado.');
      if (evento.turnoId && get().workShifts.some(turno => turno.id === evento.turnoId)) throw new Error('Esse evento já foi lançado no Ofício. Apague o turno primeiro.');
      if (evento.encargoId) { get().deleteTask(evento.encargoId); descolarDaGrandeObra(evento.encargoId); }
      set(state => ({
        atelieItens: state.atelieItens.filter(outro => outro.id !== id),
        atelieRegistros: state.atelieRegistros.map(registro => registro.kind === 'sessao' && registro.eventoId === id ? limpo({ ...registro, eventoId: undefined }) : registro),
      }));
    },
    /** O app oferece criar o registro no Ofício: um turno no dia do evento, com o tempo de palco. Paga no Ofício, não aqui. */
    lancarEventoNoOficio: (id: string, oficioId: string) => {
      const evento = item<Evento>(id, 'evento', 'Evento não encontrado.');
      if (!evento.foiTrabalho) throw new Error('Marque o evento como "foi trabalho" antes.');
      if (evento.turnoId && get().workShifts.some(turno => turno.id === evento.turnoId)) throw new Error('Esse evento já está no Ofício.');
      const turno = get().registrarTurnoAvulso(oficioId, evento.dia, evento.hora ?? '20:00', evento.minutos);
      trocar({ ...evento, oficioId, turnoId: turno.id });
    },

    // ---------- plano de ensino (fase 2): nada aqui paga ----------

    /** Traz os tópicos do mapa para a arte. Os que já existem (mesmo id) ficam como estão, escondidos ou não. */
    carregarMapaDaArte: (arteId: string, mapaId: string): number => {
      const dona = arte(arteId), mapa = mapaDe(mapaId);
      if (!mapa || !mapasDoTipo(dona.tipo).some(outro => outro.id === mapa.id)) throw new Error('Esse mapa não serve a esta arte.');
      const existentes = new Set(get().atelieItens.map(outro => outro.id));
      const base = get().atelieItens.filter(outro => outro.kind === 'topico' && outro.paiId === arteId).length;
      const novos: Topico[] = mapa.topicos.filter(topico => !existentes.has(idDoTopicoDoMapa(arteId, topico.id)))
        .map((topico, i) => ({ id: idDoTopicoDoMapa(arteId, topico.id), kind: 'topico', paiId: arteId, titulo: topico.titulo, nivel: topico.nivel, ordem: base + i + 1, estado: 'nao-vi', trilha: topico.trilha, origem: 'mapa' }));
      guardar(...novos);
      if (dona.mapaId !== mapa.id) trocar({ ...dona, mapaId: mapa.id });
      return novos.length;
    },

    /** Um tópico da própria pessoa (ou o professor): título, nível e ordem. */
    addTopicoDaArte: (arteId: string, entrada: EntradaDeTopico): Topico => {
      arte(arteId);
      const titulo = texto(entrada.titulo, 160);
      if (!titulo) throw new Error('Dê um título ao tópico.');
      if (!NIVEIS_VALIDOS.has(entrada.nivel)) throw new Error('Escolha o nível.');
      const ordem = get().atelieItens.filter(outro => outro.kind === 'topico' && outro.paiId === arteId).reduce((maior, outro) => Math.max(maior, (outro as Topico).ordem), 0) + 1;
      const novo: Topico = limpo({ id: crypto.randomUUID(), kind: 'topico', paiId: arteId, titulo, nivel: entrada.nivel, ordem, estado: 'nao-vi' as const, trilha: entrada.trilha, origem: 'proprio' as const });
      guardar(novo);
      return novo;
    },
    updateTopicoDaArte: (id: string, entrada: EntradaDeTopico) => {
      const atual = item<Topico>(id, 'topico', 'Tópico não encontrado.');
      const titulo = texto(entrada.titulo, 160);
      if (!titulo) throw new Error('Dê um título ao tópico.');
      if (!NIVEIS_VALIDOS.has(entrada.nivel)) throw new Error('Escolha o nível.');
      trocar(limpo({ ...atual, titulo, nivel: entrada.nivel, trilha: entrada.trilha ?? atual.trilha }));
    },
    estadoDoTopicoDaArte: (id: string, estado: EstadoDoTopico) => trocar(comEstado(item<Topico>(id, 'topico', 'Tópico não encontrado.'), estado, dailyDateKey(new Date()))),
    /** "Domino todo o Base": muda só os que ainda não estão naquele estado. Os escondidos ficam de fora. */
    estadoDoNivelDaArte: (arteId: string, nivel: NivelDoTopico, estado: EstadoDoTopico): number => {
      arte(arteId);
      const hoje = dailyDateKey(new Date());
      const alvo = get().atelieItens.filter((outro): outro is Topico => outro.kind === 'topico' && outro.paiId === arteId && outro.nivel === nivel && !outro.oculto && outro.estado !== estado);
      const novos = new Map(alvo.map(topico => [topico.id, comEstado(topico, estado, hoje)]));
      set(state => ({ atelieItens: state.atelieItens.map(outro => novos.get(outro.id) ?? outro) }));
      return novos.size;
    },
    /** Nivelamento: a pessoa marca o que já sabe e o resto fica como estava. */
    nivelarArte: (arteId: string, ids: readonly string[]): number => {
      arte(arteId);
      const hoje = dailyDateKey(new Date()), marcados = new Set(ids);
      const alvo = get().atelieItens.filter((outro): outro is Topico => outro.kind === 'topico' && outro.paiId === arteId && marcados.has(outro.id) && outro.estado !== 'domino');
      const novos = new Map(alvo.map(topico => [topico.id, comEstado(topico, 'domino', hoje)]));
      set(state => ({ atelieItens: state.atelieItens.map(outro => novos.get(outro.id) ?? outro) }));
      return novos.size;
    },
    /** Tópico do mapa fica escondido (volta pelo "mostrar escondidos"); o da pessoa é apagado. */
    removerTopicoDaArte: (id: string) => {
      const topico = item<Topico>(id, 'topico', 'Tópico não encontrado.');
      if (topico.origem === 'mapa') trocar({ ...topico, oculto: true });
      else set(state => ({ atelieItens: state.atelieItens.filter(outro => outro.id !== id) }));
    },
    mostrarTopicoDaArte: (id: string) => {
      const { oculto: _escondido, ...resto } = item<Topico>(id, 'topico', 'Tópico não encontrado.');
      void _escondido;
      trocar(resto);
    },
    revisarTopicoDaArte: (id: string, lembrou: boolean) => trocar(revisado(item<Topico>(id, 'topico', 'Tópico não encontrado.'), lembrou, dailyDateKey(new Date()))),

    registrarSessao: (arteId: string, entrada: EntradaDeSessao): RegistroDeSessao => {
      const dona = arte(arteId), dia = entrada.dia;
      if (!chaveValida(dia) || dia > dailyDateKey(new Date())) throw new Error('Escolha um dia até hoje.');
      if (dia < dona.cadastro) throw new Error('Sessões de antes do cadastro da arte não contam.');
      if (!Number.isFinite(entrada.minutos) || entrada.minutos < 1 || entrada.minutos > 1440) throw new Error('Informe os minutos da sessão.');
      const atividade = atividadeDe(dona.tipo, entrada.atividade);
      if (entrada.atividade && !atividade) throw new Error('Essa atividade não é desta arte.');
      const tipo = atividade?.tipo ?? entrada.tipo;
      if (!TIPOS_DE_SESSAO.some(outro => outro.id === tipo)) throw new Error('Escolha o tipo da sessão.');
      if (entrada.obraId) {
        const obra = item<Obra>(entrada.obraId, 'obra', 'Obra não encontrada.');
        if (obra.paiId !== arteId) throw new Error('Essa obra é de outra arte.');
      }
      if (entrada.eventoId) {
        const evento = item<Evento>(entrada.eventoId, 'evento', 'Evento não encontrado.');
        if (evento.paiId !== arteId) throw new Error('Esse evento é de outra arte.');
      }
      if (entrada.topicoId) {
        const topico = item<Topico>(entrada.topicoId, 'topico', 'Tópico não encontrado.');
        if (topico.paiId !== arteId) throw new Error('Esse tópico é de outra arte.');
      }
      const registro: RegistroDeSessao = limpo({
        id: crypto.randomUUID(), kind: 'sessao', paiId: arteId, dia, tipo, atividade: atividade?.id, minutos: Math.round(entrada.minutos),
        obraId: entrada.obraId, topicoId: entrada.topicoId, eventoId: tipo === 'ensaio' ? entrada.eventoId : undefined, foco: texto(entrada.foco, 200),
        subarea: dona.subarea, pratica: AREA_TECNICA,
      });
      // Uma arte que ainda era "quero começar" ou estava pausada volta a praticar ao registrar uma sessão.
      if (dona.situacao !== 'praticando') { const nova = { ...dona, situacao: 'praticando' as const }; trocar(nova); acertarCiclo(nova); }
      trocarRegistros(() => false, [registro]);
      acertarDia(arteId, dia);
      return registro;
    },
    removerSessao: (id: string) => {
      const registro = get().atelieRegistros.find(outro => outro.id === id);
      if (!registro) return;
      trocarRegistros(outro => outro.id === id);
      acertarDia(registro.paiId, registro.dia);
    },

    // ---------- Ritmo (fase 5): a meta com data é um encargo comum, pago como qualquer encargo ----------

    addMetaDaArte: (arteId: string, entrada: EntradaDeMeta): Task => {
      const dona = arte(arteId), titulo = texto(entrada.titulo, 160);
      if (!titulo) throw new Error('Escreva a meta.');
      if (!chaveValida(entrada.dia) || entrada.dia < dailyDateKey(new Date())) throw new Error('Escolha uma data de hoje em diante.');
      const obra = entrada.obraId ? item<Obra>(entrada.obraId, 'obra', 'Obra não encontrada.') : undefined;
      if (obra && obra.paiId !== arteId) throw new Error('Essa obra é de outra arte.');
      const novo = get().addTask({ title: `${titulo} · ${dona.nome}`, areaId: AREA_ARTE, subareaId: dona.subarea, dueDate: entrada.dia, effortLevel: dona.esforco });
      get().updateTask(novo.id, { sourceModule: MODULO_DO_ATELIE, sourceRefId: arteId });
      return get().tasks.find(task => task.id === novo.id)!;
    },
    removerMetaDaArte: (taskId: string) => {
      const meta = get().tasks.find(task => task.id === taskId && task.sourceModule === MODULO_DO_ATELIE);
      if (!meta) throw new Error('Meta não encontrada.');
      if (meta.isCompleted) throw new Error('Essa meta já foi concluída. Desfaça o encargo para tirar.');
      get().deleteTask(taskId);
    },

    /** Marcar o ciclo (ou parar o cronômetro) em Ciclos: vira uma sessão de prática com o tempo feito ou o previsto. */
    concluirCicloDoAtelie: (habit: Habit, date: Date, minutos: number, cronometrado: boolean): number => {
      const dia = dailyDateKey(date), antes = get().user.totalScore, dona = get().atelieItens.find((outro): outro is Arte => outro.id === habit.sourceRefId && outro.kind === 'arte');
      const jaTem = sessoesDoDia(get().atelieRegistros, habit.sourceRefId ?? '', dia).length > 0;
      const total = minutos > 0 ? minutos : habit.plannedTimeMinutes;
      if (dona && (!jaTem || cronometrado) && total >= 1 && dia <= dailyDateKey(new Date()) && dia >= dona.cadastro) {
        trocarRegistros(() => false, [{ id: crypto.randomUUID(), kind: 'sessao', paiId: dona.id, dia, tipo: 'pratica', minutos: Math.round(total), subarea: dona.subarea, pratica: AREA_TECNICA }]);
      }
      acertarDia(habit.sourceRefId!, dia, date);
      return Math.max(0, get().user.totalScore - antes);
    },

    /** Desmarcar o ciclo tira as sessões do dia daquela arte. */
    desfazerCicloDoAtelie: (habit: Habit, date: Date) => {
      const dia = dailyDateKey(date), arteId = habit.sourceRefId ?? '';
      trocarRegistros(registro => registro.paiId === arteId && registro.dia === dia);
      acertarDia(arteId, dia);
    },

    /** Depois de abrir ou de sincronizar: cada dia volta a valer o que a união das sessões diz (dois aparelhos). */
    acertarAtelie: () => {
      if (!get().atelieRegistros.length) return;
      const artes = new Set(get().atelieRegistros.map(registro => registro.paiId));
      for (const arteId of artes) {
        const habit = cicloDaArte(get().habits, arteId);
        if (!habit) continue;
        const dias = new Set([...get().atelieRegistros.filter(registro => registro.paiId === arteId).map(registro => registro.dia), ...habit.completions.flatMap(feita => feita.dateKey ? [feita.dateKey] : [])]);
        dias.forEach(dia => acertarDia(arteId, dia));
      }
    },
  };
}
