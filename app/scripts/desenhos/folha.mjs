/** Folha de prova: todas as imagens de uma pasta numa só, sobre o fundo do app. Uso: node scripts/desenhos/folha.mjs pasta saida.png [colunas] [lado] */
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
const [pasta, saida, colunas = 8, lado = 190] = process.argv.slice(2), n = Number(colunas), L = Number(lado);
const nomes = readdirSync(pasta).filter(nome => /\.(png|webp)$/.test(nome)).sort(), linhas = Math.ceil(nomes.length / n);
const pecas = await Promise.all(nomes.map(async (nome, i) => ({ input: await sharp(join(pasta, nome)).resize(L - 14, L - 14).png().toBuffer(), left: (i % n) * L + 7, top: Math.floor(i / n) * (L + 18) })));
const rotulos = nomes.map((nome, i) => `<text x="${(i % n) * L + L / 2}" y="${Math.floor(i / n) * (L + 18) + L + 4}" text-anchor="middle" font-size="12" font-family="Arial" fill="#d8c48a">${nome.replace(/\.\w+$/, '')}</text>`).join('');
await sharp({ create: { width: n * L, height: linhas * (L + 18), channels: 3, background: '#0d1424' } }).composite([...pecas, { input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${n * L}" height="${linhas * (L + 18)}">${rotulos}</svg>`), left: 0, top: 0 }]).png().toFile(saida);
