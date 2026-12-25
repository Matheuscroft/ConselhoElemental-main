/**
 * Prepara as gravuras de Louis Le Breton (Dictionnaire Infernal, 1863, em domínio público): tira a borda vazia, acerta o papel e dá um tom só a todas.
 * O desenho não é mexido. Os arquivos vêm da categoria "Drawings of demons from Dictionnaire Infernal, 6th edition", do Wikimedia Commons,
 * salvos numa pasta com o id do espírito (`stolas.jpg`; a segunda gravura termina em `-2`).
 * Uso: node scripts/desenhos/gravuras.mjs pasta [pasta-de-saida]
 */
import { mkdir, readdir, stat } from 'node:fs/promises';
import { join, parse } from 'node:path';
import sharp from 'sharp';

const [entrada, saida = 'public/compendio/gravuras'] = process.argv.slice(2), TINTA = [38, 26, 18], PAPEL = [236, 219, 184];
await mkdir(saida, { recursive: true });
let total = 0, pesado = 0;
for (const arquivo of (await readdir(entrada)).filter(nome => /\.(png|jpe?g)$/i.test(nome)).sort()) {
  const cinza = await sharp(join(entrada, arquivo)).flatten({ background: '#fff' }).greyscale().normalise({ lower: 2, upper: 80 }).png().toBuffer();
  const cortada = await sharp(cinza).trim({ background: '#fff', threshold: 70 }).toBuffer().catch(() => cinza);
  const { data, info } = await sharp(cortada).resize(440, 560, { fit: 'inside', withoutEnlargement: true }).greyscale().raw().toBuffer({ resolveWithObject: true });
  const cor = Buffer.alloc(info.width * info.height * 3);
  for (let i = 0; i < info.width * info.height; i++) for (let c = 0; c < 3; c++) cor[i * 3 + c] = TINTA[c] + (PAPEL[c] - TINTA[c]) * data[i * info.channels] / 255;
  const destino = join(saida, `${parse(arquivo).name}.webp`);
  await sharp(cor, { raw: { width: info.width, height: info.height, channels: 3 } }).extend({ top: 14, bottom: 14, left: 14, right: 14, background: { r: PAPEL[0], g: PAPEL[1], b: PAPEL[2] } }).webp({ quality: 58, effort: 6 }).toFile(destino);
  total++; pesado += (await stat(destino)).size;
}
console.log(`${total} gravuras, ${(pesado / 1024).toFixed(0)} KB`);
