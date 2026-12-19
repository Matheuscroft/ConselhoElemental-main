/**
 * Enfermaria (ADR-020): o boneco, de frente e de costas, uma forma por parte. Puro: só caminhos SVG.
 *
 * Figura neutra, sem traços de sexo nem de idade, num quadro de 240 x 500. Os membros são desenhados do lado
 * esquerdo da tela e espelhados; `ladoNaTela` diz de que lado da tela fica cada lado da pessoa.
 */
import { ladoNaTela, type Lado, type Local, type ParteId, type Vista } from './corpo';

export const LARGURA = 240, ALTURA = 500;

const f = (n: number) => String(Math.round(n * 10) / 10);
/** Também usada pelo mapa do corpo trabalhado do Treinos (ADR-021). */
export const elipse = (cx: number, cy: number, rx: number, ry: number) =>
  `M${f(cx - rx)} ${f(cy)}a${f(rx)} ${f(ry)} 0 1 0 ${f(2 * rx)} 0a${f(rx)} ${f(ry)} 0 1 0 ${f(-2 * rx)} 0Z`;

/** Um segmento afilado com as pontas redondas, do ponto 1 (raio r1) ao ponto 2 (raio r2). */
export function capsula(x1: number, y1: number, r1: number, x2: number, y2: number, r2: number): string {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len;
  const p = (x: number, y: number) => `${f(x)} ${f(y)}`;
  return `M${p(x1 + nx * r1, y1 + ny * r1)}L${p(x2 + nx * r2, y2 + ny * r2)}A${f(r2)} ${f(r2)} 0 0 0 ${p(x2 - nx * r2, y2 - ny * r2)}`
    + `L${p(x1 - nx * r1, y1 - ny * r1)}A${f(r1)} ${f(r1)} 0 0 0 ${p(x1 + nx * r1, y1 + ny * r1)}Z`;
}

/** Espelha um caminho absoluto (M, L, Q, A, Z) no eixo do meio do quadro. */
export function espelhar(d: string): string {
  const partes = d.match(/[MLQAZa]|-?\d+(\.\d+)?/g) ?? [];
  const saida: string[] = [];
  let comando = '', i = 0;
  // Quantos números cada comando leva, e quais deles são x.
  const forma: Record<string, { n: number; x: number[]; varre?: number }> = {
    M: { n: 2, x: [0] }, L: { n: 2, x: [0] }, Q: { n: 4, x: [0, 2] }, A: { n: 7, x: [5], varre: 4 }, a: { n: 7, x: [], varre: 4 },
  };
  while (i < partes.length) {
    const token = partes[i];
    if (/[A-Za-z]/.test(token)) { comando = token; saida.push(token); i++; if (token === 'Z') comando = ''; continue; }
    const regra = forma[comando];
    const numeros = partes.slice(i, i + regra.n).map(Number);
    const novos = numeros.map((valor, indice) => {
      if (regra.x.includes(indice)) return LARGURA - valor;
      if (comando === 'a' && indice === 5) return -valor;
      if (indice === regra.varre) return valor === 1 ? 0 : 1;
      return valor;
    });
    saida.push(novos.map(f).join(' '));
    i += regra.n;
  }
  return saida.join('');
}

// ---------- Membros, desenhados no lado esquerdo da tela ----------

const MEMBROS: ReadonlyArray<{ parte: ParteId; d: string; vistas?: Vista[] }> = [
  { parte: 'coxa', d: capsula(107, 276, 15.5, 105, 346, 11) },
  { parte: 'perna', d: capsula(105, 376, 9.5, 107, 436, 6) },
  { parte: 'joelho', d: elipse(105, 361, 11, 11.5) },
  { parte: 'tornozelo-pe', d: 'M100 446Q100 440 106 440Q114 440 115 448L118 466Q118 474 109 474Q99 474 99 466Z' },
  { parte: 'quadril', d: 'M91 222L104 222L104 254Q100 262 95 266Q86 246 91 222Z', vistas: ['frente'] },
  { parte: 'braco', d: capsula(82, 120, 10.5, 72, 182, 8.5) },
  { parte: 'antebraco', d: capsula(70, 204, 8, 63, 252, 6) },
  { parte: 'cotovelo', d: elipse(71, 193, 8.5, 9) },
  { parte: 'punho-mao', d: elipse(61, 272, 7.5, 14) },
  { parte: 'ombro', d: elipse(84, 106, 15, 14) },
];

// ---------- Tronco e cabeça ----------

const PESCOCO = 'M108 68L132 68L134 90Q120 96 106 90Z';
const CABECA = elipse(120, 46, 22, 27);
/** O rosto, por cima da cabeça. Os ouvidos aparecem também de costas. */
const OUVIDO = elipse(97.5, 48, 3.5, 7);
const OUVIDOS: ReadonlyArray<{ parte: ParteId; d: string }> = [{ parte: 'ouvidos', d: OUVIDO }, { parte: 'ouvidos', d: espelhar(OUVIDO) }];
const ROSTO: ReadonlyArray<{ parte: ParteId; d: string }> = [
  { parte: 'olhos', d: elipse(111, 42, 5, 3.5) }, { parte: 'olhos', d: elipse(129, 42, 5, 3.5) },
  { parte: 'nariz-garganta', d: elipse(120, 51.5, 3.2, 5) },
  { parte: 'boca-dentes', d: elipse(120, 62, 7.5, 3.2) },
  ...OUVIDOS,
];
export const PARTES_DO_ROSTO: readonly ParteId[] = ['olhos', 'ouvidos', 'nariz-garganta', 'boca-dentes'];

const FRENTE: ReadonlyArray<{ parte: ParteId; d: string }> = [
  { parte: 'peito', d: 'M106 90Q120 96 134 90L146 96Q154 100 154 112L150 160L90 160L86 112Q86 100 94 96Z' },
  { parte: 'barriga', d: 'M90 160L150 160Q146 190 149 222L91 222Q94 190 90 160Z' },
  { parte: 'pelve', d: 'M104 222L136 222L136 254Q130 266 120 272Q110 266 104 254Z' },
  { parte: 'pescoco', d: PESCOCO },
  { parte: 'cabeca', d: CABECA },
  ...ROSTO,
];

const COSTAS_ESQ = 'M106 90Q112 93 115 94L115 192L92 192Q91 176 90 160L86 112Q86 100 94 96Z';
const GLUTEO_ESQ = 'M91 226L119 226L119 270Q104 278 94 268Q86 250 91 226Z';
const COSTAS: ReadonlyArray<{ parte: ParteId; d: string }> = [
  { parte: 'costas', d: COSTAS_ESQ },
  { parte: 'costas', d: espelhar(COSTAS_ESQ) },
  { parte: 'coluna-toracica', d: 'M116 95Q120 96 124 95L124 192L116 192Z' },
  { parte: 'coluna-lombar', d: 'M91 192L149 192Q147 208 149 226L91 226Q93 208 91 192Z' },
  { parte: 'gluteos', d: GLUTEO_ESQ },
  { parte: 'gluteos', d: espelhar(GLUTEO_ESQ) },
  { parte: 'coluna-cervical', d: PESCOCO },
  { parte: 'cabeca', d: CABECA },
  ...OUVIDOS,
];

export interface Regiao { local: Local; d: string; chave: string }

/** As formas de uma vista, na ordem de desenho: o que vem depois fica por cima. */
export function regioes(vista: Vista): Regiao[] {
  const membros = MEMBROS.filter(m => !m.vistas || m.vistas.includes(vista)).flatMap(m => (['direito', 'esquerdo'] as Lado[]).map(lado => ({
    local: { parte: m.parte, lado },
    d: ladoNaTela(vista, lado) === 'esquerda' ? m.d : espelhar(m.d),
    chave: `${m.parte}:${lado}`,
  })));
  const pernas = membros.filter(r => ['coxa', 'perna', 'joelho', 'tornozelo-pe', 'quadril'].includes(r.local.parte));
  const bracos = membros.filter(r => !pernas.includes(r));
  const tronco = (vista === 'frente' ? FRENTE : COSTAS).map((t, i) => ({ local: { parte: t.parte }, d: t.d, chave: `${t.parte}:${i}` }));
  // As coxas por baixo da pelve; os ombros por cima do peito.
  const ombros = bracos.filter(r => r.local.parte === 'ombro');
  const daCabeca = (r: Regiao) => r.local.parte === 'cabeca' || PARTES_DO_ROSTO.includes(r.local.parte);
  // O rosto por cima da cabeça, que vem por último.
  return [...pernas, ...bracos.filter(r => r.local.parte !== 'ombro'), ...tronco.filter(r => !daCabeca(r)), ...ombros, ...tronco.filter(r => r.local.parte === 'cabeca'), ...tronco.filter(r => daCabeca(r) && r.local.parte !== 'cabeca')];
}

/** Os rótulos de orientação: de frente, a direita da pessoa fica à esquerda da tela. */
export const rotulosDosLados = (vista: Vista) => ({
  esquerda: ladoNaTela(vista, 'direito') === 'esquerda' ? 'Direita' : 'Esquerda',
  direita: ladoNaTela(vista, 'direito') === 'direita' ? 'Direita' : 'Esquerda',
});
