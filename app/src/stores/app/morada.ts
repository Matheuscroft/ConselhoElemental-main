/**
 * Módulo Morada, fase 1 (ADR-026). `moradaItens` é o que a pessoa cadastra (bens, cuidados, listas de limpeza); `moradaRegistros`,
 * o que acontece (o detalhe de cada cuidado feito e as faxinas). Dois tipos de ciclo `modulo_morada`:
 * - **cuidado**: um ciclo "a cada N dias, da última vez" por cuidado (id fixo `morada-cuidado-<id>`), base 5, que o motor dos
 *   Ciclos conclui como qualquer outro. O detalhe (quem, onde, valor, nota) é um registro à parte.
 * - **lista**: um ciclo por lista (id fixo `morada-lista-<id>`), com uma conclusão por dia **calculada a partir das faxinas**
 *   (`lib/morada/registros.ts`): dois aparelhos chegam ao mesmo valor. Só a faxina conclui; marcar o ciclo nos Ciclos não paga.
 */
import { applyCycleXpDelta } from '@/lib/cycles/reward-ledger';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { fireSparkOf } from '@/lib/domain/ledger';
import { BASE_DO_CUIDADO, REGRA_DA_MORADA } from '@/lib/morada/pontos';
import { diaDeLista, faxinasDoDia } from '@/lib/morada/registros';
import { bikesDe, pedaladasDaBike, type Pedalada } from '@/lib/morada/pedaladas';
import { conferirFicha, NOTAS_MAX, type EntradaDaFicha } from '@/lib/morada/ficha';
import { conferirOrcamento, conferirReforma, etapasDa, mesmoServico, type EntradaDeOrcamento, type EntradaDeReforma } from '@/lib/morada/reforma';
import { repartirMinutos } from '@/lib/morada/ritmo';
import { vencimentoPorUso } from '@/lib/morada/uso';
import {
  AREA_CASA, AREA_VEICULOS, SUBAREA_DOCUMENTOS, SUBAREA_VEICULOS, ehVeiculo, MODELOS_DE_LISTA, MODULO_DA_MORADA, SUBAREAS_DA_LISTA, SUBAREA_LIMPEZA, SUBAREA_MANUTENCAO, TIPOS_DE_BEM, idDoCicloDaLista, idDoCicloDoCuidado, tipoDeBem,
  type Bem, type Cuidado, type Documento, type Esforco, type EtapaDaReforma, type ItemDaMorada, type Lista, type Orcamento, type Reforma, type QuemFez, type RegistroDaMorada, type RegistroDeCuidado, type RegistroDeFaxina, type RegistroDeGasto, type RegistroDeLeitura, type RegistroDePedalada, type RitmoDaLista, type TipoDeBem, type UnidadeDeUso,
} from '@/lib/morada/tipos';
import { somarDias } from '@/lib/temporal/ultima-vez';
import type { Habit, HabitCompletion, RecurrenceType } from '@/types';
import { getScheduledStreak } from './helpers';
import type { StoreGet, StoreSet } from './types';

export const cicloDaLista = (habits: readonly Habit[], listaId: string): Habit | undefined =>
  habits.find(habit => habit.sourceModule === MODULO_DA_MORADA && habit.sourceRefId === listaId && habit.id === idDoCicloDaLista(listaId));
export const cicloDoCuidado = (habits: readonly Habit[], cuidadoId: string): Habit | undefined =>
  habits.find(habit => habit.sourceModule === MODULO_DA_MORADA && habit.sourceRefId === cuidadoId && habit.id === idDoCicloDoCuidado(cuidadoId));
/** O ciclo `modulo_morada` é de uma lista (a conclusão vem das faxinas) ou de um cuidado (o motor dos Ciclos)? */
export const ehCicloDeLista = (itens: readonly ItemDaMorada[], habit: Habit): boolean =>
  habit.sourceModule === MODULO_DA_MORADA && itens.some(item => item.kind === 'lista' && item.id === habit.sourceRefId);

export interface EntradaDeBem {
  nome: string; tipo: TipoDeBem; comodo?: string; marca?: string; modelo?: string; nota?: string;
  /** Veículo mede km por padrão; qualquer outro bem pode medir horas (ou km) se a pessoa escolher. */
  unidade?: UnidadeDeUso | null;
  /** Os cuidados que o modelo do tipo sugere (marcados na tela). */ cuidados?: EntradaDeCuidado[];
}
export interface EntradaDeCuidado { titulo: string; cadaDias: number; ultimaVez?: string; /** Prazo por uso (km ou horas), junto do tempo. */ cadaUso?: number | null; usoNaUltimaVez?: number | null }
export interface EntradaDeFeito { dia?: string; quem: QuemFez; onde?: string; valor?: number; nota?: string; /** A leitura do bem agora (km ou horas): zera a contagem por uso e vira uma leitura do dia. */ uso?: number }
export interface EntradaDeLeitura { dia?: string; valor: number }
export interface EntradaDeDocumento { titulo: string; vence: string }
/** Um gasto do veículo (centavos); `documentoId` liga ao documento que foi pago. */
export interface EntradaDeGasto { dia?: string; valor: number; titulo: string; documentoId?: string }
const LIMITE_DO_USO = 99_999_999;
const usoValido = (valor: unknown): valor is number => typeof valor === 'number' && Number.isFinite(valor) && valor >= 0 && valor <= LIMITE_DO_USO;
/** Um item para gravar: o texto e, se tiver, o ritmo próprio (2 a 365 dias). `id` mantém o item que já existia. */
export interface EntradaDeItem { id?: string; titulo: string; cadaDias?: number | null }
export interface EntradaDeLista { titulo: string; comodo?: string; subarea?: string; esforco: Esforco; itens: (string | EntradaDeItem)[]; ritmo?: RitmoDaLista | null }
/** A faxina rápida: o que foi marcado em várias listas de uma vez, com o tempo do cronômetro inteiro. */
export interface EntradaDeRapida { dia: string; minutos: number; marcados: { listaId: string; itemId: string }[] }
export interface EntradaDeFaxina { dia: string; minutos: number; marcados: string[] }

const chaveValida = (dia: string) => /^\d{4}-\d{2}-\d{2}$/.test(dia);
const texto = (valor: string | undefined, limite = 120) => valor?.trim().slice(0, limite) || undefined;
const hoje = () => dailyDateKey(new Date());
const meioDia = (dia: string) => new Date(`${dia}T12:00:00`);
/** Tira os campos vazios: o registro salvo não leva `undefined`. */
const limpo = <T extends object>(item: T): T => Object.fromEntries(Object.entries(item).filter(([, valor]) => valor !== undefined && valor !== '')) as T;
const diasValidos = (dias: readonly number[] | undefined) => [...new Set((dias ?? []).filter(dia => Number.isInteger(dia) && dia >= 0 && dia <= 6))].sort();

export function createMoradaSlice(set: StoreSet, get: StoreGet) {
  const achar = <T extends ItemDaMorada>(id: string, kind: T['kind'], erro: string): T => {
    const achado = get().moradaItens.find((outro): outro is T => outro.id === id && outro.kind === kind);
    if (!achado) throw new Error(erro);
    return achado;
  };
  const guardar = (...novos: ItemDaMorada[]) => set(state => ({ moradaItens: [...state.moradaItens, ...novos] }));
  const trocar = (novo: ItemDaMorada) => set(state => ({ moradaItens: state.moradaItens.map(outro => outro.id === novo.id ? novo : outro) }));
  /** Quem recebe um gasto: um bem ou uma reforma. */
  const donoDoGasto = (id: string): Bem | Reforma => {
    const dono = get().moradaItens.find((item): item is Bem | Reforma => item.id === id && (item.kind === 'bem' || item.kind === 'reforma'));
    if (!dono) throw new Error('Bem não encontrado.');
    return dono;
  };
  const trocarRegistros = (tirar: (registro: RegistroDaMorada) => boolean, novos: RegistroDaMorada[] = []) =>
    set(state => ({ moradaRegistros: [...state.moradaRegistros.filter(registro => !tirar(registro)), ...novos] }));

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

  // ── cuidados ──────────────────────────────────────────────────────────────────────────────────
  const agendaDoCuidado = (cuidado: Cuidado) => ({
    recurrenceType: 'INTERVAL' as RecurrenceType,
    recurrenceConfig: { everyDays: cuidado.cadaDias, fromLast: true, anchor: cuidado.ultimaVez ? somarDias(cuidado.ultimaVez, cuidado.cadaDias) : cuidado.cadastro },
  });
  const tituloDoCuidado = (cuidado: Cuidado) => {
    const bem = get().moradaItens.find((outro): outro is Bem => outro.id === cuidado.paiId && outro.kind === 'bem');
    return bem ? `${cuidado.titulo} · ${bem.nome}` : cuidado.titulo;
  };
  /** O ciclo do cuidado acompanha o cadastro: título, intervalo e, sem nenhuma conclusão, a primeira data. */
  const acertarCicloDoCuidado = (cuidado: Cuidado) => {
    const pai = get().moradaItens.find((outro): outro is Bem => outro.id === cuidado.paiId && outro.kind === 'bem');
    const areaId = pai && ehVeiculo(pai.tipo) ? AREA_VEICULOS : AREA_CASA, subareaId = pai && ehVeiculo(pai.tipo) ? SUBAREA_VEICULOS : SUBAREA_MANUTENCAO;
    const ativo = !cuidado.arquivado && !pai?.arquivado;
    const habit = cicloDoCuidado(get().habits, cuidado.id), agenda = agendaDoCuidado(cuidado);
    if (!habit) {
      if (!ativo) return;
      criarComIdFixo({
        ...agenda, title: tituloDoCuidado(cuidado), description: 'Cuidado da casa.', sourceModule: MODULO_DA_MORADA, sourceRefId: cuidado.id, elementId: 'terra',
        areaId, subareaId, areaSecondaryId1: null, subareaSecondaryId1: null, areaTertiaryId1: null, subareaTertiaryId1: null,
        baseValue: BASE_DO_CUIDADO, plannedPoints: BASE_DO_CUIDADO, plannedTimeMinutes: 0, effortLevel: 1, startDate: meioDia(cuidado.cadastro),
      }, idDoCicloDoCuidado(cuidado.id));
      return;
    }
    if (!ativo) { encerrar(habit); return; }
    const { until } = habit.recurrenceConfig, atual = { ...habit.recurrenceConfig };
    delete atual.until; delete atual.dueBy;
    const mudou = habit.title !== tituloDoCuidado(cuidado) || JSON.stringify(atual) !== JSON.stringify(agenda.recurrenceConfig) || !!until || habit.areaId !== areaId || habit.subareaId !== subareaId;
    if (mudou) get().updateHabit(habit.id, { ...agenda, title: tituloDoCuidado(cuidado), areaId, subareaId });
  };

  // ── listas ────────────────────────────────────────────────────────────────────────────────────
  /** Só uma lista com ritmo aparece na rotina; sem ritmo o ciclo fica encerrado (o histórico e os pontos ficam). */
  const acertarCicloDaLista = (lista: Lista) => {
    const habit = cicloDaLista(get().habits, lista.id), ativo = !lista.arquivado && !!lista.ritmo;
    const parado = { recurrenceType: 'WEEKLY' as RecurrenceType, recurrenceConfig: { daysOfWeek: habit?.recurrenceConfig.daysOfWeek ?? [], until: somarDias(hoje(), -1) } };
    const agenda = !ativo ? parado : lista.ritmo!.tipo === 'semana'
      ? { recurrenceType: 'WEEKLY' as RecurrenceType, recurrenceConfig: { daysOfWeek: lista.ritmo!.dias } }
      : { recurrenceType: 'INTERVAL' as RecurrenceType, recurrenceConfig: { everyDays: lista.ritmo!.cadaDias, fromLast: true, anchor: lista.cadastro } };
    const dados = { title: lista.titulo, subareaId: lista.subarea, plannedTimeMinutes: 0 };
    if (!habit) {
      criarComIdFixo({
        ...agenda, ...dados, description: `Faxina: ${lista.titulo}.`, sourceModule: MODULO_DA_MORADA, sourceRefId: lista.id, elementId: 'terra', areaId: AREA_CASA,
        areaSecondaryId1: null, subareaSecondaryId1: null, areaTertiaryId1: null, subareaTertiaryId1: null,
        // A faxina é a conta B (`lib/morada/pontos.ts`); o ciclo só guarda a conclusão do dia.
        baseValue: BASE_DO_CUIDADO, plannedPoints: BASE_DO_CUIDADO, effortLevel: 1, startDate: meioDia(lista.cadastro),
      }, idDoCicloDaLista(lista.id));
      return;
    }
    const mudou = habit.title !== lista.titulo || habit.subareaId !== lista.subarea || JSON.stringify(habit.recurrenceConfig) !== JSON.stringify(agenda.recurrenceConfig) || habit.recurrenceType !== agenda.recurrenceType;
    if (mudou) get().updateHabit(habit.id, { ...agenda, ...dados });
  };

  /** Deixa a conclusão do dia igual ao que as faxinas dizem: cria, troca ou tira. O XP acompanha a diferença. */
  const acertarDia = (listaId: string, dia: string, quando?: Date) => {
    const habit = cicloDaLista(get().habits, listaId), lista = get().moradaItens.find((outro): outro is Lista => outro.id === listaId && outro.kind === 'lista');
    if (!habit) return;
    const calculado = lista ? diaDeLista(get().moradaRegistros, lista, dia) : null;
    const doDia = habit.completions.filter(feita => feita.dateKey === dia), atual = doDia[0];
    if (!calculado && !atual) return;
    if (calculado && doDia.length === 1 && atual.id === `${habit.id}:${dia}` && atual.xpAwarded === calculado.pontos && atual.timeSpentMinutes === calculado.minutos
      && JSON.stringify(atual.xpShares) === JSON.stringify(calculado.parcelas) && JSON.stringify(atual.morada) === JSON.stringify(calculado.conclusao)) return;
    const nova: HabitCompletion | null = calculado ? {
      id: `${habit.id}:${dia}`, habitId: habit.id, dateKey: dia,
      completionDate: atual?.completionDate ?? quando ?? (dia === hoje() ? new Date() : meioDia(dia)),
      timeSpentMinutes: calculado.minutos, scoreEarned: calculado.pontos, executedScore: calculado.pontos, plannedScoreAtCompletion: calculado.pontos,
      xpAwarded: calculado.pontos, xpElementId: 'terra', xpRuleset: REGRA_DA_MORADA, formulaVersion: REGRA_DA_MORADA,
      xpShares: calculado.parcelas, morada: calculado.conclusao,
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

  const validarLista = (entrada: EntradaDeLista) => {
    const titulo = texto(entrada.titulo);
    if (!titulo) throw new Error('Dê um nome à lista.');
    if (![1, 2, 3, 4, 5].includes(entrada.esforco)) throw new Error('Esforço inválido.');
    const subarea = entrada.subarea ?? SUBAREA_LIMPEZA;
    if (!SUBAREAS_DA_LISTA.some(opcao => opcao.id === subarea)) throw new Error('Escolha onde a lista paga.');
    const itens = entrada.itens.flatMap(bruto => {
      const item = typeof bruto === 'string' ? { titulo: bruto } as EntradaDeItem : bruto, titulo = texto(item.titulo, 160);
      if (!titulo) return [];
      const cadaDias = item.cadaDias ?? undefined;
      if (cadaDias !== undefined && !(Number.isInteger(cadaDias) && cadaDias >= 2 && cadaDias <= 365)) throw new Error(`O ritmo de "${titulo}" vai de 2 a 365 dias.`);
      return [{ id: item.id, titulo, cadaDias }];
    });
    if (!itens.length) throw new Error('Ponha ao menos um item na lista.');
    const ritmo = entrada.ritmo ?? undefined;
    if (ritmo?.tipo === 'semana' && !diasValidos(ritmo.dias).length) throw new Error('Escolha os dias da semana do ritmo.');
    if (ritmo?.tipo === 'cada' && !(Number.isInteger(ritmo.cadaDias) && ritmo.cadaDias >= 2 && ritmo.cadaDias <= 365)) throw new Error('O ritmo vai de 2 a 365 dias.');
    return { titulo, subarea, itens, ritmo: ritmo ? (ritmo.tipo === 'semana' ? { tipo: 'semana' as const, dias: diasValidos(ritmo.dias) } : { tipo: 'cada' as const, cadaDias: ritmo.cadaDias }) : undefined };
  };
  const validarCuidado = (entrada: EntradaDeCuidado, medeUso = false) => {
    const titulo = texto(entrada.titulo);
    if (!titulo) throw new Error('Dê um nome ao cuidado.');
    if (entrada.cadaUso != null) {
      if (!medeUso) throw new Error('Este bem não tem leitura de uso (km ou horas).');
      if (!(Number.isFinite(entrada.cadaUso) && entrada.cadaUso >= 1 && entrada.cadaUso <= LIMITE_DO_USO)) throw new Error('O prazo por uso precisa ser maior que zero.');
    }
    if (entrada.usoNaUltimaVez != null && !usoValido(entrada.usoNaUltimaVez)) throw new Error('Informe uma leitura válida.');
    if (!Number.isInteger(entrada.cadaDias) || entrada.cadaDias < 2 || entrada.cadaDias > 365) throw new Error('O intervalo vai de 2 a 365 dias.');
    if (entrada.ultimaVez && (!chaveValida(entrada.ultimaVez) || entrada.ultimaVez > hoje())) throw new Error('A última vez não pode ser no futuro.');
    return titulo;
  };
  const novoCuidado = (bemId: string, entrada: EntradaDeCuidado, medeUso: boolean): Cuidado => {
    const titulo = validarCuidado(entrada, medeUso);
    return limpo<Cuidado>({
      id: crypto.randomUUID(), kind: 'cuidado', paiId: bemId, titulo, cadaDias: entrada.cadaDias, ultimaVez: entrada.ultimaVez,
      cadaUso: entrada.cadaUso ?? undefined, usoNaUltimaVez: entrada.usoNaUltimaVez ?? undefined, cadastro: hoje(),
    });
  };
  const unidadeDoBem = (tipo: TipoDeBem, pedida: UnidadeDeUso | null | undefined): UnidadeDeUso | undefined =>
    pedida === 'km' || pedida === 'horas' ? pedida : pedida === null ? undefined : ehVeiculo(tipo) ? 'km' : undefined;

  return {
    moradaItens: [] as ItemDaMorada[],
    moradaRegistros: [] as RegistroDaMorada[],

    addBem: (entrada: EntradaDeBem): Bem => {
      const nome = texto(entrada.nome);
      if (!nome) throw new Error('Dê um nome ao bem.');
      if (!TIPOS_DE_BEM.some(tipo => tipo.id === entrada.tipo)) throw new Error('Escolha o tipo do bem.');
      const unidade = unidadeDoBem(entrada.tipo, entrada.unidade);
      const cuidados = (entrada.cuidados ?? []).map(cuidado => ({ cuidado, titulo: validarCuidado(cuidado, !!unidade) }));
      const novo: Bem = limpo<Bem>({ id: crypto.randomUUID(), kind: 'bem', nome, tipo: tipoDeBem(entrada.tipo).id, unidade, comodo: texto(entrada.comodo, 60), marca: texto(entrada.marca, 60), modelo: texto(entrada.modelo, 60), nota: texto(entrada.nota, 1000), cadastro: hoje() });
      const filhos = cuidados.map(({ cuidado }) => novoCuidado(novo.id, cuidado, !!unidade));
      guardar(novo, ...filhos);
      filhos.forEach(acertarCicloDoCuidado);
      return novo;
    },

    updateBem: (id: string, entrada: Omit<EntradaDeBem, 'cuidados'>) => {
      const atual = achar<Bem>(id, 'bem', 'Bem não encontrado.'), nome = texto(entrada.nome);
      if (!nome) throw new Error('Dê um nome ao bem.');
      const unidade = unidadeDoBem(tipoDeBem(entrada.tipo).id, entrada.unidade === undefined ? atual.unidade ?? undefined : entrada.unidade);
      const novo = limpo<Bem>({ ...atual, nome, tipo: tipoDeBem(entrada.tipo).id, unidade, comodo: texto(entrada.comodo, 60), marca: texto(entrada.marca, 60), modelo: texto(entrada.modelo, 60), nota: texto(entrada.nota, 1000) });
      if (!unidade) delete novo.unidade;
      trocar(novo);
      get().moradaItens.filter((item): item is Cuidado => item.kind === 'cuidado' && item.paiId === id).forEach(acertarCicloDoCuidado);
    },

    /** Arquivar tira os cuidados dos Ciclos e guarda o histórico; voltar a usar desarquiva. */
    arquivarBem: (id: string, arquivado: boolean) => {
      const atual = achar<Bem>(id, 'bem', 'Bem não encontrado.');
      const novo = { ...atual, arquivado: arquivado || undefined } as Bem;
      if (!arquivado) delete novo.arquivado;
      trocar(novo);
      get().moradaItens.filter((item): item is Cuidado => item.kind === 'cuidado' && item.paiId === id).forEach(acertarCicloDoCuidado);
    },

    /** Tira o bem, os cuidados e o detalhe do histórico. Os pontos já pagos ficam; o ciclo sai dos Ciclos. */
    removerBem: (id: string): string[] => {
      const notas = [...(get().moradaItens.find((item): item is Bem => item.kind === 'bem' && item.id === id)?.ficha?.notas ?? [])];
      const filhos = get().moradaItens.filter((item): item is Cuidado => item.kind === 'cuidado' && item.paiId === id);
      filhos.forEach(filho => encerrar(cicloDoCuidado(get().habits, filho.id)));
      const documentos = get().moradaItens.filter((item): item is Documento => item.kind === 'documento' && item.paiId === id);
      documentos.forEach(documento => { const tarefa = get().tasks.find(outra => outra.id === documento.tarefaId); if (tarefa && !tarefa.isCompleted) get().deleteTask(tarefa.id); });
      const ids = new Set([id, ...filhos.map(filho => filho.id), ...documentos.map(documento => documento.id)]);
      set(state => ({ moradaItens: state.moradaItens.filter(item => !ids.has(item.id)) }));
      trocarRegistros(registro => ids.has(registro.paiId));
      return notas;
    },

    /** A ficha da compra. Não paga nada. As fotos da nota ficam como estão. */
    guardarFichaDoBem: (bemId: string, entrada: EntradaDaFicha) => {
      const atual = achar<Bem>(bemId, 'bem', 'Bem não encontrado.');
      const ficha = limpo({ ...conferirFicha(entrada, hoje()), notas: atual.ficha?.notas?.length ? atual.ficha.notas : undefined });
      const novo = { ...atual } as Bem;
      if (Object.keys(ficha).length) novo.ficha = ficha; else delete novo.ficha;
      trocar(novo);
    },

    /** Troca a lista de fotos e PDF da nota. Quem chama apaga do servidor o que saiu. */
    arquivosDaNotaDoBem: (bemId: string, arquivos: string[]) => {
      const atual = achar<Bem>(bemId, 'bem', 'Bem não encontrado.');
      if (arquivos.length > NOTAS_MAX) throw new Error(`Junte até ${NOTAS_MAX} arquivos.`);
      const ficha = limpo({ ...atual.ficha, notas: arquivos.length ? arquivos : undefined });
      const novo = { ...atual } as Bem;
      if (Object.keys(ficha).length) novo.ficha = ficha; else delete novo.ficha;
      trocar(novo);
    },

    addCuidado: (bemId: string, entrada: EntradaDeCuidado): Cuidado => {
      const bem = achar<Bem>(bemId, 'bem', 'Bem não encontrado.');
      const novo = novoCuidado(bemId, entrada, !!bem.unidade);
      guardar(novo);
      acertarCicloDoCuidado(novo);
      return novo;
    },

    updateCuidado: (id: string, entrada: EntradaDeCuidado) => {
      const atual = achar<Cuidado>(id, 'cuidado', 'Cuidado não encontrado.'), pai = achar<Bem>(atual.paiId, 'bem', 'Bem não encontrado.'), titulo = validarCuidado(entrada, !!pai.unidade);
      const novo = limpo<Cuidado>({ ...atual, titulo, cadaDias: entrada.cadaDias, ultimaVez: entrada.ultimaVez, cadaUso: entrada.cadaUso ?? undefined, usoNaUltimaVez: entrada.usoNaUltimaVez ?? undefined });
      if (!entrada.ultimaVez) delete novo.ultimaVez;
      if (entrada.cadaUso == null) delete novo.cadaUso;
      if (entrada.usoNaUltimaVez == null) delete novo.usoNaUltimaVez;
      trocar(novo);
      acertarCicloDoCuidado(novo);
    },

    removerCuidado: (id: string) => {
      achar<Cuidado>(id, 'cuidado', 'Cuidado não encontrado.');
      encerrar(cicloDoCuidado(get().habits, id));
      set(state => ({ moradaItens: state.moradaItens.filter(item => item.id !== id) }));
      trocarRegistros(registro => registro.paiId === id);
    },

    /**
     * "Fiz": conclui o ciclo do cuidado pelo motor dos Ciclos (base 5, um por dia) e guarda o detalhe. Devolve os pontos.
     * "Profissional" pode levar nome ou lugar e valor (em centavos); "eu" não leva os dois.
     */
    fazerCuidado: (id: string, entrada: EntradaDeFeito): number => {
      const cuidado = achar<Cuidado>(id, 'cuidado', 'Cuidado não encontrado.'), dia = entrada.dia ?? hoje();
      if (!chaveValida(dia) || dia > hoje()) throw new Error('A data não pode ser no futuro.');
      if (entrada.quem !== 'eu' && entrada.quem !== 'profissional') throw new Error('Diga quem fez.');
      if (entrada.valor !== undefined && !(Number.isInteger(entrada.valor) && entrada.valor >= 0 && entrada.valor <= 99_999_999)) throw new Error('Informe um valor válido.');
      if (entrada.uso !== undefined && !usoValido(entrada.uso)) throw new Error('Informe uma leitura válida.');
      const pai = achar<Bem>(cuidado.paiId, 'bem', 'Bem não encontrado.');
      if (entrada.uso !== undefined && !pai.unidade) throw new Error('Este bem não tem leitura de uso (km ou horas).');
      if (!cicloDoCuidado(get().habits, id)) acertarCicloDoCuidado(cuidado);
      const habit = cicloDoCuidado(get().habits, id);
      if (!habit) throw new Error('Este cuidado está arquivado.');
      const pontos = get().completeHabitChild(habit.id, 0, meioDia(dia));
      const detalhe = limpo<RegistroDeCuidado>({
        id: `${id}:${dia}`, kind: 'historico', paiId: id, dia, quem: entrada.quem, onde: entrada.quem === 'profissional' ? texto(entrada.onde, 120) : undefined,
        valor: entrada.quem === 'profissional' && entrada.valor ? entrada.valor : undefined, nota: texto(entrada.nota, 1000), uso: entrada.uso,
      });
      // Um segundo "fiz" no mesmo dia não paga e não apaga o que a pessoa já contou: só completa os campos que vieram.
      const anterior = get().moradaRegistros.find((registro): registro is RegistroDeCuidado => registro.id === detalhe.id);
      const conta = anterior && pontos === 0 ? limpo<RegistroDeCuidado>({ ...anterior, ...detalhe, ...(detalhe.quem === 'eu' && anterior.quem === 'profissional' && !detalhe.nota ? { quem: anterior.quem, onde: anterior.onde, valor: anterior.valor } : {}), nota: detalhe.nota ?? anterior.nota }) : detalhe;
      trocarRegistros(registro => registro.id === detalhe.id, [conta]);
      if (entrada.uso !== undefined) get().registrarUsoDoBem(pai.id, { dia, valor: entrada.uso });
      return pontos;
    },

    /** Desfaz o "fiz" daquele dia: o ciclo e o detalhe saem, e o relógio volta à vez anterior. */
    desfazerCuidado: (id: string, dia: string) => {
      const habit = cicloDoCuidado(get().habits, id);
      if (habit) get().uncompleteHabitChild(habit.id, meioDia(dia));
      trocarRegistros(registro => registro.kind === 'historico' && registro.paiId === id && registro.dia === dia);
    },

    /** Anota o hodômetro (ou as horas) do bem: uma por dia, a última do dia vale. Não paga nada. */
    registrarUsoDoBem: (bemId: string, entrada: EntradaDeLeitura): RegistroDeLeitura => {
      const bem = achar<Bem>(bemId, 'bem', 'Bem não encontrado.'), dia = entrada.dia ?? hoje();
      if (!bem.unidade) throw new Error('Este bem não tem leitura de uso (km ou horas).');
      if (!chaveValida(dia) || dia > hoje()) throw new Error('Informe um dia que já chegou.');
      if (!usoValido(entrada.valor)) throw new Error('Informe uma leitura válida.');
      const leitura: RegistroDeLeitura = { id: `${bemId}:${dia}`, kind: 'leitura', paiId: bemId, dia, valor: entrada.valor };
      trocarRegistros(registro => registro.id === leitura.id && registro.kind === 'leitura', [leitura]);
      return leitura;
    },

    removerUsoDoBem: (id: string) => trocarRegistros(registro => registro.id === id && registro.kind === 'leitura'),

    /** Um documento do veículo: vira um encargo com data (paga como qualquer encargo, na área Veículos › Documentos). */
    addDocumentoDoBem: (bemId: string, entrada: EntradaDeDocumento): Documento => {
      const bem = achar<Bem>(bemId, 'bem', 'Bem não encontrado.'), titulo = texto(entrada.titulo);
      if (!titulo) throw new Error('Dê um nome ao documento.');
      if (!chaveValida(entrada.vence)) throw new Error('Informe o vencimento.');
      const tarefa = get().addTask({ title: `${titulo} · ${bem.nome}`, dueDate: entrada.vence, areaId: AREA_VEICULOS, subareaId: SUBAREA_DOCUMENTOS, elementId: 'terra' });
      const novo: Documento = { id: crypto.randomUUID(), kind: 'documento', paiId: bemId, titulo, tarefaId: tarefa.id, cadastro: hoje() };
      guardar(novo);
      return novo;
    },

    /** Depois de pago, o próximo vencimento: cria o encargo seguinte e liga o documento a ele. */
    renovarDocumentoDoBem: (id: string, vence: string): Documento => {
      const documento = achar<Documento>(id, 'documento', 'Documento não encontrado.'), bem = achar<Bem>(documento.paiId, 'bem', 'Bem não encontrado.');
      if (!chaveValida(vence)) throw new Error('Informe o vencimento.');
      const atual = get().tasks.find(tarefa => tarefa.id === documento.tarefaId);
      if (atual && !atual.isCompleted) throw new Error('O encargo deste documento ainda está aberto.');
      const tarefa = get().addTask({ title: `${documento.titulo} · ${bem.nome}`, dueDate: vence, areaId: AREA_VEICULOS, subareaId: SUBAREA_DOCUMENTOS, elementId: 'terra' });
      const novo = { ...documento, tarefaId: tarefa.id };
      trocar(novo);
      return novo;
    },

    removerDocumentoDoBem: (id: string) => {
      const documento = achar<Documento>(id, 'documento', 'Documento não encontrado.');
      const tarefa = get().tasks.find(outra => outra.id === documento.tarefaId);
      if (tarefa && !tarefa.isCompleted) get().deleteTask(tarefa.id);
      set(state => ({ moradaItens: state.moradaItens.filter(item => item.id !== id) }));
    },

    /** Um gasto do veículo (o pagamento de um documento, uma multa) ou de uma reforma: só soma no custo; não paga ponto. */
    registrarGasto: (bemId: string, entrada: EntradaDeGasto): RegistroDeGasto => {
      donoDoGasto(bemId);
      const dia = entrada.dia ?? hoje(), titulo = texto(entrada.titulo);
      if (!titulo) throw new Error('Diga o que foi.');
      if (!chaveValida(dia) || dia > hoje()) throw new Error('A data não pode ser no futuro.');
      if (!(Number.isInteger(entrada.valor) && entrada.valor > 0 && entrada.valor <= 99_999_999)) throw new Error('Informe um valor válido.');
      if (entrada.documentoId) achar<Documento>(entrada.documentoId, 'documento', 'Documento não encontrado.');
      const gasto = limpo<RegistroDeGasto>({ id: crypto.randomUUID(), kind: 'gasto', paiId: bemId, dia, valor: entrada.valor, titulo, documentoId: entrada.documentoId });
      trocarRegistros(() => false, [gasto]);
      return gasto;
    },

    removerGasto: (id: string) => trocarRegistros(registro => registro.id === id && registro.kind === 'gasto'),

    /** Manda o valor de um gasto ou de um cuidado feito por profissional ao Cofre, uma vez só (fica marcado). Não paga ponto. */
    lancarNoCofre: (registroId: string): string => {
      const registro = get().moradaRegistros.find((item): item is RegistroDeGasto | RegistroDeCuidado => item.id === registroId && (item.kind === 'gasto' || item.kind === 'historico'));
      if (!registro) throw new Error('Gasto não encontrado.');
      const valor = registro.valor ?? 0;
      if (!(valor > 0)) throw new Error('Este registro não tem valor.');
      if (registro.noCofre) throw new Error('Este valor já está no Cofre.');
      const bemId = registro.kind === 'gasto' ? registro.paiId : achar<Cuidado>(registro.paiId, 'cuidado', 'Cuidado não encontrado.').paiId;
      const bem = donoDoGasto(bemId);
      const titulo = registro.kind === 'gasto' ? registro.titulo : achar<Cuidado>(registro.paiId, 'cuidado', 'Cuidado não encontrado.').titulo;
      const lancamento = get().anotarNoCofre({ kind: 'out', valor, dia: registro.dia, descricao: `${titulo} · ${bem.nome}` });
      trocarRegistros(item => item.id === registroId, [{ ...registro, noCofre: lancamento.id }]);
      return lancamento.id;
    },

    // ── a reforma (fase 5): etapas, orçamentos e gastos. Só registro, nada paga ─────────────────────
    addReforma: (entrada: EntradaDeReforma): Reforma => {
      const nova: Reforma = { id: crypto.randomUUID(), kind: 'reforma', ...conferirReforma(entrada), cadastro: hoje() };
      guardar(nova);
      return nova;
    },
    updateReforma: (id: string, entrada: EntradaDeReforma) => {
      const { terminou, listaId, cadastro } = achar<Reforma>(id, 'reforma', 'Reforma não encontrada.');
      trocar(limpo<Reforma>({ id, kind: 'reforma', ...conferirReforma(entrada), terminou, listaId, cadastro }));
    },
    terminarReforma: (id: string, terminou: boolean) => trocar(limpo<Reforma>({ ...achar<Reforma>(id, 'reforma', 'Reforma não encontrada.'), terminou: terminou ? hoje() : undefined })),
    /** Tira a reforma com as etapas, os orçamentos e os gastos daqui. O que já foi ao Cofre e a lista de materiais ficam lá. */
    removerReforma: (id: string) => {
      achar<Reforma>(id, 'reforma', 'Reforma não encontrada.');
      set(state => ({ moradaItens: state.moradaItens.filter(item => item.id !== id && !((item.kind === 'etapa' || item.kind === 'orcamento') && item.paiId === id)) }));
      trocarRegistros(registro => registro.kind === 'gasto' && registro.paiId === id);
    },
    addEtapaDaReforma: (reformaId: string, titulo: string): EtapaDaReforma => {
      achar<Reforma>(reformaId, 'reforma', 'Reforma não encontrada.');
      const certo = texto(titulo), outras = etapasDa(get().moradaItens, reformaId);
      if (!certo) throw new Error('Diga qual é a etapa.');
      const nova: EtapaDaReforma = { id: crypto.randomUUID(), kind: 'etapa', paiId: reformaId, titulo: certo, ordem: Math.max(0, ...outras.map(etapa => etapa.ordem)) + 1, cadastro: hoje() };
      guardar(nova);
      return nova;
    },
    marcarEtapaDaReforma: (id: string, feita: boolean) => trocar(limpo<EtapaDaReforma>({ ...achar<EtapaDaReforma>(id, 'etapa', 'Etapa não encontrada.'), feita: feita ? hoje() : undefined })),
    addOrcamento: (reformaId: string, entrada: EntradaDeOrcamento): Orcamento => {
      achar<Reforma>(reformaId, 'reforma', 'Reforma não encontrada.');
      const novo: Orcamento = { id: crypto.randomUUID(), kind: 'orcamento', paiId: reformaId, ...conferirOrcamento(entrada), cadastro: hoje() };
      guardar(novo);
      return novo;
    },
    updateOrcamento: (id: string, entrada: EntradaDeOrcamento) => {
      const antes = achar<Orcamento>(id, 'orcamento', 'Orçamento não encontrado.'), dados = conferirOrcamento(entrada);
      // Mudou de serviço: a escolha era do outro.
      trocar(limpo<Orcamento>({ id, kind: 'orcamento', paiId: antes.paiId, ...dados, escolhido: mesmoServico(antes, dados) ? antes.escolhido : undefined, cadastro: antes.cadastro }));
    },
    /** Um escolhido por serviço: escolher outro troca. */
    escolherOrcamento: (id: string, escolhido: boolean) => {
      const alvo = achar<Orcamento>(id, 'orcamento', 'Orçamento não encontrado.');
      for (const outro of get().moradaItens) if (outro.kind === 'orcamento' && outro.paiId === alvo.paiId && mesmoServico(outro, alvo) && !!outro.escolhido !== (escolhido && outro.id === id))
        trocar(limpo<Orcamento>({ ...outro, escolhido: escolhido && outro.id === id ? true : undefined }));
    },
    removerDaReforma: (id: string) => set(state => ({ moradaItens: state.moradaItens.filter(item => !(item.id === id && (item.kind === 'etapa' || item.kind === 'orcamento'))) })),
    /** A lista de materiais mora nas Listas; aqui fica só a ligação. Se a pessoa a apagou lá, começa outra. */
    listaDeMateriais: (reformaId: string): string => {
      const reforma = achar<Reforma>(reformaId, 'reforma', 'Reforma não encontrada.');
      if (reforma.listaId && get().listasItens.some(item => item.id === reforma.listaId && item.kind === 'lista')) return reforma.listaId;
      const lista = get().criarListaPessoal({ titulo: `Materiais: ${reforma.nome}`.slice(0, 60), tipo: 'compras' });
      trocar({ ...reforma, listaId: lista.id });
      return lista.id;
    },

    /** Escolhe a bike de uma pedalada do Treinos (quando há mais de uma). `null` desfaz a escolha. */
    atribuirPedalada: (ref: string, dia: string, bemId: string | null): void => {
      if (!ref || !chaveValida(dia)) throw new Error('Pedalada inválida.');
      const id = `pedalada:${ref}`;
      if (bemId === null) { trocarRegistros(registro => registro.id === id && registro.kind === 'pedalada'); return; }
      const bem = achar<Bem>(bemId, 'bem', 'Bem não encontrado.');
      if (bem.tipo !== 'bike') throw new Error('Só uma bike recebe pedaladas.');
      const feita: RegistroDePedalada = { id, kind: 'pedalada', paiId: bemId, dia, ref };
      trocarRegistros(registro => registro.id === id && registro.kind === 'pedalada', [feita]);
    },

    /**
     * Cuidado que venceu pelo uso entra na Lista Diária: quando o uso chega perto do limite (ou passa), o ciclo ganha `dueBy` (o dia
     * em que a Morada reparou) e aparece como o de tempo. Fazer o cuidado limpa. Chamada ao abrir a Morada e o Santuário, com as
     * pedaladas do Treinos; não paga nada.
     */
    acertarUsoDaMorada: (pedaladas: readonly Pedalada[] = []) => {
      const itens = get().moradaItens, registros = get().moradaRegistros, dia = hoje(), bikes = bikesDe(itens);
      for (const cuidado of itens) {
        if (cuidado.kind !== 'cuidado' || cuidado.arquivado || !cuidado.cadaUso) continue;
        const bem = itens.find((item): item is Bem => item.kind === 'bem' && item.id === cuidado.paiId && !item.arquivado), habit = cicloDoCuidado(get().habits, cuidado.id);
        if (!bem || !habit || habit.recurrenceConfig.until) continue;
        const feitas = habit.completions.flatMap(feita => feita.dateKey && feita.dateKey <= dia ? [feita.dateKey] : []).sort(), ultima = feitas.at(-1) ?? null;
        const contou = !ultima || registros.some(registro => registro.kind === 'historico' && registro.paiId === cuidado.id && registro.dia === ultima && registro.uso !== undefined);
        const venc = vencimentoPorUso(cuidado, bem, registros, dia, bem.tipo === 'bike' ? pedaladasDaBike(pedaladas, registros, bikes, bem) : []);
        const perto = contou && (venc.estado === 'perto' || venc.estado === 'atrasado');
        const atual = habit.recurrenceConfig.dueBy, vale = !!atual && (!ultima || atual > ultima);
        const proximo = perto ? (vale && atual! <= dia ? atual : dia) : undefined;
        if (proximo === atual || (!perto && !vale && atual === undefined)) continue;
        const configuracao = { ...habit.recurrenceConfig };
        delete configuracao.dueBy;
        get().updateHabit(habit.id, { recurrenceConfig: proximo ? { ...configuracao, dueBy: proximo } : configuracao });
      }
    },

    addLista: (entrada: EntradaDeLista): Lista => {
      const { titulo, subarea, itens, ritmo } = validarLista(entrada);
      const nova = limpo<Lista>({
        id: crypto.randomUUID(), kind: 'lista', titulo, comodo: texto(entrada.comodo, 60), subarea, esforco: entrada.esforco,
        itens: itens.map(item => limpo({ id: crypto.randomUUID(), titulo: item.titulo, cadaDias: item.cadaDias })), ritmo, cadastro: hoje(),
      });
      guardar(nova);
      acertarCicloDaLista(nova);
      return nova;
    },

    /** Uma lista pronta por cômodo, para a pessoa ajustar depois. */
    addListaDeModelo: (modeloId: string): Lista => {
      const modelo = MODELOS_DE_LISTA.find(item => item.id === modeloId);
      if (!modelo) throw new Error('Modelo não encontrado.');
      return get().addLista({ titulo: modelo.titulo, comodo: modelo.comodo, esforco: modelo.esforco, itens: [...modelo.itens] });
    },

    /** `itens` volta inteira: os que já existiam mantêm o id (e o que foi marcado), os novos ganham um. */
    updateLista: (id: string, entrada: Omit<EntradaDeLista, 'itens'> & { itens: EntradaDeItem[] }) => {
      const atual = achar<Lista>(id, 'lista', 'Lista não encontrada.');
      const { titulo, subarea, ritmo, itens: validos } = validarLista(entrada);
      const existentes = new Set(atual.itens.map(item => item.id));
      const itens = validos.map(item => limpo({ id: item.id && existentes.has(item.id) ? item.id : crypto.randomUUID(), titulo: item.titulo, cadaDias: item.cadaDias }));
      const nova = limpo<Lista>({ ...atual, titulo, comodo: texto(entrada.comodo, 60), subarea, esforco: entrada.esforco, itens, ritmo });
      if (!ritmo) delete nova.ritmo;
      if (!entrada.comodo?.trim()) delete nova.comodo;
      trocar(nova);
      acertarCicloDaLista(nova);
      // O esforço e os itens valem dali para frente: os dias que já passaram acertam com a lista como ela está agora.
      new Set(get().moradaRegistros.filter(registro => registro.kind === 'faxina' && registro.paiId === id).map(registro => registro.dia)).forEach(dia => { if (dia === hoje()) acertarDia(id, dia); });
    },

    /** Tira a lista e as faxinas do dia a dia; as faxinas já pagas continuam pagas (o ciclo sai dos Ciclos e o histórico fica). */
    removerLista: (id: string) => {
      const lista = achar<Lista>(id, 'lista', 'Lista não encontrada.');
      acertarCicloDaLista({ ...lista, arquivado: true });
      set(state => ({ moradaItens: state.moradaItens.filter(item => item.id !== id) }));
    },

    /** Uma faxina: o que foi marcado num dia. Uma por dia por lista paga; as outras do mesmo dia se juntam a ela. */
    registrarFaxina: (listaId: string, entrada: EntradaDeFaxina): RegistroDeFaxina => {
      const lista = achar<Lista>(listaId, 'lista', 'Lista não encontrada.');
      if (!chaveValida(entrada.dia) || entrada.dia > hoje() || entrada.dia < lista.cadastro) throw new Error('Informe um dia entre o cadastro da lista e hoje.');
      const existentes = new Set(lista.itens.map(item => item.id));
      const marcados = [...new Set(entrada.marcados)].filter(id => existentes.has(id));
      if (!marcados.length) throw new Error('Marque ao menos um item.');
      const minutos = Number.isFinite(entrada.minutos) && entrada.minutos > 0 ? Math.min(1440, Math.round(entrada.minutos)) : 0;
      const faxina: RegistroDeFaxina = { id: crypto.randomUUID(), kind: 'faxina', paiId: listaId, dia: entrada.dia, minutos, marcados, total: lista.itens.length };
      trocarRegistros(() => false, [faxina]);
      acertarDia(listaId, entrada.dia);
      return faxina;
    },

    /**
     * A faxina rápida: marcou itens de várias listas numa vez só. Vira uma faxina em cada lista envolvida, com os minutos repartidos
     * pelos itens marcados de cada uma; a conta B, as travas e o teto valem lista a lista, sem regra nova (ADR-026, fase 2).
     */
    registrarFaxinaRapida: (entrada: EntradaDeRapida): RegistroDeFaxina[] => {
      if (!chaveValida(entrada.dia) || entrada.dia > hoje()) throw new Error('Informe um dia que já chegou.');
      const porLista = new Map<string, string[]>();
      for (const { listaId, itemId } of entrada.marcados) {
        const lista = get().moradaItens.find((item): item is Lista => item.id === listaId && item.kind === 'lista' && !item.arquivado);
        if (!lista || !lista.itens.some(item => item.id === itemId) || entrada.dia < lista.cadastro) continue;
        porLista.set(listaId, [...new Set([...(porLista.get(listaId) ?? []), itemId])]);
      }
      if (!porLista.size) throw new Error('Marque ao menos um item.');
      const minutos = Number.isFinite(entrada.minutos) && entrada.minutos > 0 ? Math.min(1440, Math.round(entrada.minutos)) : 0;
      const ids = [...porLista.keys()], partes = repartirMinutos(minutos, ids.map(id => porLista.get(id)!.length));
      return ids.map((listaId, indice) => get().registrarFaxina(listaId, { dia: entrada.dia, minutos: partes[indice], marcados: porLista.get(listaId)! }));
    },

    removerFaxina: (id: string) => {
      const faxina = get().moradaRegistros.find((registro): registro is RegistroDeFaxina => registro.id === id && registro.kind === 'faxina');
      if (!faxina) return;
      trocarRegistros(registro => registro.id === id);
      acertarDia(faxina.paiId, faxina.dia);
    },

    /** Marcar o ciclo da lista nos Ciclos não paga: só a faxina conclui. Devolve o que o dia já pagou, se houver faxina. */
    concluirCicloDaMorada: (habit: Habit, date: Date): number => {
      const dia = dailyDateKey(date), antes = get().user.totalScore;
      if (faxinasDoDia(get().moradaRegistros, habit.sourceRefId ?? '', dia).length) acertarDia(habit.sourceRefId!, dia, date);
      return Math.max(0, get().user.totalScore - antes);
    },

    /** Desmarcar o ciclo da lista tira as faxinas do dia. */
    desfazerCicloDaMorada: (habit: Habit, date: Date) => {
      const dia = dailyDateKey(date), listaId = habit.sourceRefId ?? '';
      trocarRegistros(registro => registro.kind === 'faxina' && registro.paiId === listaId && registro.dia === dia);
      acertarDia(listaId, dia);
    },

    /** Depois de abrir ou de sincronizar: cada dia volta a valer o que a união das faxinas diz (dois aparelhos). */
    acertarMorada: () => {
      const faxinas = get().moradaRegistros.filter((registro): registro is RegistroDeFaxina => registro.kind === 'faxina');
      if (!faxinas.length) return;
      for (const listaId of new Set(faxinas.map(faxina => faxina.paiId))) {
        const habit = cicloDaLista(get().habits, listaId);
        if (!habit) continue;
        const dias = new Set([...faxinas.filter(faxina => faxina.paiId === listaId).map(faxina => faxina.dia), ...habit.completions.flatMap(feita => feita.dateKey ? [feita.dateKey] : [])]);
        dias.forEach(dia => acertarDia(listaId, dia));
      }
    },
  };
}
