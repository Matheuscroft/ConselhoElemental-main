/**
 * O palco vivo dos rituais cerimoniais (ADR-031, seção 31), desenhado quadro a quadro: a câmera vira para cada lado do templo, a estrela se
 * risca em fogo, a linha de luz acompanha, o guardião aparece e uma figura faz os gestos, como num espelho. Só desenha: quem decide o que se
 * vê é `quadroDoPasso`. As cores são as de cada elemento na tradição, e não as do app.
 */
import type { Fluxo, Lado, Luz, Momento, Pose, Quadro, Tom } from '@/lib/altar/guias/cerimonial-rituais';
import { LADOS } from '@/lib/altar/guias/cerimonial-rituais';
import { ate, hexagrama, pentagrama, type Ponto } from '@/lib/altar/tracados';

type Par = readonly [number, number];
/** Cotovelo e mão, da base do pescoço, na medida de uma cabeça. A direita é a de quem faz, que aparece à direita. */
interface Corpo { cd: Par; md: Par; ce: Par; me: Par; /** Quanto a cabeça desce e para que lado cai. */ cabeca: Par; mao?: number }
const espelho = (cotovelo: Par, mao: Par, cabeca: Par = [0, 0], tamanho?: number): Corpo => ({ cd: cotovelo, md: mao, ce: [-cotovelo[0], cotovelo[1]], me: [-mao[0], mao[1]], cabeca, mao: tamanho });
const PARADA = espelho([1.22, 1.45], [1.12, 2.75]);
export const POSES: Readonly<Record<Pose, Corpo>> = {
  repouso: PARADA, testa: { ...PARADA, cd: [1.7, .35], md: [.3, -1.42] }, peito: { ...PARADA, cd: [1.6, 1.25], md: [.1, 1.05] }, ventre: { ...PARADA, cd: [1.5, 1.5], md: [.12, 2.35] },
  'ombro-direito': { ...PARADA, cd: [1.95, 1.1], md: [.95, .12] }, 'ombro-esquerdo': { ...PARADA, cd: [1.1, 1.15], md: [-.9, .12] },
  'maos-juntas': espelho([1.45, 1.35], [.1, .85]), cruz: espelho([2.15, .2], [3.45, .12]), entrar: espelho([1.05, .55], [.42, -.42], [.08, 0], 1.7),
  silencio: { ...PARADA, ce: [-1.45, .95], me: [-.05, -.72] }, labio: { ...PARADA, cd: [1.45, .95], md: [.05, -.72] },
  isis: { cd: [2.1, .1], md: [2.15, -1.35], ce: [-2.1, .15], me: [-2.15, 1.6], cabeca: [.22, -.22] }, tifao: espelho([1.6, -1.05], [2.35, -2.35], [-.12, 0]),
  'osiris-vivo': { cd: [1.3, 1.25], md: [-.72, .35], ce: [-1.3, 1.25], me: [.72, .35], cabeca: [.24, 0] },
  fogo: espelho([1.55, -1.15], [.2, -2.25]), agua: espelho([1.6, 1.15], [.2, .95]), ar: espelho([1.95, -.1], [2.3, -1.35]),
  terra: { cd: [1.65, -.6], md: [2.35, -1.85], ce: [-1.6, 1.1], me: [-2.3, 2.1], cabeca: [0, 0] }, 'veu-abrir': espelho([1.75, .95], [2.4, .25], [0, 0], 1.2), 'veu-fechar': espelho([1.45, 1.05], [.16, .3], [0, 0], 1.2),
  varrer: espelho([1.6, 1.35], [2.25, 2.6], [.05, 0]),
};
const LUGAR: Readonly<Record<Luz, Par>> = { testa: [0, -1.5], pes: [0, 6.2], 'ombro-direito': [.95, .12], 'ombro-esquerdo': [-.95, .12], coracao: [0, .95], kether: [0, -2.15], daath: [0, -.28], tiphareth: [0, .95], yesod: [0, 2.75], malkuth: [0, 6.25] };
const COR_DA_LUZ: Partial<Record<Luz, string>> = { kether: '255,255,255', daath: '205,190,235', tiphareth: '255,214,96', yesod: '180,120,255', malkuth: '176,150,84' };
const COR: Readonly<Record<Tom, string>> = { azul: '120,190,255', fogo: '255,120,60', agua: '96,170,255', ar: '255,224,110', terra: '150,206,110', branco: '236,240,255', ouro: '255,208,110' };
/** O templo antes de começar e a figura no fim. */
export const ABERTURA: Quadro = { momento: { tipo: 'silencio', texto: '', seg: 10, olhar: 0 }, de: 0, olhar: 0, estrelas: [], arcos: [], luzes: [], arcanjos: [] };
export const FECHO: Quadro = { ...ABERTURA, momento: { tipo: 'silencio', texto: '', seg: 10, poses: ['maos-juntas'], luzes: ['coracao'] } };
const LUZ_BRANCA = '255,246,224', TAU = Math.PI * 2;
const suave = (t: number) => { const k = Math.max(0, Math.min(1, t)); return k * k * (3 - 2 * k); };
const entre = (a: number, b: number, t: number) => a + (b - a) * t;
const junta = (a: Par, b: Par, t: number): Par => [entre(a[0], b[0], t), entre(a[1], b[1], t)];

/** Em que segundo cada coisa começa. A voz e as sílabas na tela seguem estes números. */
export const VIRAR = 1.4;
export const tempoDoTraco = (momento: Momento) => momento.tracos ? { de: momento.arco || momento.olhar !== undefined ? VIRAR : .3, dura: Math.max(3, Math.min(8, momento.seg * .4)) } : null;
export const inicioDoNome = (momento: Momento) => { const traco = tempoDoTraco(momento); return traco ? traco.de + traco.dura + .3 : momento.arcanjo ? VIRAR + .8 : momento.olhar !== undefined ? VIRAR : .7; };

const caminhoDaImagem = (nome: string) => `/compendio/cerimonial/cenas/${nome}.webp`;
export interface PalcoVivo { mostrar: (quadro: Quadro, /** Até que altura, em pontos da tela, não há texto. */ livre?: number) => void; desmontar: () => void }
/** `parado`: sem movimento, cada passo aparece pronto. */
export function montarPalco(tela: HTMLCanvasElement, { parado, soCorpo = false }: { parado: boolean; soCorpo?: boolean }): PalcoVivo | null {
  const g = tela.getContext('2d'); if (!g) return null;
  const fotos = new Map<string, HTMLImageElement>(), foto = (nome: string) => { let img = fotos.get(nome); if (!img) { img = new Image(); img.decoding = 'async'; img.onload = () => { if (parado) desenhar(performance.now()); }; img.src = caminhoDaImagem(nome); fotos.set(nome, img); } return img.complete && img.naturalWidth ? img : null; };
  let W = 0, H = 0, livre = 0, quadro: Quadro | null = null, inicio = 0, pedido = 0, vivo = true, corpo: Corpo = PARADA, corpoAntes: Corpo = PARADA, faiscas: { x: number; y: number; vx: number; vy: number; vida: number; cor: string }[] = [], ultimo = 0;
  const medir = () => { const caixa = tela.getBoundingClientRect(), escala = Math.min(2, window.devicePixelRatio || 1); if (!caixa.width) return; W = caixa.width; H = caixa.height; tela.width = Math.round(W * escala); tela.height = Math.round(H * escala); g.setTransform(escala, 0, 0, escala, 0, 0); if (parado) desenhar(performance.now()); };

  const brilho = (x: number, y: number, r: number, cor: string, a: number) => { if (a <= 0 || r <= 0) return; const t = g.createRadialGradient(x, y, 0, x, y, r); t.addColorStop(0, `rgba(${cor},${a})`); t.addColorStop(.35, `rgba(${cor},${a * .35})`); t.addColorStop(1, `rgba(${cor},0)`); g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = t; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); };
  /** Um risco de fogo: um halo largo, a cor e o miolo claro. */
  const riscar = (tracos: readonly (readonly Ponto[])[], x: number, y: number, r: number, cor: string, a: number, grossura = 1) => {
    g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = g.lineJoin = 'round';
    for (const [largura, tinta] of [[r * .2, `rgba(${cor},${a * .14})`], [r * .1, `rgba(${cor},${a * .38})`], [Math.max(1.6, r * .036), `rgba(255,255,255,${a * .95})`]] as const) { g.lineWidth = largura * grossura; g.strokeStyle = tinta; for (const traco of tracos) { g.beginPath(); traco.forEach(([px, py], i) => i ? g.lineTo(x + px * r, y + py * r) : g.moveTo(x + px * r, y + py * r)); g.stroke(); } }
    g.restore();
  };
  const escrever = (texto: string, x: number, y: number, tamanho: number, cor: string, a: number) => { g.save(); g.globalAlpha = a; g.font = `${tamanho}px "Segoe UI Symbol", "Noto Sans Symbols 2", serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = `rgb(${cor})`; g.shadowBlur = 16; g.fillStyle = '#fff'; g.fillText(`${texto}\uFE0E`, x, y); g.restore(); };
  const soltar = (x: number, y: number, cor: string, quantas: number) => { if (parado || faiscas.length > 140) return; for (let i = 0; i < quantas; i++) { const a = Math.random() * TAU, v = 8 + Math.random() * 34; faiscas.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 10, vida: 1, cor }); } };
  const voarFaiscas = (dt: number) => { g.save(); g.globalCompositeOperation = 'lighter'; faiscas = faiscas.filter(faisca => faisca.vida > 0); for (const faisca of faiscas) { faisca.x += faisca.vx * dt; faisca.y += faisca.vy * dt; faisca.vida -= dt * .9; g.fillStyle = `rgba(${faisca.cor},${Math.max(0, faisca.vida) * .8})`; g.beginPath(); g.arc(faisca.x, faisca.y, 1.7 * faisca.vida + .4, 0, TAU); g.fill(); } g.restore(); };

  /** A distância, em lados, entre um ponto do templo e a câmera, pelo caminho mais curto. */
  const ladoAte = (ponto: number, camera: number) => ((ponto - camera + 2) % 4 + 4) % 4 - 2;
  const templo = (q: Quadro, t: number, dt: number) => {
    const m = q.momento, camera = entre(q.de, q.olhar, suave(t / VIRAR)), altura = H * .84, largura = altura * 800 / 996, meio = W / 2, alto = 54, fundo = Math.max(H * .4, Math.min(H * .66, livre || H * .56)), cy = (alto + fundo) / 2, raio = Math.min(W * .32, (fundo - alto) * .43);
    // Para o alto e para o chão, a câmera inclina.
    const inclina = (m.altura === 'alto' ? 1 : m.altura === 'baixo' ? -1 : 0) * suave(t / VIRAR), dy = inclina * H * .42;
    for (let k = Math.floor(camera) - 1; k <= Math.ceil(camera) + 1; k++) { const nome = LADOS[((k % 4) + 4) % 4], img = foto(`lado-${nome}`), x = meio + (k - camera) * largura - largura / 2; if (x > W || x + largura < 0) continue; if (img) g.drawImage(img, x, dy, largura + 1, altura); }
    const baixo = g.createLinearGradient(0, altura * .8 + dy, 0, altura + dy); baixo.addColorStop(0, 'rgba(7,8,20,0)'); baixo.addColorStop(1, 'rgb(7,8,20)'); g.fillStyle = baixo; g.fillRect(0, altura * .8 + dy, W, H);
    if (inclina) { const cor = inclina > 0 ? '10,12,40' : '16,14,26'; const veu = inclina > 0 ? g.createLinearGradient(0, 0, 0, H * .6) : g.createLinearGradient(0, H, 0, H * .2); veu.addColorStop(0, `rgba(${cor},${Math.abs(inclina)})`); veu.addColorStop(1, `rgba(${cor},0)`); g.fillStyle = veu; g.fillRect(0, 0, W, H); }
    // A noite baixa um pouco, para o risco de luz aparecer até no amanhecer.
    if (m !== ABERTURA.momento) { g.fillStyle = `rgba(7,9,30,${m.tracos || m.dentro || m.arcanjo ? .34 + .2 * suave(t / VIRAR) : .34})`; g.fillRect(0, 0, W, H); }
    const xDe = (ponto: number) => meio + ladoAte(ponto, camera) * largura;
    // Os guardiões ficam atrás das estrelas.
    for (const lado of [...q.arcanjos, ...(m.arcanjo ? [m.arcanjo] : [])] as Lado[]) {
      const novo = lado === m.arcanjo && !q.arcanjos.includes(lado), a = novo ? suave((t - VIRAR * .8) / 1.8) : 1, img = foto(`guarda-${lado}`), x = xDe(LADOS.indexOf(lado)), h = (fundo - alto) * 1.12, w = h * 600 / 820; if (Math.abs(x - meio) > W) continue;
      const boia = parado ? 0 : Math.sin(t * 1.1) * 5; brilho(x, cy - h * .1, h * .62, LUZ_BRANCA, a * .22); if (img) { g.save(); g.globalAlpha = a; g.drawImage(img, x - w / 2, cy - h * .5 + boia + (1 - a) * 22, w, h); g.restore(); }
    }
    // A linha de luz que junta os lados.
    const linha = (de: number, fim: number) => { for (const volta of [-4, 0, 4]) { const x0 = meio + (de + volta - camera) * largura, x1 = meio + (fim + volta - camera) * largura; if (Math.max(x0, x1) < 0 || Math.min(x0, x1) > W) continue; g.save(); g.globalCompositeOperation = 'lighter'; for (const [l, a] of [[11, .12], [5, .28], [1.6, .8]]) { g.lineWidth = l; g.strokeStyle = `rgba(225,238,255,${a})`; g.beginPath(); g.moveTo(x0, cy + dy); g.lineTo(x1, cy + dy); g.stroke(); } g.restore(); } };
    const base = Math.round((camera - q.de) / 4) * 4; q.arcos.forEach(arco => linha(arco.de + base, arco.ate + base)); if (m.arco) { linha(q.de, camera); if (t < VIRAR) { soltar(meio, cy, '225,238,255', 2); brilho(meio, cy, 32, '225,238,255', .7); } }
    const comAnjo = !!m.arcanjo;
    for (const estrela of q.estrelas) { if (estrela.altura !== m.altura && (estrela.altura || m.altura)) continue; const x = xDe(estrela.olhar); if (Math.abs(x - meio) > W) continue; const some = m.tracos && estrela.olhar === m.olhar ? .3 : comAnjo ? .32 : 1; riscar(estrela.tracos, x, cy, raio, COR[estrela.tom], some); if (estrela.dentro && some === 1 && !(m.dentro && estrela.olhar === m.olhar)) escrever(estrela.dentro, x, cy + raio * .06, raio * .34, COR[estrela.tom], .95); }
    const cor = COR[m.tom ?? 'azul'], traco = tempoDoTraco(m), x = meio;
    if (m.tracos && traco) {
      const parte = (t - traco.de) / traco.dura, feitos = ate(m.tracos, parte), respira = parte >= 1 && !parado ? .88 + Math.sin(t * 2.4) * .12 : 1;
      // O caminho todo aparece fraco, para a pessoa riscar junto.
      if (parte < 1) { g.save(); g.setLineDash([3, 7]); g.lineWidth = 1.4; g.strokeStyle = 'rgba(255,255,255,.4)'; for (const pontos of m.tracos) { g.beginPath(); pontos.forEach(([px, py], i) => i ? g.lineTo(x + px * raio, cy + py * raio) : g.moveTo(x + px * raio, cy + py * raio)); g.stroke(); } g.restore(); }
      riscar(feitos, x, cy, raio, cor, respira); const mao = feitos.at(-1)?.at(-1); if (mao && parte > 0 && parte < 1) { const mx = x + mao[0] * raio, my = cy + mao[1] * raio; brilho(mx, my, 46, cor, 1); soltar(mx, my, cor, 3); }
      if (parte >= 1) { const a = suave((t - traco.de - traco.dura) / .8); if (m.dentro) escrever(m.dentro, x, cy + raio * .06, raio * (m.dentro.length > 1 ? .34 : .5), cor, a); const onda = (t - traco.de - traco.dura) / 1.6; if (onda < 1 && !parado) { g.save(); g.globalCompositeOperation = 'lighter'; g.strokeStyle = `rgba(${cor},${(1 - onda) * .7})`; g.lineWidth = 3; g.beginPath(); g.arc(x, cy, raio * (.5 + onda * 1.4), 0, TAU); g.stroke(); g.restore(); } }
    } else if (m.dentro) escrever(m.dentro, x, cy + raio * .04, raio * .6, cor, suave((t - VIRAR * .7) / 1));
    miniMapa(q, camera, t); voarFaiscas(dt);
  };
  /** O templo de cima, pequeno: onde se está e para onde se olha. O leste fica no alto. */
  const miniMapa = (q: Quadro, camera: number, t: number) => {
    const r = 19, x = W - r - 20, y = 84; g.save(); g.fillStyle = 'rgba(6,8,22,.62)'; g.beginPath(); g.arc(x, y, r + 9, 0, TAU); g.fill(); g.lineWidth = 1.5; g.strokeStyle = 'rgba(255,233,184,.4)'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.stroke();
    const angulo = (lado: number) => lado * TAU / 4 - TAU / 4, arco = (de: number, fim: number) => { g.lineWidth = 2.6; g.strokeStyle = 'rgba(210,230,255,.95)'; g.beginPath(); g.arc(x, y, r, angulo(de), angulo(fim), fim < de); g.stroke(); };
    q.arcos.forEach(passado => arco(passado.de, passado.ate)); if (q.momento.arco) arco(q.de, camera);
    for (const estrela of q.estrelas) { const a = angulo(estrela.olhar); g.fillStyle = `rgb(${COR[estrela.tom]})`; g.beginPath(); g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, 3, 0, TAU); g.fill(); }
    if (q.momento.tracos && t > VIRAR) { const a = angulo(camera); g.fillStyle = `rgb(${COR[q.momento.tom ?? 'azul']})`; g.beginPath(); g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, 3, 0, TAU); g.fill(); }
    g.translate(x, y); g.rotate(camera * TAU / 4); g.fillStyle = '#ffe9b8'; g.beginPath(); g.moveTo(0, -9); g.lineTo(5, 5); g.quadraticCurveTo(0, 2, -5, 5); g.fill(); g.restore();
  };

  const alvoDoCorpo = (m: Momento, t: number): Corpo => { const poses = m.poses ?? ['repouso'], cada = m.seg / poses.length, i = parado ? poses.length - 1 : Math.min(poses.length - 1, Math.floor(Math.max(0, t) / cada)), atual = POSES[poses[i]], antes = i ? POSES[poses[i - 1]] : corpoAntes, k = parado ? 1 : suave((t - i * cada) / .9); return { cd: junta(antes.cd, atual.cd, k), md: junta(antes.md, atual.md, k), ce: junta(antes.ce, atual.ce, k), me: junta(antes.me, atual.me, k), cabeca: junta(antes.cabeca, atual.cabeca, k), mao: entre(antes.mao ?? 1, atual.mao ?? 1, k) }; };
  const figura = (cx: number, topo: number, u: number, c: Corpo, escura = false) => {
    const p = ([x, y]: Par): Par => [cx + x * u, topo + y * u], barra = 6.5;
    const pano = g.createLinearGradient(cx - u * 1.7, 0, cx + u * 1.7, 0); (escura ? ['#1b1e48', '#3d4286', '#4e549e', '#363b7a', '#161838'] : ['#5d628f', '#d9dcf0', '#ffffff', '#c3c7e2', '#4a4e7c']).forEach((cor, n) => pano.addColorStop([0, .35, .52, .72, 1][n], cor));
    g.fillStyle = 'rgba(3,4,14,.5)'; g.beginPath(); g.ellipse(cx, topo + barra * u, u * 1.9, u * .3, 0, 0, TAU); g.fill();
    g.fillStyle = pano; g.beginPath(); g.moveTo(...p([-.42, -.2])); g.bezierCurveTo(...p([-1.3, -.1]), ...p([-1.12, .9]), ...p([-.92, 2.2])); g.bezierCurveTo(...p([-1.02, 4]), ...p([-1.3, 5.6]), ...p([-1.5, barra])); g.quadraticCurveTo(...p([0, barra + .32]), ...p([1.5, barra])); g.bezierCurveTo(...p([1.3, 5.6]), ...p([1.02, 4]), ...p([.92, 2.2])); g.bezierCurveTo(...p([1.12, .9]), ...p([1.3, -.1]), ...p([.42, -.2])); g.fill();
    g.strokeStyle = 'rgba(80,84,130,.45)'; g.lineWidth = u * .05; for (const s of [-.8, -.45, -.1, .28, .66]) { g.beginPath(); g.moveTo(...p([s * .8, 2.7])); g.quadraticCurveTo(...p([s * 1.05, 4.6]), ...p([s * 1.55, barra])); g.stroke(); }
    g.strokeStyle = '#c23a34'; g.lineWidth = u * .16; g.beginPath(); g.moveTo(...p([-.92, 2.2])); g.quadraticCurveTo(...p([0, 2.42]), ...p([.92, 2.2])); g.stroke(); g.lineWidth = u * .1; g.beginPath(); g.moveTo(...p([.2, 2.34])); g.lineTo(...p([.3, 3.7])); g.stroke();
    const [baixa, lado] = c.cabeca, cabeca = p([lado * 1.4, -1.12 + baixa]), [hx, hy] = cabeca;
    g.save(); g.translate(hx, hy); g.rotate(lado * .9); g.translate(-hx, -hy);
    g.fillStyle = escura ? '#8087c8' : '#7f84b4'; g.beginPath(); g.ellipse(hx, hy - u * .03, u * .64, u * .8, 0, 0, TAU); g.fill(); g.fillStyle = pano; g.beginPath(); g.ellipse(hx, hy, u * .59, u * .75, 0, 0, TAU); g.fill();
    const fy = hy + u * (.1 + baixa * .5), rosto = g.createRadialGradient(hx - u * .08, fy - u * .1, 0, hx, fy, u * .56); rosto.addColorStop(0, '#f2cfa2'); rosto.addColorStop(.7, '#d9a878'); rosto.addColorStop(1, '#8d6248'); g.fillStyle = rosto; g.beginPath(); g.ellipse(hx, fy, u * .38, u * .5, 0, 0, TAU); g.fill();
    // Olhos fechados e uma boca quieta.
    g.strokeStyle = 'rgba(74,42,34,.85)'; g.lineWidth = Math.max(1, u * .045); g.lineCap = 'round'; for (const s of [-1, 1]) { g.beginPath(); g.arc(hx + s * u * .16, fy - u * .05, u * .085, .25, Math.PI - .25); g.stroke(); } g.beginPath(); g.arc(hx, fy + u * .2, u * .07, .4, Math.PI - .4); g.stroke(); g.restore();
    // As mangas: um pano só, do ombro ao punho, mais largo na boca.
    for (const [l, cotovelo, mao] of [[-1, c.ce, c.me], [1, c.cd, c.md]] as const) {
      const ombro: Par = [l * .72, .2], em = (k: number): Par => { const a = junta(ombro, cotovelo, k), b = junta(cotovelo, mao, k); return junta(a, b, k * k * .25 + k * .75); }, eixo = Array.from({ length: 13 }, (_, n) => em(n / 12 * .9));
      const bordas = eixo.map((ponto, n) => { const [ax, ay] = eixo[Math.max(0, n - 1)], [bx, by] = eixo[Math.min(12, n + 1)], tamanho = Math.hypot(bx - ax, by - ay) || 1, largo = n < 2 ? .34 : .29 + (n / 12) ** 2 * .17; return [ponto, [-(by - ay) / tamanho * largo, (bx - ax) / tamanho * largo]] as const; });
      const contorno = () => { g.beginPath(); bordas.forEach(([[x, y], [nx, ny]], n) => { const [a, b] = p([x + nx, y + ny]); if (n) g.lineTo(a, b); else g.moveTo(a, b); }); [...bordas].reverse().forEach(([[x, y], [nx, ny]]) => g.lineTo(...p([x - nx, y - ny]))); g.closePath(); };
      const [mx, my] = p(mao), [px, py] = p(eixo[12]), r = u * .2 * (c.mao ?? 1); g.fillStyle = '#e2b487'; g.strokeStyle = 'rgba(96,58,44,.75)'; g.lineWidth = Math.max(.8, u * .035); g.beginPath(); g.ellipse(mx, my, r, r * 1.25, Math.atan2(my - py, mx - px) + TAU / 4, 0, TAU); g.fill(); g.stroke();
      const [ox, oy] = p(ombro), tinta = g.createLinearGradient(ox, oy, px + .5, py); (escura ? ['#3a3f80', '#5a60ac', '#343974'] : ['#c9cde6', '#f3f4fd', '#b9bedd']).forEach((cor, n) => tinta.addColorStop(n / 2, cor)); g.save(); g.shadowColor = 'rgba(20,22,60,.55)'; g.shadowBlur = u * .22; g.shadowOffsetY = u * .08; g.fillStyle = tinta; contorno(); g.fill(); g.restore();
      const [[fx, fy2], [nx, ny]] = bordas[12]; g.strokeStyle = '#e3b85c'; g.lineWidth = Math.max(1.4, u * .1); g.beginPath(); g.moveTo(...p([fx + nx, fy2 + ny])); g.lineTo(...p([fx - nx, fy2 - ny])); g.stroke();
    }
  };
  const correr = (fluxo: Fluxo, t: number, cx: number, topo: number, u: number) => {
    // Seis segundos para soltar, quatro para inspirar, como a figura respira.
    const ciclo = t % 10, solta = ciclo < 6, k = solta ? suave(ciclo / 6) : suave((ciclo - 6) / 4), alto = topo - 2.2 * u, chao = topo + 6.4 * u;
    if (fluxo === 'respiro') { brilho(cx, topo + u, u * (3.2 + (solta ? 1 - k : k) * 2.6), LUZ_BRANCA, .34); return; }
    if (fluxo === 'fonte') { for (let i = 0; i < 46; i++) { const f = (t * .16 + i / 46) % 1, l = i % 2 ? 1 : -1, abre = (.7 + (i * 7 % 10) / 10 * 1.6) * u; if (f < .4) brilho(cx + Math.sin(i * 9) * u * .12, entre(chao, alto, f / .4), 11, LUZ_BRANCA, .7); else { const q = (f - .4) / .6; brilho(cx + l * abre * Math.sin(q * Math.PI * .62) * 1.5, alto - Math.sin(q * Math.PI) * u * .6 + q * q * (chao - alto), 12, '255,226,150', .7 * (1 - q * .4)); } } return; }
    const largo = fluxo === 'lados' ? 2.7 * u : 1.25 * u, meio = (alto + chao) / 2, alt = (chao - alto) / 2;
    g.save(); g.strokeStyle = 'rgba(255,240,200,.2)'; g.lineWidth = 2; g.beginPath(); g.ellipse(cx, meio, largo, alt, 0, 0, TAU); g.stroke(); g.restore();
    // Desce por um lado ao soltar e sobe pelo outro ao inspirar. O lado esquerdo de quem faz é o esquerdo da tela.
    for (let i = 0; i < 16; i++) { const atras = i * .05, q = Math.max(0, k - atras), a = solta ? -TAU / 4 - q * TAU / 2 : TAU / 4 - q * TAU / 2, frente = fluxo === 'frente' ? solta ? 1.25 : .7 : 1; brilho(cx + Math.cos(a) * largo, meio + Math.sin(a) * alt, (20 - i) * frente, '255,232,170', (.85 - i * .045) * (fluxo === 'frente' && !solta ? .6 : 1)); }
  };
  const corpoNaTela = (q: Quadro, t: number, dt: number) => {
    const m = q.momento, img = soCorpo ? null : foto('lado-leste'), coluna = m.eixo === 'coluna';
    if (!soCorpo) { const altura = H * .84, largura = altura * 800 / 996; if (img) { g.save(); g.globalAlpha = .34; g.drawImage(img, W / 2 - largura / 2, 0, largura, altura); if (largura < W) { g.drawImage(img, W / 2 - largura * 1.5, 0, largura, altura); g.drawImage(img, W / 2 + largura / 2, 0, largura, altura); } g.restore(); } const veu = g.createRadialGradient(W / 2, H * .32, 0, W / 2, H * .32, H * .6); veu.addColorStop(0, 'rgba(24,24,66,.25)'); veu.addColorStop(1, 'rgba(6,7,20,.95)'); g.fillStyle = veu; g.fillRect(0, 0, W, H); }
    const fundo = Math.max(H * .42, Math.min(H * .7, livre || H * .6)), u = soCorpo ? Math.min(H / 9.9, W / 8.2) : Math.min((fundo - 50) / 9.3, W / 8), cx = W / 2, topo = soCorpo ? u * 3 : 50 + u * 2.7, p = ([x, y]: Par): Par => [cx + x * u, topo + y * u];
    corpo = alvoDoCorpo(m, t); const pelaFrente = m.fluxo === 'frente' && t % 10 < 6; if (m.fluxo === 'frente' && !pelaFrente) correr(m.fluxo, t, cx, topo, u); brilho(cx, topo + u * .5, u * 5, LUZ_BRANCA, .13); figura(cx, topo, u, corpo, coluna);
    // As luzes do corpo: as de antes, inteiras, e as deste passo, uma a uma.
    const novas = m.luzes ?? [], cada = m.seg / Math.max(1, novas.length > 1 ? novas.length : 2), forca = (i: number) => parado ? 1 : suave((t - (novas.length > 1 ? i * cada : .5) - .3) / 1.1), acesas = new Map<Luz, number>(q.luzes.map(luz => [luz, 1])); novas.forEach((luz, i) => acesas.set(luz, Math.max(acesas.get(luz) ?? 0, forca(i)))); const tem = (luz: Luz) => acesas.get(luz) ?? 0;
    const raioDeLuz = (a: Par, b: Par, k: number, grossura = 1) => { if (k <= 0) return; const [ax, ay] = p(a), [bx, by] = p(junta(a, b, k)); g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round'; for (const [l, f] of [[.5, .1], [.22, .24], [.06, .9]]) { g.lineWidth = l * u * grossura; g.strokeStyle = `rgba(${LUZ_BRANCA},${f})`; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke(); } g.restore(); };
    if (m.eixo === 'cruz') { const pose = m.poses?.[0], inteira = m.tudo || (pose === 'cruz' || pose === 'osiris-vivo') && !novas.length; if (inteira) { const k = parado ? 1 : suave(t / 1.4); raioDeLuz([0, -2.3], [0, 6.2], k); raioDeLuz([-3.4, .12], [3.4, .12], k); } else { if (tem('testa')) raioDeLuz([0, -2.6], LUGAR.testa, tem('testa')); raioDeLuz(LUGAR.testa, LUGAR.pes, Math.max(tem('pes'), tem('yesod'))); raioDeLuz(LUGAR['ombro-direito'], LUGAR['ombro-esquerdo'], tem('ombro-esquerdo')); } }
    if (coluna) { const ordem: Luz[] = ['kether', 'daath', 'tiphareth', 'yesod', 'malkuth']; for (let i = 1; i < 5; i++) raioDeLuz(LUGAR[ordem[i - 1]], LUGAR[ordem[i]], tem(ordem[i]), .7); if (m.fluxo && m.fluxo !== 'respiro' || !novas.length && !m.fluxo && q.luzes.length === 0) ordem.forEach(luz => acesas.set(luz, 1)); }
    acesas.forEach((a, luz) => { const [x, y] = p(LUGAR[luz]), cor = COR_DA_LUZ[luz] ?? LUZ_BRANCA, pulsa = parado ? 1 : 1 + Math.sin(t * 2.2 + y) * .07, r = u * (COR_DA_LUZ[luz] ? .56 : .19) * pulsa; brilho(x, y, r * (COR_DA_LUZ[luz] ? 3 : 4.4), cor, a * .6); g.save(); g.globalAlpha = a * .9; const bola = g.createRadialGradient(x - r * .25, y - r * .3, 0, x, y, r); bola.addColorStop(0, '#fff'); bola.addColorStop(.55, `rgba(${cor},.92)`); bola.addColorStop(1, `rgba(${cor},.25)`); g.fillStyle = bola; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.restore(); });
    if (m.fluxo && (m.fluxo !== 'frente' || pelaFrente)) correr(m.fluxo, t, cx, topo, u);
    const pose = m.poses?.at(-1), firme = parado ? 1 : suave((t - 1) / 1);
    if (pose === 'fogo' || pose === 'agua') { const [x, y] = p([0, pose === 'fogo' ? -2.7 : 1.35]), s = pose === 'fogo' ? 1 : -1; riscar([[[0, -s], [.87, s * .5], [-.87, s * .5], [0, -s]]], x, y, u * .8, COR[pose], firme); }
    if (pose === 'entrar') for (const mao of [corpo.md, corpo.me]) { const [x, y] = p(mao); brilho(x, y, u * (1.05 + (parado ? 0 : Math.sin(t * 3) * .2)), LUZ_BRANCA, firme * .6); }
    if (m.tudo) { // As quatro estrelas em volta: a de trás é menor e a da frente, maior.
      const cinco = [pentagrama('terra', 'banir')], cor = COR[q.estrelas.at(-1)?.tom ?? 'azul'], k = parado ? 1 : suave(t / 1.6), cruzes = q.estrelas.at(-1)?.tracos.length === 3 ? q.estrelas.at(-1)!.tracos : cinco; for (const [x, y, r, a] of [[0, -4.1, .75, .75], [3.5, 2.6, 1.05, .95], [-3.5, 2.6, 1.05, .95], [0, 5.3, 1.3, .55]]) { const [px, py] = p([x, y]); riscar(cruzes, px, py, u * r, cor, a * k); }
      if (cruzes === cinco) { const [x, y] = p([0, .95]); riscar(hexagrama('saturno', 'invocar'), x, y, u * .8, COR.ouro, k); }
    }
    voarFaiscas(dt);
  };
  const desenhar = (agora: number) => {
    if (!W) return; g.clearRect(0, 0, W, H); if (!quadro) return; const t = parado ? 60 : (agora - inicio) / 1000, dt = Math.min(.05, (agora - ultimo) / 1000); ultimo = agora;
    if (quadro.momento.olhar !== undefined && !quadro.momento.poses && !soCorpo) templo(quadro, t, dt); else corpoNaTela(quadro, t, dt);
    if (!soCorpo) { const de = livre || H * .5, veu = g.createLinearGradient(0, de - 60, 0, H), cheio = Math.min(.9, 72 / (H - de + 60)); veu.addColorStop(0, 'rgba(6,7,18,0)'); veu.addColorStop(cheio, 'rgba(6,7,18,.8)'); veu.addColorStop(1, 'rgba(6,7,18,.96)'); g.fillStyle = veu; g.fillRect(0, de - 60, W, H); }
  };
  const andar = (agora: number) => { pedido = 0; if (!vivo) return; desenhar(agora); if (!document.hidden) pedido = requestAnimationFrame(andar); };
  const acordar = () => { if (!parado && vivo && !document.hidden && !pedido) pedido = requestAnimationFrame(andar); };
  const olho = new ResizeObserver(medir); olho.observe(tela); document.addEventListener('visibilitychange', acordar); medir(); acordar();
  return {
    mostrar(novo, ate) { corpoAntes = corpo; quadro = novo; livre = ate ?? 0; inicio = performance.now(); if (parado) desenhar(inicio); },
    desmontar() { vivo = false; cancelAnimationFrame(pedido); olho.disconnect(); document.removeEventListener('visibilitychange', acordar); },
  };
}
