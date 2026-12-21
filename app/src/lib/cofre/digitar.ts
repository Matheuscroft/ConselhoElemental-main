/** O dinheiro enquanto se digita: ponto do milhar e vírgula no lugar, sem mudar o valor que `lerCentavos` lê. Puro. */
import { lerCentavos, paraCampo } from './dinheiro';

/** "1234,5" vira "1.234,5". Supõe a vírgula como decimal e guarda no máximo dois centavos. */
export function comMilhar(texto: string): string {
  const sinal = /^\s*[-−]/.test(texto) ? '-' : '';
  const [inteiros, ...resto] = texto.replace(/[^\d,]/g, '').split(',');
  const corpo = inteiros.replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return sinal + (resto.length ? `${corpo || '0'},${resto.join('').slice(0, 2)}` : corpo);
}

/** O que a tela mostra para um valor guardado como texto; o que não é um número fica como a pessoa escreveu. */
export const mostrarDigitado = (texto: string) => /^[-−]?\d+(,\d{0,2})?$/.test(texto) ? comMilhar(texto) : texto;

/** O texto novo é o antigo sem um pedaço do meio (tecla de apagar ou um trecho selecionado). */
function soApagou(novo: string, anterior: string): boolean {
  if (novo.length >= anterior.length) return false;
  let comeco = 0, fim = 0;
  while (comeco < novo.length && novo[comeco] === anterior[comeco]) comeco++;
  while (fim < novo.length && novo.at(-1 - fim) === anterior.at(-1 - fim)) fim++;
  return comeco + fim >= novo.length;
}

/** Um trecho que entrou no meio do texto (tecla, ditado, sugestão do teclado): o primeiro ponto ou vírgula vale como vírgula. */
function emendar(novo: string, anterior: string): string | null {
  let i = 0;
  while (i < anterior.length && novo[i] === anterior[i]) i++;
  const fim = anterior.slice(i), trecho = novo.slice(i, novo.length - fim.length);
  if (!anterior || !novo.endsWith(fim) || !/^[\d.,]+$/.test(trecho)) return null;
  const [antes, ...depois] = trecho.split(/[.,]/);
  return comMilhar(anterior.slice(0, i) + antes + (depois.length && !anterior.includes(',') ? ',' : '') + depois.join('') + fim);
}

/** O próximo texto do campo. O ponto digitado vale como vírgula (teclado em inglês); um valor colado é lido inteiro. */
export function digitarDinheiro(novo: string, anterior: string): string {
  if (!novo || comMilhar(anterior) !== anterior) return mostrarDigitado(novo);
  if (soApagou(novo, anterior)) return comMilhar(novo);
  if (novo.length !== anterior.length + 1) {
    const centavos = lerCentavos(novo);
    if (centavos === null) return emendar(novo, anterior) ?? novo;
    return comMilhar(/[.,]\d{1,2}\s*$/.test(novo) ? paraCampo(centavos) : String(centavos / 100));
  }
  let i = 0;
  while (i < anterior.length && novo[i] === anterior[i]) i++;
  // Entre dois pontos iguais não dá para saber qual é o novo; aqui basta saber que entrou um ponto.
  if (novo[i] === '.') return comMilhar(novo.slice(0, i) + (anterior.includes(',') ? '' : ',') + novo.slice(i + 1));
  if (novo[i] === ',' && anterior.includes(',')) return anterior;
  return comMilhar(novo);
}

/** Onde fica o cursor depois de arrumar os pontos: a mesma quantidade de algarismos à direita. */
export function cursorDepois(novo: string, cursor: number, pronto: string): number {
  let faltam = novo.slice(cursor).replace(/\./g, '').length, i = pronto.length;
  while (i > 0 && faltam > 0) { i--; if (pronto[i] !== '.') faltam--; }
  // Antes do ponto, para a tecla de apagar pegar um algarismo e não ficar presa no ponto.
  return pronto[i - 1] === '.' ? i - 1 : i;
}
