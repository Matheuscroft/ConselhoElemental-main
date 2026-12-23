/** Os seis cantos da ilha da Arcádia: um para cada subárea do Lazer, na ordem em que aparecem quando ela gira. Puro. */
import type { SubareaDoLazer } from './tipos';

export type LugarDaIlha = 'jogos' | 'telas' | 'passeios' | 'viagens' | 'hobbies' | 'ocio';
export interface Lugar { id: LugarDaIlha; subarea: SubareaDoLazer; /** Nome curto, para caber na fila. */ curto: string; /** O que existe ali. */ cena: string }
export const LUGARES: readonly Lugar[] = [
  { id: 'jogos', subarea: 'sub-lazer-jogos', curto: 'Jogos', cena: 'A mesa de xadrez' },
  { id: 'passeios', subarea: 'sub-lazer-passeios', curto: 'Passeios', cena: 'A cachoeira' },
  { id: 'viagens', subarea: 'sub-lazer-viagens', curto: 'Viagens', cena: 'O balão' },
  { id: 'hobbies', subarea: 'sub-lazer-hobbies', curto: 'Hobbies', cena: 'A pipa' },
  { id: 'telas', subarea: 'sub-lazer-telas', curto: 'Telas', cena: 'O cinema ao ar livre' },
  { id: 'ocio', subarea: 'sub-lazer-ocio', curto: 'Ócio', cena: 'A rede' },
];
export const lugarDaSubarea = (id: string): Lugar => LUGARES.find(lugar => lugar.subarea === id) ?? LUGARES[5];
/** O retrato inteiro do canto. */
export const retratoDoLugar = (id: LugarDaIlha) => `/arcadia/lugar-${id}.webp`;
/** Só o objeto do canto, de perto, para tamanhos pequenos. */
export const seloDoLugar = (id: LugarDaIlha) => `/arcadia/selo-${id}.webp`;

/** A distância entre dois cantos vizinhos. */
export const PASSO = Math.PI * 2 / LUGARES.length;
/** O ângulo do canto na ilha: zero é de frente para quem olha, e cresce para a direita. */
export const anguloDoLugar = (id: LugarDaIlha) => LUGARES.findIndex(lugar => lugar.id === id) * PASSO;
/** Quanto a ilha gira, a partir de onde está, para trazer o canto à frente pelo caminho mais curto. */
export function giroAte(id: LugarDaIlha, agora: number): number {
  const alvo = -anguloDoLugar(id), volta = Math.PI * 2;
  return alvo + Math.round((agora - alvo) / volta) * volta;
}
/** Com a ilha girada assim, o canto que está de frente. */
export const lugarNaFrente = (giro: number): Lugar => LUGARES[((Math.round(-giro / PASSO) % LUGARES.length) + LUGARES.length) % LUGARES.length];

/** O céu pela hora: quanto há de dia e quanto há de pôr do sol (ou nascer), de 0 a 1. */
export function ceuDaHora(hora: number): { dia: number; crepusculo: number } {
  const rampa = (de: number, ate: number) => { const x = Math.min(1, Math.max(0, (hora - de) / (ate - de))); return x * x * (3 - 2 * x); };
  const dia = rampa(5.5, 8) * (1 - rampa(16.5, 19));
  return { dia, crepusculo: Math.max(rampa(4.8, 6.4) * (1 - rampa(6.8, 8.5)), rampa(15.8, 17.8) * (1 - rampa(18.2, 19.6))) };
}
