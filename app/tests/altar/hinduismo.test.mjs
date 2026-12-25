import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// A página do Hinduísmo (ADR-031, seção 26; Matheus, 25/12/2026): a margem do rio que se toca, as oito salas e "Como está o seu dia?".
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/hinduismo'; export { acharSala } from './src/lib/altar/guias/salas'; export { modeloPorId } from './src/lib/altar/modelos'; export { FICHAS } from './src/lib/altar/compendio'; export { LIMITES } from './src/lib/altar/tipos';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': './src' }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, SALAS = lib.SALAS_DO_RIO, textos = lib.TEXTOS_DO_HINDUISMO, tela = readFileSync('src/components/altar/PaginaDoHinduismo.tsx', 'utf8'), rotas = readFileSync('src/App.tsx', 'utf8');
const cena = id => { const caminho = `public/compendio/hinduismo/cenas/${id}.webp`; assert.ok(existsSync(caminho) && statSync(caminho).size > 3_000 && statSync(caminho).size < 130_000, caminho); };
const leva = para => { const url = new URL(para, 'https://app'); assert.ok(rotas.includes(`path="${url.pathname}"`), para); };
const todas = SALAS.flatMap(sala => sala.cenas), por = Object.fromEntries(todas.map(item => [item.id, item]));

test('são oito salas, com as contas da tradição, e cada cena tem desenho, texto e um nome que só ela usa', () => {
  assert.deepEqual(Object.fromEntries(SALAS.map(sala => [sala.id, sala.cenas.length])), { fases: 4, deuses: 7, caminhos: 4, objetivos: 4, historia: 0, regras: 10, gunas: 3, avatares: 10 });
  const ids = [...SALAS, ...todas, ...textos.festas].map(item => item.id); assert.equal(new Set(ids).size, ids.length);
  for (const id of ['rio', ...textos.festas.map(item => item.id)]) cena(id);
  for (const item of todas) { cena(item.id); assert.ok(item.tema && item.linhas.length >= 2 && item.linhas.every(([nome, texto]) => nome && texto.length > 5), item.id); assert.ok(lib.acharSala(SALAS, item.id).cenas.includes(item)); }
  for (const sala of SALAS) assert.equal(lib.acharSala(SALAS, sala.id), sala); assert.equal(lib.acharSala(SALAS, ''), undefined);
  assert.equal(textos.vedas.length, 4); assert.equal(textos.correntes.length, 4);
  assert.ok(lib.FICHAS.find(item => item.id === 'hinduismo')?.ligacoes.some(item => item.para.startsWith('/altar?hinduismo=')));
});

test('os toques da margem não se encostam na tela mais estreita', () => {
  for (const a of SALAS) { assert.ok(a.x >= 10 && a.x <= 90 && a.y >= 8 && a.y <= 90, a.id); for (const b of SALAS) if (a !== b) assert.ok(Math.abs(a.x - b.x) / 100 * 288 >= 48 || Math.abs(a.y - b.y) / 100 * 336 >= 48, `${a.id} e ${b.id}`); }
});

test('o gesto cabe num encargo e não conta a fé de ninguém; todo atalho leva a algo que existe', () => {
  for (const item of todas) {
    assert.equal(item.gestos.length, 3, item.id); assert.match(item.observe, /\?$/);
    for (const gesto of item.gestos) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, /hindu|d?h?arma|carma|karma|moksha|guna|avatar|yama|puja|mantra|yoga|deus|krishna|shiva|vishnu|medita|templo|ritual|altar/i); }
    if (item.atalho) leva(item.atalho.para); if (item.modelo) assert.ok(lib.modeloPorId(item.modelo), item.modelo);
  }
  for (const id of ['fazer-e-soltar', 'uma-luz-e-um-obrigado']) { assert.ok(lib.modeloPorId(id).passos.length >= 5); assert.ok(tela.includes(`modelo=${id}`), id); }
  assert.deepEqual(lib.SITUACOES_DO_HINDUISMO.map(item => item.cena), lib.acharSala(SALAS, 'caminhos').cenas.map(item => item.id));
});

test('"Como está o seu dia?" só responde com as três', () => {
  assert.deepEqual(lib.COMO_ESTA_O_DIA.map(item => item.respostas.map(resposta => resposta.guna)), Array(3).fill(['sattva', 'rajas', 'tamas']));
  assert.equal(lib.fioDoDia({}), undefined); assert.equal(lib.fioDoDia({ corpo: 'tamas', cabeca: 'tamas' }), undefined);
  assert.equal(lib.fioDoDia({ corpo: 'tamas', cabeca: 'rajas', vontade: 'tamas' }), 'tamas'); assert.equal(lib.fioDoDia({ corpo: 'sattva', cabeca: 'rajas', vontade: 'rajas' }), 'rajas');
  assert.equal(lib.fioDoDia({ corpo: 'sattva', cabeca: 'rajas', vontade: 'tamas' }), 'mistura');
  assert.deepEqual(Object.keys(textos.fios).sort(), ['mistura', 'rajas', 'sattva', 'tamas']);
});

test('os limites estão escritos: ajuda, abuso, castas, suástica e a história sem mito', () => {
  const historia = textos.historia.map(item => item.texto).join(' ');
  assert.match(por['nao-violencia'].cuidado, /190.*180/); assert.match(por.renuncia.cuidado, /188/); assert.match(por.shiva.cuidado, /188/); assert.match(por.devocao.cuidado, /dinheiro, segredo/); assert.match(por.tamas.cuidado, /profissional/); assert.match(por.dharma.cuidado, /lugar fixo/);
  assert.match(textos.aviso, /substitui tratamento/); assert.match(historia, /dalits/); assert.match(historia, /1950/); assert.match(historia, /nazismo/); assert.match(historia, /não serve para culpar quem sofre/); assert.match(historia, /século XIX/);
  assert.ok(textos.fontes.length >= 18 && textos.fontes.every(fonte => fonte.url.startsWith('https://'))); assert.equal(new Set(textos.fontes.map(fonte => fonte.url)).size, textos.fontes.length);
  assert.doesNotMatch(tela, /localStorage|addAltar|registrar/);
});
