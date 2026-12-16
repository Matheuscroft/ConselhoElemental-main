/**
 * The relics of the ofensiva (16/12/2026, decided by Fábio): every seventh day in a row opens a chest, and
 * the chest holds a relic of the element practised the most on the six days before it.
 *
 * Read only, and nothing is saved: the relics are worked out from the completions that already exist, by the
 * same days of activity as the streak. Undoing the completion that kept a week whole takes its relic away.
 * It never touches XP, Prana or scoring.
 *
 * Why six days and not seven: the chest opens with the first completion of the seventh day, so counting that
 * day would let a later completion swap a relic the person has already been given.
 *
 * Pure: no stores, storage or network.
 */
import { conclusoesDoApp } from '../momentos/elemento-da-semana';
import type { ElementoDoDia } from '../momentos/elemento-do-dia';
import { dateOfKey, localDateKey } from '../domain/day-close';
import { diasAtivos } from './dia';

/** Days in a row between two chests. */
export const DIAS_DO_BAU = 7;

export type ReliquiaId =
  | 'lanterna' | 'adaga' | 'coroa'
  | 'calice' | 'concha' | 'ampola'
  | 'pena' | 'sino' | 'esfera'
  | 'chave' | 'cristal' | 'ampulheta';

export interface Reliquia {
  readonly id: ReliquiaId;
  readonly elemento: ElementoDoDia;
  readonly nome: string;
  readonly frase: string;
}

/** Three for each element, in the order they come out of the chest. */
export const RELIQUIAS: readonly Reliquia[] = [
  { id: 'lanterna', elemento: 'fogo', nome: 'Lanterna da Brasa', frase: 'A chama que não apaga de um dia para o outro.' },
  { id: 'adaga', elemento: 'fogo', nome: 'Adaga da Forja', frase: 'Cada dia no fogo deixa o fio mais firme.' },
  { id: 'coroa', elemento: 'fogo', nome: 'Coroa do Sol', frase: 'Para quem acende o próprio dia.' },
  { id: 'calice', elemento: 'agua', nome: 'Cálice das Marés', frase: 'Enche um pouco a cada volta da maré.' },
  { id: 'concha', elemento: 'agua', nome: 'Concha do Abismo', frase: 'Guarda o som de um mar muito fundo.' },
  { id: 'ampola', elemento: 'agua', nome: 'Ampola da Lua', frase: 'Uma gota de luar, colhida sem pressa.' },
  { id: 'pena', elemento: 'ar', nome: 'Pena do Primeiro Vento', frase: 'Leve o bastante para escrever o que vem.' },
  { id: 'sino', elemento: 'ar', nome: 'Sino do Norte', frase: 'Soa quando a mente enfim fica quieta.' },
  { id: 'esfera', elemento: 'ar', nome: 'Esfera das Correntes', frase: 'Mostra para onde sopram as ideias.' },
  { id: 'chave', elemento: 'terra', nome: 'Chave da Raiz', frase: 'Abre só o que foi cultivado.' },
  { id: 'cristal', elemento: 'terra', nome: 'Cristal do Alicerce', frase: 'Cresceu no escuro, camada por camada.' },
  { id: 'ampulheta', elemento: 'terra', nome: 'Ampulheta Antiga', frase: 'O tempo, quando é bem cuidado, vira chão.' },
];

export const reliquiaPorId = (id: ReliquiaId): Reliquia => RELIQUIAS.find((r) => r.id === id)!;
export const reliquiasDoElemento = (elemento: ElementoDoDia): readonly Reliquia[] => RELIQUIAS.filter((r) => r.elemento === elemento);

/** One chest opened: which relic came out, and the day it did. */
export interface BauAberto {
  readonly dia: string;
  readonly reliquia: Reliquia;
  /** 1 the first time this relic comes out, 2 the second... */
  readonly vez: number;
}

type Data = Record<string, unknown>;
export interface EstadoDasReliquias { readonly habits?: unknown; readonly tasks?: unknown; readonly actions?: unknown }

const record = (value: unknown): value is Data => !!value && typeof value === 'object' && !Array.isArray(value);
const list = (value: unknown): Data[] => Array.isArray(value) ? value.filter(record) : [];
/** The ciclos with their sub-ciclos, flat: the streak counts both, so the element does too. */
const achatar = (habits: Data[]): Data[] => habits.flatMap((h) => [h, ...achatar(list(h.childHabits))]);

const shift = (key: string, days: number) => {
  const d = dateOfKey(key);
  return localDateKey(new Date(d.getFullYear(), d.getMonth(), d.getDate() + days, 12));
};

const ORDEM: readonly ElementoDoDia[] = ['fogo', 'agua', 'ar', 'terra'];

/** Every chest of the person's history, oldest first. */
export function bausAbertos(state: EstadoDasReliquias): BauAberto[] {
  const dias = [...diasAtivos(state)].sort();
  if (dias.length < DIAS_DO_BAU) return [];
  const porDia = new Map<string, Record<ElementoDoDia, number>>();
  for (const { data, elemento } of conclusoesDoApp(achatar(list(state.habits)) as never, list(state.actions) as never)) {
    if (Number.isNaN(data.getTime())) continue;
    const chave = localDateKey(data);
    const conta = porDia.get(chave) ?? { fogo: 0, agua: 0, ar: 0, terra: 0 };
    conta[elemento] += 1;
    porDia.set(chave, conta);
  }

  const baus: BauAberto[] = [];
  const quantas: Record<ElementoDoDia, number> = { fogo: 0, agua: 0, ar: 0, terra: 0 };
  let seguidos = 0, anterior = '';
  for (const dia of dias) {
    seguidos = anterior && shift(anterior, 1) === dia ? seguidos + 1 : 1;
    anterior = dia;
    if (seguidos % DIAS_DO_BAU !== 0) continue;
    const elemento = elementoDosDias(porDia, dia) ?? ORDEM[baus.length % ORDEM.length];
    const tres = reliquiasDoElemento(elemento);
    const n = quantas[elemento]++;
    baus.push({ dia, reliquia: tres[n % tres.length], vez: Math.floor(n / tres.length) + 1 });
  }
  return baus;
}

/** The element practised the most on the six days before `dia`. A tie goes to the one practised last. */
function elementoDosDias(porDia: ReadonlyMap<string, Record<ElementoDoDia, number>>, dia: string): ElementoDoDia | null {
  const soma: Record<ElementoDoDia, number> = { fogo: 0, agua: 0, ar: 0, terra: 0 };
  const ultimo: Record<ElementoDoDia, number> = { fogo: 0, agua: 0, ar: 0, terra: 0 };
  for (let i = DIAS_DO_BAU - 1; i >= 1; i -= 1) {
    const conta = porDia.get(shift(dia, -i));
    if (!conta) continue;
    for (const e of ORDEM) if (conta[e]) { soma[e] += conta[e]; ultimo[e] = DIAS_DO_BAU - i; }
  }
  let lider: ElementoDoDia | null = null;
  for (const e of ORDEM) {
    if (!soma[e]) continue;
    if (lider === null || soma[e] > soma[lider] || (soma[e] === soma[lider] && ultimo[e] > ultimo[lider])) lider = e;
  }
  return lider;
}

/** The chest that opens on `dia`, when one does. */
export const bauDoDia = (state: EstadoDasReliquias, dia: string): BauAberto | null =>
  bausAbertos(state).find((b) => b.dia === dia) ?? null;

export interface ItemDaEstante {
  readonly reliquia: Reliquia;
  /** How many times it came out of a chest; 0 while the place is empty. */
  readonly vezes: number;
  /** The day it first came out. */
  readonly desde: string | null;
}

/** The twelve places of the shelf, filled or not. */
export function estante(baus: readonly BauAberto[]): ItemDaEstante[] {
  return RELIQUIAS.map((reliquia) => {
    const dela = baus.filter((b) => b.reliquia.id === reliquia.id);
    return { reliquia, vezes: dela.length, desde: dela[0]?.dia ?? null };
  });
}

/** Days until the next chest, for a streak of `ofensiva` days: 0 on the day it opens. */
export const faltamParaOBau = (ofensiva: number): number =>
  ofensiva > 0 ? (DIAS_DO_BAU - (ofensiva % DIAS_DO_BAU)) % DIAS_DO_BAU : DIAS_DO_BAU;

/** The day the next chest opens, for a streak of `ofensiva` days that includes `hoje`. */
export const diaDoBau = (ofensiva: number, hoje: string): string => shift(hoje, faltamParaOBau(ofensiva));

/** When the next chest opens, in one sentence. `ontem` is the run the person can still keep today. */
export function fraseDoBau(hoje: number, ontem: number): string {
  if (hoje > 0) {
    const falta = faltamParaOBau(hoje);
    if (falta === 0) return `O baú de hoje já abriu. O próximo abre em ${DIAS_DO_BAU} dias seguidos.`;
    return falta === 1 ? 'O próximo baú abre amanhã, se a chama seguir acesa.' : `O próximo baú abre em ${falta} dias, se a chama seguir acesa.`;
  }
  const falta = DIAS_DO_BAU - (ontem % DIAS_DO_BAU);
  return falta === 1 ? 'Conclua algo hoje e o baú abre.' : `Faltam ${falta} dias seguidos para o próximo baú.`;
}
