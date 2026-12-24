/**
 * Módulo Arcádia (ADR-025; Matheus, 20 e 22/12/2026). A fila e os tetos em `arcadiaItens`, os momentos em `arcadiaRegistros`.
 * Registrar não dá pontos. Só o ciclo opcional "Tirar um tempo pra mim" paga: 1× por semana, base 5, e só um registro daqui o
 * conclui (um rolê do Laços já conclui "Cultivar um laço"). O excesso nunca tira ponto. Sem Prana.
 */
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { lazerNaSemana } from '@/lib/arcadia/regras';
import {
  AREA_LAZER, LIMITES, MODULO_DA_ARCADIA, SUBAREAS_DO_LAZER, TIPOS_DA_FILA, filaDe,
  type ItemDaArcadia, type ItemDaFila, type MomentoDeLazer, type SituacaoDaFila, type TetoDoDia,
} from '@/lib/arcadia/tipos';
import { idDoPlano } from '@/lib/arcadia/viagens';
import type { Habit } from '@/types';
import { cicloAtivo, cicloSemanal, conclusoesDaSemana } from './ciclo-semanal';
import type { StoreGet, StoreSet } from './types';

export const arcadiaNosCiclos = (habits: readonly Habit[]) => cicloAtivo(habits, MODULO_DA_ARCADIA);
/** O ciclo só se marca numa semana com lazer registrado, e uma vez por semana. */
export const podeConcluirArcadia = (habit: Habit, registros: readonly MomentoDeLazer[], dia: string) =>
  lazerNaSemana(registros, dia).length > 0 && conclusoesDaSemana(habit, dia).length === 0;

export type EntradaDeMomento = Omit<MomentoDeLazer, 'id' | 'kind'> & { id?: string };
export type EntradaDoTeto = Pick<TetoDoDia, 'subarea' | 'por' | 'limite'>;
export type EntradaDaFila = Pick<ItemDaFila, 'titulo' | 'tipo'> & { id?: string; situacao?: SituacaoDaFila };

const texto = (valor: string | undefined, limite: number) => valor?.trim().slice(0, limite) || undefined;

export function createArcadiaSlice(set: StoreSet, get: StoreGet) {
  const trocar = <T extends { id: string }>(lista: readonly T[], novo: T): T[] =>
    lista.some(item => item.id === novo.id) ? lista.map(item => item.id === novo.id ? novo : item) : [...lista, novo];
  /** Tira os campos vazios: o registro salvo não leva `undefined`. */
  const limpo = <T extends object>(item: T): T => Object.fromEntries(Object.entries(item).filter(([, valor]) => valor !== undefined)) as T;

  const ciclo = cicloSemanal(get, {
    modulo: MODULO_DA_ARCADIA,
    novo: { title: 'Tirar um tempo pra mim', description: 'Um momento de lazer na semana. Os momentos ficam na Arcádia.', areaId: AREA_LAZER, elementId: 'agua' },
    naSemana: dia => lazerNaSemana(get().arcadiaRegistros, dia),
  });

  return {
    arcadiaItens: [] as ItemDaArcadia[],
    arcadiaRegistros: [] as MomentoDeLazer[],

    /** Registra ou corrige um momento. `situacao` acerta, junto, o item da fila de onde ele veio. */
    guardarLazer: (entrada: EntradaDeMomento, situacao?: SituacaoDaFila): MomentoDeLazer => {
      if (!SUBAREAS_DO_LAZER.some(item => item.id === entrada.subarea)) throw new Error('Escolha o que foi.');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(entrada.dia) || entrada.dia > dailyDateKey(new Date())) throw new Error('Escolha um dia que já chegou.');
      const { minutos } = entrada;
      if (minutos !== undefined && (!Number.isInteger(minutos) || minutos < 1 || minutos > LIMITES.minutos)) throw new Error('A duração vai de 1 minuto a 24 horas.');
      const antes = get().arcadiaRegistros.find(item => item.id === entrada.id);
      const momento: MomentoDeLazer = limpo({
        ...antes, ...entrada, id: entrada.id ?? crypto.randomUUID(), kind: 'momento' as const, titulo: texto(entrada.titulo, LIMITES.titulo), nota: texto(entrada.nota, LIMITES.nota),
      });
      set(state => ({
        arcadiaRegistros: trocar(state.arcadiaRegistros, momento),
        ...(situacao && momento.filaId ? { arcadiaItens: state.arcadiaItens.map(item => item.kind === 'fila' && item.id === momento.filaId ? { ...item, situacao } : item) } : {}),
      }));
      ciclo.acertarSemanas([momento.dia, ...(antes ? [antes.dia] : [])]);
      return momento;
    },
    /** O item da fila fica como está: apagar o registro não diz que o filme deixou de ser visto. */
    apagarLazer: (id: string) => {
      const apagado = get().arcadiaRegistros.find(item => item.id === id);
      if (!apagado) return;
      set(state => ({ arcadiaRegistros: state.arcadiaRegistros.filter(item => item.id !== id) }));
      ciclo.acertarSemanas([apagado.dia]);
    },

    guardarNaFila: (entrada: EntradaDaFila): ItemDaFila => {
      const titulo = texto(entrada.titulo, LIMITES.titulo);
      if (!titulo) throw new Error('Dê um nome ao que você quer ver, jogar ou visitar.');
      if (!TIPOS_DA_FILA.some(tipo => tipo.id === entrada.tipo)) throw new Error('Escolha o tipo.');
      const antes = filaDe(get().arcadiaItens).find(item => item.id === entrada.id);
      const item: ItemDaFila = {
        id: entrada.id ?? crypto.randomUUID(), kind: 'fila', titulo, tipo: entrada.tipo,
        situacao: entrada.situacao ?? antes?.situacao ?? 'quero', cadastro: antes?.cadastro ?? dailyDateKey(new Date()),
      };
      set(state => ({ arcadiaItens: trocar<ItemDaArcadia>(state.arcadiaItens, item) }));
      return item;
    },
    /** Os momentos que saíram dele continuam, só perdem a ligação. O plano da viagem sai junto; a mala e a meta ficam onde estão. */
    apagarDaFila: (id: string) => set(state => ({
      listasItens: state.listasItens.filter(item => item.id !== idDoPlano(id) && !(item.kind === 'item' && item.paiId === idDoPlano(id))),
      arcadiaItens: state.arcadiaItens.filter(item => item.id !== id),
      arcadiaRegistros: state.arcadiaRegistros.map(item => {
        if (item.filaId !== id) return item;
        const solto = { ...item };
        delete solto.filaId;
        return solto;
      }),
    })),
    /** Um teto por subárea: guardar de novo troca o limite. */
    guardarTeto: (entrada: EntradaDoTeto): TetoDoDia => {
      if (!SUBAREAS_DO_LAZER.some(item => item.id === entrada.subarea)) throw new Error('Escolha para o que é o limite.');
      const maximo = entrada.por === 'minutos' ? LIMITES.minutos : LIMITES.registros;
      if (!Number.isInteger(entrada.limite) || entrada.limite < 1 || entrada.limite > maximo) {
        throw new Error(entrada.por === 'minutos' ? 'O limite vai de 1 minuto a 24 horas.' : `O limite vai de 1 a ${LIMITES.registros} registros.`);
      }
      const id = `teto-${entrada.subarea}`, antes = get().arcadiaItens.find(item => item.id === id);
      const teto: TetoDoDia = { id, kind: 'teto', subarea: entrada.subarea, por: entrada.por, limite: entrada.limite, cadastro: antes?.cadastro ?? dailyDateKey(new Date()) };
      set(state => ({ arcadiaItens: trocar<ItemDaArcadia>(state.arcadiaItens, teto) }));
      return teto;
    },
    apagarTeto: (id: string) => set(state => ({ arcadiaItens: state.arcadiaItens.filter(item => item.kind !== 'teto' || item.id !== id) })),
    apagarTudoDaArcadia: () => {
      const dias = get().arcadiaRegistros.map(item => item.dia);
      set({ arcadiaItens: [], arcadiaRegistros: [] });
      ciclo.acertarSemanas(dias);
    },

    colocarArcadiaNosCiclos: ciclo.colocar,
    tirarArcadiaDosCiclos: ciclo.tirar,
  };
}
