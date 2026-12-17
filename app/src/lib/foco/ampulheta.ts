/**
 * A conta da ampulheta, sem desenho: a forma do vidro e até onde a areia chega em cada bojo. O tempo que passou vira
 * volume, e não altura, então a areia de cima desce devagar no bojo largo e depressa no gargalo, como numa de verdade.
 * `h` é a distância até o gargalo: 0 no gargalo, `BOJO` na tampa. Os dois bojos são iguais.
 */
export const BOJO = 1.5;
export const GARGALO = .045;
const LARGURA = .92, FOLGA = .035, CHEIO_ATE = 1.2, PASSOS = 240;
/** Inclinação do monte que se forma embaixo e do funil que se abre em cima. */
const MONTE = .4, FUNIL = .34;

export const raioDoVidro = (h: number): number => GARGALO + (LARGURA - GARGALO) * Math.pow(Math.sin(Math.PI * .66 * Math.min(1, Math.max(0, h / BOJO))), 1.25);
export const raioDaAreia = (h: number): number => Math.max(.012, raioDoVidro(h) - FOLGA);

/** Volume do gargalo até `h`, guardado numa tabela. */
const VOLUMES: readonly number[] = (() => {
  const tabela = [0], passo = BOJO / PASSOS;
  for (let i = 1; i <= PASSOS; i++) tabela.push(tabela[i - 1] + Math.PI * raioDaAreia((i - .5) * passo) ** 2 * passo);
  return tabela;
})();
export const volumeAte = (h: number): number => { const x = Math.min(1, Math.max(0, h / BOJO)) * PASSOS, i = Math.min(PASSOS - 1, Math.floor(x)); return VOLUMES[i] + (VOLUMES[i + 1] - VOLUMES[i]) * (x - i); };
export const AREIA = volumeAte(CHEIO_ATE);

/** O `h` em que `crescente` chega a `alvo`. */
function achar(crescente: (h: number) => number, alvo: number): number {
  let de = 0, ate = BOJO;
  for (let i = 0; i < 26; i++) { const meio = (de + ate) / 2; if (crescente(meio) < alvo) de = meio; else ate = meio; }
  return (de + ate) / 2;
}

/** Um trecho de areia num bojo: de `de` a `ate`, com a superfície de cada ponta subindo ou afundando no centro. `raio` só existe no começo do monte, antes de ele tocar o vidro. */
export interface Trecho { de: number; ate: number; centro: number; raio?: number }
const limitar = (fracao: number) => Math.min(1, Math.max(0, Number.isFinite(fracao) ? fracao : 0));

/** O bojo de cima: cheio em 0, vazio em 1. `centro` é o fundo do funil. Líquido não faz funil. */
export function areiaDeCima(fracao: number, liquido = false): Trecho | null {
  const resta = AREIA * (1 - limitar(fracao));
  if (resta < AREIA * .0008) return null;
  const funil = (h: number) => liquido ? 0 : Math.min(h * .8, raioDaAreia(h) * FUNIL);
  const ate = achar(h => volumeAte(h) - Math.PI * raioDaAreia(h) ** 2 * funil(h) / 3, resta);
  return { de: 0, ate, centro: ate - funil(ate) };
}

/** O bojo de baixo: vazio em 0, cheio em 1. `centro` é a ponta do monte, mais perto do gargalo que a borda. */
export function areiaDeBaixo(fracao: number, liquido = false): Trecho | null {
  const caiu = AREIA * limitar(fracao);
  if (caiu < AREIA * .0008) return null;
  const base = raioDaAreia(BOJO);
  if (!liquido) {
    const raio = Math.cbrt(3 * caiu / (Math.PI * MONTE));
    if (raio < base) return { de: BOJO - .004, ate: BOJO, centro: BOJO - raio * MONTE, raio };
  }
  const total = volumeAte(BOJO), monte = (h: number) => liquido ? 0 : raioDaAreia(h) * MONTE;
  const falta = achar(h => -(total - volumeAte(h) + Math.PI * raioDaAreia(h) ** 2 * monte(h) / 3), -caiu);
  return { de: falta, ate: BOJO, centro: Math.max(.06, falta - monte(falta)) };
}

/** Sem tempo planejado, a ampulheta dura isto e vira sozinha. */
export const VOLTA_LIVRE = 600;
export const fracaoDaAmpulheta = (decorrido: number, planejado?: number): number =>
  planejado && planejado > 0 ? limitar(decorrido / planejado) : limitar((Math.max(0, decorrido) % VOLTA_LIVRE) / VOLTA_LIVRE);

/** Quanto falta para o plano, em segundos; 0 depois dele. */
export const falta = (decorrido: number, planejado?: number): number => planejado ? Math.max(0, Math.round(planejado - decorrido)) : 0;

/** A hora em que o plano se completa, se nada parar. */
export function horaDoFim(decorrido: number, planejado: number, agora: Date): string {
  const fim = new Date(agora.getTime() + falta(decorrido, planejado) * 1000);
  return fim.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}

/** O contorno de um trecho de areia em coordenadas do desenho (y para baixo), para o SVG. `lado` é -1 em cima e 1 embaixo. */
export function contornoDaAreia(trecho: Trecho, lado: 1 | -1): string {
  const pontos: [number, number][] = [];
  if (trecho.raio) pontos.push([trecho.raio, BOJO], [0, trecho.centro]);
  else {
    for (let i = 0; i <= 14; i++) { const h = trecho.de + (trecho.ate - trecho.de) * i / 14; pontos.push([raioDaAreia(h), h]); }
    if (lado === 1) pontos.unshift([0, trecho.centro]); else pontos.push([0, trecho.centro]);
  }
  const volta = [...pontos].reverse().map(([r, h]) => [-r, h] as [number, number]);
  return `M${[...pontos, ...volta].map(([r, h]) => `${r.toFixed(3)} ${(h * lado).toFixed(3)}`).join('L')}Z`;
}
/** O contorno do vidro inteiro. */
export const CONTORNO_DO_VIDRO: string = (() => {
  const direita: [number, number][] = [];
  for (let i = -24; i <= 24; i++) { const h = BOJO * i / 24; direita.push([raioDoVidro(Math.abs(h)), h]); }
  return `M${[...direita, ...[...direita].reverse().map(([r, h]) => [-r, h])].map(([r, h]) => `${r.toFixed(3)} ${h.toFixed(3)}`).join('L')}Z`;
})();
