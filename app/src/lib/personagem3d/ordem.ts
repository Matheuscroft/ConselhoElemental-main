 

import * as T from 'three';
/* As fitas do cabelo são pintadas da mais próxima para a mais distante de quem olha (a câmera ou a luz): o que fica atrás nem chega a ser calculado.
   Em cada ponto do penteado há dezenas de camadas, então a ordem vale mais do que qualquer corte. O resultado não muda, porque quem decide a frente é a profundidade.
   O giro é dividido em doze trechos, cada um com a sua ordem pronta; ao passar de um para outro, só o índice é reescrito. */

const TRECHOS = 12,
  VOLTA = Math.PI * 2,
  PASSO = VOLTA / TRECHOS,
  dif = (a: any, b: any) => {
    let d = (a - b) % VOLTA;
    if (d > Math.PI) d -= VOLTA;
    if (d < -Math.PI) d += VOLTA;
    return d;
  };

export class Ordem {
  [chave: string]: any;
  /** base: geometria com dois vértices por linha; fim: fim de cada fita, em linhas; P: pontos do meio; olhar(a): direção de quem olha, vista do corpo virado de `a`; pula: usa uma linha a cada tantas */

  constructor(base: any, fim: any, P: any, olhar: any, pula = 1) {
    const n = fim.length,
      ini = this.ini = new Uint32Array(n),
      lin = this.lin = new Uint16Array(n),
      meio = new Float32Array(n * 3);
    let a = 0, q = 0;
    fim.forEach((b: any, i: any) => {
      ini[i] = a;
      lin[i] = b - a;
      for (let j = a; j < b; j++) for (let e = 0; e < 3; e++) meio[i * 3 + e] += P[j * 3 + e] / (b - a);
      q += Math.ceil((b - a - 1) / pula) * 6;
      a = b;
    });

    this.ordens = Array.from({ length: TRECHOS }, (_, s) => {
      const d = olhar(s * PASSO),
        perto = Float32Array.from({ length: n }, (_, i) => meio[i * 3] * d[0] + meio[i * 3 + 1] * d[1] + meio[i * 3 + 2] * d[2]);
      return Uint16Array.from({ length: n }, (_, i) => i).sort((i, j) => perto[j] - perto[i]);
    });

    const g = this.g = new T.BufferGeometry();
    for (const k in base.attributes) g.setAttribute(k, base.attributes[k]);
    g.setIndex(new T.BufferAttribute(new Uint32Array(q), 1).setUsage(T.DynamicDrawUsage));
    this.pula = pula;
    this.s = -1;
    this.olha(0);
  }

  olha(a: any) {
    if (this.s >= 0 && Math.abs(dif(a, this.s * PASSO)) < PASSO * .5 + .06) return;
    this.s = ((Math.round(a / PASSO) % TRECHOS) + TRECHOS) % TRECHOS;
    const x = this.g.index.array, p = this.pula;
    let k = 0;

    for (const i of this.ordens[this.s]) {
      const a0 = this.ini[i], m = this.lin[i];
      for (let e = 0; e < m - 1; e += p) {
        const v = (a0 + e) * 2, w = (a0 + Math.min(m - 1, e + p)) * 2;
        x[k] = v;
        x[k + 1] = v + 1;
        x[k + 2] = w;
        x[k + 3] = v + 1;
        x[k + 4] = w + 1;
        x[k + 5] = w;
        k += 6;
      }
    }
    this.g.index.needsUpdate = true;
  }

}
