/**
 * O que a tela abre ao tocar: o mesmo item para a roda e para a lista.
 */
import { nomeDoAstro, type Posicao } from '@/lib/astrologia/astros';
import { ASPECTOS, type Aspecto } from '@/lib/astrologia/aspectos';
import {
  SOBRE_O_ASCENDENTE, SOBRE_O_MEIO_DO_CEU, TEXTO_RETROGRADO, textoDaCasa, textoDoAscendente, textoDoAspecto, textoDoAstroNaCasa,
  textoDoAstroNoCeu, textoDoAstroNoSigno, textoDoMeioDoCeu,
} from '@/lib/astrologia/textos';
import { grauNoSigno, SIGNOS, textoDaPosicao } from '@/lib/astrologia/zodiaco';

export interface Item { titulo: string; resumo: string; textos: string[] }

export const textoDoOrbe = (orbe: number): string => `${orbe.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}° do ângulo exato`;

export function itemDoAstro(astro: Posicao & { casa?: number | null; signosPossiveis?: [number, number] | null }): Item {
  const { signo, nome } = grauNoSigno(astro.longitude);
  const textos = astro.signosPossiveis
    ? astro.signosPossiveis.map(s => `Se for ${SIGNOS[s]}: ${textoDoAstroNoSigno(astro.id, s, astro.nome, SIGNOS[s])}`)
    : [textoDoAstroNoSigno(astro.id, signo, astro.nome, nome)];
  if (astro.casa) textos.push(textoDoAstroNaCasa(astro.id, astro.casa));
  if (astro.retrogrado) textos.push(TEXTO_RETROGRADO);
  return {
    titulo: astro.signosPossiveis ? `${astro.nome}, entre ${SIGNOS[astro.signosPossiveis[0]]} e ${SIGNOS[astro.signosPossiveis[1]]}` : `${astro.nome} em ${nome}`,
    resumo: [textoDaPosicao(astro.longitude), astro.casa ? `casa ${astro.casa}` : '', astro.retrogrado ? 'retrógrado' : ''].filter(Boolean).join(', '),
    textos,
  };
}

export function itemDoAstroNoCeu(astro: Posicao): Item {
  const { signo, nome } = grauNoSigno(astro.longitude);
  return {
    titulo: `${astro.nome} em ${nome}`,
    resumo: [textoDaPosicao(astro.longitude), astro.retrogrado ? 'retrógrado' : ''].filter(Boolean).join(', '),
    textos: [textoDoAstroNoCeu(astro.id, signo, astro.nome, nome), ...(astro.retrogrado ? [TEXTO_RETROGRADO] : [])],
  };
}

export function itemDoAscendente(longitude: number): Item {
  const { signo, nome } = grauNoSigno(longitude);
  return { titulo: `Ascendente em ${nome}`, resumo: textoDaPosicao(longitude), textos: [textoDoAscendente(signo), SOBRE_O_ASCENDENTE] };
}

export function itemDoMeioDoCeu(longitude: number): Item {
  const { signo, nome } = grauNoSigno(longitude);
  return { titulo: `Meio do Céu em ${nome}`, resumo: textoDaPosicao(longitude), textos: [textoDoMeioDoCeu(nome, signo), SOBRE_O_MEIO_DO_CEU] };
}

export function itemDaCasa(casa: number, cuspide: number): Item {
  return { titulo: `Casa ${casa}`, resumo: `começa em ${textoDaPosicao(cuspide)}`, textos: [textoDaCasa(casa)] };
}

export const tituloDoAspecto = (aspecto: Aspecto): string => `${nomeDoAstro(aspecto.a)} em ${ASPECTOS[aspecto.tipo].nome.toLowerCase()} com ${nomeDoAstro(aspecto.b)}`;

export function itemDoAspecto(aspecto: Aspecto & { incerto?: boolean }): Item {
  return {
    titulo: tituloDoAspecto(aspecto),
    resumo: textoDoOrbe(aspecto.orbe),
    textos: [textoDoAspecto(aspecto.a, aspecto.b, aspecto.tipo), ...(aspecto.incerto ? ['Sem a hora de nascimento, não dá para saber se este aspecto já valia naquele momento.'] : [])],
  };
}
