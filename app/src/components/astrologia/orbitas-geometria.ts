/**
 * Onde cada coisa cai no mapa das órbitas, sem React. Como na roda do Astrolábio, 0° de Áries fica à esquerda e o
 * zodíaco corre no sentido anti-horário.
 */
export type Ponto = [number, number];

export const umaCasa = (n: number): number => Math.round(n * 10) / 10;

export function polar([cx, cy]: Ponto, longitude: number, raio: number): Ponto {
  const a = longitude * Math.PI / 180;
  return [cx - raio * Math.cos(a), cy + raio * Math.sin(a)];
}

export const caminho = (pontos: readonly Ponto[]): string => 'M' + pontos.map(p => `${umaCasa(p[0])} ${umaCasa(p[1])}`).join('L');

/** Distância ao Sol comprimida: de Mercúrio a Plutão cabem no mesmo desenho. Devolve a fração do raio, de 0 a 1. */
export const comprimidaDoSol = (ua: number): number => Math.log(Math.max(ua, .22) / .2) / Math.log(250);
/** O mesmo para a distância até a Terra, deixando o centro livre para ela e para a Lua. */
export const comprimidaDaTerra = (ua: number): number => .1 + .84 * Math.log(Math.max(ua, .26) / .2) / Math.log(255);

export interface Marca {
  id: string;
  x: number;
  y: number;
  r: number;
  /** Sem nome, a marca só ocupa o lugar. */
  nome?: string;
}
export interface Rotulo { id: string; nome: string; x: number; y: number; ancora: 'start' | 'end' | 'middle'; caixa: [number, number, number, number] }

const LARGURA_DA_LETRA = 7.4;

/**
 * O nome de cada astro no primeiro lado livre, em ordem de prioridade; quem não couber fica sem nome no desenho (a lista
 * diz todos). `lados` guarda o lado usado, para o nome não pular de um lado para outro com o tempo correndo.
 */
export function posicionarNomes(marcas: readonly Marca[], largura: number, altura: number, lados: Map<string, number>): Rotulo[] {
  const ocupado: [number, number, number, number][] = marcas.map(m => [m.x - m.r - 1, m.y - m.r - 1, m.x + m.r + 1, m.y + m.r + 1]);
  const rotulos: Rotulo[] = [];
  marcas.forEach((m, i) => {
    if (!m.nome) return;
    const w = m.nome.length * LARGURA_DA_LETRA;
    const d = m.r + 3;
    const opcoes: [number, number, Rotulo['ancora']][] = [
      [m.r + 6, 5, 'start'], [-m.r - 6, 5, 'end'], [0, m.r + 16, 'middle'], [0, -m.r - 7, 'middle'],
      [d, d + 9, 'start'], [-d, d + 9, 'end'], [d, -d, 'start'], [-d, -d, 'end'],
    ];
    for (const k of new Set([lados.get(m.id) ?? 0, ...opcoes.keys()])) {
      const [dx, dy, ancora] = opcoes[k];
      const x = m.x + dx;
      const y = m.y + dy;
      const x0 = ancora === 'start' ? x : ancora === 'end' ? x - w : x - w / 2;
      const caixa: Rotulo['caixa'] = [x0, y - 12, x0 + w, y + 4];
      if (caixa[0] < 4 || caixa[2] > largura - 4 || caixa[1] < 2 || caixa[3] > altura - 2) continue;
      if (ocupado.some((c, j) => j !== i && caixa[0] < c[2] && caixa[2] > c[0] && caixa[1] < c[3] && caixa[3] > c[1])) continue;
      ocupado.push(caixa);
      lados.set(m.id, k);
      rotulos.push({ id: m.id, nome: m.nome, x, y, ancora, caixa });
      return;
    }
  });
  return rotulos;
}
