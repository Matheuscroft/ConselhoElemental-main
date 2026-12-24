/** As medidas da roda do ano, para a cena e para o dedo falarem do mesmo lugar. O raio da ilha é 1,14. */
export const RODA_DE = 1.33, RODA_ATE = 1.63, /** A roda é a aba de um chapéu: o lado de dentro fica mais alto. */ RODA_Y0 = -.03, RODA_Y1 = -.27;
/** O que cabe no palco, para onde a câmera olha e quanto ela olha de cima. */
export const LARGURA = 3.5, ALTURA = 3.2, MEIO = .09, INCLINA = .42;
/** Quantos pixels vale 1 num palco destas medidas. */
export const escalaDaIlha = (largura: number, altura: number) => Math.min(altura / ALTURA, largura / LARGURA);
/** Quantos graus a roda anda por pixel arrastado na frente dela. */
export const grausPorPixel = (largura: number, altura: number) => 180 / Math.PI / (escalaDaIlha(largura, altura) * (RODA_DE + RODA_ATE) / 2);
