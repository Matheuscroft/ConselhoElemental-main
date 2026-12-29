import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { readFileSync } from 'node:fs';
import { TAU } from '../../src/components/sanctuary/constelacao-fisica.ts';
import { cobreOProtegido, enquadrar, estadosDasOrbes } from '../../src/components/sanctuary/santuario-enquadramento.ts';

const raiz = new URL('../../', import.meta.url), ler = (c) => readFileSync(new URL('src/' + c, raiz), 'utf8');
const { outputFiles } = await build({ stdin: { contents: `export * from './src/lib/personagem3d/pose'; export * from './src/lib/personagem3d/quadros'; export { chaveDoRetrato } from './src/lib/personagem/retrato'; export { PESSOAS, escolhasDa, detalhesDa } from './src/lib/personagem3d/opcoes';`, resolveDir: raiz.pathname, loader: 'ts' }, bundle: true, write: false, format: 'esm', platform: 'node', alias: { '@': new URL('src', raiz).pathname }, logLevel: 'silent' });
const P = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'));

/** Um traje mínimo, com as medidas do corpo dele: manga, couro e mão, dos dois lados. */
function traje() {
  const S = [2.052, -2.405, -0.978], E = [2.785, -4.803, -1.11], W = [3.36, -7.294, -0.519];
  const tubo = (lados, ys, r) => new Float32Array(lados.flatMap((s) => ys.flatMap((y) => [0, 1, 2, 3].flatMap((i) => {
    const [a, b] = y > E[1] ? [S, E] : [E, W], t = (y - a[1]) / (b[1] - a[1]);
    return [s * (a[0] + (b[0] - a[0]) * t + r * Math.cos(i * 1.57)), y, a[2] + (b[2] - a[2]) * t + r * Math.sin(i * 1.57)];
  }))));
  const pecas = { manga0: { x: tubo([1], [-2, -4, -5, -6, -7, -8, -9.5], 0.8) }, manga1: { x: tubo([-1], [-2, -4, -5, -6, -7, -8, -9.5], 0.8) }, mangaBaixo: { x: tubo([1, -1], [-3, -5, -7], 0.5) }, mao: { x: tubo([1, -1], [-7.3, -8, -9], 0.3) }, casaco: { x: new Float32Array([1, -2, 0, 1, -8, 0]) } };
  return { modelo: 'gala', pecas, juntas: { lbraco: [S, E], lante: [E, W] } };
}
const meio = (x, s) => { const q = [0, 0, 0]; let n = 0; for (let i = 0; i < x.length; i += 3) if (x[i] * s > 0) { n++; for (let k = 0; k < 3; k++) q[k] += x[i + k]; } return q.map((v) => v / n); };

test('de pé, os braços dobram de leve à frente do corpo, iguais dos dois lados, sem mexer no traje guardado', () => {
  const m = traje(), antes = JSON.stringify([...m.pecas.mao.x]), p = P.posa(m, 'atenta'), e = meio(p.pecas.mao.x, 1), d = meio(p.pecas.mao.x, -1), solta = meio(m.pecas.mao.x, 1);
  assert.ok(e[2] > solta[2] + 0.5 && e[1] < -5, `mão em ${e}`);
  assert.ok(Math.abs(e[0] + d[0]) < 1e-4 && Math.abs(e[1] - d[1]) < 1e-4);
  assert.equal(JSON.stringify([...m.pecas.mao.x]), antes);
  assert.equal(P.posa(m, 'solta'), m);
  assert.equal(P.posa(m, 'atenta'), p, 'a pose é feita uma vez só');
  for (const nome of ['mao', 'mangaBaixo']) assert.ok(p.pecas[nome].x.every(Number.isFinite), nome);
  for (const nome of ['manga0', 'manga1']) assert.ok(p.pecas[nome].posta.every(Number.isFinite) && p.pecas[nome].x === m.pecas[nome].x, nome);
});

test('no Santuário só entra o busto: o quadro corta na cintura, sem mãos soltas na beira', () => {
  const q = P.QUADROS.busto, { x } = P.posa(traje(), q.pose).pecas.mao;
  for (let i = 1; i < x.length; i += 3) assert.ok(x[i] < q.y - q.h / 2, `mão em ${x[i]}`);
  assert.ok(q.y + q.h / 2 > 1.4, 'o cabelo cabe');
});

test('na pessoa viva, nenhum orbe da frente cobre o rosto ou o pingente', () => {
  const q = P.QUADROS.busto, imagem = { w: q.w * P.NITIDEZ_DO_QUADRO, h: q.h * P.NITIDEZ_DO_QUADRO };
  for (const largura of [280, 335, 379]) {
    const e = enquadrar({ imagem, janela: { x: 0, y: 0, ...imagem }, marcos: P.marcosDaFigura() }, { x: -18, y: -34, w: largura + 36, h: 414, escalaCss: 1, fade: [0.9, 1], fim: 0.89 }, largura, 380);
    for (let i = 0; i < 360; i++) for (const o of estadosDasOrbes(['fogo', 'ar', 'agua', 'terra'], (i / 360) * TAU, e, [0, 0, 0, 0])) {
      if (o.profundidade >= 0) assert.ok(!cobreOProtegido({ x: o.x, y: o.y, r: o.diametro / 2 }, e), `${largura}px: ${o.elemento} em ${i}°`);
    }
  }
});

test('cada quadro guarda a sua foto, e o motor 3D só baixa sob demanda', () => {
  const f = P.PESSOAS[0], mago = { ...P.escolhasDa(f, true), detalhes: P.detalhesDa(f) };
  assert.equal(new Set(['corpo', 'perto', 'busto', 'atenta'].map((p) => P.chaveDoRetrato(mago, p))).size, 4);
  // a faxina das fotos antigas reconhece os quadros pelo nome
  for (const q of Object.keys(P.QUADROS)) assert.match(ler('lib/personagem/retrato.ts'), new RegExp(`\\\\\\|\\([a-z|]*\\b${q}\\b[a-z|]*\\)\\$`), q);
  const figura = ler('components/personagem/Figura.tsx');
  assert.match(figura, /import type \{ Palco \}/);
  assert.match(figura, /import\('@\/lib\/personagem3d\/palco'\)/);
  for (const leve of ['quadros', 'placa']) assert.doesNotMatch(ler(`lib/personagem3d/${leve}.ts`), /from 'three'|^import \{/m);
});

test('no Grimório a pessoa gira com o dedo e pelas setas, e a página ainda rola', () => {
  assert.match(ler('components/personagem/mago.css'), /\.pessoa-viva \{ touch-action: pan-y;/);
  assert.match(ler('components/personagem/Figura.tsx'), /tabIndex: 0, onKeyDown: teclas/);
});

test('no Grimório se chega perto com dois dedos, por botão e pelo teclado, e a página só para de rolar de perto', () => {
  const css = ler('components/personagem/mago.css'), figura = ler('components/personagem/Figura.tsx'), palco = ler('lib/personagem3d/palco.ts');
  assert.match(css, /\.pessoa-viva\[data-perto\] \{ touch-action: none;/);
  assert.match(figura, /aria-label="Chegar perto"/);
  assert.match(figura, /aria-label="Afastar"/);
  assert.match(figura, /e\.key === '\+'/);
  // sem `passive: false` o navegador toma os dois dedos para rolar
  assert.match(palco, /'touchstart', 'touchmove'[\s\S]{0,220}passive: false/);
});
