/**
 * Módulo Alimentação, o Caldeirão (ADR-011, fase 1): os lançamentos em `foodEntries` e a despensa em `pantryFoods`
 * (uma linha cada no sync); perfil, refeições e favoritos em `user.alimentacao`. O ciclo "Sustento do dia" é opcional
 * e é o único caminho dos pontos: com ele nos Ciclos, o dia registrado o conclui pelas regras comuns (+10 de Terra).
 * É código do módulo: chama as ações do Core, e o Core não importa nada daqui (a guarda da conclusão usa só `lib/alimentacao`).
 * Peso e altura são medidas do Treino: quem lê é a tela, que passa a meta pronta para cada lançamento.
 */
import { validarAlimento, type Alimento, type EntradaDeAlimento } from '@/lib/alimentacao/alimentos';
import { daDespensa, diaValido, saoEmbalagens, validarEmCasa, type AlimentoEmCasa, type EntradaEmCasa } from '@/lib/alimentacao/em-casa';
import { montarReceita, type EntradaDeReceita } from '@/lib/alimentacao/receitas';
import {
  BASE_DO_CALDEIRAO, DIAS_PARA_TRAS, SUBAREA_ALIMENTACAO, diaRegistrado, ehAlimento, lancarAlimento, lancarRapido, lerAlimentacao,
  naoComi, refeicoesDe, salvarRefeicao, validarRefeicoes, LIMITES_DAS_SALVAS, type AlimentacaoSettings, type Lancamento, type Quantidade, type Refeicao,
} from '@/lib/alimentacao/dia';
import type { Meta } from '@/lib/alimentacao/metas';
import { AREA_NUTRICAO } from '@/lib/hidratacao/meta';
import { chaveDoDia, dataDaChave, diasAntes } from '@/lib/repouso/noites';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { getBirthDatePreference } from '@/lib/sanctuary/zodiac';
import { habitMatchesDate } from '@/lib/temporal/habit-schedule';
import type { Habit } from '@/types';
import { isHabitCompletedOnDate } from './helpers';
import type { StoreGet, StoreSet } from './types';

const NOME_DO_CICLO = 'Sustento do dia';
/** O primeiro nome, provisório: quem ainda o tem ganha o atual; um nome dado pela pessoa fica. */
const NOME_ANTIGO = 'Diário da mesa';

export const findCaldeiraoHabit = (habits: readonly Habit[]): Habit | undefined =>
  habits.find(habit => habit.sourceModule === 'modulo_alimentacao' && !habit.parentId);

/** O ciclo está valendo: existe e não foi encerrado. */
export const caldeiraoNosCiclos = (habits: readonly Habit[], hoje = new Date()): Habit | undefined => {
  const habit = findCaldeiraoHabit(habits);
  return habit && !(habit.recurrenceConfig.until && habit.recurrenceConfig.until < dailyDateKey(hoje)) ? habit : undefined;
};

/** Onde e quando entra um lançamento; a meta é a que a tela calculou. */
export interface Destino { dia: string; refeicaoId: string; meta?: Meta | null; /** Veio de uma dose da Botica. */ dose?: string }

export function createAlimentacaoSlice(set: StoreSet, get: StoreGet) {
  const settings = (): AlimentacaoSettings => lerAlimentacao(get().user.alimentacao);
  const salvar = (next: AlimentacaoSettings) => {
    // A data informada neste aparelho vai para a conta junto com o uso do módulo.
    const nascimento = getBirthDatePreference() ?? next.nascimento;
    const limpo = Object.fromEntries(Object.entries({ ...next, ...(nascimento ? { nascimento } : {}) }).filter(([, valor]) => valor !== undefined));
    get().updateUser({ alimentacao: limpo });
  };

  /** A conclusão acompanha o diário: o dia fica registrado, conclui; deixa de estar, desfaz. */
  const settleDay = (dia: string) => {
    const habit = findCaldeiraoHabit(get().habits);
    if (!habit) return;
    const date = dataDaChave(dia);
    const registrado = diaRegistrado(get().foodEntries, refeicoesDe(settings()), dia);
    const completed = isHabitCompletedOnDate(habit, date);
    const recente = dia >= chaveDoDia(diasAntes(new Date(), DIAS_PARA_TRAS));
    if (registrado && !completed && recente && habitMatchesDate(habit, date)) get().completeHabit(habit.id, 0, date);
    else if (!registrado && completed) get().uncompleteHabit(habit.id, date);
  };

  const conferirDestino = ({ dia, refeicaoId }: Destino) => {
    if (dia > chaveDoDia(new Date())) throw new Error('Esse dia ainda não chegou.');
    if (dia < chaveDoDia(diasAntes(new Date(), DIAS_PARA_TRAS))) throw new Error(`Dá para registrar até ${DIAS_PARA_TRAS} dias atrás.`);
    if (!refeicoesDe(settings()).some(item => item.id === refeicaoId)) throw new Error('Escolha uma refeição.');
  };
  const onde = (destino: Destino) => ({
    id: crypto.randomUUID(), dia: destino.dia, refeicaoId: destino.refeicaoId, meta: destino.meta ?? null, criadoEm: new Date().toISOString(),
    ...(destino.dose ? { dose: destino.dose } : {}),
  });

  /** Entra no diário: um alimento tira o "não comi" daquela refeição. */
  const incluir = (novos: Lancamento[]) => {
    const comeu = new Set(novos.filter(ehAlimento).map(item => `${item.dia}|${item.refeicaoId}`));
    set(state => ({ foodEntries: [...state.foodEntries.filter(item => item.origem !== 'nao_comi' || !comeu.has(`${item.dia}|${item.refeicaoId}`)), ...novos] }));
    new Set(novos.map(item => item.dia)).forEach(settleDay);
  };

  const garantirCiclo = (): Habit => {
    const existing = findCaldeiraoHabit(get().habits);
    if (existing) return existing;
    return get().addHabit({
      title: NOME_DO_CICLO, description: 'Registrar o que comeu no dia. Os lançamentos ficam no Caldeirão.',
      areaId: AREA_NUTRICAO, subareaId: SUBAREA_ALIMENTACAO, elementId: 'terra', recurrenceType: 'DAILY',
      sourceModule: 'modulo_alimentacao', effortLevel: 1, baseValue: BASE_DO_CALDEIRAO, plannedPoints: BASE_DO_CALDEIRAO, plannedTimeMinutes: 0,
    });
  };

  const emCasa = (id: string): AlimentoEmCasa => {
    const achado = get().alimentosEmCasa.find(item => item.id === id);
    if (!achado) throw new Error('Este alimento não está mais em casa.');
    return achado;
  };
  const trocarEmCasa = (novo: AlimentoEmCasa) => set(state => ({ alimentosEmCasa: state.alimentosEmCasa.map(item => item.id === novo.id ? novo : item) }));

  return {
    foodEntries: [] as Lancamento[],
    pantryFoods: [] as Alimento[],
    alimentosEmCasa: [] as AlimentoEmCasa[],
    alimentacaoSettings: settings,

    renomearCicloDoCaldeirao: () => {
      const habit = findCaldeiraoHabit(get().habits);
      if (habit?.title === NOME_ANTIGO) get().updateHabit(habit.id, { title: NOME_DO_CICLO });
    },

    addFood: (destino: Destino, alimento: Alimento, origem: 'taco' | 'despensa' | 'receita', quanto: Quantidade): Lancamento => {
      conferirDestino(destino);
      const lancamento = lancarAlimento(alimento, origem, quanto, onde(destino));
      incluir([lancamento]);
      return lancamento;
    },
    addQuickFood: (destino: Destino, entrada: { nome?: string; kcal: number; proteina?: number | null }): Lancamento => {
      conferirDestino(destino);
      const lancamento = lancarRapido(entrada, onde(destino));
      incluir([lancamento]);
      return lancamento;
    },
    /** Repetir: os mesmos alimentos, com os valores de quando foram lançados, num dia e refeição de agora. */
    repeatFoods: (origemIds: readonly string[], destino: { dia: string; refeicaoId?: string; meta?: Meta | null }): number => {
      const copias = get().foodEntries.filter(item => origemIds.includes(item.id) && ehAlimento(item)).map(item => {
        const alvo = { ...destino, refeicaoId: destino.refeicaoId ?? item.refeicaoId };
        conferirDestino(alvo);
        // A cópia é um lançamento comum: desmarcar a dose antiga não a apaga.
        const comida = { ...item };
        delete comida.dose;
        return { ...comida, ...onde(alvo) };
      });
      if (copias.length) incluir(copias);
      return copias.length;
    },
    skipMeal: (destino: Destino) => {
      conferirDestino(destino);
      if (get().foodEntries.some(item => item.dia === destino.dia && item.refeicaoId === destino.refeicaoId)) throw new Error('Esta refeição já tem lançamento.');
      incluir([naoComi(onde(destino))]);
    },
    removeFoodEntry: (id: string) => {
      const atual = get().foodEntries.find(item => item.id === id);
      if (!atual) return;
      set(state => ({ foodEntries: state.foodEntries.filter(item => item.id !== id) }));
      settleDay(atual.dia);
    },

    /** Desmarcar a dose apaga o que ela lançou. */
    removeDoseFoods: (dose: string) => {
      const daDose = get().foodEntries.filter(item => item.dose === dose);
      if (!daDose.length) return;
      set(state => ({ foodEntries: state.foodEntries.filter(item => item.dose !== dose) }));
      new Set(daDose.map(item => item.dia)).forEach(settleDay);
    },

    savePantryFood: (entrada: EntradaDeAlimento, id?: string): Alimento => {
      const atual = id ? get().pantryFoods.find(item => item.id === id) : undefined;
      if (id && !atual) throw new Error('Alimento não encontrado.');
      const alimento = { ...validarAlimento(entrada, id ?? crypto.randomUUID()), ...(atual?.arquivado ? { arquivado: true } : {}) };
      set(state => ({ pantryFoods: atual ? state.pantryFoods.map(item => item.id === id ? alimento : item) : [...state.pantryFoods, alimento] }));
      return alimento;
    },
    saveRecipe: (entrada: EntradaDeReceita, id?: string): Alimento => {
      const atual = id ? get().pantryFoods.find(item => item.id === id) : undefined;
      if (id && !atual?.receita) throw new Error('Receita não encontrada.');
      const receita = { ...montarReceita(entrada, id ?? crypto.randomUUID()), ...(atual?.arquivado ? { arquivado: true } : {}) };
      set(state => ({ pantryFoods: atual ? state.pantryFoods.map(item => item.id === id ? receita : item) : [...state.pantryFoods, receita] }));
      return receita;
    },

    saveSavedMeal: (nome: string, entradaIds: readonly string[]) => {
      const salvas = settings().salvas ?? [];
      if (salvas.length >= LIMITES_DAS_SALVAS.refeicoes) throw new Error(`Até ${LIMITES_DAS_SALVAS.refeicoes} refeições salvas. Apague uma antes.`);
      const nova = salvarRefeicao(nome, get().foodEntries.filter(item => entradaIds.includes(item.id)), crypto.randomUUID());
      salvar({ ...settings(), salvas: [...salvas, nova] });
    },
    addSavedMeal: (id: string, destino: Destino) => {
      const salva = settings().salvas?.find(item => item.id === id);
      if (!salva) throw new Error('Refeição salva não encontrada.');
      conferirDestino(destino);
      incluir(salva.itens.map(item => ({ ...item, ...onde(destino) })));
    },
    removeSavedMeal: (id: string) => salvar({ ...settings(), salvas: (settings().salvas ?? []).filter(item => item.id !== id) }),

    setPantryFoodArchived: (id: string, arquivado: boolean) => {
      set(state => ({ pantryFoods: state.pantryFoods.map(item => item.id === id ? { ...item, arquivado } : item) }));
    },
    toggleFavoriteFood: (id: string) => {
      const favoritos = settings().favoritos ?? [];
      salvar({ ...settings(), favoritos: favoritos.includes(id) ? favoritos.filter(item => item !== id) : [...favoritos, id] });
    },

    saveFoodProfile: (patch: Partial<AlimentacaoSettings>) => salvar({ ...settings(), ...patch }),
    saveMeals: (lista: readonly Refeicao[]) => {
      salvar({ ...settings(), refeicoes: validarRefeicoes(lista) });
      // Só hoje é reavaliado: mudar as refeições não mexe nos pontos dos dias passados.
      settleDay(chaveDoDia(new Date()));
    },

    // ── em casa (ADR-011): só o que a pessoa quer acompanhar pela validade; nada paga e nenhuma refeição desconta daqui ──
    porEmCasa: (entrada: EntradaEmCasa): AlimentoEmCasa => {
      const certo = validarEmCasa(entrada), alimentoId = daDespensa(certo.nome, get().pantryFoods);
      const novo: AlimentoEmCasa = { id: crypto.randomUUID(), ...certo, ...(alimentoId ? { alimentoId } : {}), cadastro: dailyDateKey(new Date()) };
      set(state => ({ alimentosEmCasa: [...state.alimentosEmCasa, novo] }));
      return novo;
    },
    ajustarEmCasa: (id: string, entrada: EntradaEmCasa) => {
      const { aberto, cadastro } = emCasa(id), certo = validarEmCasa(entrada), alimentoId = daDespensa(certo.nome, get().pantryFoods);
      trocarEmCasa({ id, ...certo, ...(alimentoId ? { alimentoId } : {}), ...(aberto ? { aberto } : {}), cadastro });
    },
    /** "Abri": vale o que vencer primeiro, o prazo novo ou a validade. De duas caixas, abre uma; a outra segue com a data dela. */
    abrirEmCasa: (id: string, ate: string) => {
      const atual = emCasa(id), dia = dailyDateKey(new Date());
      if (!diaValido(ate) || ate < dia) throw new Error('Escolha hoje ou um dia que ainda vem.');
      if (!saoEmbalagens(atual)) { trocarEmCasa({ ...atual, aberto: { dia, ate } }); return; }
      trocarEmCasa({ ...atual, quantidade: atual.quantidade! - 1 });
      set(state => ({ alimentosEmCasa: [...state.alimentosEmCasa, { ...atual, id: crypto.randomUUID(), quantidade: 1, aberto: { dia, ate } }] }));
    },
    /** "Usei" e "Joguei fora" fazem o mesmo: tiram tudo ou uma parte. Nenhum dos dois é contado. */
    tirarDeCasa: (id: string, quanto?: number): { acabou: boolean } => {
      const atual = emCasa(id);
      if (quanto !== undefined && !(quanto > 0 && atual.quantidade !== undefined && quanto <= atual.quantidade)) throw new Error('Informe uma quantidade válida.');
      const resta = quanto === undefined ? 0 : Math.round((atual.quantidade! - quanto) * 1000) / 1000;
      if (resta > 0) { trocarEmCasa({ ...atual, quantidade: resta }); return { acabou: false }; }
      set(state => ({ alimentosEmCasa: state.alimentosEmCasa.filter(item => item.id !== id) }));
      return { acabou: true };
    },
    /** "Desfazer": o registro volta como estava. */
    voltarParaCasa: (item: AlimentoEmCasa) => set(state => ({ alimentosEmCasa: [...state.alimentosEmCasa.filter(outro => outro.id !== item.id), item] })),

    /** Dado sensível: apaga lançamentos, despensa, o que está em casa e perfil do módulo, e desfaz as conclusões que dependiam deles. */
    removeAllFood: () => {
      const dias = [...new Set(get().foodEntries.map(item => item.dia))];
      set({ foodEntries: [], pantryFoods: [], alimentosEmCasa: [] });
      dias.forEach(settleDay);
      get().updateUser({ alimentacao: {} });
    },

    putCaldeiraoInCycles: (): Habit => {
      salvar(settings());
      const habit = garantirCiclo();
      if (habit.recurrenceConfig.until) {
        const resto = { ...habit.recurrenceConfig };
        delete resto.until;
        get().updateHabit(habit.id, { recurrenceConfig: resto });
      }
      settleDay(chaveDoDia(new Date()));
      return get().habits.find(item => item.id === habit.id) ?? habit;
    },
    /** "Tirar dos Ciclos": a agenda termina ontem; o histórico e os pontos já ganhos ficam. */
    takeCaldeiraoOutOfCycles: () => {
      const habit = caldeiraoNosCiclos(get().habits);
      if (!habit) return;
      get().updateHabit(habit.id, { recurrenceConfig: { ...habit.recurrenceConfig, until: dailyDateKey(diasAntes(new Date(), 1)) } });
    },
  };
}
