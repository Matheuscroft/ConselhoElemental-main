/**
 * O palco: um personagem vivo que gira com o dedo. Só um desenho 3D existe por vez; fora da tela ou com a aba
 * escondida, tudo para. Com movimento reduzido, a pessoa fica quieta e só redesenha quando algo muda.
 */
import * as T from 'three';
import { montar } from './cena';
import * as COR from './cores';
import { prende } from './base';
import { carregaPessoa } from './dados';
import { JEITO } from './faiscas';
import { fotografa, type Foto, type Plano } from './foto';
import { posa } from './pose';
import { QUADROS, type MedidasDoQuadro, type Quadro } from './quadros';
import { assentaRoupa, tingeRoupa } from './materia';
import { LUZ, LUZ_DA_LINHAGEM, TECIDOS, chaveDaMontagem, forcaDasSardas, paraMotor, type Ficha } from './opcoes';
import { Fluidez, Vida } from './vida';

export type Vista = 'busto' | 'pessoa' | 'rosto' | 'cabelo' | 'olhos' | 'altura' | 'traje' | 'juramento';
/** Só nestas o portal toma a cor do elemento; nas outras a luz é neutra, para pele e cabelo não mentirem. */
const COM_ELEMENTO: readonly Vista[] = ['traje', 'juramento'];
/** De quantos em quantos radianos os orbes recebem um contorno novo do corpo. */
const PASSO_DO_CONTORNO = 0.045;
/** segundos que a cor nova leva do chão aos ombros */
const ONDA = 1.25;

/** alvo x, y, z · distância · lente · quanto recua de perfil · portal */
type Camera = [number, number, number, number, number, number, number];
const FOV = 18;
/** Até onde se chega perto de uma pessoa vista por inteiro, e quanto a câmera sobe ou desce em volta dela, em radianos. */
export const MAIS_PERTO = 5;
const DE_BAIXO = -0.17, DE_CIMA = 0.5;
/** decímetros que cabem de alto a baixo a uma distância de 1 dm */
const ABRE = 2 * Math.tan((FOV * Math.PI) / 360);

const mola = (x: number, v: number, alvo: number, w: number, dt: number): [number, number] => {
  const e = Math.exp(-w * dt), d = x - alvo, j = v + w * d;
  return [alvo + (d + j * dt) * e, (v - w * j * dt) * e];
};
const volta = (a: number) => {
  const q = (a + Math.PI) % (2 * Math.PI);
  return (q < 0 ? q + 2 * Math.PI : q) - Math.PI;
};

/** Onde a régua de altura toca a tela, em píxeis do palco: chão, alto da cabeça e quanto vale um decímetro real. */
export interface Medidas { chao: number; topo: number; porDm: number }

interface Avisos {
  aoMontar?: (montando: boolean, forma: Ficha['forma']) => void;
  aoMedir?: (m: Medidas) => void;
  aoFalhar?: (erro: unknown) => void;
  aoGirar?: () => void;
  /** Quem vê a pessoa por inteiro chegou perto ou se afastou (1 é a pessoa inteira). */
  aoAproximar?: (perto: number) => void;
  /** A câmera subiu: quanto o chão abre (1 é o de sempre) e quantos píxeis ele sobe na tela. */
  aoInclinar?: (abre: number, sobe: number) => void;
  /** O corpo está em outro ângulo (`passo` conta de PASSO_DO_CONTORNO em PASSO_DO_CONTORNO): chamado logo depois do quadro, com o pedaço da tela que é o quadro. Devolve se precisou ler a tela; ler de novo espera 60 ms. */
  aoVirar?: (passo: number, tela: HTMLCanvasElement, corte: { x: number; y: number; w: number; h: number }) => boolean;
}

/** Fora da criação: um quadro só, sem fundo. `junto`: a pessoa não captura o dedo; quem manda é a tela em volta dela. */
interface Lugar { quadro: Quadro; junto?: boolean; olhaEm?: HTMLElement }

export class Palco {
  private X: any = null;
  private vida: Vida | null = null;
  private ficha: Ficha | null = null;
  private montada = '';
  private pedido = 0;
  private vista: Vista = 'busto';
  private cam: Camera | null = null;
  private vc = [0, 0, 0, 0, 0, 0, 0];
  private giro = 0;
  private vg = 0;
  private alto = 0;
  private va = 0;
  private cm = 0;
  private vcm = 0;
  private toque: { id: number; p: number[]; ini: number[]; t: number; v: number } | null = null;
  private voltando = false;
  /** visão livre: quanto a lente chegou perto e a altura, no corpo, para onde ela olha (`null`: a do quadro) */
  private perto = 1;
  private mira: number | null = null;
  private inclinou = 0;
  private readonly dedos = new Map<number, number[]>();
  private pinca: { d: number; y: number; perto: number; ponto: number; alto: number } | null = null;
  private visivel = true;
  private dorme = false;
  private sujo = true;
  private rodando = false;
  private perdas = 0;
  /** o elemento que a roupa no palco está vestindo, e a troca em andamento (de 0 a 1; -1 é nenhuma) */
  private elemento: Ficha['elemento'] = 'agua';
  private onda = -1;
  private readonly eloAntes = new T.Color();
  private readonly eloNovo = new T.Color();
  private clima = 0;
  private antes = 0;
  private w = 1;
  private h = 1;
  private readonly calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private readonly fluidez = new Fluidez(Math.min(3, Math.max(1, devicePixelRatio || 1)));
  private readonly foto = document.createElement('canvas');
  private readonly solta: (() => void)[] = [];
  private readonly caixa: HTMLElement;
  private readonly avisos: Avisos;
  private readonly lugar: Lugar | null;
  /** até onde o corpo acompanha quem o empurra, e quando ele volta à frente */
  private rumo = 0;
  private solto = 0;
  /** a câmera em volta da pessoa: onde está e para onde vai */
  private lado = 0;
  private ladoAlvo = 0;
  private tempo = 0;
  private contorno = { passo: 999, quando: -1 };

  constructor(caixa: HTMLElement, avisos: Avisos = {}, lugar: Lugar | null = null) {
    this.lugar = lugar;
    this.caixa = caixa;
    this.avisos = avisos;
    this.foto.className = 'cp-congelado';
    caixa.append(this.foto);
    this.gestos();
    this.ouve(document, 'visibilitychange', () => { this.antes = 0; this.anda(); });
    const io = new IntersectionObserver((q) => { this.visivel = q[q.length - 1].isIntersecting; this.antes = 0; this.anda(); });
    io.observe(caixa);
    // mudar o tamanho apaga a tela: o quadro novo sai no mesmo instante, senão o palco pisca
    const ro = new ResizeObserver(() => { if (this.tamanho() && this.X) this.quadro(0, 0); this.mexeu(); });
    ro.observe(caixa);
    this.solta.push(() => io.disconnect(), () => ro.disconnect(), () => this.foto.remove());
    this.tamanho();
  }

  private ouve<E extends Event>(alvo: EventTarget, nome: string, f: (e: E) => void, como?: AddEventListenerOptions) {
    alvo.addEventListener(nome, f as EventListener, como);
    this.solta.push(() => alvo.removeEventListener(nome, f as EventListener));
  }

  private mexeu() { this.sujo = true; this.anda(); }

  private tamanho() {
    const w = this.caixa.clientWidth || 1, h = this.caixa.clientHeight || 1;
    const mudou = w !== this.w || h !== this.h;
    if (this.X && mudou) this.X.medida(w, h, this.fluidez.dpr);
    this.w = w;
    this.h = h;
    return mudou;
  }

  /** O enquadramento de cada passo. De longe a câmera anda; de perto quem aproxima é a lente, para o rosto manter a proporção de retrato. */
  private enquadra(): Camera {
    const E = this.X?.estado, larga = this.w / this.h;
    if (this.lugar) {
      const { w, h, y, z, dist } = this.medidas(), alto = Math.max(w / larga, h);
      // de perto a mira anda pelo corpo, sem sair dele
      const folga = Math.max(0, h / 2 - alto / this.perto / 2), mira = this.mira === null ? y : prende(this.mira, y - folga, y + folga);
      return [0, mira, z, dist, (ABRE * dist * this.perto) / alto, 0, 0];
    }
    if (['pessoa', 'altura', 'traje', 'juramento'].includes(this.vista) && E?.escala) {
      const e: number = E.escala, chao: number = E.chao;
      if (this.vista === 'altura') {
        // o portal tem sempre o mesmo tamanho na tela: quem cresce diante dele é a pessoa
        const dm = Math.max(29.4, 17.6 / larga, this.sobTitulo(22, 0.925)) * e;
        return [0, chao + dm * 0.425, -1, dm / ABRE, 1, 0, 1];
      }
      const corpo = E.topo - chao;
      if (this.vista === 'pessoa') {
        // do joelho para cima: rosto e traje na mesma imagem, com o portal atrás
        const dm = Math.max(corpo * 0.71, 7.4 * e / larga);
        return [0, E.topo + (74 / this.h) * dm - dm * 0.5, -0.9, dm / ABRE, 1, 0, 1];
      }
      const dm = Math.max(corpo * 1.29, 9.6 * e / larga, this.sobTitulo(corpo, 0.947));
      return [0, chao + dm * 0.447, -0.9, dm / ABRE, 1, 0, 1];
    }
    // tela estreita pede um passo atrás, para o cabelo comprido caber
    const cabe = Math.min(1, larga / 0.9);
    if (this.vista === 'olhos') return [0.13, 0, 0, 13, 2.15 * cabe, 0.36, 0];
    if (this.vista === 'rosto') return [0, 0.03, 0, 13, 1.34 * cabe, 0.27, 0];
    if (this.vista === 'cabelo') return [0, -0.2, 0, 13, 0.98 * cabe, 0.1, 0];
    return [0, -0.42, 0, 13, 1 * cabe, 0.15, 0];
  }

  /** O quadro deste lugar, já na altura desta pessoa. */
  private medidas(): MedidasDoQuadro {
    const q = QUADROS[this.lugar!.quadro], E = this.X?.estado;
    if (!q.inteira || !E?.escala) return q;
    const h = (E.topo - E.chao) * 1.07, k = h / q.h;
    return { ...q, h, w: q.w * k, y: (E.topo + E.chao) / 2 + h * 0.012, dist: h / ABRE };
  }

  /** O corpo acompanha o gesto feito em volta dele e, solto, volta à frente. */
  empurra(rad: number) {
    if (this.calmo) return;
    this.rumo = prende(this.rumo + rad, -0.85, 0.85);
    this.solto = this.tempo + 0.35;
    this.mexeu();
  }

  /** Quanto o quadro precisa abrir para `alto` caber abaixo do título, com os pés na fração `pes` do palco. */
  private sobTitulo(alto: number, pes: number) { return (alto * this.h) / Math.max(this.h * 0.4, this.h * pes - 74); }

  /** Com o palco coberto pela primeira pergunta, a pessoa se monta mas nada é desenhado. Ao voltar, a câmera já está no lugar. */
  descansa(sim: boolean) {
    if (sim === this.dorme) return;
    this.dorme = sim;
    this.antes = 0;
    this.cam = null;
    this.mexeu();
  }

  mostra(vista: Vista) {
    if (vista === this.vista) return;
    this.vista = vista;
    if (this.calmo) this.cam = null;
    this.mexeu();
  }

  /** Chega perto (ou se afasta) sem perder de vista o ponto `ponto` do corpo, que fica na altura `y` da tela. Sem ponto, vai para o rosto. */
  aproxima(perto: number, ponto?: number, y = this.h / 2) {
    const antes = this.perto;
    this.perto = prende(perto, 1, MAIS_PERTO);
    if (this.perto < 1.04) { this.perto = 1; this.mira = null; }
    else if (ponto !== undefined) this.mira = ponto + (y / this.h - 0.5) * this.cabe();
    else if (this.mira === null) this.mira = this.rosto();
    if (this.calmo) this.cam = null;
    if (this.perto !== antes) this.avisos.aoAproximar?.(this.perto);
    this.mexeu();
  }

  vezes(k: number) { this.aproxima(this.perto * k); }

  /** Percorre o corpo quando se está perto; `false` se a pessoa inteira já cabe na tela. */
  percorre(fracao: number): boolean {
    if (this.perto <= 1) return false;
    const { y, h } = this.medidas(), folga = Math.max(0, h / 2 - this.cabe() / 2);
    this.mira = prende((this.mira ?? y) + fracao * this.cabe(), y - folga, y + folga);
    if (this.calmo) this.cam = null;
    this.mexeu();
    return true;
  }

  /** Decímetros do corpo que cabem de alto a baixo agora. */
  private cabe() { const { w, h } = this.medidas(); return Math.max((w * this.h) / this.w, h) / this.perto; }

  /** A altura do rosto, que fica logo abaixo do alto da cabeça. */
  private rosto() { const E = this.X?.estado; return E ? E.topo - 1.15 * (E.escala ?? 1) : 0; }

  frente() {
    if (this.lugar) this.aproxima(1);
    this.voltando = true;
    this.vg = 0;
    this.giro = volta(this.giro);
    this.mexeu();
  }

  gira(rad: number) {
    this.voltando = false;
    this.giro += rad;
    this.mexeu();
  }

  /** Mostra esta ficha. Cor, sardas e altura mudam na hora; o resto monta de novo atrás da última imagem. */
  async mostraFicha(ficha: Ficha) {
    this.ficha = ficha;
    const chave = chaveDaMontagem(ficha);
    if (this.X && chave === this.montada) { this.trocaElemento(); this.pinta(); return; }
    const n = ++this.pedido;
    this.avisos.aoMontar?.(true, ficha.forma);
    try {
      const manto = await carregaPessoa(ficha.rosto, ficha.traje);
      // quem toca depressa em várias peças só espera pela última
      await new Promise((k) => setTimeout(k, this.X ? 90 : 0));
      if (n !== this.pedido) return;
      this.congela();
      this.X?.fim();
      this.X = null;
      this.montada = '';
      this.tamanho();
      const X: any = await montar(this.caixa, { ...paraMotor(ficha, this.lugar ? posa(manto, QUADROS[this.lugar.quadro].pose) : manto), ...(this.lugar ? { vazado: true, fundo: false } : {}), giro: this.giro, leve: true, largura: this.w, altura: this.h, dpr: this.fluidez.dpr });
      if (n !== this.pedido) { X.fim(); return; }
      this.X = X;
      this.montada = chave;
      this.elemento = ficha.elemento;
      this.onda = -1;
      X.u.uFaisca.value.set(JEITO[ficha.elemento], 1);
      X.r.domElement.setAttribute('aria-hidden', 'true');
      X.r.domElement.addEventListener('webglcontextlost', (e: Event) => {
        if (this.X !== X) return;
        e.preventDefault();
        this.X = null;
        this.montada = '';
        try { X.fim(); } catch { /* a placa já soltou tudo */ }
        // o iPhone fecha o desenho quando falta memória, por exemplo ao voltar de outro app: monta de novo uma vez antes de desistir
        if (this.perdas++ || !this.ficha) this.avisos.aoFalhar?.(new Error('O aparelho fechou o desenho.'));
        else void this.mostraFicha(this.ficha);
      });
      this.tamanho();
      X.medida(this.w, this.h, this.fluidez.dpr);
      this.cm = this.ficha.altura;
      this.vcm = 0;
      X.altura(this.cm);
      this.vida = new Vida(X);
      this.fluidez.recomeca();
      this.antes = 0;
      this.trocaElemento();
      this.pinta();
      this.quadro(0, 0);
      X.r.domElement.classList.add('cp-desenho');
      this.foto.classList.remove('na-frente');
      this.avisos.aoMontar?.(false, ficha.forma);
      this.mexeu();
    } catch (erro) {
      if (n === this.pedido) this.avisos.aoFalhar?.(erro);
    }
  }

  /** Guarda o último quadro por cima do palco enquanto a pessoa nova se monta. */
  private congela() {
    if (!this.X) return;
    const c: HTMLCanvasElement = this.X.r.domElement;
    this.X.desenha();
    this.foto.width = c.width;
    this.foto.height = c.height;
    this.foto.getContext('2d')?.drawImage(c, 0, 0);
    this.foto.classList.add('na-frente');
  }

  /** A roupa troca de elemento no corpo: a cor nova sobe do chão numa beira de luz, o portal muda junto e as faíscas trocam de jeito. */
  private trocaElemento() {
    const f = this.ficha, X = this.X;
    if (!f || !X || f.elemento === this.elemento) return;
    // quem toca em outro elemento no meio da troca não perde a primeira: ela termina na hora
    if (this.onda >= 0) this.fechaOnda();
    this.elemento = f.elemento;
    tingeRoupa(X.gira, TECIDOS[f.traje][f.elemento]);
    this.eloAntes.copy(X.u.uElo.value);
    this.eloNovo.set(LUZ_DA_LINHAGEM[f.elemento]);
    this.onda = 0;
    if (this.calmo) this.fechaOnda();
  }

  private fechaOnda() {
    const u = this.X.u;
    assentaRoupa(this.X.gira);
    u.uOnda.value.set(0, 0);
    u.uElo.value.copy(this.eloNovo);
    u.uFaisca.value.set(JEITO[this.elemento], 1);
    this.onda = -1;
    this.X.estado.novaLuz = true;
  }

  /** A foto que o resto do app vai usar. `null` se a pessoa certa ainda não está de pé: aí o app tira depois. */
  async fotografa(ficha: Ficha, plano: Plano): Promise<Foto | null> {
    if (!this.X || this.montada !== chaveDaMontagem(ficha) || this.cm !== ficha.altura) return null;
    if (this.onda >= 0) this.fechaOnda();
    try { return await fotografa(this.X, ficha.forma, plano); } catch { return null; } finally { this.mexeu(); }
  }

  /** O juramento feito: a mesma luz sobe mais uma vez, sem mudar nenhuma cor. Devolve quanto tempo dura, em ms. */
  celebra(): number {
    if (!this.X || this.calmo) return 0;
    if (this.onda >= 0) this.fechaOnda();
    tingeRoupa(this.X.gira, TECIDOS[this.ficha!.traje][this.elemento]);
    this.eloAntes.copy(this.X.u.uElo.value);
    this.eloNovo.copy(this.eloAntes);
    this.onda = 0;
    this.mexeu();
    return ONDA * 1000;
  }

  private ambiente(dt: number) {
    const X = this.X, u = X.u, e = X.estado, alvo = this.lugar || COM_ELEMENTO.includes(this.vista) ? 1 : 0;
    if (this.onda >= 0) {
      this.onda += dt / ONDA;
      if (this.onda >= 1) this.fechaOnda();
      else {
        const t = this.onda, y = t * t * (3 - 2 * t), alto = e.topo - e.chao;
        u.uOnda.value.set(e.chao - 0.8 + (alto + 1.6) * y, Math.sin(Math.PI * Math.min(1, t * 1.02)) ** 0.6);
        u.uElo.value.copy(this.eloAntes).lerp(this.eloNovo, y);
        // as faíscas antigas se apagam, e as novas nascem com mais força do que a de repouso
        const novo = t > 0.3;
        u.uFaisca.value.set(novo ? JEITO[this.elemento] : u.uFaisca.value.x, novo ? Math.min(1, (t - 0.3) / 0.25) * (1 + 0.9 * (1 - t)) : 1 - t / 0.3);
        e.novaLuz = true;
      }
    }
    if (this.clima !== alvo) {
      this.clima = this.calmo || Math.abs(alvo - this.clima) < 0.004 ? alvo : alvo + (this.clima - alvo) * Math.exp(-4.2 * dt);
      e.novaLuz = true;
    }
    u.uClima.value = this.clima;
    // o recorte de luz das costas vem do portal: com o elemento aceso, ele contorna a pessoa nessa cor
    const elo: T.Color = u.uElo.value, [r, g, b] = LUZ.recC, k = 0.62 * this.clima;
    u.uRecC.value.setRGB(r + (elo.r * 0.62 - r) * k, g + (elo.g * 0.62 - g) * k, b + (elo.b * 0.62 - b) * k);
  }

  private pinta() {
    const f = this.ficha, u = this.X?.u;
    if (!f || !u) return;
    const pele = new T.Color(f.pele), cabelo = new T.Color(f.cabelo), olho = new T.Color(f.olho);
    // cópia por valor: as mãos usam o mesmo objeto de cor que o rosto
    u.uPele.value.copy(COR.pele(pele));
    u.uEsc.value = COR.escuro(pele);
    u.uCabelo.value.copy(cabelo);
    u.uSobra.value.copy(COR.sobra(cabelo, pele));
    u.uBarbaC.value.set(f.corDaBarba ?? f.cabelo);
    u.uOlho.value.copy(COR.iris(olho));
    u.uClaraI.value = COR.irisClara(olho);
    u.uSardas.value = forcaDasSardas(f);
    // a luz de cada fio fica guardada já com a cor: sem isto, barba e mechas seguiam na cor antiga até a pessoa girar
    this.X.estado.novaLuz = true;
    this.mexeu();
  }

  private gestos() {
    const c = this.caixa;
    let ultimo = 0;
    const onde = (e: PointerEvent) => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const olha = (p: number[]) => {
      if (!this.vida || !this.cam || this.calmo) return;
      const k = (ABRE * this.cam[3]) / this.cam[4] / this.h;
      this.vida.olhaDedo((p[0] - this.w / 2) * k + this.cam[0], -(p[1] - this.h / 2) * k + this.cam[1]);
    };
    if (this.lugar?.junto) {
      // o dedo é da tela em volta: a pessoa só olha para ele, e a câmera chega um pouco para o lado
      const em = this.lugar.olhaEm ?? c;
      this.ouve<PointerEvent>(em, 'pointermove', (e) => { const p = onde(e); olha(p); this.ladoAlvo = prende(-(p[0] / this.w - 0.5) * 0.3, -0.15, 0.15); });
      this.ouve<PointerEvent>(em, 'pointerdown', (e) => olha(onde(e)));
      for (const nome of ['pointerup', 'pointercancel', 'pointerleave']) this.ouve<PointerEvent>(em, nome, (e) => { if (e.pointerType !== 'mouse' || nome === 'pointerleave') this.ladoAlvo = 0; });
      return;
    }
    if (this.lugar) this.doisDedos(c, onde);
    this.ouve<PointerEvent>(c, 'pointerdown', (e) => {
      if (this.toque || this.pinca) return;
      c.setPointerCapture?.(e.pointerId);
      const p = onde(e);
      this.toque = { id: e.pointerId, p, ini: p, t: e.timeStamp, v: 0 };
      this.vg = 0;
      this.voltando = false;
      olha(p);
      this.anda();
    });
    this.ouve<PointerEvent>(c, 'pointermove', (e) => {
      const p = onde(e), q = this.toque;
      if (!q) { if (e.pointerType === 'mouse') { olha(p); this.anda(); } return; }
      if (e.pointerId !== q.id) return;
      const dx = p[0] - q.p[0], dy = p[1] - q.p[1], dt = Math.max(1, e.timeStamp - q.t) / 1000, k = (Math.PI * 1.15) / this.w;
      this.giro += dx * k;
      // de perto, o dedo leva o corpo junto; por inteiro, a câmera sobe ou desce
      if (this.lugar && this.perto > 1) this.percorre(dy / this.h);
      else this.alto = prende(this.alto + dy * 0.0032, DE_BAIXO, this.lugar ? DE_CIMA : 0.2);
      q.v += ((dx * k) / dt - q.v) * Math.min(1, dt / 0.05);
      q.p = p;
      q.t = e.timeStamp;
      olha(p);
      if (Math.hypot(p[0] - q.ini[0], p[1] - q.ini[1]) > 12) this.avisos.aoGirar?.();
      this.mexeu();
    });
    const solta = (e: PointerEvent) => {
      const q = this.toque;
      if (!q || e.pointerId !== q.id) return;
      this.toque = null;
      if (e.type === 'pointerup' && Math.hypot(q.p[0] - q.ini[0], q.p[1] - q.ini[1]) < 8) {
        if (e.timeStamp - ultimo < 340) {
          if (this.lugar && this.perto === 1) this.aproxima(2.6, this.noCorpo(q.p[1])); else this.frente();
          ultimo = 0;
        } else ultimo = e.timeStamp;
      } else if (!this.calmo && e.timeStamp - q.t < 70) this.vg = prende(q.v, -7, 7);
      this.mexeu();
    };
    this.ouve<PointerEvent>(c, 'pointerup', solta);
    this.ouve<PointerEvent>(c, 'pointercancel', solta);
  }

  /** Que altura do corpo está nesta altura da tela. */
  private noCorpo(y: number) { return (this.cam?.[1] ?? 0) - (y / this.h - 0.5) * this.cabe(); }

  /** Dois dedos: abrir e fechar aproxima; subir e descer juntos leva a câmera por cima ou por baixo. A pinça do trackpad faz o mesmo. */
  private doisDedos(c: HTMLElement, onde: (e: PointerEvent) => number[]) {
    const par = () => { const [a, b] = [...this.dedos.values()]; return { d: Math.max(24, Math.hypot(a[0] - b[0], a[1] - b[1])), y: (a[1] + b[1]) / 2 }; };
    // sem isto o navegador toma os dois dedos para rolar a página
    for (const nome of ['touchstart', 'touchmove']) this.ouve<TouchEvent>(c, nome, (e) => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false });
    this.ouve<PointerEvent>(c, 'pointerdown', (e) => {
      if (e.pointerType !== 'touch') return;
      this.dedos.set(e.pointerId, onde(e));
      if (this.dedos.size !== 2 || !this.X) return;
      c.setPointerCapture?.(e.pointerId);
      this.toque = null;
      this.vg = 0;
      this.voltando = false;
      const p = par();
      this.pinca = { ...p, perto: this.perto, ponto: this.noCorpo(p.y), alto: this.alto };
    });
    this.ouve<PointerEvent>(c, 'pointermove', (e) => {
      if (!this.dedos.has(e.pointerId)) return;
      this.dedos.set(e.pointerId, onde(e));
      const q = this.pinca;
      if (!q || this.dedos.size < 2) return;
      const p = par(), k = p.d / q.d;
      // o pequeno abre e fecha de quem só quer subir a câmera não conta
      const abre = Math.abs(k - 1) < 0.06 ? 1 : k > 1 ? k - 0.06 : k + 0.06;
      this.alto = prende(q.alto + (p.y - q.y) * 0.0042, DE_BAIXO, DE_CIMA);
      this.aproxima(q.perto * abre, q.ponto, q.y);
    });
    const tira = (e: PointerEvent) => { this.dedos.delete(e.pointerId); if (this.dedos.size < 2) this.pinca = null; };
    this.ouve<PointerEvent>(c, 'pointerup', tira);
    this.ouve<PointerEvent>(c, 'pointercancel', tira);
    this.ouve<WheelEvent>(c, 'wheel', (e) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      const y = e.clientY - c.getBoundingClientRect().top;
      this.aproxima(this.perto * Math.exp(-e.deltaY * 0.01), this.noCorpo(y), y);
    }, { passive: false });
  }

  private get girando() {
    if (this.lugar?.junto) return Math.abs(this.rumo) + Math.abs(this.giro) > 0.004;
    return (!!this.toque && this.toque.p !== this.toque.ini) || Math.abs(this.vg) > 0.04 || (this.voltando && Math.abs(this.giro) > 0.01);
  }

  private anda() {
    if (this.rodando || !this.X || !this.visivel || this.dorme || document.hidden) return;
    this.rodando = true;
    requestAnimationFrame(this.passo);
  }

  private readonly passo = (agora: number) => {
    this.rodando = false;
    if (!this.X || !this.visivel || this.dorme || document.hidden) return;
    const ms = this.antes ? agora - this.antes : 16.7;
    this.antes = agora;
    this.quadro(Math.min(0.05, ms / 1000), ms);
    if (!this.calmo || this.sujo || this.girando) this.anda(); else this.antes = 0;
  };

  /** um quadro: `dt` em segundos */
  private quadro(dt: number, ms: number) {
    const X = this.X, e = X.estado;
    this.sujo = false;
    this.tempo += dt;
    if (this.lugar?.junto) {
      if (this.tempo > this.solto) this.rumo *= Math.exp(-3.2 * dt);
      if (Math.abs(this.rumo) < 0.003) this.rumo = 0;
      [this.giro, this.vg] = mola(this.giro, this.vg, this.rumo, 7, dt);
      if (!this.rumo && Math.abs(this.giro) < 0.002 && Math.abs(this.vg) < 0.01) this.giro = this.vg = 0;
    } else if (this.voltando) {
      if (this.calmo) this.giro = this.alto = 0;
      [this.giro, this.vg] = mola(this.giro, this.vg, 0, 6.5, dt);
      [this.alto, this.va] = mola(this.alto, this.va, 0, 6.5, dt);
      if (Math.abs(this.giro) + Math.abs(this.alto) < 0.002 && Math.abs(this.vg) < 0.01) { this.giro = this.alto = this.vg = this.va = 0; this.voltando = false; }
    } else if (!this.toque && this.vg) {
      this.giro += this.vg * dt;
      this.vg *= Math.exp(-2.7 * dt);
      if (Math.abs(this.vg) < 0.03) this.vg = 0;
    }
    // o corpo cresce com peso, sem saltar de um número para o outro
    const alvoCm = this.ficha?.altura ?? this.cm;
    if (this.cm !== alvoCm) {
      if (this.calmo) this.cm = alvoCm; else [this.cm, this.vcm] = mola(this.cm, this.vcm, alvoCm, 16, dt);
      if (Math.abs(this.cm - alvoCm) < 0.04) { this.cm = alvoCm; this.vcm = 0; }
      const antes = [e.chao, e.escala] as const;
      X.altura(this.cm);
      if (this.calmo) this.cam = null;
      // a câmera muda de escala no mesmo quadro que o corpo; com a mola atrás, o portal parecia encolher durante o arrasto
      else if (this.cam && this.cam[6] > 0.5 && antes[1]) {
        const k = e.escala / antes[1];
        this.cam[1] = e.chao + (this.cam[1] - antes[0]) * k;
        this.cam[3] *= k;
      }
    }
    const a = this.enquadra();
    if (!this.cam) { this.cam = [...a]; this.vc.fill(0); }
    else for (let k = 0; k < 7; k++) {
      // a distância anda em proporção, senão a ida ao corpo inteiro parece um tranco
      if (k === 3) { const [d, v] = mola(Math.log(this.cam[3]), this.vc[3], Math.log(a[3]), 8.5, dt); this.cam[3] = Math.exp(d); this.vc[3] = v; }
      else [this.cam[k], this.vc[k]] = mola(this.cam[k], this.vc[k], a[k], 8.5, dt);
    }
    this.ambiente(dt);
    const c = this.cam;
    e.alvo = c.slice(0, 3);
    e.dist = c[3];
    e.zoom = c[4] * (1 - c[5] * Math.sin(this.giro) ** 2);
    e.portal = prende(c[6], 0, 1);
    e.giro = this.giro;
    // de longe a câmera quase não sobe nem desce: o chão tem que continuar embaixo
    const longe = prende((c[3] - 13) / 30, 0, 1);
    e.alto = (-0.07 + this.alto) * (1 - longe) + 0.02 * longe;
    if (this.lugar) {
      // a câmera passeia de leve em volta da pessoa: é o que mostra o volume com ela parada, sem refazer sombra nenhuma
      const passeio = this.calmo ? 0 : 0.055 * Math.sin(this.tempo * 0.42) + 0.02 * Math.sin(this.tempo * 0.97 + 1);
      this.lado += (this.ladoAlvo - this.lado) * (1 - Math.exp(-3.4 * dt));
      e.lado = (this.lugar.junto ? 1 : 0.6) * (this.lado + passeio);
      // quem gira é a câmera em volta da pessoa, não o corpo: a vista é a mesma, e nenhuma sombra se refaz enquanto os orbes passam
      if (this.lugar.junto) { e.lado -= this.giro; e.giro = 0; }
      e.alto = (this.lugar.junto ? 0.03 : 0.02) + this.alto * (this.lugar.junto ? 0 : 0.9);
    }
    if (this.avisos.aoInclinar && Math.abs(this.alto - this.inclinou) > 0.002) {
      this.inclinou = this.alto;
      this.avisos.aoInclinar(1 + Math.max(-0.5, this.alto * 1.6), (1 - Math.cos(this.alto)) * this.h * 0.47);
    }
    if (!this.calmo) this.vida?.passo(dt);
    const g = this.girando;
    e.ritmo = this.lugar?.junto ? 1 : g ? 4 : 1;
    e.vivo = !this.calmo;
    if (ms && this.fluidez.quadro(ms, g || this.lugar?.junto ? 'girando' : 'parado')) X.medida(this.w, this.h, this.fluidez.dpr);
    X.desenha();
    const angulo = Math.round((e.giro - (e.lado || 0)) / PASSO_DO_CONTORNO);
    if (this.avisos.aoVirar && angulo !== this.contorno.passo && this.tempo - this.contorno.quando >= 0.06) {
      const m = this.medidas(), k = c[4] * this.h / (ABRE * c[3]), w = m.w * k, h = m.h * k;
      const leu = this.avisos.aoVirar(angulo, X.r.domElement, { x: (this.w - w) / 2 / this.w, y: (this.h - h) / 2 / this.h, w: w / this.w, h: h / this.h });
      this.contorno = { passo: angulo, quando: leu ? this.tempo : -1 };
    }
    if (this.vista === 'altura' && this.avisos.aoMedir && e.escala) {
      const porDm = this.h / (ABRE * c[3]), y = (v: number) => this.h / 2 - (v - c[1]) * porDm;
      this.avisos.aoMedir({ chao: y(e.chao), topo: y(e.chao + (this.cm / 10) * e.escala), porDm: porDm * e.escala });
    }
  }

  fim() {
    this.pedido++;
    this.solta.forEach((f) => f());
    this.X?.fim();
    this.X = null;
  }
}
