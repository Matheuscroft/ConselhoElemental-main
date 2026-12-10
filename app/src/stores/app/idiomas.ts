/** Idiomas e idioma da vez (ADR-012, fase 1). */
import {
  AREA_COMUNICACAO, BASE_DE_IDIOMAS, SUBAREA_IDIOMAS, FONTES, HABILIDADES, esconder, marcar, mover, novoTopico, tirarTopico, validarIdioma,
  type EntradaIdioma, type EstadoDoTopico, type Fonte, type Habilidade, type Idioma, type Marca,
} from '@/lib/idiomas/idiomas';
import type { Trilha } from '@/lib/idiomas/mapa';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { completionDay } from '@/lib/cycles/completion-day';
import type { Habit, RecurrenceConfig, RecurrenceType } from '@/types';
import type { StoreGet, StoreSet } from './types';

const REPETIDO = 'Esse idioma já está na lista.';

export interface PlanoDeEstudo { recurrenceType: RecurrenceType; recurrenceConfig: RecurrenceConfig; /** Previsto da sessão: vale quando se marca sem cronômetro. */ minutos: number }

/** O ciclo de estudo é um só: trocar de idioma troca para onde ele aponta, então há uma sessão por dia. */
export const findStudyHabit = (habits: readonly Habit[]) => habits.find(habit => habit.sourceModule === 'modulo_idiomas' && !habit.parentId);

/** O idioma da vez, enquanto o ciclo de estudo está valendo. */
export function idiomaDaVez(habits: readonly Habit[], idiomas: readonly Idioma[], hoje = new Date()): Idioma | null {
  const habit = findStudyHabit(habits);
  if (!habit || (habit.recurrenceConfig.until && habit.recurrenceConfig.until < dailyDateKey(hoje))) return null;
  return idiomas.find(item => item.id === habit.sourceRefId) ?? null;
}

const doIdioma = (idioma: Idioma) => ({
  title: `Estudar ${idioma.nome}`, sourceRefId: idioma.id, elementId: 'ar' as const, areaId: AREA_COMUNICACAO, subareaId: SUBAREA_IDIOMAS,
  areaSecondaryId1: null, subareaSecondaryId1: null, areaTertiaryId1: null, subareaTertiaryId1: null,
});

export const createIdiomasSlice = (set: StoreSet, get: StoreGet) => {
  const daVez = () => idiomaDaVez(get().habits, get().idiomas);
  const achar = (id: string) => {
    const idioma = get().idiomas.find(item => item.id === id);
    if (!idioma) throw new Error('Idioma não encontrado.');
    return idioma;
  };
  const trocar = (idioma: Idioma) => { set(state => ({ idiomas: state.idiomas.map(item => item.id === idioma.id ? idioma : item) })); return idioma; };

  // Encerra a agenda ontem: o ciclo sai da rotina sem apagar as sessões feitas.
  const stopStudy = () => {
    const habit = findStudyHabit(get().habits);
    if (!habit || !daVez()) return;
    const ontem = new Date(); ontem.setDate(ontem.getDate() - 1);
    get().updateHabit(habit.id, { recurrenceConfig: { ...habit.recurrenceConfig, until: dailyDateKey(ontem) } });
  };

  return {
    idiomas: [] as Idioma[],

    addIdioma: (entrada: EntradaIdioma) => {
      const idioma = validarIdioma(entrada, crypto.randomUUID(), new Date().toISOString());
      if (get().idiomas.some(item => idioma.codigo ? item.codigo === idioma.codigo : item.nome.toLowerCase() === idioma.nome.toLowerCase())) throw new Error(REPETIDO);
      set(state => ({ idiomas: [...state.idiomas, idioma] }));
      return idioma;
    },

    updateIdioma: (id: string, entrada: EntradaIdioma) => {
      const atual = achar(id), idioma = validarIdioma(entrada, id, atual.criadoEm, atual);
      if (!idioma.codigo && get().idiomas.some(item => item.id !== id && item.nome.toLowerCase() === idioma.nome.toLowerCase())) throw new Error(REPETIDO);
      const eraDaVez = daVez()?.id === id;
      trocar(idioma);
      if (eraDaVez) get().updateHabit(findStudyHabit(get().habits)!.id, doIdioma(idioma));
      return idioma;
    },

    removeIdioma: (id: string) => {
      if (daVez()?.id === id) stopStudy();
      set(state => ({ idiomas: state.idiomas.filter(item => item.id !== id) }));
    },

    // Marcar não dá pontos: quem marca é a própria pessoa (ADR-012).
    marcarTopicos: (id: string, topicos: readonly string[], estado: EstadoDoTopico) => { trocar(marcar(achar(id), topicos, estado, dailyDateKey(new Date()))); },
    /** Desfaz uma marcação em lote. */
    restaurarMarcas: (id: string, marcas: Record<string, Marca>) => { trocar({ ...achar(id), marcas }); },
    addTopico: (id: string, entrada: { nome: string; trilha: Trilha; nivel: string }) => { trocar(novoTopico(achar(id), entrada, `proprio-${crypto.randomUUID()}`)); },
    removeTopico: (id: string, topicoId: string) => { trocar(tirarTopico(achar(id), topicoId)); },
    ocultarTopico: (id: string, topicoId: string, oculto: boolean) => { trocar(esconder(achar(id), topicoId, oculto)); },
    moverTopico: (id: string, topicoId: string, passo: -1 | 1) => { trocar(mover(achar(id), topicoId, passo)); },

    startStudy: (id: string, plano: PlanoDeEstudo) => {
      const idioma = achar(id);
      if (!Number.isInteger(plano.minutos) || plano.minutos < 1 || plano.minutos > 600) throw new Error('Informe os minutos de estudo por dia.');
      const habit = findStudyHabit(get().habits);
      const patch = { ...doIdioma(idioma), recurrenceType: plano.recurrenceType, recurrenceConfig: plano.recurrenceConfig, plannedTimeMinutes: plano.minutos };
      if (habit) get().updateHabit(habit.id, patch);
      else get().addHabit({ ...patch, description: 'Estudo do idioma da vez.', sourceModule: 'modulo_idiomas', baseValue: BASE_DE_IDIOMAS, plannedPoints: BASE_DE_IDIOMAS, effortLevel: 1, startDate: new Date() });
    },

    stopStudy,

    trocarIdiomaDaVez: (id: string) => {
      const habit = findStudyHabit(get().habits);
      if (!habit) throw new Error('Escolha o idioma da vez em Idiomas.');
      get().updateHabit(habit.id, doIdioma(achar(id)));
    },

    registrarEstudo: (date: Date, registro: { topicoId?: string; habilidades?: readonly Habilidade[]; fonte?: Fonte }) => {
      const habit = findStudyHabit(get().habits);
      const sessao = habit?.completions.find(item => completionDay(item).toDateString() === date.toDateString());
      if (!habit || !sessao?.estudo) throw new Error('Marque o estudo do dia primeiro.');
      const habilidades = HABILIDADES.map(item => item.id).filter(item => registro.habilidades?.includes(item));
      const fonte = FONTES.find(item => item.id === registro.fonte)?.id;
      const estudo = { idiomaId: sessao.estudo.idiomaId, ...(registro.topicoId ? { topicoId: registro.topicoId } : {}), ...(habilidades.length ? { habilidades } : {}), ...(fonte ? { fonte } : {}) };
      get().updateHabit(habit.id, { completions: habit.completions.map(item => item.id === sessao.id ? { ...item, estudo } : item) });
    },
  };
};

/** Sessões de um idioma, da mais nova para a mais antiga. */
export const sessoesDe = (habits: readonly Habit[], idiomaId: string) => (findStudyHabit(habits)?.completions ?? [])
  .filter(item => item.estudo?.idiomaId === idiomaId)
  .sort((a, b) => completionDay(b).getTime() - completionDay(a).getTime());

/** Minutos estudados de um idioma na semana (segunda a domingo) de `hoje`. */
export function minutosNaSemana(habits: readonly Habit[], idiomaId: string, hoje = new Date()): number {
  const segunda = new Date(hoje); segunda.setHours(0, 0, 0, 0); segunda.setDate(segunda.getDate() - (segunda.getDay() + 6) % 7);
  const fim = new Date(segunda); fim.setDate(fim.getDate() + 7);
  return sessoesDe(habits, idiomaId).filter(item => { const dia = completionDay(item); return dia >= segunda && dia < fim; })
    .reduce((total, item) => total + item.timeSpentMinutes, 0);
}
