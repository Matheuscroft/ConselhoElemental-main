import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// A Mesopotâmia por dentro (ADR-031, seção 48): as salas, os sete portões, a respiração com os ventos, os desenhos e os cuidados.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/mesopotamia'; export { acharSala } from './src/lib/altar/guias/salas'; export { MODELOS } from './src/lib/altar/modelos'; export { LIMITES } from './src/lib/altar/tipos'; export { FICHAS } from './src/lib/altar/compendio'; export { DESTINOS, PERGUNTAS } from './src/lib/altar/guias/magia';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': `${process.cwd()}/src` }, loader: { '.json': 'json' } });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, salas = lib.SALAS_DA_MESOPOTAMIA, cenas = salas.flatMap(sala => sala.cenas), cena = id => cenas.find(item => item.id === id);
const tudo = JSON.stringify([salas, lib.O_QUE_PESA, lib.VENTOS, lib.TEXTOS_DA_MESOPOTAMIA]), pagina = readFileSync('src/components/altar/PaginaDaMesopotamia.tsx', 'utf8'), css = readFileSync('src/components/altar/mesopotamia.css', 'utf8');

test('são nove lugares, e nenhum nome se repete', () => {
  assert.deepEqual(Object.fromEntries(salas.map(sala => [sala.id, sala.cenas.length])), { deuses: 7, sopro: 6, sinais: 5, gilgamesh: 7, tabuleta: 0, dia: 6, guardas: 5, hoje: 5, portoes: 9 });
  const ids = [...salas, ...cenas].map(item => item.id); assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.ok(lib.acharSala(salas, id), id);
});

test('cada cena conta, explica, dá um exemplo de hoje, uma pergunta e três gestos', () => {
  for (const item of cenas) {
    assert.equal(item.linhas.length, 3, item.id); assert.equal(item.linhas[2][0], 'Na vida real', item.id); assert.match(item.observe, /\?$/, item.id); assert.equal(item.gestos.length, 3, item.id);
  }
  assert.equal(new Set(cenas.map(item => item.observe)).size, cenas.length); assert.equal(new Set(cenas.flatMap(item => item.gestos)).size, cenas.length * 3);
});

test('os sete portões seguem a ordem da tradução de Oxford, e a página conta a outra versão', () => {
  assert.deepEqual(salas.find(sala => sala.id === 'portoes').cenas.slice(0, 7).map(item => item.nome.split(': ')[1]), ['o turbante', 'as contas do pescoço', 'as contas do peito', 'o peitoral', 'o anel de ouro', 'a vara de medir', 'a veste']);
  assert.match(salas.find(sala => sala.id === 'portoes').deOnde, /manuscritos põe a vara de medir no primeiro/);
  assert.deepEqual(lib.O_QUE_PESA.map(item => item.cena), [1, 2, 3, 4, 5, 6, 7].map(n => `portao-${n}`)); assert.equal(new Set(lib.O_QUE_PESA.map(item => item.frase)).size, 7);
});

test('respirar com o vento: oito sopros, sem prender o ar, e a conta fecha', () => {
  assert.deepEqual(lib.VENTOS.map(item => item.id), ['vento-norte', 'vento-sul', 'vento-leste', 'vento-oeste']);
  for (const vento of lib.VENTOS) {
    const ciclo = vento.inspirar + vento.soltar; assert.ok(vento.soltar >= vento.inspirar && ciclo >= 8 && ciclo <= 10, vento.id); assert.ok(cena(vento.id), vento.id);
    assert.deepEqual({ ...lib.soproAgora(vento, 0) }, { fase: 'inspirar', volta: 0, resta: vento.inspirar }); assert.deepEqual({ ...lib.soproAgora(vento, vento.inspirar) }, { fase: 'soltar', volta: 0, resta: vento.soltar });
    assert.equal(lib.soproAgora(vento, ciclo - .01).fase, 'soltar'); assert.equal(lib.soproAgora(vento, ciclo).volta, 1); assert.equal(lib.soproAgora(vento, ciclo * lib.SOPROS - .01).fase, 'soltar'); assert.equal(lib.soproAgora(vento, ciclo * lib.SOPROS).fase, 'fim'); assert.equal(lib.soproAgora(vento, 9999).fase, 'fim');
  }
  assert.match(lib.TEXTOS_DA_MESOPOTAMIA.respirar, /sem prender/); assert.match(lib.TEXTOS_DA_MESOPOTAMIA.respirarCuidado, /tontura.*pare/); assert.match(css, /prefers-reduced-motion/);
});

test('os gestos cabem num encargo e não levam crença', () => {
  for (const gesto of cenas.flatMap(item => item.gestos)) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, /inanna|enlil|gilgamesh|mesopot|ritual|magia|deus|espírito|sagrad|feiti|portão|oração/i, gesto); }
});

test('nada promete nem manda; dor, luto, bebida e medo estão cuidados', () => {
  assert.doesNotMatch(tudo, /vai acontecer com você|garant|você deve|—/i);
  for (const id of ['portao-7', 'luto']) assert.match(cena(id).cuidado, /188.*CVV/, id);
  assert.match(lib.O_QUE_PESA[6].porque, /188/); assert.match(lib.TEXTOS_DA_MESOPOTAMIA.aviso, /não prevê nada.*188/); assert.match(cena('ninkasi').cuidado, /CAPS/); assert.match(cena('desfazer').cuidado, /psicólogo/); assert.match(cena('figado').cuidado, /sacrifício/);
});

test('o que é disputado ou inventado aparece como tal', () => {
  assert.match(JSON.stringify(cena('enlil').linhas), /discordam/); assert.match(JSON.stringify(cena('anunnaki').linhas), /traduziu errado/); assert.match(JSON.stringify(cena('necronomicon').linhas), /inventou/); assert.match(JSON.stringify(cena('quem-cultua').linhas), /reconstrução/); assert.match(cena('pazuzu').cuidado, /Exorcista/);
  assert.match(lib.TEXTOS_DA_MESOPOTAMIA.deOnde, /rascunho, à espera de Matheus/); const fontes = lib.TEXTOS_DA_MESOPOTAMIA.fontes; assert.equal(new Set(fontes.map(fonte => fonte.url)).size, fontes.length); assert.ok(fontes.every(fonte => fonte.url.startsWith('https://')));
});

test('cada cena tem desenho, e a cidade e a tabuleta também', () => {
  for (const id of ['cidade', 'tabuleta', ...cenas.map(item => item.id)]) { const caminho = `public/compendio/mesopotamia/cenas/${id}.webp`; assert.ok(existsSync(caminho), caminho); const peso = statSync(caminho).size; assert.ok(peso > 3_000 && peso < 130_000, `${caminho}: ${peso}`); }
});

test('no celular, dá para tocar em cada lugar da cidade sem errar', () => {
  const larg = 288, alto = larg * 1120 / 960;
  salas.forEach((a, i) => salas.slice(i + 1).forEach(b => assert.ok(Math.hypot((a.x - b.x) * larg / 100, (a.y - b.y) * alto / 100) >= 48, `${a.id} e ${b.id}`)));
  for (const sala of salas) assert.ok(sala.x >= 12 && sala.x <= 88 && sala.y >= 6 && sala.y <= 94, sala.id);
});

test('os caminhos de dentro e de fora existem', () => {
  for (const id of lib.RITUAIS_DA_MESOPOTAMIA) { const modelo = lib.MODELOS.find(item => item.id === id); assert.ok(modelo && modelo.passos.length >= 6, id); assert.ok(pagina.includes(`modelo=${id}`), id); }
  assert.ok(lib.FICHAS.find(item => item.id === 'mesopotamica').ligacoes.some(item => item.para === '/altar?mesopotamia=')); assert.ok(lib.DESTINOS.some(item => item.id === 'mesopotamia')); assert.ok(lib.PERGUNTAS.some(item => item.opcoes.some(opcao => opcao.para.mesopotamia)));
  const app = readFileSync('src/App.tsx', 'utf8');
  for (const { atalho } of cenas) if (atalho) { const [rota, resto = ''] = atalho.para.split('?'); assert.ok(app.includes(`path="${rota}"`), atalho.para); const q = new URLSearchParams(resto); if (q.get('compendio') && !['planetas', 'guarda'].includes(q.get('compendio'))) assert.ok(lib.FICHAS.some(item => item.id === q.get('compendio')), atalho.para); if (q.has('mesopotamia')) assert.ok(lib.acharSala(salas, q.get('mesopotamia')), atalho.para); }
});
