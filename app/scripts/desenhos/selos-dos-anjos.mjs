/**
 * Copia os selos dos anjos dos sete dias (Heptameron) e dos sete espíritos olímpicos (Arbatel), da edição inglesa de Robert Turner, 1655: tira o papel e
 * guarda só a tinta, em ouro. Nada é redesenhado. Fonte: exemplar da Wellcome Collection no Internet Archive, item `b20458563`,
 * `https://archive.org/download/b20458563/page/n113_w3000.jpg`, salvo como 113.jpg.
 * Uso: node scripts/desenhos/selos-dos-anjos.mjs pasta-das-paginas [pasta-de-saida]
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

/** Página e recorte (esquerda, topo, direita, base), em milésimos da largura da página. */
const RECORTES = {
  miguel: [113, 352, 445, 625, 508], gabriel: [115, 382, 662, 668, 732], samael: [117, 340, 862, 588, 942], rafael: [120, 112, 262, 458, 330], sachiel: [122, 92, 572, 362, 640], anael: [124, 134, 700, 472, 768], cassiel: [126, 114, 844, 482, 920],
  aratron: [203, 355, 935, 850, 1168], bethor: [204, 112, 584, 650, 790], phaleg: [205, 384, 252, 846, 490], och: [205, 426, 788, 782, 1050], hagith: [206, 128, 372, 656, 612], ophiel: [206, 238, 786, 560, 1062], phul: [207, 440, 350, 698, 596],
};
const LARGURA = 480, OURO = [226, 184, 96], [entrada, saida = 'public/compendio/anjos'] = process.argv.slice(2), so = process.argv.slice(4);
await mkdir(saida, { recursive: true });
let total = 0;
for (const [nome, [pagina, ...caixa]] of Object.entries(RECORTES)) {
  if (so.length && !so.includes(nome)) continue;
  const arquivo = join(entrada, `${pagina}.jpg`), { width } = await sharp(arquivo).metadata(), [a, b, c, d] = caixa.map(v => Math.round(v / 1000 * width));
  const recorte = await sharp(arquivo).extract({ left: a, top: b, width: c - a, height: d - b }).greyscale().toBuffer();
  const { data: px, info } = await sharp(recorte).blur(1.2).raw().toBuffer({ resolveWithObject: true }), W = info.width, H = info.height, canais = info.channels;
  // O papel é o tom da maioria claro; a impressão do verso fica no meio do caminho e some.
  const tons = Array.from({ length: W * H }, (_, i) => px[i * canais]).sort((x, y) => x - y), papel = tons[Math.floor(tons.length * .7)];
  // As linhas finas do Arbatel pedem mais tolerância.
  const limiar = pagina > 200 ? .74 : .6, cor = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) { const v = Math.min(1, Math.max(0, (limiar - px[i * canais] / papel) / .2)); cor.set(OURO, i * 4); cor[i * 4 + 3] = 255 * v * v * (3 - 2 * v); }
  limpar(cor, W, H, pagina < 200);
  const menor = await sharp(cor, { raw: { width: W, height: H, channels: 4 } }).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 1 }).resize(LARGURA, LARGURA, { fit: 'inside' }).extend({ top: 6, bottom: 6, left: 6, right: 6, background: { r: 226, g: 184, b: 96, alpha: 0 } }).raw().toBuffer({ resolveWithObject: true });
  for (let p = 0; p < menor.data.length; p += 4) { menor.data.set(OURO, p); menor.data[p + 3] = Math.round(menor.data[p + 3] / 255 * 7) / 7 * 255; }
  const pronta = await sharp(menor.data, { raw: menor.info }).webp({ lossless: true, effort: 6 }).toBuffer();
  await writeFile(join(saida, `${nome}.webp`), pronta); total += pronta.length;
}
console.log(`${(total / 1024).toFixed(0)} KB`);

/** Apaga os pontos soltos, sujeira do papel e sobras do verso; e, com `comTexto`, o pé das letras que estão logo acima do selo. */
function limpar(cor, W, H, comTexto) {
  const visto = new Uint8Array(W * H);
  for (let inicio = 0; inicio < visto.length; inicio++) {
    if (visto[inicio] || cor[inicio * 4 + 3] < 30) continue;
    const parte = [inicio]; let base = 0; visto[inicio] = 1;
    for (let k = 0; k < parte.length; k++) { const p = parte[k], x = p % W; base = Math.max(base, (p - x) / W); for (const q of [x > 0 && p - 1, x < W - 1 && p + 1, p >= W && p - W, p < W * (H - 1) && p + W]) if (q !== false && !visto[q] && cor[q * 4 + 3] >= 30) { visto[q] = 1; parte.push(q); } }
    if (parte.length < W * .5 || (comTexto && inicio < W * 3 && base < H * .4)) for (const p of parte) cor[p * 4 + 3] = 0;
  }
}
