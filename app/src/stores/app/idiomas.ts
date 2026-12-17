/** Idiomas e idioma da vez (ADR-012, fase 1). */
import {
  AREA_COMUNICACAO, BASE_DE_IDIOMAS, SUBAREA_IDIOMAS, FONTES, HABILIDADES, esconder, marcar, mover, novoTopico, reafirmar, tirarTopico, validarIdioma,
  type EntradaIdioma, type EstadoDoTopico, type Fonte, type Habilidade, type Idioma, type Marca,
} from '@/lib/idiomas/idiomas';
import { definirNivelDaHabilidade, ligarLivro, mudarPalavra, mudarProva, novaPalavra, novaProva, revisarPalavra, tirarPalavra, tirarProva, type EntradaDeProva } from '@/lib/idiomas/conveniencia';
import type { Trilha } from '@/lib/idiomas/mapa';
import { guardarNivelamento, type NivelamentoEmCurso, type NivelamentoFeito } from '@/lib/idiomas/nivelamento';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { completionDay } from '@/lib/cycles/completion-day';
import type { Habit, RecurrenceConfig, RecurrenceType } from '@/types';
import type { StoreGet, StoreSet } from './types';

const REPETIDO = 'Esse idioma já está na lista.';

export interface PlanoDeEstudo { recurrenceType: RecurrenceType; recurrenceConfig: RecurrenceConfig; /** Previsto da sessão: vale quando se marca sem cronômetro. */ minutos: number }

/** O ciclo de estudo é um só: ele aponta para o idioma da vez, então há uma sessão por dia. Um idioma estuda sozinho; vários se revezam em sequência. */
export const findStudyHabit = (habits: readonly Habit[]) => habits.find(habit => habit.sourceModule === 'modulo_idiomas' && !habit.parentId);

/** O idioma da vez, enquanto o ciclo de estudo está valendo. */
export function idiomaDaVez(habits: readonly Habit[], idiomas: readonly Idioma[], hoje = new Date()): Idioma | null {
  const habit = findStudyHabit(habits);
  if (!habit || (habit.recurrenceConfig.until && habit.recurrenceConfig.until < dailyDateKey(hoje))) return null;
  return idiomas.find(item => item.id === habit.sourceRefId) ?? null;
}

/** Os idiomas do ciclo de estudo, na ordem em que se revezam. */
export const sequenciaDe = (idiomas: readonly Idioma[]) => idiomas.filter(item => item.ciclo != null).sort((a, b) => a.ciclo! - b.ciclo!);

/** Quem vem agora na sequência: o que fica depois do último estudado dentre os dela (o idioma de fora não conta), ou o primeiro. */
export function proximoDaSequencia(habits: readonly Habit[], idiomas: readonly Idioma[]): Idioma | null {
  const sequencia = sequenciaDe(idiomas);
  const ultima = (findStudyHabit(habits)?.completions ?? []).filter(item => sequencia.some(idioma => idioma.id === item.estudo?.idiomaId))
    .sort((a, b) => completionDay(b).getTime() - completionDay(a).getTime())[0];
  const posicao = sequencia.findIndex(idioma => idioma.id === ultima?.estudo?.idiomaId);
  return sequencia.length ? sequencia[(posicao + 1) % sequencia.length] : null;
}

/**
 * O ciclo de estudo do idioma da vez. Com vários idiomas em sequência o título não leva o nome de nenhum: o ciclo é um só,
 * a vez muda depois de cada sessão, e o título de um idioma ficaria errado no dia em que se estudou outro. Quem se estudou em
 * cada dia está na sessão. `idiomas` é a lista já atualizada.
 */
const doIdioma = (idioma: Idioma, idiomas: readonly Idioma[]) => ({
  title: sequenciaDe(idiomas).length > 1 ? 'Estudar idiomas' : `Estudar ${idioma.nome}`, sourceRefId: idioma.id, elementId: 'ar' as const, areaId: AREA_COMUNICACAO, subareaId: SUBAREA_IDIOMAS,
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
      if (eraDaVez) get().updateHabit(findStudyHabit(get().habits)!.id, doIdioma(idioma, get().idiomas));
      return idioma;
    },

    removeIdioma: (id: string) => {
      // Quem sai do ciclo passa a vez ao próximo da sequência; sem próximo, o ciclo sai da rotina.
      const eraDaVez = daVez()?.id === id;
      const proximo = eraDaVez ? proximoDaSequencia(get().habits, get().idiomas.filter(item => item.id !== id)) : null;
      if (eraDaVez && !proximo) stopStudy();
      const soltos = (get().idiomas.find(item => item.id === id)?.livros ?? []).filter(livroId => !get().idiomas.some(item => item.id !== id && item.livros?.includes(livroId)));
      set(state => ({ idiomas: state.idiomas.filter(item => item.id !== id) }));
      soltos.forEach(livroId => {
        const livro = get().books.find(item => item.id === livroId);
        if (livro?.areaSecundariaId === AREA_COMUNICACAO && livro.subareaSecundariaId === SUBAREA_IDIOMAS) get().updateBook(livroId, { areaSecundariaId: undefined, subareaSecundariaId: undefined });
      });
      if (proximo) get().updateHabit(findStudyHabit(get().habits)!.id, doIdioma(proximo, get().idiomas));
    },

    // Marcar não dá pontos: quem marca é a própria pessoa (ADR-012).
    marcarTopicos: (id: string, topicos: readonly string[], estado: EstadoDoTopico) => { trocar(marcar(achar(id), topicos, estado, dailyDateKey(new Date()))); },
    /** Desfaz uma marcação em lote. */
    restaurarMarcas: (id: string, marcas: Record<string, Marca>) => { trocar({ ...achar(id), marcas }); },
    /** "Continua firme": o tópico segue dominado e a contagem dos dias recomeça. */
    confirmarFirmeza: (id: string, topicoId: string) => { trocar(reafirmar(achar(id), topicoId, dailyDateKey(new Date()))); },
    // Fase 3: nada disso dá pontos.
    definirNivelHabilidade: (id: string, habilidade: Habilidade, nivel: string) => { trocar(definirNivelDaHabilidade(achar(id), habilidade, nivel)); },
    addPalavra: (id: string, entrada: { termo: string; traducao?: string; exemplo?: string }) => { trocar(novaPalavra(achar(id), entrada, crypto.randomUUID(), dailyDateKey(new Date()))); },
    updatePalavra: (id: string, palavraId: string, entrada: { termo: string; traducao?: string; exemplo?: string }) => { trocar(mudarPalavra(achar(id), palavraId, entrada)); },
    removePalavra: (id: string, palavraId: string) => { trocar(tirarPalavra(achar(id), palavraId)); },
    revisarPalavra: (id: string, palavraId: string, lembrou: boolean) => { trocar(revisarPalavra(achar(id), palavraId, lembrou, dailyDateKey(new Date()))); },
    addProva: (id: string, entrada: EntradaDeProva) => { trocar(novaProva(achar(id), entrada, crypto.randomUUID())); },
    updateProva: (id: string, provaId: string, entrada: EntradaDeProva) => { trocar(mudarProva(achar(id), provaId, entrada)); },
    removeProva: (id: string, provaId: string) => { trocar(tirarProva(achar(id), provaId)); },
    /** Guarda (ou, com `null`, descarta) o nivelamento em andamento. As regras rodam na tela; aqui só se guarda. Não muda pontos. */
    guardarNivelamentoEmCurso: (id: string, curso: NivelamentoEmCurso | null) => {
      const idioma = { ...achar(id) };
      delete idioma.nivelamentoEmCurso;
      trocar(curso ? { ...idioma, nivelamentoEmCurso: curso } : idioma);
    },
    /** Põe o teste terminado no histórico e encerra o que estava em andamento. */
    registrarNivelamento: (id: string, feito: NivelamentoFeito) => {
      const idioma = { ...achar(id) };
      delete idioma.nivelamentoEmCurso;
      trocar({ ...idioma, nivelamentos: guardarNivelamento(idioma.nivelamentos, feito) });
    },
    /**
     * Liga um livro da Biblioteca ao idioma. Com `dividirPontos` (Matheus, 11/12/2026), o livro passa a ter Comunicação › Idiomas como
     * área secundária: a Leitura paga uma vez só e 30% vai para Idiomas (70/30, pela divisão de áreas que já existe). Desligar devolve
     * a área sugerida pelo gênero, a menos que outro idioma ainda use o livro. Sessões já feitas não mudam.
     */
    ligarLivroAoIdioma: (id: string, livroId: string, ligado: boolean, dividirPontos = true) => {
      const idioma = achar(id);
      const livro = get().books.find(item => item.id === livroId);
      if (ligado && !livro) throw new Error('Livro não encontrado.');
      trocar(ligarLivro(idioma, livroId, ligado));
      if (!livro) return;
      const divide = livro.areaSecundariaId === AREA_COMUNICACAO && livro.subareaSecundariaId === SUBAREA_IDIOMAS;
      if (ligado && dividirPontos && !divide) get().updateBook(livroId, { areaSecundariaId: AREA_COMUNICACAO, subareaSecundariaId: SUBAREA_IDIOMAS });
      else if (!ligado && divide && !get().idiomas.some(item => item.id !== id && item.livros?.includes(livroId))) get().updateBook(livroId, { areaSecundariaId: undefined, subareaSecundariaId: undefined });
    },
    addTopico: (id: string, entrada: { nome: string; trilha: Trilha; nivel: string }) => { trocar(novoTopico(achar(id), entrada, `proprio-${crypto.randomUUID()}`)); },
    removeTopico: (id: string, topicoId: string) => { trocar(tirarTopico(achar(id), topicoId)); },
    ocultarTopico: (id: string, topicoId: string, oculto: boolean) => { trocar(esconder(achar(id), topicoId, oculto)); },
    moverTopico: (id: string, topicoId: string, passo: -1 | 1) => { trocar(mover(achar(id), topicoId, passo)); },

    /** Põe os idiomas no ciclo de estudo, na ordem dada: um só estuda sozinho, vários se revezam. Os dias e o tempo valem para todos. */
    salvarCiclo: (ids: readonly string[], plano: PlanoDeEstudo) => {
      const escolhidos = [...new Set(ids)];
      if (!escolhidos.length) throw new Error('Escolha ao menos um idioma.');
      escolhidos.forEach(achar);
      if (!Number.isInteger(plano.minutos) || plano.minutos < 1 || plano.minutos > 600) throw new Error('Informe os minutos de estudo por dia.');
      set(state => ({ idiomas: state.idiomas.map(item => ({ ...item, ciclo: escolhidos.includes(item.id) ? escolhidos.indexOf(item.id) + 1 : null })) }));
      const vez = proximoDaSequencia(get().habits, get().idiomas)!;
      const habit = findStudyHabit(get().habits);
      const patch = { ...doIdioma(vez, get().idiomas), recurrenceType: plano.recurrenceType, recurrenceConfig: plano.recurrenceConfig, plannedTimeMinutes: plano.minutos };
      if (habit) get().updateHabit(habit.id, patch);
      else get().addHabit({ ...patch, description: 'Estudo do idioma da vez.', sourceModule: 'modulo_idiomas', baseValue: BASE_DE_IDIOMAS, plannedPoints: BASE_DE_IDIOMAS, effortLevel: 1, startDate: new Date() });
    },

    /** Depois de uma sessão (ou de desfazê-la), a vez passa ao próximo da sequência; com um idioma só, nada muda. */
    acertarVezDoEstudo: () => {
      const habit = findStudyHabit(get().habits);
      if (!habit || sequenciaDe(get().idiomas).length < 2) return;
      const proximo = proximoDaSequencia(get().habits, get().idiomas);
      if (proximo && proximo.id !== habit.sourceRefId) get().updateHabit(habit.id, doIdioma(proximo, get().idiomas));
    },

    stopStudy,

    trocarIdiomaDaVez: (id: string) => {
      const habit = findStudyHabit(get().habits);
      if (!habit) throw new Error('Escolha o idioma da vez em Idiomas.');
      get().updateHabit(habit.id, doIdioma(achar(id), get().idiomas));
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
