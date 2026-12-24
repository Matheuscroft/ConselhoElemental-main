import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// A página da Roda do Ano (ADR-031, seção 13; Matheus, 24/12/2026): desenho, datas por hemisfério, costumes, o que fazer e esbás.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/roda'; export * from './src/lib/altar/guias/roda'; export { RITUAIS_DA_RODA } from './src/lib/altar/rituais-da-roda'; export { MODELOS, modeloPorId } from './src/lib/altar/modelos'; export { LIMITES, TIPOS_DE_PASSO, elementosDosPassos } from './src/lib/altar/tipos'; export { LIGACOES, FICHAS } from './src/lib/altar/compendio';`, resolveDir: '.' }, bundle: true, write: false, platform: 'node', format: 'cjs', tsconfig: 'tsconfig.app.json', logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, festas = Object.values(lib.FESTAS), saba = id => lib.SABAS.find(item => item.id === id);

test('as oito festas têm texto, desenho e ritual próprios, com os mesmos nomes da conta de datas', () => {
  assert.deepEqual(Object.keys(lib.FESTAS), lib.SABAS.map(item => item.id));
  for (const { id, nome } of lib.SABAS) {
    const festa = lib.FESTAS[id];
    assert.equal(festa.nome, nome); assert.equal(festa.id, id); assert.equal(festa.modelo, `saba-${id}`);
    for (const campo of ['tema', 'marca', 'origem', 'sul', 'norte', 'observe']) assert.ok(festa[campo]?.length > 10, `${id}.${campo}`);
    assert.ok(festa.fazer.length === 3 && festa.gestos.length === 3, id);
    const desenho = `public/compendio/sabas/${id}.webp`;
    assert.ok(existsSync(desenho) && statSync(desenho).size < 60_000, desenho);
  }
});

test('gestos cabem num encargo e não contam que vieram do Altar; atalhos levam a rotas que existem', () => {
  const rotas = readFileSync('src/App.tsx', 'utf8');
  for (const item of [...festas, ...lib.ESBAS]) {
    for (const gesto of item.gestos) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, /sab[áa]|esb[áa]|ritual|magia|bruxa|samhain|yule|imbolc|ostara|beltane|litha|lughnasadh|mabon/i); }
    if (item.atalho) assert.ok(rotas.includes(`path="${item.atalho.para}"`), item.atalho.para);
    assert.ok(lib.modeloPorId(item.modelo), item.modelo);
  }
});

test('os rituais dos sabás abrem pelo id, ficam fora da lista geral, valem só Água e avisam da vela', () => {
  assert.equal(lib.RITUAIS_DA_RODA.length, 8);
  const tipos = new Set(lib.TIPOS_DE_PASSO.map(item => item.id));
  for (const ritual of lib.RITUAIS_DA_RODA) {
    assert.ok(!lib.MODELOS.some(item => item.id === ritual.id), ritual.id);
    assert.ok(ritual.nome.length <= lib.LIMITES.nome && ritual.passos.length <= lib.LIMITES.passos);
    for (const passo of ritual.passos) { assert.ok(tipos.has(passo.tipo), `${ritual.id}: ${passo.tipo}`); assert.ok(passo.texto.length <= lib.LIMITES.texto); }
    assert.deepEqual(lib.elementosDosPassos(ritual.passos), ['agua']);
    const texto = ritual.passos.map(passo => passo.texto).join(' ');
    if (/acenda a vela/i.test(texto)) assert.match(texto, /lugar firme.*apague a vela/is, ritual.id);
  }
  assert.equal(lib.modeloPorId('nao-existe'), undefined);
});

test('Yule cai no inverno de cada hemisfério, e a página abre na festa da vez', () => {
  assert.equal(lib.proximoDia(saba('yule'), '2026-12-24', 'south'), '2027-06-21');
  assert.equal(lib.proximoDia(saba('yule'), '2027-06-21', 'south'), '2027-06-21');
  assert.equal(lib.proximoDia(saba('yule'), '2026-12-24', 'north').slice(0, 7), '2027-12');
  assert.equal(lib.sabaDaVez('2026-12-24', 'south').id, 'litha'); // há três dias
  assert.equal(lib.sabaDaVez('2026-12-25', 'south').id, 'lughnasadh');
  assert.equal(lib.sabaDaVez('2026-12-24', 'north').id, 'yule');
});

test('o Sol do desenho anda no sentido do relógio, passa por cada festa no dia dela e troca de lado com o hemisfério', () => {
  assert.deepEqual(['yule', 'imbolc', 'ostara', 'litha', 'samhain'].map(lib.anguloDoSaba), [0, 45, 90, 180, 315]);
  for (const hemisferio of ['south', 'north']) {
    for (const item of lib.SABAS) assert.equal(lib.lugarDeHoje(lib.diaDoSaba(item, 2027, hemisferio), hemisferio), lib.anguloDoSaba(item.id), item.id);
    let antes = lib.lugarDeHoje('2026-12-24', hemisferio), total = 0;
    for (let i = 1; i <= 365; i++) { const agora = lib.lugarDeHoje(new Date(Date.UTC(2026, 11, 24 + i)).toISOString().slice(0, 10), hemisferio), passo = (agora - antes + 360) % 360; assert.ok(passo > 0 && passo < 3, `dia ${i}: ${passo}`); total += passo; antes = agora; }
    assert.ok(Math.abs(total - 360) < 1.5);
  }
  const lados = Math.abs(lib.lugarDeHoje('2027-03-05', 'south') - lib.lugarDeHoje('2027-03-05', 'north'));
  assert.ok(Math.abs(lados - 180) < 8, String(lados));
});

test('as próximas Luas aparecem sem a pessoa observar nada: duas novas e duas cheias', () => {
  const luas = lib.proximasLuas('2026-12-24');
  for (const { id } of lib.ESBAS) assert.ok(luas.filter(lua => lua.chave.startsWith(id)).length >= 2, id);
  assert.deepEqual(luas.map(lua => lua.dia), [...luas.map(lua => lua.dia)].sort());
});

test('as tradições que celebram a roda levam à página, e os textos dizem a idade do calendário', () => {
  for (const id of ['wicca', 'paganismo', 'paganismo-celta', 'druidismo-moderno', 'bruxaria-lunar']) assert.ok(lib.LIGACOES[id].some(item => item.para === '/altar?roda='), id);
  const textos = lib.TEXTOS_DA_RODA;
  assert.match(textos.comoLer.map(item => item.texto).join(' '), /século XX/);
  for (const { url } of textos.fontes) assert.match(url, /^https:\/\/(en|pt)\.wikipedia\.org\/wiki\/\S+$/);
  assert.doesNotMatch(JSON.stringify([lib.FESTAS, lib.ESBAS, textos, lib.RITUAIS_DA_RODA]), /garante|vai atrair|\bcura\b|—/i);
});
