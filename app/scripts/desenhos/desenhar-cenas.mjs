/** Pinta as cenas da página da Bruxaria em `public/compendio/bruxaria/cenas` ou, com `--wicca`, `--alquimia`, `--teosofia`, `--budismo`, `--hinduismo`, `--nordica`, `--taoismo` ou `--caos`, as de cada uma dessas páginas, em `public/compendio/<nome>/cenas`. Antes, as peças: `desenhar-pedras.mjs --bruxaria`, `--alquimia` e `--budismo`. Uso: node scripts/desenhos/desenhar-cenas.mjs [--wicca|--alquimia|--teosofia|--budismo|--hinduismo|--nordica|--taoismo|--caos] [ids…] [--prova pasta] */
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import puppeteer from 'puppeteer';
import sharp from 'sharp';
import { CENAS as DA_BRUXARIA } from './cenas-da-bruxaria.mjs';
import { CENAS_DO_BUDISMO } from './cenas-do-budismo.mjs';
import { CENAS_DO_HINDUISMO } from './cenas-do-hinduismo.mjs';
import { CENAS_DA_NORDICA } from './cenas-da-nordica.mjs';
import { CENAS_DA_ALQUIMIA } from './cenas-da-alquimia.mjs';
import { CENAS_DA_TEOSOFIA } from './cenas-da-teosofia.mjs';
import { CENAS_DO_TAOISMO } from './cenas-do-taoismo.mjs';
import { CENAS_DA_WICCA } from './cenas-da-wicca.mjs';

const args = process.argv.slice(2), prova = args.includes('--prova') ? args[args.indexOf('--prova') + 1] : null;
const ids = args.filter(arg => !arg.startsWith('--') && arg !== prova), wicca = args.includes('--wicca'), alquimia = args.includes('--alquimia'), teosofia = args.includes('--teosofia'), nordica = args.includes('--nordica'), hinduismo = nordica || args.includes('--hinduismo'), budismo = hinduismo || args.includes('--budismo'), taoismo = args.includes('--taoismo'), caos = args.includes('--caos'), CENAS = caos ? null : taoismo ? CENAS_DO_TAOISMO : nordica ? CENAS_DA_NORDICA : hinduismo ? CENAS_DO_HINDUISMO : budismo ? CENAS_DO_BUDISMO : teosofia ? CENAS_DA_TEOSOFIA : alquimia ? CENAS_DA_ALQUIMIA : wicca ? CENAS_DA_WICCA : DA_BRUXARIA, pasta = prova ?? `public/compendio/${caos ? 'caos' : taoismo ? 'taoismo' : nordica ? 'nordica' : hinduismo ? 'hinduismo' : budismo ? 'budismo' : teosofia ? 'teosofia' : alquimia ? 'alquimia' : wicca ? 'wicca' : 'bruxaria'}/cenas`;
await mkdir(pasta, { recursive: true });
// Sem a margem vazia, a sombra encosta no pé de cada peça.
const ler = nome => readFile(new URL(nome, import.meta.url), 'utf8'), fotos = {};
for (const origem of ['public/altar', 'public/compendio/ervas', 'public/compendio/pedras', 'public/compendio/bruxaria', ...(alquimia ? ['public/compendio/alquimia'] : []), ...(budismo ? ['public/compendio/budismo', 'public/compendio/alquimia'] : []), ...(hinduismo ? ['public/compendio/hinduismo'] : []), ...(nordica ? ['public/compendio/nordica'] : [])]) for (const nome of await readdir(origem)) if (nome.endsWith('.webp')) fotos[nome.slice(0, -5)] = `data:image/png;base64,${(await sharp(join(origem, nome)).trim().png().toBuffer()).toString('base64')}`;
const navegador = await puppeteer.launch({ headless: true, args: ['--disable-gpu'] });
try {
  const pagina = await navegador.newPage(); pagina.on('pageerror', erro => console.log('ERRO', erro.message));
  await pagina.addScriptTag({ content: `{${(await ler('./ervas.mjs')).replace(/^export /gm, '')}\nwindow.criarPincel = criarPincel;}` });
  await pagina.addScriptTag({ content: `{${(await ler('./cenas-da-bruxaria.mjs')).replace(/^export /gm, '')}\nObject.assign(window, { criarCenario, CENAS, fogueira, lenha });}` });
  if (wicca) await pagina.addScriptTag({ content: `{${(await ler('./cenas-da-wicca.mjs')).replace(/^export /gm, '')}\nwindow.CENAS = CENAS_DA_WICCA;}` });
  if (alquimia || budismo) await pagina.addScriptTag({ content: `{${(await ler('./cenas-da-alquimia.mjs')).replace(/^export /gm, '')}\nwindow.CENAS = CENAS_DA_ALQUIMIA; Object.assign(window, { sol, raios, pedra, chao, solto, pena, ave, parede });}` });
  if (budismo) await pagina.addScriptTag({ content: `{${(await ler('./cenas-do-budismo.mjs')).replace(/^export /gm, '')}\nwindow.CENAS = CENAS_DO_BUDISMO; Object.assign(window, { cerejeira, figueira, serras, folhaDagua, aneis, bambuzal, varanda, chuva, degraus, reflexo });}` });
  if (hinduismo) await pagina.addScriptTag({ content: `{${(await ler('./cenas-do-hinduismo.mjs')).replace(/^export /gm, '')}\nwindow.CENAS = CENAS_DO_HINDUISMO; Object.assign(window, { neve });}` });
  if (nordica) await pagina.addScriptTag({ content: `{${(await ler('./cenas-da-nordica.mjs')).replace(/^export /gm, '')}\nwindow.CENAS = CENAS_DA_NORDICA;}` });
  if (teosofia) await pagina.addScriptTag({ content: `{${(await ler('./cenas-da-teosofia.mjs')).replace(/^export /gm, '')}\nwindow.CENAS = CENAS_DA_TEOSOFIA;}` });
  if (taoismo) await pagina.addScriptTag({ content: `{${(await ler('./cenas-do-taoismo.mjs')).replace(/^export /gm, '')}\nwindow.CENAS = CENAS_DO_TAOISMO;}` });
  // O caos usa a figura e as luzes da Teosofia, e por isso os dois arquivos entram no mesmo bloco.
  if (caos) await pagina.addScriptTag({ content: `{${`${await ler('./cenas-da-teosofia.mjs')}\n${await ler('./cenas-do-caos.mjs')}`.replace(/^export /gm, '')}\nwindow.CENAS = CENAS_DO_CAOS;}` });
  await pagina.evaluate(async fotos => { window.FOTOS = {}; await Promise.all(Object.entries(fotos).map(async ([nome, url]) => { const foto = new Image(); foto.src = url; await foto.decode(); window.FOTOS[nome] = foto; })); }, fotos);
  for (const id of ids.length ? ids : await pagina.evaluate(() => Object.keys(window.CENAS))) {
    const inicio = Date.now(), dados = await pagina.evaluate(id => {
      const { w, h, pintar } = window.CENAS[id], tela = document.createElement('canvas'); tela.width = w; tela.height = h; const g = tela.getContext('2d'), pincel = window.criarPincel(g);
      pincel.semear([...id].reduce((soma, letra) => soma * 31 + letra.charCodeAt(0) | 0, 7) >>> 1 || 1); pintar(window.criarCenario(g, w, h, window.FOTOS, pincel)); return tela.toDataURL('image/png').split(',')[1];
    }, id);
    const pronta = await sharp(Buffer.from(dados, 'base64')).resize({ width: /^(forma|olhar|imortal)-/.test(id) ? 600 : 960 }).webp({ quality: 78, effort: 6 }).toBuffer();
    await writeFile(join(pasta, `${id}.webp`), pronta); console.log(id, `${Date.now() - inicio} ms`, `${(pronta.length / 1024).toFixed(1)} KB`);
  }
} finally { await navegador.close(); }
