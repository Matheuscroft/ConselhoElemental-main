import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { build } from 'esbuild';

// O rosto vivo do espelho (22/12/2026): as imagens existem e cada assunto das fotos enquadra o rosto no oval da moldura.
const out = await build({ stdin: { contents: `export * from './src/lib/espelho/rosto'; export { ASSUNTOS } from './src/lib/espelho/progresso';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { RETRATOS, RETRATOS_3D, enderecoDoRosto, enquadrar, ASSUNTOS } = mod.exports;

test('os dois rostos e a barba estão no app', () => {
  for (const qual of ['masculino', 'feminino', 'barba']) assert.ok(existsSync(`public${enderecoDoRosto(qual)}`), qual);
});

test('as medidas ficam dentro da imagem e na ordem do rosto', () => {
  for (const [forma, { olhos, nariz, boca, queixo }] of [RETRATOS, RETRATOS_3D].flatMap(Object.entries)) {
    assert.ok(olhos[0].x < olhos[1].x && olhos[0].y < nariz && nariz < boca && boca < queixo && queixo < 1152, forma);
  }
});

test('em cada assunto, o que interessa cai dentro do oval', () => {
  // Um ponto da imagem (864 × 1152) na moldura de 300 × 400.
  const naMoldura = (q, x, y) => ({ x: 150 + ((x - 432) / 288 - q.x) / q.meia * 200, y: 200 - ((576 - y) / 288 - q.y) / q.meia * 200 });
  for (const grupo of [RETRATOS, RETRATOS_3D]) for (const forma of ['masculino', 'feminino']) for (const { id, moldura } of ASSUNTOS) {
    const medidas = grupo[forma], q = enquadrar(medidas, id), dentro = (x, y) => { const p = naMoldura(q, x, y); return ((p.x - moldura.cx) / moldura.rx) ** 2 + ((p.y - moldura.cy) / moldura.ry) ** 2 <= 1.02; };
    assert.ok(q.meia > 0, `${forma} ${id}`);
    assert.ok(dentro(medidas.meio, medidas.boca), `${forma} ${id}: boca`);
    if (id !== 'pele') assert.ok(dentro(medidas.meio, medidas.queixo), `${forma} ${id}: queixo`);
    if (id !== 'barba') for (const olho of medidas.olhos) assert.ok(dentro(olho.x, olho.y), `${forma} ${id}: olho`);
  }
});
