import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// A boca na Enfermaria (ADR-027), fase 3: fotos do sorriso. Só registro, no espaço privado `saude`; sem nota e fora dos recados.
const out = await build({ stdin: { contents: `export * from './src/lib/enfermaria/sorriso'; export * from './src/lib/fotos/encaixe'; export { fotosDoSorrisoDe, partesDoCorpoDe } from './src/lib/enfermaria/tipos';
  export { resumoDoCorpo, ausencias } from './src/lib/enfermaria/corpo-de-cada-um'; export { resumoParaMedico } from './src/lib/enfermaria/resumo'; export { resumoDosPlanos } from './src/lib/enfermaria/planos';
  export { encodeCore, decodeCore } from './src/lib/domain/format2'; export { recadosDaEnfermaria } from './src/lib/recados/fontes/enfermaria';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = valor => JSON.parse(JSON.stringify(valor));
const loja = () => { const f = fixture(); return () => f.core.getState(); };
const foto = (nome, extra = {}) => ({ sorriso: 'sorriso', arquivo: `arquivo:u/${nome}.jpg`, dia: '2026-03-10', ...extra });
const estado = s => ({ itens: s().saudeItens, registros: s().saudeRegistros, tasks: s().tasks, habits: s().habits });

test('foto do sorriso: não paga, fica em ordem por ângulo e vai e volta na sincronização', () => {
  const s = loja(), antes = plain(s().user);
  s().guardarFotoDoSorriso(foto('b')); s().guardarFotoDoSorriso(foto('a', { dia: '2024-01-05' })); s().guardarFotoDoSorriso(foto('d', { sorriso: 'direita' }));
  assert.deepEqual(plain(lib.fotosDoAngulo(s().saudeItens, 'sorriso').map(f => f.arquivo)), ['arquivo:u/a.jpg', 'arquivo:u/b.jpg']);
  assert.deepEqual([plain(s().user), s().tasks.length, s().habits.length], [antes, 0, 0]);
  const volta = lib.decodeCore(plain(lib.encodeCore(s())));
  assert.deepEqual(plain(volta.saudeItens), plain(s().saudeItens));
});

test('o que falta é dito, e nada é guardado', () => {
  const s = loja();
  assert.throws(() => s().guardarFotoDoSorriso(foto('a', { dia: '2999-01-01' })), /futuro/);
  for (const dia of ['', '2026-02-30', '2026-13-01', '10/03/2026']) assert.throws(() => s().guardarFotoDoSorriso(foto('a', { dia })), /Escolha o dia/);
  assert.throws(() => s().guardarFotoDoSorriso(foto('a', { sorriso: 'nuca' })), /ângulo/);
  assert.throws(() => s().guardarFotoDoSorriso(foto('a', { arquivo: '' })), /Falta a foto/);
  assert.equal(s().saudeItens.length, 0);
});

test('apagar devolve os arquivos, só das fotos; apagar tudo da Enfermaria também os devolve', () => {
  const s = loja();
  s().guardarDente(36, { presenca: 'incluso' });
  s().guardarFotoDoSorriso(foto('a')); s().guardarFotoDoSorriso(foto('b')); s().guardarFotoDoSorriso(foto('c'));
  const id = nome => lib.fotosDoSorrisoDe(s().saudeItens).find(f => f.arquivo.includes(nome)).id;
  assert.deepEqual(plain(s().apagarFotosDoSorriso([id('/a'), 'dente:36'])), ['arquivo:u/a.jpg']);
  assert.ok(s().saudeItens.some(i => i.id === 'dente:36'));
  assert.deepEqual(plain(s().apagarTudoDaEnfermaria()).sort(), ['arquivo:u/b.jpg', 'arquivo:u/c.jpg']);
  assert.equal(s().saudeItens.length, 0);
});

test('a foto não aparece no corpo, no resumo para o médico nem nos recados', () => {
  const s = loja();
  s().guardarFotoDoSorriso(foto('a'));
  assert.deepEqual([lib.partesDoCorpoDe(s().saudeItens).length, lib.resumoDoCorpo(s().saudeItens).length, lib.ausencias(s().saudeItens).size, lib.resumoDosPlanos(estado(s)).length], [0, 0, 0, 0]);
  assert.doesNotMatch(lib.resumoParaMedico(estado(s), '2026-12-23', { meses: 6, corpo: true }), /foto|sorriso|BOCA/i);
  assert.equal(lib.recadosDaEnfermaria(s(), new Date(), { nomes: true }).length, 0);
});

test('a janela abre no ângulo da foto mais nova', () => {
  const item = (sorriso, criada) => ({ id: `sorriso:${criada}`, kind: 'parte', parte: 'boca-dentes', sorriso, dia: '2026-01-01', arquivo: 'arquivo:u/a.jpg', criada });
  assert.equal(lib.anguloInicial([]), 'sorriso');
  assert.equal(lib.anguloInicial([item('direita', '2026-02-01'), item('esquerda', '2026-03-01'), item('frente', '2026-01-01')]), 'esquerda');
});

test('o encaixe nunca sai da foto, respeita a proporção e segue o dedo', () => {
  for (const [l, a] of [[3000, 4000], [4000, 3000], [900, 900], [5000, 700]]) for (const zoom of [0, 1, 2.3, 5, 99]) for (const [x, y] of [[0, 0], [.5, .5], [1, 1], [-3, 7]]) {
    const r = lib.recortar(l, a, 4 / 3, { zoom, x, y });
    assert.ok(r.x >= 0 && r.y >= 0 && r.x + r.largura <= l + .001 && r.y + r.altura <= a + .001, `${l}x${a} ${zoom}`);
    assert.ok(Math.abs(r.largura / r.altura - 4 / 3) < 1e-9);
  }
  assert.deepEqual(plain(lib.recortar(3000, 4000, 4 / 3)), { largura: 3000, altura: 2250, x: 0, y: 875 });
  const dois = { zoom: 2, x: .5, y: .5 }, antes = lib.recortar(4000, 3000, 4 / 3, dois), depois = lib.recortar(4000, 3000, 4 / 3, lib.arrastar(4000, 3000, 4 / 3, dois, .1, -.1));
  assert.deepEqual([Math.round(antes.x - depois.x), Math.round(depois.y - antes.y)], [200, 150], 'puxar para a direita mostra o que estava à esquerda');
  // Passar da borda não acumula: voltar responde na hora.
  const naBorda = lib.arrastar(4000, 3000, 4 / 3, dois, 50, 0), voltou = lib.arrastar(4000, 3000, 4 / 3, naBorda, -.1, 0);
  assert.deepEqual([lib.recortar(4000, 3000, 4 / 3, naBorda).x, Math.round(lib.recortar(4000, 3000, 4 / 3, voltou).x)], [0, 200]);
});
