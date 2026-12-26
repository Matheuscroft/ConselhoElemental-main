/** Desenha as pedras do Compêndio (`public/compendio/pedras`) ou, com `--altar`, as peças do altar (`public/altar`), ou, com `--bruxaria`, as da página da Bruxaria (`public/compendio/bruxaria`), ou, com `--runas`, as runas (`public/compendio/runas`), ou, com `--budismo`, as do Budismo (`public/compendio/budismo`), ou, com `--hinduismo`, as do Hinduísmo (`public/compendio/hinduismo`), ou, com `--nordica`, as da tradição nórdica (`public/compendio/nordica`), ou, com `--celta`, as da tradição celta (`public/compendio/celta`), ou, com `--popular`, as da magia popular (`public/compendio/popular`), ou, com `--alquimia`, as da Alquimia (`public/compendio/alquimia`). Uso: node scripts/desenhos/desenhar-pedras.mjs [--altar|--bruxaria|--runas|--alquimia] [ids…] [--prova pasta] */
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import puppeteer from 'puppeteer';
import sharp from 'sharp';
import { VERTICE, fragmento } from './estudio.mjs';
import { PECAS_DA_ALQUIMIA } from './alquimia.mjs';
import { PECAS_DO_BUDISMO } from './budismo.mjs';
import { PECAS_DO_HINDUISMO } from './hinduismo.mjs';
import { PECAS_DA_NORDICA } from './nordica.mjs';
import { PECAS_DA_CELTA } from './celta.mjs';
import { PECAS_ELEMENTAIS } from './elemental.mjs';
import { PECAS_POPULARES } from './popular.mjs';
import { PECAS } from './altar.mjs';
import { PECAS_DA_BRUXARIA } from './bruxaria.mjs';
import { PEDRAS } from './pedras.mjs';
import { RUNAS } from './runas.mjs';

const args = process.argv.slice(2), prova = args.includes('--prova') ? args[args.indexOf('--prova') + 1] : null;
const ids = args.filter(arg => !arg.startsWith('--') && arg !== prova), altar = args.includes('--altar'), bruxaria = args.includes('--bruxaria'), runas = args.includes('--runas'), alquimia = args.includes('--alquimia'), budismo = args.includes('--budismo'), hinduismo = args.includes('--hinduismo'), nordica = args.includes('--nordica'), celta = args.includes('--celta'), elemental = args.includes('--elemental'), popular = args.includes('--popular'), FORMAS = popular ? PECAS_POPULARES : elemental ? PECAS_ELEMENTAIS : celta ? PECAS_DA_CELTA : nordica ? PECAS_DA_NORDICA : hinduismo ? PECAS_DO_HINDUISMO : budismo ? PECAS_DO_BUDISMO : alquimia ? PECAS_DA_ALQUIMIA : altar ? PECAS : bruxaria ? PECAS_DA_BRUXARIA : runas ? RUNAS : PEDRAS, pasta = prova ?? (popular ? 'public/compendio/popular' : elemental ? 'public/compendio/elemental' : celta ? 'public/compendio/celta' : nordica ? 'public/compendio/nordica' : hinduismo ? 'public/compendio/hinduismo' : budismo ? 'public/compendio/budismo' : alquimia ? 'public/compendio/alquimia' : altar ? 'public/altar' : bruxaria ? 'public/compendio/bruxaria' : runas ? 'public/compendio/runas' : 'public/compendio/pedras'), passadas = id => prova ? 48 : FORMAS[id].amostras ?? 220;
await mkdir(pasta, { recursive: true });
const navegador = await puppeteer.launch({ headless: true, protocolTimeout: 0, args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const pagina = await navegador.newPage();
for (const id of ids.length ? ids : Object.keys(FORMAS)) {
  const lado = prova ? 192 : FORMAS[id].lado ?? 384, larg = FORMAS[id].larg ?? 320;
  const inicio = Date.now(), r = await pagina.evaluate(async (vert, frag, lado, amostras) => {
    const tela = document.createElement('canvas'); tela.width = tela.height = lado;
    const g = tela.getContext('webgl2', { alpha: true }); g.getExtension('EXT_color_buffer_float'); g.getExtension('EXT_float_blend');
    const sombra = (tipo, fonte) => { const s = g.createShader(tipo); g.shaderSource(s, fonte); g.compileShader(s); return s; };
    const p = g.createProgram(), f = sombra(g.FRAGMENT_SHADER, frag); g.attachShader(p, sombra(g.VERTEX_SHADER, vert)); g.attachShader(p, f); g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS)) return { erro: g.getShaderInfoLog(f) || g.getProgramInfoLog(p) };
    g.useProgram(p); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(p, 0, 'a'); g.vertexAttribPointer(g.getAttribLocation(p, 'a'), 2, g.FLOAT, false, 0, 0);
    const t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA32F, lado, lado, 0, g.RGBA, g.FLOAT, null); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST);
    g.bindFramebuffer(g.FRAMEBUFFER, g.createFramebuffer()); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0);
    g.viewport(0, 0, lado, lado); g.clear(g.COLOR_BUFFER_BIT); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE); g.uniform1f(g.getUniformLocation(p, 'lado'), lado);
    // Um retrato rápido de longe diz onde a pedra está; a foto de verdade a põe no centro, com a mesma folga para todas.
    const moldura = g.getUniformLocation(p, 'moldura'), longe = 1.9, esboco = new Float32Array(lado * lado * 4); g.uniform3f(moldura, 0, 0, longe); g.drawArrays(g.TRIANGLES, 0, 3); g.readPixels(0, 0, lado, lado, g.RGBA, g.FLOAT, esboco);
    let x0 = lado, x1 = 0, y0 = lado, y1 = 0; for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) if (esboco[(y * lado + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (x1 <= x0) return { erro: 'saiu vazia: rode de novo só esta' };
    const mede = v => (v / lado * 2 - 1) * longe; g.uniform3f(moldura, mede((x0 + x1) / 2), mede((y0 + y1) / 2), Math.max(x1 - x0, y1 - y0) / lado * longe * 1.05); g.clear(g.COLOR_BUFFER_BIT);
    // Uma peça grande vai em faixas: num desenho só, a placa de vídeo desiste. As faixas não se cruzam, para nenhuma linha somar duas vezes.
    const faixas = lado > 600 ? 8 : 1, quadro = g.getUniformLocation(p, 'quadro'), px = new Float32Array(4);
    for (let i = 0; i < amostras; i++) { g.uniform1i(quadro, i); for (let f = 0; f < faixas; f++) { if (faixas > 1) { g.enable(g.SCISSOR_TEST); const y = Math.round(f * lado / faixas); g.scissor(0, y, lado, Math.round((f + 1) * lado / faixas) - y); } g.drawArrays(g.TRIANGLES, 0, 3); if (faixas > 1 || i % 4 === 3) { g.readPixels(0, 0, 1, 1, g.RGBA, g.FLOAT, px); await new Promise(ok => setTimeout(ok)); } } }
    if (g.isContextLost()) return { erro: 'a placa de vídeo desistiu no meio: rode de novo só esta' }; const cheio = new Float32Array(lado * lado * 4); g.readPixels(0, 0, lado, lado, g.RGBA, g.FLOAT, cheio);
    const saida = new Uint8Array(lado * lado * 4), aces = x => Math.min(1, Math.max(0, x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14)));
    for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) { const de = ((lado - 1 - y) * lado + x) * 4, para = (y * lado + x) * 4, a = cheio[de + 3]; for (let c = 0; c < 3; c++) saida[para + c] = a ? 255 * aces(cheio[de + c] / a * .82) ** (1 / 2.2) : 0; saida[para + 3] = 255 * a / amostras; }
    let texto = ''; for (let i = 0; i < saida.length; i += 8192) texto += String.fromCharCode(...saida.subarray(i, i + 8192));
    g.getExtension('WEBGL_lose_context')?.loseContext(); return { dados: btoa(texto) };
  }, VERTICE, fragmento(FORMAS[id]), lado, passadas(id));
  if (r.erro) { console.log(id, 'ERRO', r.erro.slice(0, 400)); process.exitCode = 1; continue; }
  const imagem = sharp(Buffer.from(r.dados, 'base64'), { raw: { width: lado, height: lado, channels: 4 } });
  const pronta = prova ? await imagem.png().toBuffer() : await (FORMAS[id].larg ? sharp(await imagem.png().toBuffer()).trim() : imagem).resize({ width: larg }).webp({ quality: 82, alphaQuality: 90, effort: 6 }).toBuffer();
  await writeFile(join(pasta, `${id}.${prova ? 'png' : 'webp'}`), pronta);
  console.log(id, `${Date.now() - inicio} ms`, `${(pronta.length / 1024).toFixed(1)} KB`);
}
await navegador.close();
