/**
 * Copia os 80 selos da Goécia das pranchas do livro: acha cada anel, tira o papel e guarda só a tinta, em ouro. Nada é redesenhado.
 * Fonte: "The Lesser Key of Solomon, Goetia" (Mathers e Crowley, 1904), na reimpressão de 1916 do Internet Archive, item
 * `lesserkeyofsolom00dela`, páginas n7 a n10 (`https://archive.org/download/lesserkeyofsolom00dela/page/n7_w4000.jpg`), salvas como p7.jpg a p10.jpg.
 * Uso: node scripts/desenhos/selos.mjs pasta-das-paginas [pasta-de-saida]
 */
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';

/** Pela ordem das figuras do livro. Quem tem dois selos aparece duas vezes seguidas. */
const FIGURAS = `bael agares vassago samigina marbas valefor amon barbatos paimon paimon buer gusion sitri beleth beleth leraje leraje eligos zepar botis bathin bathin sallos purson
marax ipos aim naberius glasya-labolas bune bune ronove berith astaroth forneus foras asmoday gaap furfur marchosias stolas phenex halphas malphas raum focalor vepar vepar sabnock shax vine bifrons vual vual haagenti crocell furcas balam alloces camio
murmur orobas gremory ose amy orias vapula zagan valac andras haures andrealphus cimeies amdusias belial decarabia seere seere dantalion andromalius`.split(/\s+/);
const nome = figura => { const id = FIGURAS[figura - 1]; return FIGURAS[figura - 2] === id ? `${id}-2` : id; };
const doze = (primeira, passo) => Array.from({ length: 24 }, (_, i) => primeira + Math.floor(i / 4) * passo + i % 4);
const PAGINAS = { 7: doze(1, 4), 8: doze(25, 8), 9: doze(29, 8), 10: [73, 74, 75, 76, 77, 78, 79, 80] };
const LADO = 360, OURO = [226, 184, 96];

/** O papel manchado some e o traço fica cheio, com a beira macia. */
const firme = v => { const q = Math.min(1, Math.max(0, (v - .3) / .4)); return q * q * (3 - 2 * q); };
/** O raio do último anel: onde a volta inteira ainda é tinta. As linhas da moldura só cruzam um pedaço dela. */
function borda(tinta, W, x, y, r) {
  let ultimo = r;
  for (let raio = r * .97; raio < r * 1.1; raio++) {
    let soma = 0; for (let i = 0; i < 360; i++) { const a = i * Math.PI / 180; let perto = 0; for (const d of [-3, 0, 3]) perto = Math.max(perto, tinta[Math.round(y + (raio + d) * Math.sin(a)) * W + Math.round(x + (raio + d) * Math.cos(a))] ?? 0); soma += perto > .4 ? 1 : 0; }
    if (soma > 190) ultimo = raio;
  }
  return Math.ceil(ultimo + 5);
}
/** Apaga os pedaços soltos encostados na beira: são da moldura da página, e não do selo. */
function semMoldura(recorte, lado) {
  const meio = lado / 2, visto = new Uint8Array(lado * lado);
  for (let inicio = 0; inicio < visto.length; inicio++) {
    if (visto[inicio] || recorte[inicio * 4 + 3] < 40) continue;
    const parte = [inicio]; let perto = Infinity; visto[inicio] = 1;
    for (let a = 0; a < parte.length; a++) {
      const p = parte[a], x = p % lado, y = (p - x) / lado; perto = Math.min(perto, Math.hypot(x - meio, y - meio));
      for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const q = (y + j) * lado + x + i; if (x + i >= 0 && x + i < lado && y + j >= 0 && y + j < lado && !visto[q] && recorte[q * 4 + 3] >= 40) { visto[q] = 1; parte.push(q); } }
    }
    if (perto > meio * .955 && parte.length < lado * 3) for (const p of parte) recorte[p * 4 + 3] = 0;
  }
}

const [entrada, saida = 'public/compendio/selos'] = process.argv.slice(2);
await mkdir(saida, { recursive: true });
let total = 0, pesado = 0;
for (const [pagina, figuras] of Object.entries(PAGINAS)) {
  const arquivo = join(entrada, `p${pagina}.jpg`), cinza = sharp(arquivo).greyscale();
  const { data: px, info: { width: W, height: H } } = await cinza.clone().raw().toBuffer({ resolveWithObject: true });
  const { data: papel } = await sharp(arquivo).greyscale().median(9).blur(60).raw().toBuffer({ resolveWithObject: true });
  // Quanto de tinta há em cada ponto, já sem as manchas do papel.
  const tinta = new Float32Array(W * H); for (let i = 0; i < tinta.length; i++) tinta[i] = Math.min(1, Math.max(0, (.86 - px[i] / papel[i]) / .4));
  // Os brancos entre o anel e o círculo de dentro: um por selo, quase quadrados e do tamanho certo.
  const visto = new Uint8Array(W * H), fila = new Int32Array(W * H), aneis = [];
  for (let inicio = 0; inicio < tinta.length; inicio++) {
    if (visto[inicio] || tinta[inicio] > .35) continue;
    let a = 0, b = 0, x0 = W, x1 = 0, y0 = H, y1 = 0; fila[b++] = inicio; visto[inicio] = 1;
    while (a < b) {
      const p = fila[a++], x = p % W, y = (p - x) / W; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      for (const q of [x > 0 && p - 1, x < W - 1 && p + 1, y > 0 && p - W, y < H - 1 && p + W]) if (q !== false && !visto[q] && tinta[q] <= .35) { visto[q] = 1; fila[b++] = q; }
    }
    const w = x1 - x0, h = y1 - y0;
    if (w > W * .16 && w < W * .24 && Math.abs(w - h) < w * .08 && b > w * h * .1) aneis.push({ x: (x0 + x1) / 2, y: (y0 + y1) / 2, r: (w + h) / 4 });
  }
  // Um selo só por lugar: o maior.
  const unicos = aneis.sort((a, b) => b.r - a.r).filter((anel, i, todos) => !todos.slice(0, i).some(outro => Math.hypot(outro.x - anel.x, outro.y - anel.y) < outro.r * .5)).sort((a, b) => a.y - b.y);
  const emOrdem = []; while (unicos.length) emOrdem.push(...unicos.splice(0, 4).sort((a, b) => a.x - b.x));
  if (emOrdem.length < figuras.length) { console.log(`página ${pagina}: achei ${emOrdem.length} de ${figuras.length}`, emOrdem.map(({ x, y, r }) => [x, y, r].map(Math.round).join(','))); process.exitCode = 1; continue; }
  for (const [i, figura] of figuras.entries()) {
    const { x, y, r } = emOrdem[i], fora = borda(tinta, W, x, y, r), lado = fora * 2, recorte = Buffer.alloc(lado * lado * 4);
    for (let j = 0; j < lado; j++) for (let k = 0; k < lado; k++) {
      const X = Math.round(x - fora + k), Y = Math.round(y - fora + j), longe = Math.hypot(k - fora, j - fora), o = (j * lado + k) * 4;
      recorte[o] = OURO[0]; recorte[o + 1] = OURO[1]; recorte[o + 2] = OURO[2];
      if (X >= 0 && X < W && Y >= 0 && Y < H) recorte[o + 3] = 255 * firme(tinta[Y * W + X]) * Math.min(1, Math.max(0, fora - longe));
    }
    semMoldura(recorte, lado);
    const menor = await sharp(recorte, { raw: { width: lado, height: lado, channels: 4 } }).resize(LADO, LADO).raw().toBuffer();
    // Uma cor só e oito tons de transparência: sem perda, pesa um terço do comum.
    for (let p = 0; p < menor.length; p += 4) { menor.set(OURO, p); menor[p + 3] = Math.round(menor[p + 3] / 255 * 7) / 7 * 255; }
    const pronta = await sharp(menor, { raw: { width: LADO, height: LADO, channels: 4 } }).webp({ lossless: true, effort: 6 }).toBuffer();
    await writeFile(join(saida, `${nome(figura)}.webp`), pronta); total++; pesado += pronta.length;
  }
}
console.log(`${total} selos, ${(pesado / 1024).toFixed(0)} KB`);
