/**
 * Módulo Espelho, fase 1 (ADR-024). `espelhoItens` é o que a pessoa configura: os ajustes (interruptores e Lua), as manutenções e as
 * rotinas. Dois tipos de ciclo `modulo_espelho`, os dois pelo motor dos Ciclos, sem regra de pontos própria:
 * - **manutenção**: um ciclo "a cada N dias, da última vez" (`fromLast`, ADR-009 §8), id fixo `espelho-manutencao-<id>`, base 5,
 *   sem tempo previsto, como os cuidados da Morada. Fora da Harmonia, como todo ciclo "da última vez".
 * - **rotina**: um ciclo com passos (`childHabits`), id fixo `espelho-rotina-<id>`, pela régua dos Ciclos com o tempo previsto.
 * Sem Prana. O dia em que cada cuidado foi feito vive só nas conclusões do ciclo.
 *
 * Fase 2: profissionais e serviços. O serviço nasce no "Fui" de uma manutenção com profissional e o que paga é o ciclo da
 * manutenção (base 5, um por dia); profissional, serviço, foto, estrela e "Lançar no Cofre" não pagam nada.
 */
import { idDoPedido } from '@/lib/listas/origens';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { BASE_DA_MANUTENCAO } from '@/lib/espelho/pontos';
import { itemDoCatalogo, modeloDeRotina, tempoDaRotina } from '@/lib/espelho/catalogo';
import {
  AREA_CUIDADO, FUNCIONOU, FUNCOES, ID_DOS_AJUSTES, MAX_DIAS, MAX_FOTOS, MIN_DIAS, MODULO_DO_ESPELHO, SEM_INTERRUPTORES, SUBAREAS_DO_ESPELHO, fotosDoServico, idDoCicloDaManutencao, idDoCicloDaRotina,
  type AgendaDaRotina, type AjustesDoEspelho, type FuncaoDoProfissional, type InterruptorId, type Interruptores, type ItemDoEspelho, type Manutencao, type PassoDaRotina, type PeriodoDaRotina,
  type Funcionou, type Pote, type Produto, type Profissional, type QuemFaz, type Rotina, type Servico,
} from '@/lib/espelho/tipos';
import { VALIDADES_EM_MESES, poteAberto, tipoDeProduto } from '@/lib/espelho/prateleira';
import { somarDias } from '@/lib/temporal/ultima-vez';
import type { Habit, RecurrenceType } from '@/types';
import type { StoreGet, StoreSet } from './types';

export const cicloDaManutencao = (habits: readonly Habit[], manutencaoId: string): Habit | undefined =>
  habits.find(habit => habit.sourceModule === MODULO_DO_ESPELHO && habit.sourceRefId === manutencaoId && habit.id === idDoCicloDaManutencao(manutencaoId));
export const cicloDaRotina = (habits: readonly Habit[], rotinaId: string): Habit | undefined =>
  habits.find(habit => habit.sourceModule === MODULO_DO_ESPELHO && habit.sourceRefId === rotinaId && habit.id === idDoCicloDaRotina(rotinaId));
export const ajustesDoEspelho = (itens: readonly ItemDoEspelho[]): AjustesDoEspelho | undefined => itens.find((item): item is AjustesDoEspelho => item.kind === 'ajustes');

export interface EntradaDeAjustes { interruptores: Partial<Interruptores>; lua?: boolean }
export interface EntradaDeManutencao { titulo: string; cadaDias: number; subarea: string; quem: QuemFaz; ultimaVez?: string | null; tipo?: string }
export interface EntradaDeProfissional { nome: string; funcao: FuncaoDoProfissional; lugar?: string; contato?: string; preco?: number | null }
export interface EntradaDeServico {
  manutencaoId: string; dia?: string; profissionalId?: string | null; titulo?: string; pedido?: string; preco?: number | null; nota?: string; referencia?: string[]; resultado?: string[];
}
export type MudancaDeServico = Partial<Omit<EntradaDeServico, 'manutencaoId'>>;
export interface EntradaDeVisita { titulo: string; dia: string; subarea: string; profissionalId?: string | null }
const CENTAVOS_MAX = 99_999_999;
export interface EntradaDeProduto { nome: string; tipo: string; ativo?: string; validadeMeses?: number | null; duracaoDias?: number | null; funcionou?: Funcionou | null; nota?: string }
const MAX_POTES = 60;
export interface EntradaDeRotina { titulo: string; subarea: string; agenda: AgendaDaRotina; periodo?: PeriodoDaRotina | null; passos: PassoDaRotina[]; modelo?: string }

const chaveValida = (dia: string) => /^\d{4}-\d{2}-\d{2}$/.test(dia);
const texto = (valor: string | undefined, limite = 120) => valor?.trim().slice(0, limite) || undefined;
const hoje = () => dailyDateKey(new Date());
const meioDia = (dia: string) => new Date(`${dia}T12:00:00`);
const limpo = <T extends object>(item: T): T => Object.fromEntries(Object.entries(item).filter(([, valor]) => valor !== undefined && valor !== '')) as T;
const IDS_DE_INTERRUPTOR = Object.keys(SEM_INTERRUPTORES) as InterruptorId[];
const MAX_PASSOS = 20;

export function createEspelhoSlice(set: StoreSet, get: StoreGet) {
  const achar = <T extends ItemDoEspelho>(id: string, kind: T['kind'], erro: string): T => {
    const achado = get().espelhoItens.find((outro): outro is T => outro.id === id && outro.kind === kind);
    if (!achado) throw new Error(erro);
    return achado;
  };
  const guardar = (novo: ItemDoEspelho) => set(state => ({ espelhoItens: [...state.espelhoItens, novo] }));
  const trocar = (novo: ItemDoEspelho) => set(state => ({ espelhoItens: state.espelhoItens.map(outro => outro.id === novo.id ? novo : outro) }));
  /** Sai dos Ciclos sem apagar o histórico nem os pontos: a agenda termina ontem. */
  const encerrar = (habit: Habit | undefined) => {
    if (!habit || habit.recurrenceConfig.until) return;
    get().updateHabit(habit.id, { recurrenceConfig: { ...habit.recurrenceConfig, until: somarDias(hoje(), -1) } });
  };
  const criarComIdFixo = (dados: Partial<Habit>, id: string): Habit => {
    const criado = get().addHabit(dados);
    set(state => ({ habits: state.habits.map(outro => outro.id === criado.id ? { ...outro, id } : outro) }));
    return get().habits.find(outro => outro.id === id)!;
  };
  /** A marca "na lista" mora aqui; a quantidade e o carrinho desse pedido, nas Listas. Mudou a marca, o pedido recomeça. */
  const semPedido = (id: string) => {
    const pedido = idDoPedido({ modulo: 'espelho', id });
    if (get().listasItens.some(item => item.id === pedido)) set(state => ({ listasItens: state.listasItens.filter(item => item.id !== pedido) }));
  };
  const subareaValida = (id: string) => {
    if (!SUBAREAS_DO_ESPELHO.some(item => item.id === id)) throw new Error('Escolha onde o cuidado fica.');
    return id;
  };

  // ── manutenções ───────────────────────────────────────────────────────────────────────────────
  const agendaDaManutencao = (manutencao: Manutencao) => ({
    recurrenceType: 'INTERVAL' as RecurrenceType,
    recurrenceConfig: { everyDays: manutencao.cadaDias, fromLast: true, anchor: manutencao.ultimaVez ? somarDias(manutencao.ultimaVez, manutencao.cadaDias) : manutencao.cadastro },
  });
  /** O ciclo acompanha o cadastro: título, intervalo, subárea e, sem nenhuma conclusão, a primeira data. */
  const acertarCicloDaManutencao = (manutencao: Manutencao) => {
    const habit = cicloDaManutencao(get().habits, manutencao.id), agenda = agendaDaManutencao(manutencao), ativo = !manutencao.arquivado;
    if (!habit) {
      if (!ativo) return;
      criarComIdFixo({
        ...agenda, title: manutencao.titulo, description: 'Cuidado pessoal.', sourceModule: MODULO_DO_ESPELHO, sourceRefId: manutencao.id, elementId: 'terra',
        areaId: AREA_CUIDADO, subareaId: manutencao.subarea, areaSecondaryId1: null, subareaSecondaryId1: null, areaTertiaryId1: null, subareaTertiaryId1: null,
        baseValue: BASE_DA_MANUTENCAO, plannedPoints: BASE_DA_MANUTENCAO, plannedTimeMinutes: 0, effortLevel: 1, startDate: meioDia(manutencao.cadastro),
      }, idDoCicloDaManutencao(manutencao.id));
      return;
    }
    if (!ativo) { encerrar(habit); return; }
    const { until } = habit.recurrenceConfig, atual = { ...habit.recurrenceConfig };
    delete atual.until; delete atual.dueBy;
    const mudou = habit.title !== manutencao.titulo || JSON.stringify(atual) !== JSON.stringify(agenda.recurrenceConfig) || !!until || habit.subareaId !== manutencao.subarea;
    if (mudou) get().updateHabit(habit.id, { ...agenda, title: manutencao.titulo, subareaId: manutencao.subarea });
  };
  const validarManutencao = (entrada: EntradaDeManutencao) => {
    const titulo = texto(entrada.titulo, 80);
    if (!titulo) throw new Error('Dê um nome ao cuidado.');
    if (!Number.isInteger(entrada.cadaDias) || entrada.cadaDias < MIN_DIAS || entrada.cadaDias > MAX_DIAS) throw new Error(`O intervalo vai de ${MIN_DIAS} a ${MAX_DIAS} dias.`);
    if (entrada.quem !== 'casa' && entrada.quem !== 'profissional') throw new Error('Diga se é em casa ou com profissional.');
    if (entrada.ultimaVez && (!chaveValida(entrada.ultimaVez) || entrada.ultimaVez > hoje())) throw new Error('A última vez não pode ser no futuro.');
    return { titulo, subarea: subareaValida(entrada.subarea) };
  };

  // ── rotinas ───────────────────────────────────────────────────────────────────────────────────
  const diasValidos = (dias: readonly number[]) => [...new Set(dias.filter(dia => Number.isInteger(dia) && dia >= 0 && dia <= 6))].sort();
  const agendaLimpa = (agenda: AgendaDaRotina): AgendaDaRotina => {
    if (agenda.tipo === 'diaria') return { tipo: 'diaria' };
    const dias = diasValidos(agenda.dias ?? []);
    if (!dias.length) throw new Error('Escolha os dias da semana da rotina.');
    return { tipo: 'semana', dias };
  };
  const agendaDoCiclo = (rotina: Pick<Rotina, 'agenda' | 'periodo'>) => ({
    recurrenceType: (rotina.agenda.tipo === 'semana' ? 'WEEKLY' : 'DAILY') as RecurrenceType,
    recurrenceConfig: { ...(rotina.agenda.tipo === 'semana' ? { daysOfWeek: rotina.agenda.dias } : {}), ...(rotina.periodo ? { period: rotina.periodo } : {}) },
  });
  const acertarCicloDaRotina = (rotina: Rotina) => {
    const habit = cicloDaRotina(get().habits, rotina.id), ativo = !rotina.arquivado, agenda = agendaDoCiclo(rotina);
    if (!habit) return;
    if (!ativo) { encerrar(habit); return; }
    // A subárea de um ciclo com passos mora nos passos (o motor dos Ciclos a tira do pai).
    for (const passo of habit.childHabits) if (passo.subareaId !== rotina.subarea) get().updateHabitChild(passo.id, { areaId: AREA_CUIDADO, subareaId: rotina.subarea });
    const mudou = habit.title !== rotina.titulo || habit.recurrenceType !== agenda.recurrenceType
      || JSON.stringify({ ...habit.recurrenceConfig, until: undefined }) !== JSON.stringify({ ...agenda.recurrenceConfig, until: undefined }) || !!habit.recurrenceConfig.until;
    if (mudou) get().updateHabit(habit.id, { ...agenda, title: rotina.titulo });
  };
  const validarRotina = (entrada: EntradaDeRotina) => {
    const titulo = texto(entrada.titulo, 80);
    if (!titulo) throw new Error('Dê um nome à rotina.');
    const passos = entrada.passos.flatMap(passo => {
      const nome = texto(passo.titulo, 120);
      if (!nome) return [];
      if (passo.minutos !== undefined && !(Number.isInteger(passo.minutos) && passo.minutos >= 0 && passo.minutos <= 240)) throw new Error(`O tempo de "${nome}" vai de 0 a 240 minutos.`);
      return [limpo<PassoDaRotina>({ titulo: nome, minutos: passo.minutos || undefined })];
    });
    if (!passos.length) throw new Error('Ponha ao menos um passo na rotina.');
    if (passos.length > MAX_PASSOS) throw new Error(`Uma rotina leva até ${MAX_PASSOS} passos.`);
    return { titulo, subarea: subareaValida(entrada.subarea), agenda: agendaLimpa(entrada.agenda), passos, periodo: entrada.periodo === 'manha' || entrada.periodo === 'noite' ? entrada.periodo : undefined };
  };

  // ── profissionais e serviços ──────────────────────────────────────────────────────
  const centavos = (valor: number | null | undefined, erro: string) => {
    if (valor === null || valor === undefined) return undefined;
    if (!(Number.isInteger(valor) && valor > 0 && valor <= CENTAVOS_MAX)) throw new Error(erro);
    return valor;
  };
  const dadosDoProfissional = (entrada: EntradaDeProfissional) => {
    const nome = texto(entrada.nome, 80);
    if (!nome) throw new Error('Dê um nome ao profissional.');
    if (!FUNCOES.some(item => item.id === entrada.funcao)) throw new Error('Escolha o que o profissional faz.');
    return { nome, funcao: entrada.funcao, lugar: texto(entrada.lugar), contato: texto(entrada.contato), preco: centavos(entrada.preco, 'Informe um valor válido.') };
  };
  const fotosValidas = (fotos: readonly string[] | undefined, nome: string) => {
    const lista = [...new Set(fotos ?? [])];
    if (lista.length > MAX_FOTOS) throw new Error(`Até ${MAX_FOTOS} fotos de ${nome}.`);
    if (lista.some(foto => typeof foto !== 'string' || !foto.startsWith('foto:'))) throw new Error('Foto inválida.');
    return lista.length ? lista : undefined;
  };
  const dadosDoServico = (entrada: EntradaDeServico, tituloPadrao: string) => {
    if (entrada.profissionalId) achar<Profissional>(entrada.profissionalId, 'profissional', 'Profissional não encontrado.');
    return {
      profissionalId: entrada.profissionalId || undefined, titulo: texto(entrada.titulo, 80) ?? tituloPadrao, pedido: texto(entrada.pedido, 400), nota: texto(entrada.nota, 200),
      preco: centavos(entrada.preco, 'Informe um valor válido.'), referencia: fotosValidas(entrada.referencia, 'referência'), resultado: fotosValidas(entrada.resultado, 'resultado'),
    };
  };

  // ── prateleira ────────────────────────────────────────────────────────────────────
  const dadosDoProduto = (entrada: EntradaDeProduto) => {
    const nome = texto(entrada.nome, 80);
    if (!nome) throw new Error('Dê um nome ao produto.');
    if (!tipoDeProduto(entrada.tipo)) throw new Error('Escolha o tipo do produto.');
    const validade = entrada.validadeMeses ?? undefined, duracao = entrada.duracaoDias ?? undefined;
    if (validade !== undefined && !(VALIDADES_EM_MESES as readonly number[]).includes(validade)) throw new Error('Escolha a validade do potinho na embalagem.');
    if (duracao !== undefined && !(Number.isInteger(duracao) && duracao >= 1 && duracao <= 1095)) throw new Error('A duração vai de 1 a 1095 dias.');
    if (entrada.funcionou && !FUNCIONOU.some(item => item.id === entrada.funcionou)) throw new Error('Resposta inválida.');
    return { nome, tipo: entrada.tipo, ativo: texto(entrada.ativo, 80), validadeMeses: validade, duracaoDias: duracao, funcionou: entrada.funcionou || undefined, nota: texto(entrada.nota, 300) };
  };
  const produto = (id: string) => achar<Produto>(id, 'produto', 'Produto não encontrado.');
  const diaDoPote = (dia: string) => {
    if (!chaveValida(dia) || dia > hoje()) throw new Error('A data não pode ser no futuro.');
    return dia;
  };

  return {
    espelhoItens: [] as ItemDoEspelho[],

    /** A primeira abertura e a troca depois: o que a pessoa liga. Nada é apagado ao desligar; só deixa de ser sugerido. */
    salvarAjustesDoEspelho: (entrada: EntradaDeAjustes): AjustesDoEspelho => {
      const atual = ajustesDoEspelho(get().espelhoItens);
      const interruptores = { ...SEM_INTERRUPTORES, ...atual?.interruptores };
      for (const id of IDS_DE_INTERRUPTOR) if (typeof entrada.interruptores[id] === 'boolean') interruptores[id] = entrada.interruptores[id]!;
      const novo: AjustesDoEspelho = { id: ID_DOS_AJUSTES, kind: 'ajustes', interruptores, lua: entrada.lua ?? atual?.lua ?? false, cadastro: atual?.cadastro ?? hoje() };
      if (atual) trocar(novo); else guardar(novo);
      return novo;
    },

    addManutencao: (entrada: EntradaDeManutencao): Manutencao => {
      const { titulo, subarea } = validarManutencao(entrada);
      const novo = limpo<Manutencao>({ id: crypto.randomUUID(), kind: 'manutencao', tipo: entrada.tipo && itemDoCatalogo(entrada.tipo) ? entrada.tipo : 'outra', titulo, subarea, cadaDias: entrada.cadaDias, ultimaVez: entrada.ultimaVez ?? undefined, quem: entrada.quem, cadastro: hoje() });
      guardar(novo);
      acertarCicloDaManutencao(novo);
      return novo;
    },

    /** A manutenção do catálogo com o N sugerido; a pessoa troca depois. */
    addManutencaoDoCatalogo: (catalogoId: string, ultimaVez?: string | null): Manutencao => {
      const item = itemDoCatalogo(catalogoId);
      if (!item) throw new Error('Cuidado não encontrado no catálogo.');
      return get().addManutencao({ titulo: item.titulo, cadaDias: item.cadaDias, subarea: item.subarea, quem: item.quem, tipo: item.id, ultimaVez });
    },

    updateManutencao: (id: string, entrada: EntradaDeManutencao) => {
      const atual = achar<Manutencao>(id, 'manutencao', 'Cuidado não encontrado.'), { titulo, subarea } = validarManutencao(entrada);
      const novo = limpo<Manutencao>({ ...atual, titulo, subarea, cadaDias: entrada.cadaDias, quem: entrada.quem, ultimaVez: entrada.ultimaVez ?? undefined });
      if (!entrada.ultimaVez) delete novo.ultimaVez;
      trocar(novo);
      acertarCicloDaManutencao(novo);
    },

    /** Arquivar tira do dia a dia e guarda o histórico; voltar a usar desarquiva. */
    arquivarManutencao: (id: string, arquivado: boolean) => {
      const atual = achar<Manutencao>(id, 'manutencao', 'Cuidado não encontrado.'), novo = { ...atual, arquivado: arquivado || undefined } as Manutencao;
      if (!arquivado) delete novo.arquivado;
      trocar(novo);
      acertarCicloDaManutencao(novo);
    },

    /** Tira a manutenção e os serviços dela. Os pontos já pagos ficam; o ciclo sai dos Ciclos. Devolve as fotos para o aparelho apagar do servidor. */
    removerManutencao: (id: string): string[] => {
      achar<Manutencao>(id, 'manutencao', 'Cuidado não encontrado.');
      encerrar(cicloDaManutencao(get().habits, id));
      const servicos = get().espelhoItens.filter((item): item is Servico => item.kind === 'servico' && item.manutencaoId === id);
      set(state => ({ espelhoItens: state.espelhoItens.filter(item => item.id !== id && !(item.kind === 'servico' && item.manutencaoId === id)) }));
      return servicos.flatMap(fotosDoServico);
    },

    /** "Fiz": conclui o ciclo pelo motor dos Ciclos (base 5, um por dia). Devolve os pontos; fazer de novo no mesmo dia não paga. */
    fazerManutencao: (id: string, dia: string = hoje()): number => {
      const manutencao = achar<Manutencao>(id, 'manutencao', 'Cuidado não encontrado.');
      if (!chaveValida(dia) || dia > hoje()) throw new Error('A data não pode ser no futuro.');
      if (!cicloDaManutencao(get().habits, id)) acertarCicloDaManutencao(manutencao);
      const habit = cicloDaManutencao(get().habits, id);
      if (!habit) throw new Error('Este cuidado está arquivado.');
      return get().completeHabitChild(habit.id, 0, meioDia(dia));
    },

    /** Desfaz o "fiz" daquele dia: o relógio volta à vez anterior. */
    desfazerManutencao: (id: string, dia: string) => {
      const habit = cicloDaManutencao(get().habits, id);
      if (habit) get().uncompleteHabitChild(habit.id, meioDia(dia));
    },

    addRotina: (entrada: EntradaDeRotina): Rotina => {
      const { titulo, subarea, agenda, passos, periodo } = validarRotina(entrada);
      const nova = limpo<Rotina>({ id: crypto.randomUUID(), kind: 'rotina', titulo, subarea, modelo: entrada.modelo && modeloDeRotina(entrada.modelo) ? entrada.modelo : undefined, agenda, periodo, cadastro: hoje() });
      const ciclo = agendaDoCiclo(nova), tempo = tempoDaRotina(passos);
      guardar(nova);
      const habit = criarComIdFixo({
        ...ciclo, title: titulo, description: 'Rotina de cuidado pessoal.', sourceModule: MODULO_DO_ESPELHO, sourceRefId: nova.id, elementId: 'terra',
        areaId: AREA_CUIDADO, subareaId: subarea, areaSecondaryId1: null, subareaSecondaryId1: null, areaTertiaryId1: null, subareaTertiaryId1: null,
        plannedTimeMinutes: tempo, startDate: meioDia(nova.cadastro),
      }, idDoCicloDaRotina(nova.id));
      // Os passos são os de um ciclo comum (1 ponto cada, com o tempo previsto): a régua dos Ciclos paga a rotina.
      for (const passo of passos) get().addHabitChild(habit.id, { title: passo.titulo, semanticType: 'VALUABLE', plannedPoints: 1, plannedTimeMinutes: passo.minutos, areaId: AREA_CUIDADO, subareaId: subarea });
      return nova;
    },

    addRotinaDeModelo: (modeloId: string): Rotina => {
      const modelo = modeloDeRotina(modeloId);
      if (!modelo) throw new Error('Modelo não encontrado.');
      return get().addRotina({ titulo: modelo.titulo, subarea: modelo.subarea, agenda: modelo.agenda, periodo: modelo.periodo, passos: [...modelo.passos], modelo: modelo.id });
    },

    /** Nome, subárea, dias e parte do dia. Os passos se ajustam em `ajustarPassosDaRotina` ou nos Ciclos. */
    updateRotina: (id: string, entrada: Pick<EntradaDeRotina, 'titulo' | 'subarea' | 'agenda' | 'periodo'>) => {
      const atual = achar<Rotina>(id, 'rotina', 'Rotina não encontrada.'), titulo = texto(entrada.titulo, 80);
      if (!titulo) throw new Error('Dê um nome à rotina.');
      const novo = limpo<Rotina>({ ...atual, titulo, subarea: subareaValida(entrada.subarea), agenda: agendaLimpa(entrada.agenda), periodo: entrada.periodo === 'manha' || entrada.periodo === 'noite' ? entrada.periodo : undefined });
      if (!entrada.periodo) delete novo.periodo;
      trocar(novo);
      acertarCicloDaRotina(novo);
    },

    /**
     * Os passos de uma rotina, na ordem dada: o que tem `id` muda de nome ou de minutos, o que não tem entra, e o que faltar sai com o
     * histórico e os pontos dele (o XP é a soma dos registros). São as mesmas ações que os Ciclos usam nos subitens; a régua dos pontos não muda.
     */
    ajustarPassosDaRotina: (id: string, passos: readonly (PassoDaRotina & { id?: string; remedio?: string | null })[]) => {
      const rotina = achar<Rotina>(id, 'rotina', 'Rotina não encontrada.'), ciclo = () => cicloDaRotina(get().habits, id), antes = ciclo();
      if (!antes) throw new Error('O ciclo desta rotina não foi encontrado.');
      const certos = passos.filter(passo => passo.titulo.trim()), limpos = validarRotina({ ...rotina, passos: certos }).passos, ordem: string[] = [];
      limpos.forEach((passo, i) => {
        const atual = certos[i].id ? antes.childHabits.find(filho => filho.id === certos[i].id) : undefined, minutos = passo.minutos ?? 0;
        if (atual) { if (atual.title !== passo.titulo || atual.plannedTimeMinutes !== minutos) get().updateHabitChild(atual.id, { title: passo.titulo, plannedTimeMinutes: minutos }); ordem.push(atual.id); return; }
        const havia = new Set(ciclo()!.childHabits.map(filho => filho.id));
        get().addHabitChild(antes.id, { title: passo.titulo, semanticType: 'VALUABLE', plannedPoints: 1, plannedTimeMinutes: passo.minutos, areaId: AREA_CUIDADO, subareaId: rotina.subarea });
        const novo = ciclo()!.childHabits.find(filho => !havia.has(filho.id)); if (novo) ordem.push(novo.id);
      });
      for (const filho of antes.childHabits) if (!ordem.includes(filho.id)) get().deleteHabitChild(filho.id);
      if (ciclo()!.childHabits.some((filho, i) => filho.id !== ordem[i])) get().reorderHabitChildren(antes.id, ordem);
      // Ligado à Botica, o passo vira estrutural (sem ponto e sem tempo); solto, volta a valer. O que já foi feito não muda.
      const remedios: Record<string, string> = {};
      ordem.forEach((filhoId, i) => {
        const remedio = certos[i].remedio === undefined ? rotina.remedios?.[filhoId] : certos[i].remedio;
        if (remedio) remedios[filhoId] = remedio;
        const filho = ciclo()!.childHabits.find(item => item.id === filhoId), tipo = remedio ? 'VALUELESS' : 'VALUABLE';
        if (filho && filho.semanticType !== tipo) get().updateHabitChild(filhoId, { semanticType: tipo });
      });
      const nova = { ...achar<Rotina>(id, 'rotina', 'Rotina não encontrada.'), remedios };
      if (!Object.keys(remedios).length) delete (nova as Partial<Rotina>).remedios;
      trocar(nova);
    },

    arquivarRotina: (id: string, arquivado: boolean) => {
      const atual = achar<Rotina>(id, 'rotina', 'Rotina não encontrada.'), novo = { ...atual, arquivado: arquivado || undefined } as Rotina;
      if (!arquivado) delete novo.arquivado;
      trocar(novo);
      acertarCicloDaRotina(novo);
    },

    removerRotina: (id: string) => {
      achar<Rotina>(id, 'rotina', 'Rotina não encontrada.');
      encerrar(cicloDaRotina(get().habits, id));
      set(state => ({ espelhoItens: state.espelhoItens.filter(item => item.id !== id) }));
    },

    /**
     * Tudo do módulo sai; os ciclos dele encerram (o histórico e os pontos ficam). Encargos e gastos do Cofre são de outros módulos.
     * As fotos o aparelho apaga antes, pela pasta da conta. Os pedidos dos produtos dele nas Listas saem junto.
     */
    apagarTudoDoEspelho: () => {
      get().habits.filter(habit => habit.sourceModule === MODULO_DO_ESPELHO).forEach(encerrar);
      set(state => ({ espelhoItens: [], listasItens: state.listasItens.filter(item => item.kind !== 'item' || item.origem?.modulo !== 'espelho') }));
    },

    /** Visita única (um corte para um casamento): um encargo comum, pela régua dos encargos. Não cria cuidado nem registro no Espelho. */
    marcarVisitaUnica: (entrada: EntradaDeVisita) => {
      const titulo = texto(entrada.titulo);
      if (!titulo) throw new Error('Diga o que é a visita.');
      if (!chaveValida(entrada.dia) || entrada.dia < hoje()) throw new Error('Escolha hoje ou um dia que ainda vem.');
      if (!SUBAREAS_DO_ESPELHO.some(item => item.id === entrada.subarea)) throw new Error('Escolha onde fica.');
      const quem = get().espelhoItens.find((item): item is Profissional => item.kind === 'profissional' && item.id === entrada.profissionalId);
      get().addTask({ title: quem ? `${titulo} · ${quem.nome}` : titulo, dueDate: entrada.dia, areaId: AREA_CUIDADO, subareaId: entrada.subarea, elementId: 'terra' });
    },

    // ── profissionais e serviços (fase 2) ─────────────────────────────────────────────
    addProfissional: (entrada: EntradaDeProfissional): Profissional => {
      const novo = limpo<Profissional>({ id: crypto.randomUUID(), kind: 'profissional', ...dadosDoProfissional(entrada), cadastro: hoje() });
      guardar(novo);
      return novo;
    },

    updateProfissional: (id: string, entrada: EntradaDeProfissional) => {
      const atual = achar<Profissional>(id, 'profissional', 'Profissional não encontrado.');
      trocar(limpo<Profissional>({ id, kind: 'profissional', ...dadosDoProfissional(entrada), arquivado: atual.arquivado, cadastro: atual.cadastro }));
    },

    arquivarProfissional: (id: string, arquivado: boolean) => {
      const atual = achar<Profissional>(id, 'profissional', 'Profissional não encontrado.'), novo = { ...atual, arquivado: arquivado || undefined } as Profissional;
      if (!arquivado) delete novo.arquivado;
      trocar(novo);
    },

    /** Tira o profissional. Os serviços e os cuidados que apontavam para ele ficam, só sem o nome. */
    removerProfissional: (id: string) => {
      achar<Profissional>(id, 'profissional', 'Profissional não encontrado.');
      set(state => ({ espelhoItens: state.espelhoItens.filter(item => item.id !== id).map(item => {
        if ((item.kind !== 'manutencao' && item.kind !== 'servico') || item.profissionalId !== id) return item;
        const resto = { ...item } as Partial<typeof item>; delete resto.profissionalId;
        return resto as ItemDoEspelho;
      }) }));
    },

    /** O profissional de sempre de um cuidado; o "Fui" já o sugere. `null` tira. */
    definirProfissionalDaManutencao: (manutencaoId: string, profissionalId: string | null) => {
      const atual = achar<Manutencao>(manutencaoId, 'manutencao', 'Cuidado não encontrado.');
      if (profissionalId) achar<Profissional>(profissionalId, 'profissional', 'Profissional não encontrado.');
      const novo = { ...atual, profissionalId: profissionalId ?? undefined } as Manutencao;
      if (!profissionalId) delete novo.profissionalId;
      trocar(novo);
    },

    /**
     * O "Fui": registra o serviço de uma manutenção com profissional e conclui o ciclo dela pelo motor dos Ciclos (base 5, um por dia;
     * um segundo serviço no mesmo dia registra e não paga de novo). Devolve o serviço e os pontos. O que foi pedido, o preço, a nota e
     * as fotos não pagam nada.
     */
    registrarServico: (entrada: EntradaDeServico): { servico: Servico; pontos: number } => {
      const manutencao = achar<Manutencao>(entrada.manutencaoId, 'manutencao', 'Cuidado não encontrado.');
      if (manutencao.quem !== 'profissional') throw new Error('Este cuidado é feito em casa: use o "Fiz".');
      const dia = entrada.dia ?? hoje();
      if (!chaveValida(dia) || dia > hoje()) throw new Error('A data não pode ser no futuro.');
      const dados = dadosDoServico(entrada, manutencao.titulo);
      const servico = limpo<Servico>({ id: crypto.randomUUID(), kind: 'servico', manutencaoId: manutencao.id, dia, ...dados, cadastro: hoje() });
      const pontos = get().fazerManutencao(manutencao.id, dia);
      guardar(servico);
      return { servico, pontos };
    },

    /** Acerta o que foi pedido, o preço, a nota ou as fotos. Devolve as fotos que saíram, para o aparelho apagar do servidor. Não paga nem muda o ciclo. */
    updateServico: (id: string, mudanca: MudancaDeServico): string[] => {
      const atual = achar<Servico>(id, 'servico', 'Serviço não encontrado.');
      if (mudanca.preco !== undefined && (mudanca.preco ?? undefined) !== atual.preco && atual.noCofre) throw new Error('O valor já está no Cofre; acerte lá.');
      const dados = dadosDoServico({
        manutencaoId: atual.manutencaoId ?? '', profissionalId: atual.profissionalId ?? null, titulo: atual.titulo, pedido: atual.pedido, preco: atual.preco ?? null,
        nota: atual.nota, referencia: atual.referencia, resultado: atual.resultado, ...mudanca,
      }, atual.titulo);
      const novo = limpo<Servico>({ ...atual, ...dados });
      trocar(novo);
      const ficam = new Set(fotosDoServico(novo));
      return fotosDoServico(atual).filter(foto => !ficam.has(foto));
    },

    /** "O corte que deu certo": um por cuidado; marcar outro tira a estrela do anterior. */
    estrelarServico: (id: string, estrela: boolean) => {
      const atual = achar<Servico>(id, 'servico', 'Serviço não encontrado.');
      set(state => ({ espelhoItens: state.espelhoItens.map(item => {
        if (item.kind !== 'servico' || item.manutencaoId !== atual.manutencaoId) return item;
        if (item.id === id) { const novo = { ...item, estrela: estrela || undefined } as Servico; if (!estrela) delete novo.estrela; return novo; }
        if (!estrela || !item.estrela) return item;
        const resto = { ...item } as Partial<Servico>; delete resto.estrela;
        return resto as Servico;
      }) }));
    },

    /** Apaga o serviço. Os pontos do "Fui" ficam (para desfazer o dia, use o histórico do cuidado). Devolve as fotos para apagar do servidor. */
    removerServico: (id: string): string[] => {
      const atual = achar<Servico>(id, 'servico', 'Serviço não encontrado.');
      set(state => ({ espelhoItens: state.espelhoItens.filter(item => item.id !== id) }));
      return fotosDoServico(atual);
    },

    /** Manda o preço do serviço ao Cofre como gasto, uma vez só (fica marcado). O Espelho não guarda soma própria. Não paga ponto. */
    lancarServicoNoCofre: (id: string): string => {
      const servico = achar<Servico>(id, 'servico', 'Serviço não encontrado.');
      const valor = servico.preco ?? 0;
      if (!(valor > 0)) throw new Error('Este serviço não tem valor.');
      if (servico.noCofre) throw new Error('Este valor já está no Cofre.');
      const profissional = servico.profissionalId ? get().espelhoItens.find((item): item is Profissional => item.id === servico.profissionalId && item.kind === 'profissional') : undefined;
      const lancamento = get().anotarNoCofre({ kind: 'out', valor, dia: servico.dia, descricao: profissional ? `${servico.titulo} · ${profissional.nome}` : servico.titulo });
      trocar({ ...servico, noCofre: lancamento.id });
      return lancamento.id;
    },


    // ── prateleira (fase 3): só registro, nada paga ──────────────────────────────────
    addProduto: (entrada: EntradaDeProduto): Produto => {
      const novo = limpo<Produto>({ id: crypto.randomUUID(), kind: 'produto', ...dadosDoProduto(entrada), potes: [], cadastro: hoje() });
      guardar(novo);
      return novo;
    },

    updateProduto: (id: string, entrada: EntradaDeProduto) => {
      const atual = produto(id);
      trocar(limpo<Produto>({ id, kind: 'produto', ...dadosDoProduto(entrada), potes: atual.potes, naLista: atual.naLista, arquivado: atual.arquivado, cadastro: atual.cadastro }));
    },

    /** "Abri um": começa um pote (o anterior, se ainda aberto, acaba no mesmo dia) e tira o produto da lista de compras. */
    abrirPote: (id: string, dia: string = hoje(), preco?: number | null): Pote => {
      const atual = produto(id), aberto = poteAberto(atual);
      diaDoPote(dia);
      if (aberto && dia < aberto.aberto) throw new Error('O pote novo não pode ser anterior ao que está aberto.');
      if (atual.potes.length >= MAX_POTES) throw new Error('Este produto já tem potes demais; arquive e comece outro.');
      const pote = limpo<Pote>({ id: crypto.randomUUID(), aberto: dia, preco: centavos(preco, 'Informe um valor válido.') });
      const novo = { ...atual, potes: [...atual.potes.map(outro => outro.acabou ? outro : { ...outro, acabou: dia }), pote] } as Produto;
      delete novo.naLista;
      trocar(novo);
      return pote;
    },

    /** "Acabou": fecha o pote aberto. Com dois potes fechados, a previsão passa a usar a duração real. */
    acabarPote: (id: string, dia: string = hoje()) => {
      const atual = produto(id), aberto = poteAberto(atual);
      if (!aberto) throw new Error('Não há pote aberto.');
      diaDoPote(dia);
      if (dia < aberto.aberto) throw new Error('Acabou antes de abrir: confira a data.');
      trocar({ ...atual, potes: atual.potes.map(pote => pote.id === aberto.id ? { ...pote, acabou: dia } : pote) });
    },

    removerPote: (id: string, poteId: string) => {
      const atual = produto(id);
      trocar({ ...atual, potes: atual.potes.filter(pote => pote.id !== poteId) });
    },

    /** O preço de um pote vira gasto no Cofre, uma vez só. Não paga ponto. */
    lancarPoteNoCofre: (id: string, poteId: string): string => {
      const atual = produto(id), pote = atual.potes.find(outro => outro.id === poteId);
      if (!pote) throw new Error('Pote não encontrado.');
      if (!(pote.preco && pote.preco > 0)) throw new Error('Este pote não tem valor.');
      if (pote.noCofre) throw new Error('Este valor já está no Cofre.');
      const lancamento = get().anotarNoCofre({ kind: 'out', valor: pote.preco, dia: pote.aberto, descricao: atual.nome });
      trocar({ ...atual, potes: atual.potes.map(outro => outro.id === poteId ? { ...outro, noCofre: lancamento.id } : outro) });
      return lancamento.id;
    },

    porNaListaDeCompras: (id: string, naLista: boolean) => {
      const novo = { ...produto(id), naLista: naLista || undefined } as Produto;
      if (!naLista) delete novo.naLista;
      trocar(novo);
      semPedido(id);
    },

    arquivarProduto: (id: string, arquivado: boolean) => {
      const novo = { ...produto(id), arquivado: arquivado || undefined } as Produto;
      if (!arquivado) delete novo.arquivado; else delete novo.naLista;
      trocar(novo);
    },

    removerProduto: (id: string) => {
      produto(id);
      set(state => ({ espelhoItens: state.espelhoItens.filter(item => item.id !== id) }));
      semPedido(id);
    },

  };
}
