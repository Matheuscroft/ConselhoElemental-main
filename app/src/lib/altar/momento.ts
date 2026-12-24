/**
 * O momento (ADR-031, fase 7): o planeta do dia, a hora planetária e o que a tradição costuma ligar a eles. É convite, nunca condição:
 * todo ritual vale em qualquer hora. Método das horas no levantamento, seção 10: do nascer ao pôr do sol, 12 partes iguais; do pôr ao
 * nascer seguinte, outras 12; a primeira é do planeta do dia e as outras seguem a ordem caldaica. Os temas são tradição corrente, sem a
 * fonte primária conferida. Puro.
 */
import { Body, Observer, SearchRiseSet } from 'astronomy-engine';

export type PlanetaId = 'sol' | 'lua' | 'marte' | 'mercurio' | 'jupiter' | 'venus' | 'saturno';
export interface Planeta { id: PlanetaId; nome: string; /** "do Sol", "da Lua", "de Marte". */ de: string; metal: string; temas: string }
/** De domingo a sábado. */
export const PLANETAS_DOS_DIAS: readonly Planeta[] = [
  { id: 'sol', nome: 'Sol', de: 'do Sol', metal: 'ouro', temas: 'vitalidade, sucesso, clareza' }, { id: 'lua', nome: 'Lua', de: 'da Lua', metal: 'prata', temas: 'emoção, sonho, intuição' },
  { id: 'marte', nome: 'Marte', de: 'de Marte', metal: 'ferro', temas: 'coragem, defesa, corte' }, { id: 'mercurio', nome: 'Mercúrio', de: 'de Mercúrio', metal: 'mercúrio', temas: 'palavra, estudo, viagem' },
  { id: 'jupiter', nome: 'Júpiter', de: 'de Júpiter', metal: 'estanho', temas: 'expansão, justiça, fartura' }, { id: 'venus', nome: 'Vênus', de: 'de Vênus', metal: 'cobre', temas: 'amor, beleza, acordo' },
  { id: 'saturno', nome: 'Saturno', de: 'de Saturno', metal: 'chumbo', temas: 'limite, término, tempo' },
];
const CALDAICA: readonly PlanetaId[] = ['saturno', 'jupiter', 'marte', 'sol', 'venus', 'mercurio', 'lua'];
const planeta = (id: PlanetaId) => PLANETAS_DOS_DIAS.find(item => item.id === id)!;

/** O dia civil, para quem não disse a cidade. `dia` é `YYYY-MM-DD`. */
export const planetaDoDia = (dia: string): Planeta => PLANETAS_DOS_DIAS[new Date(`${dia}T12:00:00Z`).getUTCDay()];

export interface HoraPlanetaria { planeta: Planeta; inicio: Date; fim: Date; /** Entre o nascer e o pôr do sol. */ clara: boolean }
export interface DiaPlanetario { planeta: Planeta; horas: HoraPlanetaria[] }

/**
 * O dia planetário em que `agora` cai: começa ao nascer do sol, não à meia-noite. `deslocamento` diz os minutos entre o relógio local e o
 * UTC naquele instante. Nulo onde o sol não nasce ou não se põe naqueles dias.
 */
export function diaPlanetario(agora: Date, lugar: { latitude: number; longitude: number }, deslocamento: (instante: Date) => number): DiaPlanetario | null {
  const observador = new Observer(lugar.latitude, lugar.longitude, 0), achar = (direcao: 1 | -1, desde: Date, dias: number) => SearchRiseSet(Body.Sun, observador, direcao, desde, dias)?.date ?? null;
  const nascer = achar(1, agora, -1.5);
  if (!nascer) return null;
  const por = achar(-1, nascer, 1.5), seguinte = achar(1, new Date(nascer.getTime() + 60_000), 1.5);
  if (!por || !seguinte || por >= seguinte || agora >= seguinte) return null;
  const doDia = PLANETAS_DOS_DIAS[new Date(nascer.getTime() + deslocamento(nascer) * 60_000).getUTCDay()], primeira = CALDAICA.indexOf(doDia.id);
  const clara = (por.getTime() - nascer.getTime()) / 12, escura = (seguinte.getTime() - por.getTime()) / 12;
  const comeco = (i: number) => new Date(Math.round(i <= 12 ? nascer.getTime() + i * clara : por.getTime() + (i - 12) * escura));
  return { planeta: doDia, horas: Array.from({ length: 24 }, (_, i) => ({ planeta: planeta(CALDAICA[(primeira + i) % 7]), inicio: comeco(i), fim: comeco(i + 1), clara: i < 12 })) };
}
export const horaEm = (dia: DiaPlanetario, agora: Date) => dia.horas.find(hora => agora >= hora.inicio && agora < hora.fim);
