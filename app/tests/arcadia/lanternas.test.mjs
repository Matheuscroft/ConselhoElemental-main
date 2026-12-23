import assert from 'node:assert/strict';
import test from 'node:test';
import { build } from 'esbuild';

const out = await build({ stdin: { contents: `export * from './src/lib/arcadia/lanternas';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'esm', platform: 'node', alias: { '@': `${process.cwd()}/src` } });
const { altura, comSinal, resumoDoCeu, diasParaComparar, faltaEmTexto, CEU_DO_HUMOR, CEU_DO_SONO } = await import(`data:text/javascript;base64,${Buffer.from(out.outputFiles[0].contents).toString('base64')}`);
const cruz = (diferenca, mediaCom = 1, mediaSem = 0) => ({ id: 'lazer', nome: 'Lazer', diasCom: 3, diasSem: 3, mediaCom, mediaSem, diferenca });

test('a altura segue o valor e para na borda do céu', () => {
  assert.equal(altura(0, CEU_DO_HUMOR), .5);
  assert.equal(altura(3, CEU_DO_HUMOR), 1);
  assert.equal(altura(12 * 60, CEU_DO_SONO), 1);
  assert.equal(altura(60, CEU_DO_SONO), 0);
});
test('o sinal acompanha o valor, e o que arredonda para zero não tem sinal', () => {
  assert.deepEqual([1.54, 0.02, -0.02, -1.2].map(comSinal), ['+1,5', '0', '0', '−1,2']);
});
test('a frase junta só o que há, sem dizer causa', () => {
  assert.equal(resumoDoCeu({ humor: cruz(2), energia: cruz(-1.2), sono: cruz(43) }), 'Nos dias com lazer, o humor ficou 2 acima, a energia ficou 1,2 abaixo e a noite seguinte teve 43 min a mais de sono.');
  assert.equal(resumoDoCeu({ humor: cruz(0), energia: null, sono: null }), 'Nos dias com lazer, o humor foi igual.');
  assert.equal(resumoDoCeu({ humor: null, energia: null, sono: cruz(4) }), 'Nos dias com lazer, a noite seguinte foi igual.');
  assert.equal(resumoDoCeu({ humor: null, energia: null, sono: null }), '');
});
test('conta os dias que já servem, do primeiro lazer até ontem', () => {
  const registros = ['2026-12-10', '2026-12-12'].map((dia, n) => ({ id: `r${n}`, kind: 'momento', dia, subarea: 'sub-lazer-jogos' }));
  const mares = ['2026-12-08', '2026-12-10', '2026-12-11', '2026-12-20'].map(dia => ({ dia }));
  assert.deepEqual(diasParaComparar({ registros, momentosDoLacos: [], mares, noites: [] }, '2026-12-20'), { com: 1, sem: 1 });
  // A noite conta para o dia anterior, e o cochilo não conta.
  const noites = [...['2026-12-11', '2026-12-12', '2026-12-13', '2026-12-14'].map(dia => ({ dia, tipo: 'noite' })), { dia: '2026-12-16', tipo: 'cochilo' }];
  assert.deepEqual(diasParaComparar({ registros, momentosDoLacos: [], mares, noites }, '2026-12-20'), { com: 2, sem: 2 });
  assert.deepEqual(diasParaComparar({ registros: [], momentosDoLacos: [], mares, noites }, '2026-12-20'), { com: 0, sem: 0 });
});
test('diz quanto falta', () => {
  assert.equal(faltaEmTexto({ com: 1, sem: 2 }), 'Faltam 2 dias com lazer e 1 dia sem.');
  assert.equal(faltaEmTexto({ com: 2, sem: 3 }), 'Falta 1 dia com lazer.');
  assert.equal(faltaEmTexto({ com: 3, sem: 0 }), 'Faltam 3 dias sem.');
});
