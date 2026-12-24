/** Desenha as ervas do Compêndio em `public/compendio/ervas`. Uso: node scripts/desenhos/desenhar-ervas.mjs [ids…] [--prova pasta] */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import puppeteer from 'puppeteer';
import sharp from 'sharp';
import { ERVAS } from './ervas.mjs';

const args = process.argv.slice(2), prova = args.includes('--prova') ? args[args.indexOf('--prova') + 1] : null;
const ids = args.filter(arg => !arg.startsWith('--') && arg !== prova), pasta = prova ?? 'public/compendio/ervas';
await mkdir(pasta, { recursive: true });
const navegador = await puppeteer.launch({ headless: true }), pagina = await navegador.newPage();
await pagina.addScriptTag({ content: (await readFile(new URL('./ervas.mjs', import.meta.url), 'utf8')).replace(/^export function/gm, 'function').replace(/^export const ERVAS/m, 'window.ERVAS') });
for (const id of ids.length ? ids : Object.keys(ERVAS)) {
  const dados = await pagina.evaluate(id => {
    // Folga em volta: o que passar do quadro ainda aparece, e o corte vem depois.
    const tela = document.createElement('canvas'); tela.width = tela.height = 1400; const g = tela.getContext('2d', { willReadFrequently: true }); g.translate(200, 200);
    const pincel = criarPincel(g); pincel.semear([...id].reduce((soma, letra) => soma * 31 + letra.charCodeAt(0) | 0, 7) >>> 1 || 1); window.ERVAS[id](pincel); return tela.toDataURL('image/png').split(',')[1];
  }, id);
  const cortada = await sharp(Buffer.from(dados, 'base64')).trim({ background: { r: 0, g: 0, b: 0, alpha: 0 }, threshold: 40 }).toBuffer();
  const justa = sharp(cortada).resize(304, 304, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).extend({ top: 8, bottom: 8, left: 8, right: 8, background: { r: 0, g: 0, b: 0, alpha: 0 } });
  const pronta = await justa.webp({ quality: 84, alphaQuality: 90, effort: 6 }).toBuffer();
  await writeFile(join(pasta, `${id}.webp`), pronta); console.log(id, `${(pronta.length / 1024).toFixed(1)} KB`);
}
await navegador.close();
