/**
 * Os quadrados e os selos dos planetas (ADR-031, seção 21), do livro de Agrippa impresso em 1533. A pessoa pode traçar uma palavra sobre um quadrado
 * e guardar como sigilo. O que o livro promete aparece como história, não como efeito. Não dá pontos. Textos em rascunho, até Matheus revisar. Puro.
 */
import { semAcento } from './caminhos';
import { circulo, reta, type Ponto } from './desenho';
import type { PlanetaId } from './momento';

export interface PlanetaDeAgrippa { id: PlanetaId; nome: string; de: string; dia: string; placa: string; promessa: string; inteligencia: string; espirito: string; quadrado: readonly (readonly number[])[] }
const emLinhas = (texto: string) => texto.split('/').map(linha => linha.trim().split(' ').map(Number));

/** Na ordem do livro, do planeta mais lento ao mais rápido no céu. */
export const PLANETAS_DE_AGRIPPA: readonly PlanetaDeAgrippa[] = [
  { id: 'saturno', nome: 'Saturno', de: 'de Saturno', dia: 'Sábado', placa: 'Chumbo', promessa: 'Ajudar no parto, dar segurança e fazer um pedido ser ouvido.', inteligencia: 'Agiel', espirito: 'Zazel', quadrado: emLinhas('4 9 2/3 5 7/8 1 6') },
  { id: 'jupiter', nome: 'Júpiter', de: 'de Júpiter', dia: 'Quinta-feira', placa: 'Prata', promessa: 'Ganho, amizade, paz e acordo com quem é inimigo.', inteligencia: 'Johphiel', espirito: 'Hismael', quadrado: emLinhas('4 14 15 1/9 7 6 12/5 11 10 8/16 2 3 13') },
  { id: 'marte', nome: 'Marte', de: 'de Marte', dia: 'Terça-feira', placa: 'Ferro', promessa: 'Força na guerra e nos julgamentos.', inteligencia: 'Graphiel', espirito: 'Barzabel', quadrado: emLinhas('11 24 7 20 3/4 12 25 8 16/17 5 13 21 9/10 18 1 14 22/23 6 19 2 15') },
  { id: 'sol', nome: 'Sol', de: 'do Sol', dia: 'Domingo', placa: 'Ouro', promessa: 'Fama, simpatia e boa sorte.', inteligencia: 'Nachiel', espirito: 'Sorath', quadrado: emLinhas('6 32 3 34 35 1/7 11 27 28 8 30/19 14 16 15 23 24/18 20 22 21 17 13/25 29 10 9 26 12/36 5 33 4 2 31') },
  { id: 'venus', nome: 'Vênus', de: 'de Vênus', dia: 'Sexta-feira', placa: 'Prata', promessa: 'Fim das brigas, amor, alegria e sorte em viagem.', inteligencia: 'Hagiel', espirito: 'Kedemel', quadrado: emLinhas('22 47 16 41 10 35 4/5 23 48 17 42 11 29/30 6 24 49 18 36 12/13 31 7 25 43 19 37/38 14 32 1 26 44 20/21 39 8 33 2 27 45/46 15 40 9 34 3 28') },
  { id: 'mercurio', nome: 'Mercúrio', de: 'de Mercúrio', dia: 'Quarta-feira', placa: 'Prata, estanho ou latão', promessa: 'Memória, entendimento e respostas em sonho.', inteligencia: 'Tiriel', espirito: 'Taphthartharath', quadrado: emLinhas('8 58 59 5 4 62 63 1/49 15 14 52 53 11 10 56/41 23 22 44 45 19 18 48/32 34 35 29 28 38 39 25/40 26 27 37 36 30 31 33/17 47 46 20 21 43 42 24/9 55 54 12 13 51 50 16/64 2 3 61 60 6 7 57') },
  // O livro imprime 45 duas vezes; a primeira só fecha a conta como 54.
  { id: 'lua', nome: 'Lua', de: 'da Lua', dia: 'Segunda-feira', placa: 'Prata', promessa: 'Alegria, simpatia e segurança na viagem.', inteligencia: 'Malcha betharsisim hed beruah schehakim', espirito: 'Hasmodai', quadrado: emLinhas('37 78 29 70 21 62 13 54 5/6 38 79 30 71 22 63 14 46/47 7 39 80 31 72 23 55 15/16 48 8 40 81 32 64 24 56/57 17 49 9 41 73 33 65 25/26 58 18 50 1 42 74 34 66/67 27 59 10 51 2 43 75 35/36 68 19 60 11 52 3 44 76/77 28 69 20 61 12 53 4 45') },
];
export const planetaDeAgrippa = (id: string | null | undefined) => PLANETAS_DE_AGRIPPA.find(item => item.id === id);
/** Quanto dá cada linha, coluna e diagonal de um quadrado de `lado` casas. */
export const somaDaLinha = (lado: number) => lado * (lado * lado + 1) / 2;
/** Copiados da edição de 1533 por `scripts/desenhos/selos-dos-anjos.mjs`. */
export const desenhoDoPlaneta = (id: PlanetaId, daInteligencia = false) => `/compendio/planetas/${id}${daInteligencia ? '-inteligencia' : ''}.webp`;

// ---------- traçar uma palavra ----------

export const LIMITE_DA_PALAVRA = 24;
/** O centro da casa, no quadro de 0 a 1000 do sigilo. */
export function lugarDoNumero(quadrado: PlanetaDeAgrippa['quadrado'], numero: number): Ponto {
  const linha = quadrado.findIndex(casas => casas.includes(numero)), casa = 1000 / quadrado.length;
  return [Math.round((quadrado[linha].indexOf(numero) + .5) * casa), Math.round((linha + .5) * casa)];
}
/** A é 1, B é 2, até Z, 26. Quando o quadrado é menor, a conta recomeça. Casa repetida em seguida conta uma vez. */
export function numerosDaPalavra(palavra: string, lado: number): number[] {
  const letras = [...semAcento(palavra)].filter(letra => letra >= 'a' && letra <= 'z').slice(0, LIMITE_DA_PALAVRA);
  return letras.map(letra => (letra.charCodeAt(0) - 97) % (lado * lado) + 1).filter((numero, i, todos) => numero !== todos[i - 1]);
}
/** Uma linha que passa pelas casas, com uma roda no começo e um risco no fim. Menos de duas casas não faz desenho. */
export function tracarPalavra(palavra: string, quadrado: PlanetaDeAgrippa['quadrado']): number[][] {
  const pontos = numerosDaPalavra(palavra, quadrado.length).map(numero => lugarDoNumero(quadrado, numero));
  return pontos.length < 2 ? [] : comPontas(pontos);
}
/** O mesmo desenho, do tamanho do quadro inteiro, para guardar. */
export function sigiloDaPalavra(palavra: string, quadrado: PlanetaDeAgrippa['quadrado']): number[][] {
  const pontos = numerosDaPalavra(palavra, quadrado.length).map(numero => lugarDoNumero(quadrado, numero));
  if (pontos.length < 2) return [];
  const xs = pontos.map(([x]) => x), ys = pontos.map(([, y]) => y), menor = [Math.min(...xs), Math.min(...ys)], vao = [Math.max(...xs) - menor[0], Math.max(...ys) - menor[1]], escala = 760 / Math.max(...vao);
  return comPontas(pontos.map(([x, y]) => [Math.round(500 + (x - menor[0] - vao[0] / 2) * escala), Math.round(500 + (y - menor[1] - vao[1] / 2) * escala)] as const));
}
function comPontas(pontos: readonly Ponto[]): number[][] {
  const RODA = 34, [a, b] = pontos, [y, z] = pontos.slice(-2), passo = Math.hypot(b[0] - a[0], b[1] - a[1]), fim = Math.hypot(z[0] - y[0], z[1] - y[1]);
  const saida: Ponto = [Math.round(a[0] + (b[0] - a[0]) / passo * RODA), Math.round(a[1] + (b[1] - a[1]) / passo * RODA)], [dx, dy] = [(z[1] - y[1]) / fim * RODA, (y[0] - z[0]) / fim * RODA];
  return [circulo(a, RODA, 24), [saida, ...pontos.slice(1)].flat(), reta([Math.round(z[0] - dx), Math.round(z[1] - dy)], [Math.round(z[0] + dx), Math.round(z[1] + dy)])];
}
/** De 1 até a última casa, na ordem. */
export const caminhoDosNumeros = (quadrado: PlanetaDeAgrippa['quadrado']): number[] => Array.from({ length: quadrado.length ** 2 }, (_, i) => lugarDoNumero(quadrado, i + 1)).flat();

export const HISTORIA_DOS_QUADRADOS: readonly { nome: string; texto: string }[] = [
  { nome: 'O que é um quadrado mágico', texto: 'Uma tabela em que toda linha, toda coluna e as duas diagonais dão a mesma soma. É matemática de verdade.' },
  { nome: 'De onde vem', texto: 'A ligação com os sete planetas aparece no século XI, em Toledo, num livro de Ibn Zarkali, astrônomo andaluz. De lá passou para a Europa.' },
  { nome: 'Quem espalhou', texto: 'Cornelius Agrippa, em "De occulta philosophia". Estes quadrados e selos são copiados da edição de 1533.' },
  { nome: 'Inteligência e espírito', texto: 'O livro dá a cada planeta uma inteligência, ligada ao que é bom, e um espírito, ligado ao que é ruim. Aqui só aparece o selo da inteligência.' },
  { nome: 'Traçar um nome', texto: 'As letras viram números, e uma linha liga as casas. Os antigos usavam as letras hebraicas, que já valem números. A conta de A a Z é um jeito de hoje.' },
];
export const FONTES_DOS_PLANETAS = [
  { nome: 'Edição de 1533', url: 'https://archive.org/details/DeOccultaPhilosophiaLoc1533' }, { nome: 'Edição inglesa de 1651', url: 'https://archive.org/details/b30335231' },
  { nome: 'Quadrado mágico', url: 'https://en.wikipedia.org/wiki/Magic_square' }, { nome: 'O livro de Agrippa', url: 'https://en.wikipedia.org/wiki/Three_Books_of_Occult_Philosophy' },
] as const;
