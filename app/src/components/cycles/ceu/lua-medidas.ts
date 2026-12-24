/** As medidas do instrumento da Lua, para a cena e para o dedo falarem do mesmo lugar. O raio da Lua é 1. */
export const FASES = ['nova', 'crescente', 'cheia', 'minguante'] as const;
/** O anel gravado, a roda dentada com o Sol e as quatro fases esmaltadas. */
export const DENTRO = 1.26, FORA = 1.49, RODA = 1.545, ENGASTE = 1.375;
/** O que cabe no palco. */
export const LARGURA = 3.6, ALTURA = 3.1;
/** Quanto o anel está deitado. */
export const INCLINA = 61.5 * Math.PI / 180;
/** Quantos pixels vale o raio da Lua num palco destas medidas. */
export const escalaDaLua = (largura: number, altura: number) => Math.min(altura / ALTURA, largura / LARGURA);
/** Quantas vezes a Lua cresce quando vem para perto: quase o palco inteiro, com folga para a superlua. */
export const quantoCresce = (largura: number, altura: number) => Math.min(1.65, Math.min(largura, altura) * .47 / (escalaDaLua(largura, altura) * 1.02));
