import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// "A energia do mundo" (ADR-031, seção 61; Matheus, 26/12/2026): nove nomes numa paisagem, cinco perguntas, quem tentou medir e o caminho da luz.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/energia'; export { LIMITES } from './src/lib/altar/tipos'; export { fichaPorId } from './src/lib/altar/compendio';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': './src' }, external: ['react'] });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, T = lib.TEXTOS_DA_ENERGIA, tela = readFileSync('src/components/altar/PaginaDaEnergia.tsx', 'utf8'), altar = readFileSync('src/pages/Altar.tsx', 'utf8');

test('nove nomes, cada um no que se sente, longe um do outro e com atalho que abre', () => {
  assert.deepEqual(lib.NOMES.map(item => item.nome), ['Qi', 'Ki', 'Prana', 'Pneuma', 'Ruach', 'Mana', 'Axé', 'Alma do mundo', 'Luz astral']);
  lib.NOMES.forEach((a, i) => {
    assert.ok(a.veio && a.diz && a.sinta && a.lugar, a.id); assert.equal(a.gestos.length, 3); for (const gesto of a.gestos) assert.ok(gesto.length <= lib.LIMITES.nome, gesto);
    // Num celular de 320, a paisagem tem cerca de 254 por 318.
    for (const b of lib.NOMES.slice(i + 1)) assert.ok(Math.abs(a.rotulo.x - b.rotulo.x) * 2.54 > 60 || Math.abs(a.rotulo.y - b.rotulo.y) * 3.18 > 44, `${a.id} e ${b.id}`);
    const [chave, valor] = a.atalho.para.split('?')[1].split('&')[0].split('='); assert.ok(altar.includes(`params.get('${chave}')`), a.id); if (chave === 'compendio') assert.ok(lib.fichaPorId(valor), a.id);
  });
  for (const [nome, limite] of [['paisagem', 100_000], ['caminho', 60_000]]) { const desenho = `public/compendio/energia/cenas/${nome}.webp`; assert.ok(existsSync(desenho) && statSync(desenho).size < limite, desenho); }
});

test('as perguntas só acendem nome que existe, e mostram onde os povos se separam', () => {
  const ids = new Set(lib.NOMES.map(item => item.id));
  for (const item of lib.PERGUNTAS) { assert.ok(item.sim.length && item.sim.length < lib.NOMES.length, item.id); assert.equal(new Set(item.sim).size, item.sim.length); for (const id of item.sim) assert.ok(ids.has(id), id); }
  assert.deepEqual(lib.PERGUNTAS.find(item => item.id === 'respeito').sim, ['mana', 'axe']);
  assert.match(T.apagado, /Não quer dizer "não"/); assert.match(T.parecidas, /discordam/); assert.match(T.parecidas, /1902/);
});

test('quem tentou medir vem em ordem, com o que deu, e o caminho da luz cabe no dedo', () => {
  const anos = lib.FIO.map(item => Number(item.ano.match(/\d{4}/)[0])); assert.deepEqual(anos, [...anos].sort((a, b) => a - b)); for (const item of lib.FIO) { assert.ok(item.disse && item.deu, item.id); assert.ok(tela.includes(`${item.id.includes('-') ? `'${item.id}'` : item.id}: <>`), item.id); }
  assert.match(T.fioConclui, /nenhum aparelho mediu/); assert.match(T.fioConclui, /não apaga o que a pessoa sente/);
  lib.CAMINHO.forEach((a, i) => { for (const b of lib.CAMINHO.slice(i + 1)) assert.ok(Math.max(Math.abs(a.x - b.x) * 2.54, Math.abs(a.y - b.y) * 1.9) > 42, `${a.id} e ${b.id}`); });
});

test('não promete cura, respeita quem vive a tradição e separa o Prana do app', () => {
  assert.match(T.aviso, /pede médico/); assert.match(T.aviso, /nunca ficar no lugar dele/); assert.match(T.aviso, /cobra para tirar/); assert.match(T.prana, /barra do jogo/); assert.match(T.deOnde, /quem ensina são eles/);
  assert.match(lib.nomeDaEnergia('axe').diz, /Quem cuida dele é a casa/); assert.doesNotMatch(JSON.stringify([lib.NOMES, lib.PERGUNTAS, lib.FIO, lib.CAMINHO, T]), /—|sangue de|oferenda|sacrif/);
});

test('cada endereço leva a um lugar só, e nada se guarda nem paga', () => {
  const ids = [...lib.NOMES, ...lib.PERGUNTAS, ...lib.FIO, ...lib.CAMINHO].map(item => item.id); assert.equal(new Set(ids).size, ids.length);
  for (const [id, lugar] of [['qi', 'nomes'], ['respeito', 'perguntas'], ['orgonio', 'fio'], ['folha', 'caminho'], ['', undefined]]) assert.equal(lib.lugarDaEnergia(id), lugar);
  assert.doesNotMatch(tela, /localStorage|addTask|registrar|usePrana/); assert.equal(new Set(T.fontes.map(fonte => fonte.url)).size, T.fontes.length);
});
