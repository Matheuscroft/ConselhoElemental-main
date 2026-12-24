/**
 * Desenhar com a linha limpa (Matheus, 24/12/2026): o traço livre é alisado ao soltar, e há reta, curva e círculo exatos, pontos que
 * encaixam e repetição em volta do centro. Tudo vira a mesma lista de x, y de 0 a 1000 que o sigilo já guardava. Puro.
 */
export type Ponto = readonly [number, number];
export type Ferramenta = 'livre' | 'reta' | 'curva' | 'circulo';
export type Repeticao = 'nao' | 'espelho' | '3' | '4' | '6' | '8';
export const FERRAMENTAS: readonly { id: Ferramenta; nome: string }[] = [{ id: 'livre', nome: 'Livre' }, { id: 'reta', nome: 'Reta' }, { id: 'curva', nome: 'Curva' }, { id: 'circulo', nome: 'Círculo' }];
export const REPETICOES: readonly { id: Repeticao; nome: string }[] = [{ id: 'nao', nome: 'Não' }, { id: 'espelho', nome: 'Espelho' }, { id: '3', nome: '3 vezes' }, { id: '4', nome: '4 vezes' }, { id: '6', nome: '6 vezes' }, { id: '8', nome: '8 vezes' }];

const C = 500, RAIOS = [210, 420] as const;
const longe = ([a, b]: Ponto, [x, y]: Ponto) => Math.hypot(a - x, b - y);
export const emPontos = (traco: readonly number[]): Ponto[] => Array.from({ length: Math.floor(traco.length / 2) }, (_, i) => [traco[i * 2], traco[i * 2 + 1]] as const);
const emTraco = (pontos: readonly Ponto[]) => pontos.flatMap(([x, y]) => [Math.round(x), Math.round(y)]);
const naVolta = (raio: number, graus: number, [x, y]: Ponto = [C, C]): Ponto => [x + raio * Math.cos(graus * Math.PI / 180), y + raio * Math.sin(graus * Math.PI / 180)];

/** O centro e oito pontos em dois círculos: onde a linha encaixa, além das pontas do que já foi desenhado. */
export const GUIAS: readonly Ponto[] = [[C, C], ...RAIOS.flatMap(raio => Array.from({ length: 8 }, (_, i) => naVolta(raio, i * 45 - 90)))];
export function encaixar(ponto: Ponto, tracos: readonly (readonly number[])[], alcance = 45): Ponto {
  const alvos = [...GUIAS, ...tracos.flatMap(traco => { const pontos = emPontos(traco); return pontos.length ? [pontos[0], pontos.at(-1)!] : []; })];
  let melhor = ponto, menor = alcance;
  for (const alvo of alvos) { const d = longe(alvo, ponto); if (d < menor) { menor = d; melhor = alvo; } }
  return melhor;
}

/** Tira os pontos que não mudam a forma (Ramer, Douglas e Peucker): o tremor da mão some. */
function essenciais(pontos: readonly Ponto[], folga: number): Ponto[] {
  if (pontos.length < 3) return [...pontos];
  const a = pontos[0], b = pontos.at(-1)!, base = longe(a, b);
  let onde = 0, maior = 0;
  for (let i = 1; i < pontos.length - 1; i++) {
    const p = pontos[i], d = base < 1 ? longe(p, a) : Math.abs((b[0] - a[0]) * (a[1] - p[1]) - (a[0] - p[0]) * (b[1] - a[1])) / base;
    if (d > maior) { maior = d; onde = i; }
  }
  return maior <= folga ? [a, b] : [...essenciais(pontos.slice(0, onde + 1), folga).slice(0, -1), ...essenciais(pontos.slice(onde), folga)];
}

/** Uma curva lisa que passa por todos os pontos (Catmull-Rom). */
function curvaPelos(pontos: readonly Ponto[], fechada: boolean): Ponto[] {
  if (pontos.length < 3) return [...pontos];
  const n = pontos.length, em = (i: number) => fechada ? pontos[(i + n) % n] : pontos[Math.max(0, Math.min(n - 1, i))], saida: Ponto[] = [pontos[0]];
  for (let i = 0; i < (fechada ? n : n - 1); i++) {
    const [a, b, c, d] = [em(i - 1), em(i), em(i + 1), em(i + 2)], partes = Math.max(2, Math.min(12, Math.round(longe(b, c) / 25)));
    for (let k = 1; k <= partes; k++) {
      const t = k / partes, eixo = (e: 0 | 1) => .5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3);
      saida.push([eixo(0), eixo(1)]);
    }
  }
  return saida;
}

/** O traço livre, sem tremor. Quase reto vira reta; quem volta ao começo fecha a forma. */
export function alisar(traco: readonly number[]): number[] {
  const pontos = emPontos(traco);
  if (pontos.length < 3) return emTraco(pontos);
  const caminho = pontos.slice(1).reduce((soma, p, i) => soma + longe(p, pontos[i]), 0), fecha = caminho > 250 && longe(pontos[0], pontos.at(-1)!) < 60;
  if (!fecha) return emTraco(curvaPelos(essenciais(pontos, 14), false));
  // Partida no ponto mais distante do começo, a forma fechada não perde o lado de lá.
  const lado = pontos.reduce((maior, p, i) => longe(p, pontos[0]) > longe(pontos[maior], pontos[0]) ? i : maior, 0);
  const volta = [...essenciais(pontos.slice(0, lado + 1), 14), ...essenciais([...pontos.slice(lado), pontos[0]], 14).slice(1, -1)];
  return emTraco(curvaPelos(volta, true));
}

export const reta = (de: Ponto, ate: Ponto) => emTraco([de, ate]);
export const circulo = (centro: Ponto, raio: number, partes = 72) => emTraco(Array.from({ length: partes + 1 }, (_, i) => naVolta(raio, i * 360 / partes - 90, centro)));
/** O raio encaixa nos dois círculos de guia quando o centro é o do quadro. */
export const raioEncaixado = (centro: Ponto, raio: number) => longe(centro, [C, C]) < 1 ? RAIOS.find(guia => Math.abs(guia - raio) < 30) ?? raio : raio;

/** O arco de círculo que vai de uma ponta à outra passando pela barriga do gesto. */
export function curva(traco: readonly number[], de: Ponto, ate: Ponto): number[] {
  const base = longe(de, ate);
  if (base < 1) return emTraco([de, ate]);
  const lado = ([x, y]: Ponto) => ((ate[0] - de[0]) * (y - de[1]) - (ate[1] - de[1]) * (x - de[0])) / base;
  const barriga = emPontos(traco).reduce((maior, p) => Math.abs(lado(p)) > Math.abs(maior) ? lado(p) : maior, 0);
  if (Math.abs(barriga) < 12) return reta(de, ate);
  const raio = (base * base / 4 + barriga * barriga) / (2 * Math.abs(barriga)), nx = -(ate[1] - de[1]) / base, ny = (ate[0] - de[0]) / base, sinal = Math.sign(barriga);
  const centro: Ponto = [(de[0] + ate[0]) / 2 + nx * (barriga - sinal * raio), (de[1] + ate[1]) / 2 + ny * (barriga - sinal * raio)];
  const angulo = (p: Ponto) => Math.atan2(p[1] - centro[1], p[0] - centro[0]), inicio = angulo(de), volta = 2 * Math.PI;
  let giro = (angulo(ate) - inicio) % volta;
  if (sinal > 0 && giro > 0) giro -= volta;
  if (sinal < 0 && giro < 0) giro += volta;
  const partes = Math.max(6, Math.round(raio * Math.abs(giro) / 28));
  return emTraco(Array.from({ length: partes + 1 }, (_, i) => i === 0 ? de : i === partes ? ate : [centro[0] + raio * Math.cos(inicio + giro * i / partes), centro[1] + raio * Math.sin(inicio + giro * i / partes)] as const));
}

/** O mesmo traço em volta do centro. O que cairia em cima dele mesmo (um círculo no centro) não se repete. */
export function repetir(traco: readonly number[], repeticao: Repeticao): number[][] {
  const pontos = emPontos(traco), copias = repeticao === 'nao' ? [pontos] : repeticao === 'espelho' ? [pontos, pontos.map(([x, y]) => [2 * C - x, y] as const)]
    : Array.from({ length: Number(repeticao) }, (_, i) => { const a = i * 2 * Math.PI / Number(repeticao), [cos, sen] = [Math.cos(a), Math.sin(a)]; return pontos.map(([x, y]) => [C + (x - C) * cos - (y - C) * sen, C + (x - C) * sen + (y - C) * cos] as const); });
  const igual = (a: readonly Ponto[], b: readonly Ponto[]) => a.every(p => b.some(q => longe(p, q) < 6)) && b.every(p => a.some(q => longe(p, q) < 6));
  return copias.filter((copia, i) => !copias.slice(0, i).some(outra => igual(copia, outra))).map(emTraco);
}
