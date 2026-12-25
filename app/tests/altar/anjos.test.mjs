import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { build } from 'esbuild';

// Anjos (ADR-031, seção 21): listas, ordens, os 72 nomes do Êxodo e os selos de 1655. Só história: nada de como evocar.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/anjos'; export { LIGACOES, temaPorId, fichaPorId } from './src/lib/altar/compendio'; export { longitudeDoSol } from './src/lib/temporal/ciclo-do-ano';`, resolveDir: process.cwd() },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { AMESHA_SPENTA, ARCANJOS, COROS, DEZ_ORDENS, DE_ONDE_VEM, DOS_DIAS, LIGACOES, LISTAS_DE_SETE, NO_ISLA, OLIMPICOS, OS_72, buscarAnjos, buscarNosSetentaEDois, desenhoDoAnjo, doGrauDoSol, fichaPorId, longitudeDoSol, temaPorId } = mod.exports;

test('as letras dos 72 nomes saem mesmo do Êxodo 14:19 a 21', () => {
  const versos = ['ויסע מלאך האלהים ההלך לפני מחנה ישראל וילך מאחריהם ויסע עמוד הענן מפניהם ויעמד מאחריהם', 'ויבא בין מחנה מצרים ובין מחנה ישראל ויהי הענן והחשך ויאר את הלילה ולא קרב זה אל זה כל הלילה',
    'ויט משה את ידו על הים ויולך יהוה את הים ברוח קדים עזה כל הלילה וישם את הים לחרבה ויבקעו המים'].map(verso => [...verso.replaceAll(' ', '')]);
  assert.deepEqual(versos.map(verso => verso.length), [72, 72, 72]);
  versos[1].reverse();
  const comum = { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' };
  assert.equal(OS_72.length, 72);
  for (const item of OS_72) assert.equal(item.letras, versos.map(verso => comum[verso[item.numero - 1]] ?? verso[item.numero - 1]).join(''), item.nome);
});

test('os 72 têm oito nomes em cada um dos nove coros', () => {
  assert.equal(new Set(OS_72.map(item => item.nome)).size, 72); assert.equal(COROS.length, 9); assert.equal(DEZ_ORDENS.length, 10);
  for (const coro of COROS) assert.equal(OS_72.filter(item => item.coro === coro.nome).length, 8, coro.nome);
  assert.equal(OS_72[69].versiculo, 'Gênesis 1:1'); assert.equal(OS_72[0].versiculo, 'Salmo 3:3'); assert.equal(OS_72[11].versiculo, undefined);
});

test('cinco graus do Sol para cada nome, a partir de Áries', () => {
  assert.equal(doGrauDoSol(0).numero, 1); assert.equal(doGrauDoSol(4.99).numero, 1); assert.equal(doGrauDoSol(5).numero, 2); assert.equal(doGrauDoSol(359.9).numero, 72); assert.equal(doGrauDoSol(-1).numero, 72); assert.equal(doGrauDoSol(360).numero, 1);
  const no = dia => doGrauDoSol(longitudeDoSol(Date.parse(`${dia}T12:00:00Z`))).numero;
  assert.equal(no('2026-03-22'), 1); assert.equal(no('2026-03-18'), 72); assert.equal(no('2026-06-23'), 19); assert.equal(no('2026-12-24'), 55);
});

test('catorze selos, leves, e não sobra arquivo', () => {
  const ids = [...DOS_DIAS, ...OLIMPICOS].map(item => item.id);
  assert.equal(DOS_DIAS.length, 7); assert.equal(OLIMPICOS.length, 7);
  for (const id of ids) assert.ok(readFileSync(`public${desenhoDoAnjo(id)}`).length < 20_000, id);
  assert.deepEqual(readdirSync('public/compendio/anjos').sort(), ids.map(id => `${id}.webp`).sort());
  // O Arbatel dá 49, 42, 35, 28, 21, 14 e 7 províncias: 196 ao todo.
  assert.equal(OLIMPICOS.reduce((soma, item) => soma + Number(item.de.match(/\d+/)[0]), 0), 196);
});

test('a página conta a história, não ensina a chamar ninguém e não guarda nada', () => {
  const textos = [...ARCANJOS, ...NO_ISLA, ...AMESHA_SPENTA, ...COROS, ...DOS_DIAS, ...OLIMPICOS, ...DE_ONDE_VEM].map(item => item.texto).concat(LISTAS_DE_SETE.map(item => item.nota ?? '')).join(' ');
  assert.doesNotMatch(textos, /evoque|invoque|conjur|sacrif|trace o|use o selo/i);
  assert.doesNotMatch(readFileSync('src/components/altar/Anjos.tsx', 'utf8'), /useAppStore|localStorage|guardarSigilo|FolhaDoRitual/);
});

test('a busca acha pelo nome e as ligações levam a lugar que existe', () => {
  assert.equal(buscarAnjos('mi').length, 0); assert.equal(buscarAnjos('miguel').length, 1); assert.equal(buscarAnjos('phaleg')[0].parte, 'selos'); assert.equal(buscarAnjos('mumiah')[0].item, '72');
  assert.equal(buscarNosSetentaEDois('').length, 72); assert.equal(buscarNosSetentaEDois('tronos').length, 8); assert.deepEqual(buscarNosSetentaEDois('70').map(item => item.nome), ['Yabamiah']);
  for (const { para } of DE_ONDE_VEM) assert.ok(para.startsWith('tema-') ? temaPorId(para.slice(5)) : fichaPorId(para), para);
  for (const id of ['teurgia', 'cabala-judaica', 'cabala-crista', 'cabala-hermetica', 'magia-salomonica', 'judaismo', 'cristianismo', 'isla', 'zoroastrismo']) assert.ok(fichaPorId(id).ligacoes.some(item => item.para === '/altar?compendio=anjos'), id);
  assert.ok(temaPorId('anjos').ligacoes.some(item => item.para === '/altar?compendio=anjos')); assert.ok(LIGACOES.goetia);
});
