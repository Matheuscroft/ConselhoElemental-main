import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { build } from 'esbuild';

// O livro de feitiços e os materiais (ADR-031, seção 15): catálogo, textos e leitura. Nada aqui paga.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/materiais'; export * from './src/lib/altar/feiticos'; export * from './src/lib/altar/mesa'; export { MODELOS } from './src/lib/altar/modelos'; export { ACERVOS } from './src/lib/altar/compendio'; export { LIMITES, rituaisDe, feiticosDe } from './src/lib/altar/tipos';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', tsconfig: 'tsconfig.app.json', logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { MATERIAIS, SO_NO_COMPENDIO, ACERVOS, FEITICOS, PARA_QUE, MODELOS, LIMITES, CABEM_NA_MESA, doCatalogo, lerMaterial, limparMateriais, idDoMaterial, temEmCasa, oQueFalta, comoRitual, rituaisDe, feiticosDe, osDaMesa, lugarLivre } = mod.exports;
const tenho = (material, extra = {}) => ({ id: idDoMaterial(material), kind: 'material', material, cadastro: '2026-12-24', ...extra });

test('todo material tem desenho, e as pedras e ervas são as do Compêndio, menos as perigosas', () => {
  assert.equal(new Set(MATERIAIS.map(item => item.id)).size, MATERIAIS.length);
  for (const item of MATERIAIS) assert.ok(existsSync(`public${item.desenho}`), item.id);
  for (const acervo of ACERVOS) assert.deepEqual(MATERIAIS.filter(item => item.grupo === acervo.id).map(item => [item.id, item.nome]).sort(), acervo.itens.filter(item => !SO_NO_COMPENDIO.includes(item.id)).map(item => [item.id, item.nome]).sort());
  for (const id of ['cinabrio', 'beladona', 'mandragora', 'estramonio-trombeteira']) assert.equal(doCatalogo(id), undefined);
});

test('os prontos usam materiais do catálogo, cabem nos limites e cobrem todo para quê', () => {
  assert.equal(new Set([...FEITICOS, ...MODELOS].map(item => item.id)).size, FEITICOS.length + MODELOS.length);
  for (const para of PARA_QUE) assert.ok(FEITICOS.some(item => item.paraQue === para.id), para.id);
  for (const item of [...FEITICOS, ...MODELOS]) for (const material of item.materiais ?? []) assert.ok(doCatalogo(material), `${item.id}: ${material}`);
  for (const item of FEITICOS) { assert.ok(item.passos.length <= LIMITES.passos); for (const passo of item.passos) assert.ok(passo.texto.length <= LIMITES.texto); }
});

test('os prontos não mandam ingerir, não prometem e avisam da chama', () => {
  for (const item of FEITICOS) {
    const tudo = [item.resumo, ...item.passos.map(passo => passo.texto)].join(' ');
    assert.doesNotMatch(tudo, /\b(beba|beber|coma|tome|engula|garant\w+|cura\w*|amarra\w*)\b/i, item.id);
    if (item.materiais.some(material => ['vela', 'vela-colorida', 'incenso'].includes(material))) assert.match(item.aviso ?? '', /tecido/, item.id);
  }
});

test('o que se escreve vira o do catálogo, sem repetir', () => {
  assert.equal(lerMaterial(' alecrím '), 'alecrim'); assert.equal(lerMaterial('Concha  do mar'), 'Concha do mar');
  assert.deepEqual([...limparMateriais(['Alecrim', 'alecrim', '', 'Concha', 'concha'])], ['alecrim', 'concha']); assert.equal(limparMateriais([]), undefined);
  assert.equal(idDoMaterial('Sálvia'), idDoMaterial('salvia'));
});

test('água nunca falta; o resto falta até a pessoa marcar', () => {
  assert.deepEqual([...oQueFalta(['agua', 'sal', 'vela'], temEmCasa([tenho('sal')]))], ['vela']);
});

test('feitiço não entra na lista dos rituais, que é a que paga', () => {
  const ritual = { id: 'r', kind: 'ritual', nome: 'r', passos: [] }, feitico = comoRitual(FEITICOS[0]);
  assert.deepEqual(rituaisDe([ritual, feitico]).map(item => item.id), ['r']); assert.deepEqual(feiticosDe([ritual, feitico]).map(item => item.id), [feitico.id]);
});

test('o material vai à mesa num lugar vazio e não empurra os objetos', () => {
  const objetos = ['a', 'b'].map(id => ({ id, kind: 'consagrado', nome: id, tipo: 'anel', dia: '2026-12-24', cadastro: '2026-12-24' })), antes = osDaMesa([...objetos, tenho('sal')]);
  assert.equal(antes.length, 2);
  const lugar = lugarLivre(objetos), depois = osDaMesa([...objetos, tenho('sal', { lugar })]);
  assert.equal(depois.length, 3); assert.deepEqual(depois.slice(0, 2), antes); assert.ok(!antes.some(item => item.lugar.x === lugar.x && item.lugar.y === lugar.y));
  assert.equal(lugarLivre(MATERIAIS.slice(0, CABEM_NA_MESA).map((item, i) => tenho(item.id, { lugar: { x: i * 11, y: 50 } }))), undefined);
});
