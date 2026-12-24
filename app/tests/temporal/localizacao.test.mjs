import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';

// A localização do aparelho vira a cidade mais próxima da lista do app; a posição exata nunca é guardada.
const out = await build({ stdin: { contents: `export * from './src/lib/temporal/localizacao'; export * from './src/lib/temporal/sanctuary-city';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, external: ['react'], logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, lista = JSON.parse(await readFile('src/data/astrologia/cidades.json', 'utf8'));

const comAparelho = async ({ posicao, permissao }, fazer) => {
  const store = new Map(), pedidos = [], antigo = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  globalThis.window = { localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }, dispatchEvent() {} };
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {
    geolocation: { getCurrentPosition: (sim, nao) => { pedidos.push(1); posicao ? sim({ coords: { latitude: posicao[0], longitude: posicao[1] } }) : nao({ code: 1 }); } },
    permissions: permissao && { query: async () => ({ state: permissao }) },
  } });
  try { await fazer(store, pedidos); } finally { delete globalThis.window; Object.defineProperty(globalThis, 'navigator', antigo ?? { configurable: true, value: undefined }); }
};

test('acha a cidade mais próxima, com o fuso dela; no meio do mar, a posição arredondada e o fuso do aparelho', () => {
  const achar = (a, b) => lib.cidadeMaisProxima(lista, a, b, 'Etc/GMT+2');
  assert.deepEqual([achar(-8.05, -34.88).name, achar(-8.05, -34.88).timeZone], ['Recife', 'America/Recife']);
  assert.equal(achar(-3.119, -60.021).name, 'Manaus');
  assert.equal(achar(38.72, -9.14).timeZone, 'Europe/Lisbon');
  assert.deepEqual(achar(-30.4, -20.6), { name: 'Sua localização', region: '', latitude: -30, longitude: -21, timeZone: 'Etc/GMT+2' });
});

test('ao entrar, quem nunca respondeu é perguntado uma vez; quem negou, nenhuma', async () => {
  await comAparelho({ permissao: 'prompt' }, async (store, pedidos) => {
    await lib.localizarAoEntrar(); await lib.localizarAoEntrar();
    assert.deepEqual([pedidos.length, lib.lugarDoCeu().origem], [1, 'padrao']);
    assert.equal(await lib.buscarLocalizacao(), 'negada');
  });
  await comAparelho({ permissao: 'denied' }, async (_, pedidos) => { await lib.localizarAoEntrar(); assert.equal(pedidos.length, 0); });
});

test('com a permissão, a cidade se atualiza a cada entrada, sem guardar a posição exata; a escolhida à mão não muda', async () => {
  const posicao = [-23.561234, -46.655678];
  await comAparelho({ permissao: 'granted', posicao }, async (store) => {
    await lib.localizarAoEntrar();
    assert.deepEqual([lib.lugarDoCeu().origem, lib.lugarDoCeu().city.timeZone], ['localizacao', 'America/Sao_Paulo']);
    assert.doesNotMatch(JSON.stringify([...store]), /561234|655678/);
    posicao[0] = -3.119; posicao[1] = -60.021;
    await lib.localizarAoEntrar();
    assert.equal(lib.lugarDoCeu().city.name, 'Manaus');
    lib.guardarLugar({ ...lib.SANCTUARY_CITIES[1] }, 'escolha');
    await lib.localizarAoEntrar();
    assert.equal(lib.lugarDoCeu().city.name, 'Olinda');
    assert.equal(await lib.buscarLocalizacao(), 'ok');
    assert.equal(lib.lugarDoCeu().city.name, 'Manaus', 'o botão sempre vale');
  });
});
