import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// Outras artes do Oráculo (ADR-031, fase 9): convite à reflexão, sem previsão e sem pontos.
const out = await build({ stdin: { contents: `export * from './src/lib/oraculo/outras-artes'; export * from './src/lib/oraculo/runas-e-hexagramas';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, plain = valor => JSON.parse(JSON.stringify(valor));
const REG = { id: 'c1', agora: new Date('2026-12-24T12:00:00Z'), hoje: '2026-12-24' };
const montar = entrada => lib.montarConsulta({ dia: '2026-12-24', ...entrada }, REG);
const semente = inicio => { let n = inicio; return () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return (n ^ (n >>> 13)) >>> 0; }; };
const bits = n => Array.from({ length: 6 }, (_, i) => !!(n >> i & 1));

test('são 24 runas e 64 hexagramas, sem repetir', () => {
  assert.equal(new Set(lib.RUNAS.map(runa => runa.sinal)).size, 24);
  assert.equal(new Set(lib.RUNAS.map(runa => runa.id)).size, 24);
  assert.equal(lib.HEXAGRAMAS.length, 64);
  assert.ok([...lib.HEXAGRAMAS].every((item, i) => item.numero === i + 1 && item.chines && item.pinyin && item.nome));
  assert.equal(new Set(Array.from({ length: 64 }, (_, n) => lib.hexagramaDe(bits(n)).numero)).size, 64);
});

test('a ordem do rei Wen: cada par é um hexagrama virado, ou o oposto quando virar não muda', () => {
  const porNumero = new Map(Array.from({ length: 64 }, (_, n) => [lib.hexagramaDe(bits(n)).numero, bits(n)])), texto = linhas => linhas.map(Number).join('');
  for (let n = 1; n < 64; n += 2) {
    const um = porNumero.get(n), virado = [...um].reverse(), esperado = texto(virado) === texto(um) ? um.map(linha => !linha) : virado;
    assert.equal(texto(porNumero.get(n + 1)), texto(esperado), `par ${n} e ${n + 1}`);
  }
  assert.deepEqual([1, 2, 11, 29, 30, 63, 64].map(n => texto(porNumero.get(n))), ['111111', '000000', '111000', '010010', '101101', '101010', '010101']);
});

test('as linhas que mudam levam ao segundo hexagrama; sem mudança, não há segundo', () => {
  const parado = lib.lerLinhas([7, 7, 7, 7, 7, 7]);
  assert.deepEqual([parado.hexagrama.numero, plain(parado.mutaveis), parado.seguinte], [1, [], undefined]);
  const muda = lib.lerLinhas([9, 9, 9, 9, 9, 9]);
  assert.deepEqual([muda.hexagrama.numero, muda.seguinte.numero], [1, 2]);
  const uma = lib.lerLinhas([9, 7, 7, 8, 8, 8]);
  assert.deepEqual([uma.hexagrama.numero, plain(uma.mutaveis), uma.seguinte.numero], [11, [1], 46]);
});

test('as moedas dão 6, 7, 8 e 9 na proporção 1, 3, 3, 1', () => {
  const acaso = semente(7), conta = { 6: 0, 7: 0, 8: 0, 9: 0 };
  for (let i = 0; i < 4000; i++) for (const valor of lib.jogarMoedas(acaso)) conta[valor]++;
  for (const [valor, parte] of [[6, 1 / 8], [7, 3 / 8], [8, 3 / 8], [9, 1 / 8]]) assert.ok(Math.abs(conta[valor] / 24000 - parte) < .02, `${valor}: ${conta[valor] / 24000}`);
});

test('as runas saem sem repetir, e as simétricas nunca invertidas', () => {
  const acaso = semente(3), vistas = new Set();
  for (let i = 0; i < 600; i++) {
    const tiradas = lib.tirarRunas(3, true, acaso);
    assert.equal(new Set(tiradas.map(item => item.runa)).size, 3);
    for (const item of tiradas) { vistas.add(item.runa); assert.ok(!(item.invertida && lib.runaPorId(item.runa).simetrica)); }
  }
  assert.equal(vistas.size, 24);
});

test('runa invertida é opção: sem pedir, nenhuma sai; pedindo, algumas saem', () => {
  const invertidas = pedir => { const acaso = semente(5); let n = 0; for (let i = 0; i < 300; i++) n += lib.tirarRunas(3, pedir, acaso).filter(item => item.invertida).length; return n; };
  assert.equal(invertidas(undefined), 0);
  assert.equal(invertidas(false), 0);
  assert.ok(invertidas(true) > 100);
});

test('números: soma até um algarismo, guarda 11, 22 e 33, e acento não muda o nome', () => {
  assert.deepEqual([10, 29, 38, 22, 33, 1990].map(lib.reduzir), [1, 11, 11, 22, 33, 1]);
  // 15/03/1987: 6 + 3 + (25 = 7) = 16 = 7. No ano de 2026 (10 = 1): 6 + 3 + 1 = 10 = 1.
  assert.deepEqual([lib.caminhoDeVida('1987-03-15'), lib.anoPessoal('1987-03-15', 2026), lib.caminhoDeVida('x')], [7, 1, undefined]);
  assert.equal(lib.numeroDoNome('Ana'), 7);
  assert.equal(lib.numeroDoNome('José'), lib.numeroDoNome('jose'));
  assert.equal(lib.numeroDoNome(' 1 '), undefined);
});

test('montar: cada arte pede o seu, corta o que não é dela e recusa dia futuro', () => {
  assert.deepEqual(plain(montar({ arte: 'pendulo', resposta: 'sim', pergunta: ' x ', visto: 'sobra', linhas: [7] })), { id: 'c1', arte: 'pendulo', dia: '2026-12-24', registradaEm: '2026-12-24T12:00:00.000Z', pergunta: 'x', resposta: 'sim' });
  assert.throws(() => montar({ arte: 'runas', runas: [{ runa: 'fehu', invertida: false }, { runa: 'uruz', invertida: false }] }), /uma ou três/);
  assert.throws(() => montar({ arte: 'runas', runas: [{ runa: 'isa', invertida: true }] }), /runas/);
  assert.throws(() => montar({ arte: 'iching', linhas: [7, 7, 7] }), /seis/);
  assert.throws(() => montar({ arte: 'numeros', numeros: {} }), /data/);
  assert.throws(() => montar({ arte: 'borra', visto: ' ' }), /apareceu/);
  assert.throws(() => montar({ arte: 'tarot' }), /arte/);
  assert.throws(() => montar({ arte: 'pendulo', resposta: 'sim', dia: '2026-12-25' }), /dia/);
});

test('ler da conta: só o válido, do mais novo ao mais antigo, e um resumo para cada', () => {
  const runa = montar({ arte: 'runas', runas: [{ runa: 'fehu', invertida: true }] }), velha = { ...montar({ arte: 'livro', visto: 'v', onde: 'Salmos' }), id: 'c2', dia: '2026-11-01' };
  assert.deepEqual([...lib.lerConsultas([velha, null, { id: 'x' }, { ...runa, runas: [{ runa: 'nada', invertida: false }] }, runa])].map(item => item.id), ['c1', 'c2']);
  assert.deepEqual([runa, velha, montar({ arte: 'iching', linhas: [9, 7, 7, 8, 8, 8] }), montar({ arte: 'numeros', numeros: { caminho: 7, ano: 1 } })].map(lib.resumoDaConsulta),
    ['Fehu invertida', 'Salmos', '11. Paz, rumo a 46. Subida', 'Caminho de vida 7, Ano pessoal 1']);
});

test('nenhum texto prevê, promete ou manda', () => {
  assert.doesNotMatch(JSON.stringify([lib.ARTES, lib.RUNAS, lib.HEXAGRAMAS, lib.SENTIDO_DO_NUMERO]), /vai acontecer|garant|destino|sorte|azar|cura|você deve/i);
});
