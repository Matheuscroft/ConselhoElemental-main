/**
 * O labirinto da catedral de Chartres (ADR-031, seção 58), calculado: onze voltas, quatro quartos e um caminho só, da porta ao centro.
 * Volta 1 é a de fora. Em cada braço da cruz, pares de voltas vizinhas se fecham dos dois lados; as outras passam. Puro.
 */
const VOLTAS = 11, LARGURA = 17.5, MIOLO = 42, MEIO = 240;
export const LADO = MEIO * 2, TRILHA = LARGURA;

/** Os pares que se fecham em cada braço: a volta `i` com a `i + 1`. */
const BRACOS: readonly (readonly [angulo: number, pares: readonly number[]])[] = [[90, [2, 5, 8]], [180, [1, 4, 7, 10]], [270, [3, 6, 9]]];
/** Embaixo, dos dois lados da porta. O último par vai por um corredor reto. */
const ESQUERDA: Readonly<Record<number, number>> = { 1: 2, 2: 1, 3: 4, 4: 3, 7: 8, 8: 7, 9: 10, 10: 9, 6: 11, 11: 6 }, DIREITA: Readonly<Record<number, number>> = { 2: 3, 3: 2, 4: 5, 5: 4, 8: 9, 9: 8, 10: 11, 11: 10, 1: 6, 6: 1 };
const ENTRADA = 5, SAIDA = 7, CORREDORES = [[6, 11], [1, 6]] as const;

const raio = (volta: number) => MIOLO + (VOLTAS - volta + .5) * LARGURA, n = (valor: number) => Math.round(valor * 100) / 100;
/** 0 é embaixo, e o ângulo cresce pela esquerda, como os ponteiros do relógio. */
const ponto = (volta: number, angulo: number): [number, number] => { const a = angulo * Math.PI / 180, r = raio(volta); return [n(MEIO - r * Math.sin(a)), n(MEIO + r * Math.cos(a))]; };
const graus = (distancia: number, r: number) => distancia / r * 180 / Math.PI;

export interface Labirinto { /** O caminho, para um `<path>`. */ d: string; /** Os quartos de volta, na ordem: volta e quarto (0 a 3). */ quartos: readonly (readonly [volta: number, quarto: number])[]; /** Quanto do caminho já ficou para trás, em mil, na primeira chegada perto do centro e na beirada, já do lado direito. */ perto: number; longe: number }

export function tracarLabirinto(): Labirinto {
  const partes: string[] = [], quartos: [number, number][] = [], a = LARGURA / 2, canto = LARGURA * .45;
  let andado = 0, volta = ENTRADA, sentido: 1 | -1 = 1, quarto = 0, perto = 0, longe = 0;
  /** Onde o corredor reto cruza a volta: `lado` é -1 à esquerda da porta e 1 à direita. */
  const encontro = (v: number, lado: number): [number, number] => [n(MEIO + lado * a), n(MEIO + Math.sqrt(raio(v) ** 2 - a ** 2))];
  const dobra = (v: number) => graus(a + canto, raio(v)), beira = (v: number, w: number) => graus(LARGURA * 1.5 + 1, (raio(v) + raio(w)) / 2), folga = (v: number, w: number) => graus(a + 1, (raio(v) + raio(w)) / 2);
  const arco = (v: number, de: number, ate: number) => { const r = n(raio(v)); partes.push(`A${r} ${r} 0 ${Math.abs(ate - de) > 180 ? 1 : 0} ${ate > de ? 1 : 0} ${ponto(v, ate).join(' ')}`); andado += Math.abs(ate - de) * Math.PI / 180 * raio(v); };
  const meiaVolta = (v: number, w: number, angulo: number, indo: 1 | -1) => { partes.push(`A${a} ${a} 0 0 ${(w > v) === (indo > 0) ? 1 : 0} ${ponto(w, angulo).join(' ')}`); andado += Math.PI * a; };
  const corredor = (v: number, w: number, lado: number) => {
    const [x, y1] = encontro(v, lado), [, y2] = encontro(w, lado), s = Math.sign(y2 - y1); partes.push(`Q${x} ${y1} ${x} ${n(y1 + s * canto)}V${n(y2 - s * canto)}Q${x} ${y2} ${ponto(w, lado < 0 ? dobra(w) : 360 - dobra(w)).join(' ')}`); andado += Math.abs(y2 - y1); };

  const [x0, y0] = encontro(ENTRADA, -1); partes.push(`M${x0} ${LADO}V${n(y0 + canto)}Q${x0} ${y0} ${ponto(ENTRADA, dobra(ENTRADA)).join(' ')}`); andado = LADO - y0;
  let angulo = dobra(ENTRADA);
  for (;;) {
    quartos.push([volta, quarto]); if (volta === 1 && quarto === 2) longe = andado + raio(volta) * Math.PI * .6;
    const braco = BRACOS[sentido > 0 ? quarto : quarto - 1];
    if (braco) {
      const par = braco[1].find(i => i === volta || i + 1 === volta);
      if (par === undefined) { quarto += sentido; continue; }
      const outra = par === volta ? volta + 1 : par, alvo = braco[0] - sentido * folga(volta, outra);
      arco(volta, angulo, alvo); meiaVolta(volta, outra, alvo, sentido); volta = outra; angulo = alvo; sentido = -sentido as 1 | -1; continue;
    }
    // Chegou embaixo.
    const lado = quarto === 0 ? -1 : 1, borda = (valor: number) => lado < 0 ? valor : 360 - valor;
    if (lado > 0 && volta === SAIDA) {
      arco(volta, angulo, borda(dobra(volta))); const [x, y] = encontro(volta, 1); partes.push(`Q${x} ${y} ${x} ${n(y - canto)}V${MEIO + 26}Q${x} ${MEIO} ${MEIO} ${MEIO}`); andado += y - MEIO; break;
    }
    const outra = (lado < 0 ? ESQUERDA : DIREITA)[volta];
    if (CORREDORES.some(par => par.includes(volta as never) && par.includes(outra as never))) { arco(volta, angulo, borda(dobra(volta))); corredor(volta, outra, lado); angulo = borda(dobra(outra)); }
    else { const fim = borda(beira(volta, outra)); arco(volta, angulo, fim); meiaVolta(volta, outra, fim, sentido); angulo = fim; }
    volta = outra; sentido = -sentido as 1 | -1;
    if (volta === VOLTAS && !perto) perto = andado + raio(volta);
  }
  const emMil = (valor: number) => Math.round(valor / andado * 1000);
  return { d: partes.join(''), quartos, perto: emMil(perto), longe: emMil(longe) };
}
