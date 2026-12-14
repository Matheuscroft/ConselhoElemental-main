/**
 * O que a tela abre ao tocar: o mesmo item para a roda e para a lista.
 */
import { nomeDoAstro, type Posicao } from '@/lib/astrologia/astros';
import { ASPECTOS, type Aspecto, type CorpoComAspecto } from '@/lib/astrologia/aspectos';
import {
  SOBRE_O_ASCENDENTE, SOBRE_O_MEIO_DO_CEU, TEXTO_RETROGRADO, textoDaCasa, textoDaCasaNoSigno, textoDoPontoExtra, textoDoAscendente, textoDoAspecto, textoDoAstroNaCasa,
  textoDoAstroNoCeu, textoDoAstroNoSigno, textoDoMeioDoCeu, textoDoTransito, textoDaChegada, textoDaLigacao, TEXTO_DAS_PASSAGENS,
} from '@/lib/astrologia/textos';
import type { Chegada, Ligacao } from '@/lib/astrologia/relacoes';
import type { PontoNatal, Transito } from '@/lib/astrologia/transitos';
import { grauNoSigno, SIGNOS, textoDaPosicao } from '@/lib/astrologia/zodiaco';

import { NOME_DO_PONTO_EXTRA, type PontoExtra } from '@/lib/astrologia/pontos';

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

export function itemDoPontoExtra(ponto: PontoExtra): Item {
  const { signo, nome } = grauNoSigno(ponto.longitude);
  return {
    titulo: `${ponto.nome} em ${nome}`,
    resumo: [textoDaPosicao(ponto.longitude), ponto.casa ? `casa ${ponto.casa}` : '', ponto.retrogrado ? 'retrógrado' : ''].filter(Boolean).join(', '),
    textos: [...textoDoPontoExtra(ponto.id, signo, nome, ponto.casa), ...(ponto.retrogrado ? [TEXTO_RETROGRADO] : [])],
  };
}

export function itemDaCasa(casa: number, cuspide: number): Item {
  const { signo, nome } = grauNoSigno(cuspide);
  return { titulo: `Casa ${casa} em ${nome}`, resumo: `começa em ${textoDaPosicao(cuspide)}`, textos: [textoDaCasa(casa), textoDaCasaNoSigno(casa, signo, nome)] };
}

const nomeDoCorpo = (corpo: CorpoComAspecto): string => corpo === 'quiron' || corpo === 'lilith' ? NOME_DO_PONTO_EXTRA[corpo] : nomeDoAstro(corpo);
export const tituloDoAspecto = (aspecto: Aspecto<CorpoComAspecto>): string => `${nomeDoCorpo(aspecto.a)} em ${ASPECTOS[aspecto.tipo].nome.toLowerCase()} com ${nomeDoCorpo(aspecto.b)}`;

export function itemDoAspecto(aspecto: Aspecto<CorpoComAspecto> & { incerto?: boolean }): Item {
  return {
    titulo: tituloDoAspecto(aspecto),
    resumo: textoDoOrbe(aspecto.orbe),
    textos: [textoDoAspecto(aspecto.a, aspecto.b, aspecto.tipo), ...(aspecto.incerto ? ['Sem a hora de nascimento, não dá para saber se este aspecto já valia naquele momento.'] : [])],
  };
}

export const nomeDoPonto = (ponto: PontoNatal): string => ponto === 'ascendente' ? 'Ascendente' : ponto === 'meioDoCeu' ? 'Meio do Céu' : nomeDoAstro(ponto);

export const tituloDoTransito = (t: Transito): string => {
  const artigo = t.ponto === 'lua' || t.ponto === 'venus' ? 'a sua' : 'o seu';
  return `${nomeDoAstro(t.astro)} em ${ASPECTOS[t.tipo].nome.toLowerCase()} com ${artigo} ${nomeDoPonto(t.ponto)}`;
};

/** "12 mar", com o ano quando não é o de agora. */
export const diaCurto = (data: Date, agora: Date): string => data.toLocaleDateString('pt-BR', {
  day: 'numeric', month: 'short', ...(data.getFullYear() === agora.getFullYear() ? {} : { year: 'numeric' }),
}).replace(/\./g, '').replace(/ de /g, ' ');

export const periodoDoTransito = (t: Transito, agora: Date): string => {
  if (t.inicio && t.fim) return `de ${diaCurto(t.inicio, agora)} a ${diaCurto(t.fim, agora)}`;
  if (t.fim) return `até ${diaCurto(t.fim, agora)}`;
  return t.inicio ? `desde ${diaCurto(t.inicio, agora)}` : 'período longo';
};

export function itemDoTransito(t: Transito, agora: Date): Item {
  const picos = t.picos.map(pico => `${diaCurto(pico.quando, agora)}${pico.exato ? '' : ' (chega perto, sem encostar)'}`);
  return {
    titulo: tituloDoTransito(t),
    resumo: [periodoDoTransito(t, agora), picos.length ? `${picos.length > 1 ? 'picos' : 'pico'}: ${picos.join(', ')}` : ''].filter(Boolean).join('; '),
    textos: [...textoDoTransito(t.astro, nomeDoAstro(t.astro), t.ponto, t.tipo), ...(t.picos.length > 1 ? [TEXTO_DAS_PASSAGENS] : [])],
  };
}

const feminino = (ponto: PontoNatal) => ponto === 'lua' || ponto === 'venus';

export const tituloDaLigacao = (l: Ligacao, apelido: string): string =>
  `${feminino(l.meu) ? 'Sua' : 'Seu'} ${nomeDoPonto(l.meu)} em ${ASPECTOS[l.tipo].nome.toLowerCase()} com ${feminino(l.dele) ? 'a' : 'o'} ${nomeDoPonto(l.dele)} de ${apelido}`;

export const itemDaLigacao = (l: Ligacao, apelido: string): Item => ({
  titulo: tituloDaLigacao(l, apelido),
  resumo: textoDoOrbe(l.orbe),
  textos: textoDaLigacao(l.meu, l.dele, l.tipo, apelido),
});

/** `apelido` presente: o astro é da outra pessoa e cai numa casa sua. Ausente: o astro é seu, na casa dela. */
export const tituloDaChegada = (c: Chegada, apelido: string, doOutro: boolean): string => doOutro
  ? `${feminino(c.astro) ? 'A' : 'O'} ${nomeDoPonto(c.astro)} de ${apelido} na sua casa ${c.casa}`
  : `${feminino(c.astro) ? 'Sua' : 'Seu'} ${nomeDoPonto(c.astro)} na casa ${c.casa} de ${apelido}`;

export const itemDaChegada = (c: Chegada, apelido: string, doOutro: boolean): Item => ({
  titulo: tituloDaChegada(c, apelido, doOutro),
  resumo: `casa ${c.casa}`,
  textos: [textoDaChegada(c.casa)],
});
