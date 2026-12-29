 

import { liso, prende } from './base';
/* O que faz a pessoa parecer viva: respirar, piscar, olhar e virar a cabeça. Tudo é conta de tempo; nada é gravado.
   Ângulos em radianos. `giro` positivo leva o rosto para a direita da tela; inclinar e olhar para baixo são positivos. */

const mola = (x: any, v: any, alvo: any, w: any, dt: any) => {
  const e = Math.exp(-w * dt), d = x - alvo, j = v + w * d;
  return [alvo + (d + j * dt) * e, (v - w * j * dt) * e];
};

const volta = (a: any) => {
  a = (a + Math.PI) % (2 * Math.PI);
  return (a < 0 ? a + 2 * Math.PI : a) - Math.PI;
};

export class Vida {
  [chave: string]: any;

  constructor(X: any, sorte = Math.random) {
    this.X = X;
    this.s = sorte;
    this.t = 0;
    this.fase = .1;
    this.periodo = 4.6;
    this.baixa = X.op.pisca || 0;
    this.queixo = X.op.queixo || 0;
    this.olho = [0, -this.queixo];
    this.cab = [0, this.queixo, 0];
    this.vel = [0, 0, 0];
    this.dedo = null;
    this.ate = -1;
    this.desvio = [0, 0];
    this.troca = 1.4;
    this.pisco = -1;
    this.proximo = 1.1 + this.s();
    this.duplo = false;
  }
  /** onde está o dedo, em decímetros a partir dos olhos, no plano da tela */

  olhaDedo(x: any, y: any, forca = 1) {
    this.dedo = [Math.atan(x / 3.4) * forca, -Math.atan(y / 3.4) * forca];
    this.ate = this.t + 1.7;
  }

  pisca() { if (this.pisco < 0) this.pisco = this.t; }
  /** abre e fecha: fecha em 90 ms, segura 40 e abre em 260 */

  palpebra() {
    if (this.pisco < 0) return 0;
    const q = (this.t - this.pisco) * 1000;
    if (q < 90) return liso(0, 90, q);
    if (q < 130) return 1;
    if (q < 390) return 1 - Math.pow(1 - Math.pow(1 - (q - 130) / 260, 2), 1.25) * 1;
    this.pisco = -1;
    if (this.duplo) {
      this.duplo = false;
      this.proximo = this.t + .09;
    }
    return 0;
  }

  passo(dt: any) {
    const e = this.X.estado, u = this.X.u, s = this.s;
    this.t += dt;
    const t = this.t;
    // peito: enche em 38% do ciclo, solta em 44% e descansa

    this.fase += dt / this.periodo;
    if (this.fase >= 1) {
      this.fase -= 1;
      this.periodo = 4.3 + .8 * s();
    }
    const f = this.fase, ar = f < .42 ? liso(0, .38, f) : 1 - liso(.44, .90, f);
    // para onde olha: o dedo, quem está do outro lado da tela ou, de vez em quando, um ponto ao lado

    if (t > this.troca) {
      const longe = s() < .30 && (Math.abs(this.desvio[0]) < .1);
      this.desvio = longe ? [(s() < .5 ? -1 : 1) * (.14 + .12 * s()), (s() - .42) * .12] : [(s() - .5) * .05, (s() - .5) * .03];
      this.troca = t + (longe ? .7 + .8 * s() : 1.6 + 2.8 * s());
      if (longe && s() < .45) this.pisca();
    }

    const cam = volta(-e.giro),
      atento = liso(1.55, .95, Math.abs(cam)),
      comDedo = this.dedo && t < this.ate,
      o = comDedo ? this.dedo : this.desvio,
      ax = (cam + o[0]) * atento,
      ay = (-e.alto + o[1]) * atento;

    const bal = [.010 * Math.sin(t * .53) + .006 * Math.sin(t * 1.13 + 1.7), .006 * Math.sin(t * .61 + .4) - .014 * ar, .008 * Math.sin(t * .41 + .6)],
      alvo = [prende(ax * .42, -.21, .21) + bal[0], this.queixo + prende(ay * .36, -.06, .075) + bal[1], prende(-ax * .07, -.03, .03) + bal[2]];

    for (let k = 0; k < 3; k++) [this.cab[k], this.vel[k]] = mola(this.cab[k], this.vel[k], alvo[k], comDedo ? 6.5 : 4.2, dt);

    const k = 1 - Math.exp(-dt / .042), mx = prende(ax - this.cab[0], -.46, .46), my = prende(ay - this.cab[1], -.28, .26);
    this.olho[0] += (mx - this.olho[0]) * k;
    this.olho[1] += (my - this.olho[1]) * k;

    if (t > this.proximo && this.pisco < 0) {
      this.pisca();
      this.duplo = s() < .14;
      this.proximo = t + 3 + 4 * s();
    }

    const cai = this.baixa + Math.max(0, this.olho[1]) * .9 + Math.min(0, this.olho[1]) * .45, p = this.palpebra();
    u.uPisca.value = prende(cai + (1 - cai) * p, -.3, 1);
    u.uVida.value.set(ar, this.cab[0], this.cab[1], this.cab[2]);
    e.olhar[0] = this.olho[0];
    e.olhar[1] = this.olho[1];
  }

}
/** Nitidez que se ajusta ao aparelho: desce assim que ele perde quadros, sobe quando sobra folga. Parado e girando têm limites próprios.
    Conta quadros perdidos, não a média: um tropeço solto não muda nada, vários seguidos mudam logo. */

export class Fluidez {
  [chave: string]: any;

  constructor(maximo: any) {
    this.max = maximo;
    this.topo = { parado: maximo, girando: Math.min(maximo, 2) }; /* girando, mais nitidez que isso não se vê e só gasta */
    this.min = Math.min(1.25, maximo);
    this.modo = 'parado';
    this.v = { parado: Math.min(maximo, 2.25), girando: Math.min(maximo, 2) };
    this.teto = { ...this.topo };
    this.base = 16.7;
    this.t = 0;
    this.zera();
    this.subiu = -9e3;
    this.lento = 0;
    this.aquece = 0;
  }
  /** pessoa nova: os quadros perdidos enquanto ela é montada não contam contra o aparelho */

  recomeca() {
    this.v = { parado: Math.min(this.max, 2.25), girando: Math.min(this.max, 2) };
    this.teto = { ...this.topo };
    this.zera();
    this.aquece = 700;
  }

  zera() {
    this.perdas = 0;
    this.bom = 0;
    this.mudou = this.t;
  }

  get dpr() { return this.v[this.modo]; }
  /** devolve true quando a nitidez mudou */

  quadro(ms: any, modo: any) {
    this.t += ms;
    if (modo !== this.modo) {
      const a = this.dpr;
      this.modo = modo;
      this.zera();
      return this.dpr !== a;
    }
    if (this.aquece > 0) {
      this.aquece -= Math.min(ms, 60);
      this.zera();
      return false;
    }
    if (ms > 140) return false;
    const m = modo, perdeu = ms > this.base * 1.45, desde = this.t - this.mudou;
    this.perdas = this.perdas * .972 + (perdeu ? Math.min(2, ms / this.base - 1) : 0);
    /* pouca energia: o aparelho entrega 30 quadros por segundo de propósito; não é falta de força */

    if (this.base < 20 && this.v[m] <= this.min && ms > 30 && ms < 37) {
      this.lento += ms;
      if (this.lento > 1500) {
        this.base = 33.4;
        this.v = { parado: Math.min(this.max, 2.25), girando: Math.min(this.max, 2) };
        this.teto = { ...this.topo };
        this.zera();
        return true;
      }
    } else if (ms < 30) {
      this.lento = 0;
      if (this.base > 20 && ms < 20 && (this.rapido = (this.rapido || 0) + 1) > 40) {
        this.base = 16.7;
        this.rapido = 0;
        this.zera();
      }
    }

    if (this.perdas > 3.2 && desde > 300 && this.v[m] > this.min) {
      if (this.t - this.subiu < 3500) this.teto[m] = Math.max(this.min, this.v[m] / 1.12);
      this.v[m] = Math.max(this.min, this.v[m] * (this.perdas > 9 ? .78 : .88));
      this.zera();
      return true;
    }

    if (perdeu) this.bom = 0; else this.bom += ms;
    if (this.bom > 9000 && this.teto[m] < this.topo[m]) {
      this.teto[m] = Math.min(this.topo[m], this.teto[m] * 1.12);
      this.bom = 1701;
    }
    if (this.bom > 1700 && this.v[m] < this.teto[m] - .01) {
      this.v[m] = Math.min(this.teto[m], this.v[m] * 1.12);
      this.subiu = this.t;
      this.zera();
      return true;
    }
    return false;
  }

}
