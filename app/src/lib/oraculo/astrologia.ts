/**
 * As correspondências astrológicas do Oráculo (ADR-014, fase 3), da tradição da Golden Dawn, com os sete planetas
 * antigos. Conferidas em 14/12/2026 no próprio Book T ("The Tarot", manuscritos da ordem): a tabela dos 22 trunfos com
 * a letra e o atributo, e a dos 36 decanatos com o planeta e o signo de cada carta de 2 a 10. Outras tradições usam
 * outras tabelas; a tela diz qual é esta. Nada aqui prevê, e nada se soma aos pontos do app.
 */
import { Body } from 'astronomy-engine';
import { longitudeDe } from '@/lib/astrologia/astros';
import type { Mapa } from '@/lib/astrologia/mapa';
import { SIGNOS } from '@/lib/astrologia/zodiaco';
import { cartaPorId, type Carta, type NaipeId } from './cartas';

export const FONTE_DAS_CORRESPONDENCIAS = 'Golden Dawn (Book T)';

/** O signo de cada trunfo zodiacal, na ordem dos signos: Áries é o Imperador, Peixes é a Lua. */
const TRUNFO_DO_SIGNO = ['imperador', 'hierofante', 'enamorados', 'carro', 'forca', 'eremita', 'justica', 'morte', 'temperanca', 'diabo', 'estrela', 'lua'] as const;
/** Os trunfos dos planetas e dos elementos. O Book T dá ao Julgamento "Espírito e Fogo" e ao Mundo "Terra e Saturno". */
const OUTROS_TRUNFOS: Record<string, string> = {
  louco: 'Ar', mago: 'Mercúrio', sacerdotisa: 'Lua', imperatriz: 'Vênus', 'roda-da-fortuna': 'Júpiter', enforcado: 'Água',
  torre: 'Marte', sol: 'Sol', julgamento: 'Fogo e Espírito', mundo: 'Saturno e Terra',
};
/** A ordem caldeia a partir do primeiro decanato de Áries; o 10 de Copas e o 2 de Paus repetem Marte, como no Book T. */
const PLANETAS_DOS_DECANATOS = ['Marte', 'Sol', 'Vênus', 'Mercúrio', 'Lua', 'Saturno', 'Júpiter'] as const;
/** O naipe de cada elemento dos signos, na ordem fogo, terra, ar, água (Áries, Touro, Gêmeos, Câncer…). */
const NAIPE_DO_ELEMENTO: readonly NaipeId[] = ['paus', 'ouros', 'espadas', 'copas'];

export interface Decanato {
  /** 0 (Áries) a 11 (Peixes). */
  signo: number;
  nomeDoSigno: string;
  /** 1, 2 ou 3. */
  decanato: number;
  planeta: string;
  /** Do grau `de` ao grau `ate` do signo. */
  de: number;
  ate: number;
  carta: Carta;
}

const grauNaVolta = (longitude: number) => ((longitude % 360) + 360) % 360;

/** O decanato de uma longitude da eclíptica e a carta que corresponde a ele. */
export function decanatoDe(longitude: number): Decanato {
  const indice = Math.floor(grauNaVolta(longitude) / 10) % 36;
  const signo = Math.floor(indice / 3), decanato = indice % 3;
  // Cardinais com 2, 3 e 4; fixos com 5, 6 e 7; mutáveis com 8, 9 e 10.
  const numero = 2 + (signo % 3) * 3 + decanato;
  const naipe = NAIPE_DO_ELEMENTO[signo % 4];
  return {
    signo, nomeDoSigno: SIGNOS[signo], decanato: decanato + 1, planeta: PLANETAS_DOS_DECANATOS[indice % 7],
    de: decanato * 10, ate: decanato * 10 + 10, carta: cartaPorId(`${naipe}-${String(numero).padStart(2, '0')}`)!,
  };
}

/** O trunfo do signo de uma longitude. */
export const trunfoDoSigno = (longitude: number): Carta => cartaPorId(`maior-${TRUNFO_DO_SIGNO[Math.floor(grauNaVolta(longitude) / 30) % 12]}`)!;

/** O trunfo do signo pelo índice (0 a 11). */
export const trunfoDoIndice = (signo: number): Carta => cartaPorId(`maior-${TRUNFO_DO_SIGNO[signo]}`)!;

/** O atributo da carta, para a ficha: o signo ou o planeta do trunfo, ou o decanato da carta de 2 a 10. Ases e figuras: nulo. */
export function astrologiaDaCarta(carta: Carta): string | null {
  if (carta.tipo === 'maior') {
    const id = carta.id.replace(/^maior-/, '');
    const signo = TRUNFO_DO_SIGNO.indexOf(id as typeof TRUNFO_DO_SIGNO[number]);
    return signo >= 0 ? SIGNOS[signo] : OUTROS_TRUNFOS[id] ?? null;
  }
  if (carta.figura || carta.numero < 2 || carta.numero > 10) return null;
  const elemento = NAIPE_DO_ELEMENTO.indexOf(carta.naipe);
  const modalidade = Math.floor((carta.numero - 2) / 3), decanato = (carta.numero - 2) % 3;
  // O signo do elemento e da modalidade: Áries é fogo cardinal (0), Leão fogo fixo (4), Sagitário fogo mutável (8)…
  const signo = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].find(s => s % 4 === elemento && s % 3 === modalidade)!;
  const d = decanatoDe(signo * 30 + decanato * 10);
  return `${d.planeta} em ${d.nomeDoSigno}, ${d.decanato}º decanato (${d.de}° a ${d.ate}°)`;
}

export interface CartaDoPonto {
  ponto: 'sol' | 'lua' | 'ascendente';
  nome: string;
  /** O trunfo do signo; dois quando, sem a hora, o astro trocou de signo naquele dia. */
  trunfos: Carta[];
  /** As cartas do decanato; mais de uma quando, sem a hora, o astro pode ter passado de um para outro. Vazia quando não dá para saber. */
  decanatos: Decanato[];
  /** O signo em texto, para quem lê; com dois, "Leão ou Virgem". */
  signo: string;
}

/** Os decanatos por onde um astro pode ter passado entre `de` e `ate` graus de longitude. */
function decanatosEntre(de: number, ate: number): Decanato[] {
  const vistos = new Map<string, Decanato>();
  for (let l = de; l <= ate + 1e-9; l += Math.min(1, Math.max(ate - de, 1e-6))) { const d = decanatoDe(l); vistos.set(d.carta.id, d); }
  const ultimo = decanatoDe(ate); vistos.set(ultimo.carta.id, ultimo);
  return [...vistos.values()];
}

/**
 * As cartas do Sol, da Lua e do Ascendente do mapa. Sem a hora, o mapa é do meio-dia: o Sol anda cerca de 1° por dia,
 * então perto de uma troca de decanato mostra os dois; a Lua anda cerca de 13° por dia, então fica só no signo, e com
 * dois signos se trocou naquele dia. O Ascendente só existe com a hora.
 */
export function cartasDoMapa(mapa: Mapa): CartaDoPonto[] {
  const comHora = !!mapa.instante;
  const astro = (id: 'sol' | 'lua') => mapa.astros.find(item => item.id === id)!;
  const signos = (indices: number[]) => ({ trunfos: indices.map(trunfoDoIndice), signo: indices.map(i => SIGNOS[i]).join(' ou ') });
  const sol = astro('sol'), lua = astro('lua');
  const pontos: CartaDoPonto[] = [
    {
      ponto: 'sol', nome: 'Sol',
      ...signos(sol.signosPossiveis ?? [Math.floor(grauNaVolta(sol.longitude) / 30)]),
      decanatos: comHora ? [decanatoDe(sol.longitude)] : decanatosEntre(sol.longitude - 0.6, sol.longitude + 0.6),
    },
    {
      ponto: 'lua', nome: 'Lua',
      ...signos(lua.signosPossiveis ?? [Math.floor(grauNaVolta(lua.longitude) / 30)]),
      decanatos: comHora ? [decanatoDe(lua.longitude)] : [],
    },
  ];
  if (mapa.angulos) pontos.push({ ponto: 'ascendente', nome: 'Ascendente', ...signos([Math.floor(grauNaVolta(mapa.angulos.ascendente) / 30)]), decanatos: [decanatoDe(mapa.angulos.ascendente)] });
  return pontos;
}

/** O decanato em que o Sol está no instante dado. */
export const decanatoDoSol = (agora: Date): Decanato & { longitude: number } => {
  const longitude = longitudeDe(Body.Sun, agora);
  return { ...decanatoDe(longitude), longitude };
};
