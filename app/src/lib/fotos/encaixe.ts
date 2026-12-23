/** O pedaço da foto que aparece no quadro: a pessoa aproxima e arrasta até ficar igual à vez anterior. Puro. */

/** `x` e `y`: o ponto da foto no meio do quadro, de 0 a 1. */
export interface Encaixe { zoom: number; x: number; y: number }
export interface Recorte { x: number; y: number; largura: number; altura: number }

export const ZOOM_MAXIMO = 5;
export const SEM_AJUSTE: Encaixe = { zoom: 1, x: .5, y: .5 };
const entre = (valor: number, min: number, max: number) => Math.max(min, Math.min(max, valor));

/** O recorte na proporção do quadro (largura ÷ altura), sempre dentro da foto. */
export function recortar(largura: number, altura: number, proporcao: number, encaixe: Encaixe = SEM_AJUSTE): Recorte {
  const cabe = Math.min(largura, altura * proporcao) / entre(encaixe.zoom, 1, ZOOM_MAXIMO), alto = cabe / proporcao;
  return { largura: cabe, altura: alto, x: entre(encaixe.x * largura - cabe / 2, 0, largura - cabe), y: entre(encaixe.y * altura - alto / 2, 0, altura - alto) };
}

/** Arrasta a foto; `dx` e `dy` são partes do quadro (0,1 = um décimo). O meio fica preso à borda, para a volta responder na hora. */
export function arrastar(largura: number, altura: number, proporcao: number, encaixe: Encaixe, dx: number, dy: number): Encaixe {
  const antes = recortar(largura, altura, proporcao, encaixe), meio = { x: antes.x + antes.largura / 2, y: antes.y + antes.altura / 2 };
  const depois = recortar(largura, altura, proporcao, { zoom: encaixe.zoom, x: (meio.x - dx * antes.largura) / largura, y: (meio.y - dy * antes.altura) / altura });
  return { zoom: encaixe.zoom, x: (depois.x + depois.largura / 2) / largura, y: (depois.y + depois.altura / 2) / altura };
}
