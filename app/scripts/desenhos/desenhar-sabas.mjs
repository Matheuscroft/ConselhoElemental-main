/** Desenha os sabás da Roda do Ano em `public/compendio/sabas`. Uso: node scripts/desenhos/desenhar-sabas.mjs [ids…] [--prova pasta] */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import puppeteer from 'puppeteer';
import sharp from 'sharp';
import { SABAS } from './sabas.mjs';

const args = process.argv.slice(2), prova = args.includes('--prova') ? args[args.indexOf('--prova') + 1] : null;
const ids = args.filter(arg => !arg.startsWith('--') && arg !== prova), pasta = prova ?? 'public/compendio/sabas';
await mkdir(pasta, { recursive: true });
const ler = nome => readFile(new URL(nome, import.meta.url), 'utf8');
const navegador = await puppeteer.launch({ headless: true });
try {
  const pagina = await navegador.newPage();
  // O pincel é o das ervas; daqui vêm só as figuras.
  await pagina.addScriptTag({ content: `{${(await ler('./ervas.mjs')).replace(/^export /gm, '')}\nwindow.criarPincel = criarPincel;}` });
  await pagina.addScriptTag({ content: `{${(await ler('./sabas.mjs')).replace(/^export /gm, '')}\nwindow.SABAS = SABAS;}` });
  for (const id of ids.length ? ids : Object.keys(SABAS)) {
    const dados = await pagina.evaluate(id => {
      // Folga em volta: o que passar do quadro ainda aparece, e o corte vem depois.
      const tela = document.createElement('canvas'); tela.width = tela.height = 1400; const g = tela.getContext('2d', { willReadFrequently: true }); g.translate(200, 200);
      const pincel = window.criarPincel(g); pincel.semear([...id].reduce((soma, letra) => soma * 31 + letra.charCodeAt(0) | 0, 7) >>> 1 || 1); window.SABAS[id](pincel); return tela.toDataURL('image/png').split(',')[1];
    }, id);
    const vazio = { r: 0, g: 0, b: 0, alpha: 0 }, cortada = await sharp(Buffer.from(dados, 'base64')).trim({ background: vazio, threshold: 8 }).toBuffer();
    const pronta = await sharp(cortada).resize(384, 384, { fit: 'contain', background: vazio }).extend({ top: 8, bottom: 8, left: 8, right: 8, background: vazio }).webp({ quality: 84, alphaQuality: 90, effort: 6 }).toBuffer();
    await writeFile(join(pasta, `${id}.webp`), pronta); console.log(id, `${(pronta.length / 1024).toFixed(1)} KB`);
  }
} finally { await navegador.close(); }
