/**
 * A foto do personagem, sem fundo, no mesmo enquadre das imagens de 864 × 1152: olhos e pés caem no mesmo lugar, e por isso
 * todas as telas do app usam a foto sem mudar nada. O fundo sai comparando a pessoa diante do preto e diante do branco.
 * `perto` é o retrato do Espelho: cabeça e ombros, com os olhos onde ficam os dos retratos prontos (`lib/espelho/rosto`).
 */
import * as T from 'three';
import type { Detalhes, Escolhas } from '@/lib/personagem/personagem';
import { montar } from './cena';
import { carregaPessoa } from './dados';
import { LUZ, fichaInicial, paraMotor } from './opcoes';
import { NITIDEZ_DO_QUADRO, QUADROS, type Quadro } from './quadros';

export type Plano = 'corpo' | 'perto' | Quadro;
export interface Foto {
  aberto: Blob;
  /** Só a faixa dos olhos, fechados, para a figura piscar de verdade. */
  fechado: Blob;
  /** Onde a faixa entra: x, y, largura e altura, em píxeis de 864 × 1152. */
  faixa: readonly [number, number, number, number];
  olhos: readonly [readonly [number, number], readonly [number, number]];
}

const W = 864, H = 1152, NITIDEZ = 1.5, PES = 1100;
const OLHOS = { masculino: 195, feminino: 212.5 } as const;
/** De perto: a altura dos olhos na foto e a distância entre eles, em píxeis. */
const PERTO = { masculino: { y: 458, entre: 170 }, feminino: { y: 449, entre: 157 }, dist: 13 } as const;
const ABRE = 2 * Math.tan((18 * Math.PI) / 360);

const folha = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d', { willReadFrequently: true })!] as const;
};
const arquivo = (c: HTMLCanvasElement) => new Promise<Blob>((ok, falha) => c.toBlob((b) => (b ? ok(b) : falha(new Error('A foto não saiu.'))), 'image/webp', 0.92));

/**
 * A pessoa viva do Santuário ou do Grimório, parada: é o que aparece enquanto o 3D acorda, e o contorno que os orbes usam.
 * A tela dela já não tem fundo, então a foto é o próprio desenho.
 */
async function fotografaViva(X: any, quadro: Quadro): Promise<Foto> {
  const { r, u, estado: e } = X, q = QUADROS[quadro], w = Math.round(q.w * NITIDEZ_DO_QUADRO), h = Math.round(q.h * NITIDEZ_DO_QUADRO);
  const antes = { ...e, olhar: [...e.olhar] }, vida = u.uVida.value.clone(), pisca = u.uPisca.value, tela = r.getSize(new T.Vector2()), dpr = r.getPixelRatio();
  const alto = q.inteira ? (e.topo - e.chao) * 1.07 : q.h, y = q.inteira ? (e.topo + e.chao) / 2 + alto * 0.012 : q.y, dist = q.inteira ? alto / ABRE : q.dist;
  const [c, g] = folha(w, h);
  try {
    X.medida(w, h, 1);
    Object.assign(e, { alvo: [0, y, q.z], dist, zoom: (ABRE * dist) / alto, giro: 0, lado: 0, alto: q.inteira ? 0.02 : 0.03, portal: 0, vivo: false, ritmo: 1, olhar: [0, 0], novaSombra: true, novaLuz: true });
    u.uVida.value.set(0, 0, 0, 0);
    u.uPisca.value = X.op.pisca ?? 0;
    X.desenha();
    g.drawImage(r.domElement, 0, 0);
    if (r.getContext().isContextLost() || g.getImageData(0, 0, 1, 1).data[3] > 0 || g.getImageData(w >> 1, h >> 1, 1, 1).data[3] < 200) throw new Error('A foto saiu sem desenho.');
  } finally {
    Object.assign(e, antes, { novaSombra: true, novaLuz: true });
    u.uVida.value.copy(vida);
    u.uPisca.value = pisca;
    X.medida(tela.x, tela.y, dpr);
  }
  const aberto = await arquivo(c);
  return { aberto, fechado: aberto, faixa: [0, 0, 0, 0], olhos: [[0, 0], [0, 0]] };
}

/** Fotografa a pessoa que está montada em `X` e devolve o desenho como estava. A captura é toda no mesmo quadro: nada pisca na tela. */
export function fotografa(X: any, forma: Escolhas['forma'], plano: Plano = 'corpo'): Promise<Foto> {
  if (plano === 'acolhe' || plano === 'atenta') return fotografaViva(X, plano);
  const { r, u, estado: e, cam, cena } = X;
  const antes = { ...e, olhar: [...e.olhar] }, vida = u.uVida.value.clone(), vidaS = u.uVidaS.value.clone(), pisca = u.uPisca.value, clima = u.uClima.value, luz = u.uRecC.value.clone();
  const fundo = r.getClearColor(new T.Color()).clone(), alfa = r.getClearAlpha(), faisca = u.uFaisca.value.clone(), tela = r.getSize(new T.Vector2()), dpr = r.getPixelRatio();
  const comFundo = X.fundo.visible;
  try {
    const perto = plano === 'perto';
    X.medida(W, H, perto ? 1 : NITIDEZ);
    if (perto) {
      const a: T.Vector3 = u.uE.value, b: T.Vector3 = u.uD.value, { y, entre } = PERTO[forma], dm = a.distanceTo(b) / entre;
      Object.assign(e, { alvo: [0, (a.y + b.y) / 2 + (y - H / 2) * dm, 0], dist: PERTO.dist, zoom: (ABRE * PERTO.dist) / (dm * H), alto: 0 });
    } else {
      const olho = OLHOS[forma], dm = -e.chao / (PES - olho);
      Object.assign(e, { alvo: [0, (olho - H / 2) * dm, -0.9], dist: (dm * H) / ABRE, zoom: 1, alto: 0.02 });
    }
    Object.assign(e, { giro: 0, portal: 0, vivo: false, ritmo: 1, olhar: [0, 0], novaSombra: true, novaLuz: true });
    u.uVida.value.set(0, 0, 0, 0);
    u.uVidaS.value.set(0, 0, 0, 0);
    u.uPisca.value = X.op.pisca ?? 0;
    u.uClima.value = 0;
    u.uFaisca.value.y = 0;
    u.uRecC.value.setRGB(...(LUZ.recC as [number, number, number]));
    X.desenha();
    X.fundo.visible = false;
    const w = r.domElement.width, h = r.domElement.height;
    const bate = (cor: number) => {
      const [, g] = folha(w, h);
      r.setClearColor(cor, 1);
      r.render(cena, cam);
      g.drawImage(r.domElement, 0, 0);
      return g.getImageData(0, 0, w, h);
    };
    const preto = bate(0x000000), branco = bate(0xffffff), p = preto.data, b = branco.data;
    for (let i = 0; i < p.length; i += 4) {
      const a = 255 - (b[i] - p[i] + b[i + 1] - p[i + 1] + b[i + 2] - p[i + 2]) / 3;
      if (a < 3) { p[i] = p[i + 1] = p[i + 2] = p[i + 3] = 0; continue; }
      const k = 255 / Math.min(255, a);
      p[i] *= k;
      p[i + 1] *= k;
      p[i + 2] *= k;
      p[i + 3] = a;
    }
    const [aberto, ga] = folha(w, h);
    ga.putImageData(preto, 0, 0);
    // onde os olhos caíram na foto
    const v = new T.Vector3(), olhos = [u.uE.value, u.uD.value].map((c: T.Vector3) => {
      v.copy(c).applyMatrix4(X.gira.matrixWorld).project(cam);
      return [((v.x + 1) / 2) * W, ((1 - v.y) / 2) * H] as const;
    }).sort((a, c) => a[0] - c[0]) as unknown as Foto['olhos'];
    const [largo, alto] = perto ? [72, 60] : [24, 16], x0 = Math.floor(olhos[0][0] - largo), y0 = Math.floor(Math.min(olhos[0][1], olhos[1][1]) - alto);
    const faixa = [x0, y0, Math.ceil(olhos[1][0] + largo) - x0, 2 * alto] as const;
    u.uPisca.value = 1;
    r.setClearColor(0x000000, 1);
    r.render(cena, cam);
    const kx = w / W, ky = h / H, [fechado, gf] = folha(Math.round(faixa[2] * kx), Math.round(faixa[3] * ky));
    gf.drawImage(r.domElement, faixa[0] * kx, faixa[1] * ky, faixa[2] * kx, faixa[3] * ky, 0, 0, fechado.width, fechado.height);
    // a placa pode cair no meio da foto: sai tudo preto, até o canto, que é sempre vazio. Essa não se guarda
    if (r.getContext().isContextLost() || p[3] > 0) throw new Error('A foto saiu sem desenho.');
    return Promise.all([arquivo(aberto), arquivo(fechado)]).then(([a, f]) => ({ aberto: a, fechado: f, faixa, olhos }));
  } finally {
    X.fundo.visible = comFundo;
    Object.assign(e, antes, { novaSombra: true, novaLuz: true });
    u.uVida.value.copy(vida);
    u.uVidaS.value.copy(vidaS);
    u.uPisca.value = pisca;
    u.uClima.value = clima;
    u.uFaisca.value.copy(faisca);
    u.uRecC.value.copy(luz);
    r.setClearColor(fundo, alfa);
    X.medida(tela.x, tela.y, dpr);
  }
}

/** Monta a pessoa fora da tela só para a foto: o caminho de quem abre o app em outro aparelho. */
export async function fotografaDe(salvo: Escolhas & { detalhes?: Detalhes }, plano: Plano = 'corpo'): Promise<Foto> {
  const ficha = fichaInicial(salvo), manto = await carregaPessoa(ficha.rosto, ficha.traje);
  const X: any = await montar(document.createElement('div'), { ...paraMotor(ficha, manto), leve: true, largura: W / 2, altura: H / 2, dpr: 1 });
  try {
    return await fotografa(X, ficha.forma, plano);
  } finally {
    X.fim();
  }
}
