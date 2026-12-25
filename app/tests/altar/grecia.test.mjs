import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// A página da Grécia e de Roma (ADR-031, seção 30; Matheus, 25/12/2026): os lugares, o Olimpo, as máximas, as Moiras, a data à romana, as raízes e os rios.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/grecia'; export { modeloPorId } from './src/lib/altar/modelos'; export { FICHAS } from './src/lib/altar/compendio'; export { LIMITES } from './src/lib/altar/tipos';`, resolveDir: '.', loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': './src' }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, tela = readFileSync('src/components/altar/PaginaDaGrecia.tsx', 'utf8'), rotas = readFileSync('src/App.tsx', 'utf8');
const cena = id => { const caminho = `public/compendio/grecia/cenas/${id}.webp`; assert.ok(existsSync(caminho) && statSync(caminho).size > 3_000 && statSync(caminho).size < 80_000, caminho); };
const leva = ({ para }) => assert.ok(rotas.includes(`path="${new URL(para, 'https://app').pathname}"`), para);
const CRENCA = /\b(deus|deuses|deusa|zeus|h[ée]stia|h[ée]cate|apolo|alma|esp[íi]rit\w*|magia|ritual|altar|oferenda|liba[çc][ãa]o|sagrado|orar|ora[çc][ãa]o)\b/i;
const cabe = gesto => { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, CRENCA); };
const romana = (ano, mes, dia) => lib.dataRomana(new Date(ano, mes - 1, dia)).latim;

test('são dez lugares, com cena, texto e três gestos que cabem num encargo', () => {
  assert.equal(new Set(lib.LUGARES.map(item => item.id)).size, 10); cena('mapa'); assert.equal(lib.LUGARES[0].id, 'lar'); assert.equal(lib.LUGARES.at(-1).id, 'olimpo');
  for (const lugar of lib.LUGARES) { cena(lugar.id); leva(lugar.atalho); assert.match(lugar.observe, /\?$/); assert.equal(lugar.gestos.length, 3); lugar.gestos.forEach(cabe); assert.ok(lugar.rotulo.length <= 6, lugar.rotulo); }
});

test('os toques do mapa não se encostam na tela mais estreita', () => {
  for (const a of lib.LUGARES) { assert.ok(a.x >= 10 && a.x <= 90 && a.y >= 8 && a.y <= 95, a.id); for (const b of lib.LUGARES) if (a !== b) assert.ok(Math.hypot((a.x - b.x) * 2.88, (a.y - b.y) * 3.36) >= 48, `${a.id} e ${b.id}`); }
});

test('os doze têm desenho, dois nomes e o que muda em Roma; só Apolo não troca', () => {
  assert.equal(new Set(lib.OLIMPICOS.map(item => item.id)).size, 12);
  for (const item of lib.OLIMPICOS) { cena(`deus-${item.id}`); for (const campo of ['grego', 'romano', 'objeto', 'quem', 'historia', 'emRoma', 'naVida']) assert.ok(item[campo]?.length > 1, `${item.id}.${campo}`); }
  assert.deepEqual(lib.OLIMPICOS.filter(item => item.grego === item.romano).map(item => item.id), ['apolo']);
});

test('a data à romana conta para a frente, com as duas pontas', () => {
  assert.equal(romana(2026, 12, 25), 'a.d. VIII Kal. Ian.'); assert.equal(romana(2026, 1, 1), 'Kalendis Ian.'); assert.equal(romana(2026, 12, 31), 'pridie Kal. Ian.');
  assert.equal(romana(2026, 3, 15), 'Idibus Mart.'); assert.equal(romana(2026, 3, 14), 'pridie Id. Mart.'); assert.equal(romana(2026, 4, 13), 'Idibus Apr.'); assert.equal(romana(2026, 10, 7), 'Nonis Oct.'); assert.equal(romana(2026, 11, 5), 'Nonis Nov.');
  assert.equal(romana(2026, 4, 21), 'a.d. XI Kal. Mai.'); assert.equal(romana(2026, 8, 14), 'a.d. XIX Kal. Sept.'); assert.equal(romana(2026, 9, 2), 'a.d. IV Non. Sept.'); assert.equal(romana(2026, 9, 6), 'a.d. VIII Id. Sept.');
  assert.match(lib.dataRomana(new Date(2026, 11, 25)).portugues, /8º dia antes das calendas de janeiro/); assert.match(lib.dataRomana(new Date(2026, 2, 14)).portugues, /véspera dos idos de março/);
});

test('o ano bissexto repete o sexto dia, e nenhuma data se repete no resto', () => {
  assert.equal(romana(2028, 2, 24), 'a.d. VI Kal. Mart.'); assert.equal(romana(2028, 2, 25), 'a.d. bis VI Kal. Mart.'); assert.equal(romana(2028, 2, 26), 'a.d. V Kal. Mart.'); assert.equal(romana(2028, 2, 29), 'pridie Kal. Mart.'); assert.equal(romana(2027, 2, 28), 'pridie Kal. Mart.'); assert.equal(romana(2028, 2, 14), 'a.d. XVI Kal. Mart.');
  for (const ano of [2027, 2028]) { const ditas = new Set(); let dias = 0; for (let dia = new Date(ano, 0, 1); dia.getFullYear() === ano; dia = new Date(ano, dia.getMonth(), dia.getDate() + 1)) { dias++; const { latim, portugues } = lib.dataRomana(dia); assert.doesNotMatch(latim + portugues, /undefined|NaN/); ditas.add(latim); } assert.equal(ditas.size, dias); }
});

test('a festa é a de hoje ou a próxima, inclusive na virada do ano', () => {
  const festa = (mes, dia) => { const { festa, faltam } = lib.proximaFesta(new Date(2026, mes - 1, dia)); return [festa.id, faltam]; };
  assert.deepEqual(festa(12, 25), ['sol', 0]); assert.deepEqual(festa(12, 26), ['jano', 14]); assert.deepEqual(festa(12, 20), ['saturnalia', 0]); assert.deepEqual(festa(2, 21), ['parentalia', 0]); assert.deepEqual(festa(2, 22), ['caristia', 0]); assert.deepEqual(festa(4, 20), ['parilia', 1]);
  assert.equal(new Set(lib.FESTAS.map(item => item.mes)).size, 12); for (const item of lib.FESTAS) assert.ok(item.dia <= (item.ate ?? item.dia) && item.texto && item.naVida, item.id);
});

test('a máxima dura o dia todo, troca no seguinte e cada uma cabe num encargo', () => {
  assert.equal(lib.MAXIMAS.length, 24); assert.equal(new Set(lib.MAXIMAS.map(item => item.n)).size, 24); assert.equal(lib.DA_PORTA.length, 3);
  assert.equal(lib.maximaDoDia(new Date(2026, 5, 3, 0, 5)), lib.maximaDoDia(new Date(2026, 5, 3, 23, 50))); assert.equal(lib.maximaDoDia(new Date(2026, 5, 4)), (lib.maximaDoDia(new Date(2026, 5, 3)) + 1) % 24);
  for (const item of lib.MAXIMAS) { assert.ok(item.n >= 1 && item.n <= 147); assert.match(item.grego, /^[\p{Script=Greek}\s]+$/u); cabe(item.gesto); }
});

test('três Moiras, quatro raízes, duas forças e cinco rios; quem corta traz o 188', () => {
  assert.equal(lib.MOIRAS.length, 3); for (const item of lib.MOIRAS) { leva(item.atalho); item.gestos.forEach(cabe); assert.match(item.observe, /\?$/); }
  assert.match(lib.MOIRAS.find(item => item.id === 'atropos').cuidado, /188/); assert.match(tela, /moira\.cuidado/);
  assert.deepEqual(lib.RAIZES.map(item => item.id).sort(), ['agua', 'ar', 'fogo', 'terra']); assert.equal(lib.FORCAS.length, 2); assert.equal(new Set(lib.RIOS.map(item => item.id)).size, 5);
});

test('as ligações e os rituais existem, e as fichas trazem a página', () => {
  for (const item of [...lib.CONTAS_DA_GRECIA, ...lib.PRATICAS_DA_GRECIA.itens]) if (item.atalho) leva(item.atalho);
  for (const { id, nome } of lib.PRATICAS_DA_GRECIA.modelos) assert.equal(lib.modeloPorId(id)?.nome, nome);
  for (const id of ['helenismo', 'paganismo-romano', 'greco-romana', 'papiros-magicos-gregos', 'romana-etrusca-e-celta-antigas']) assert.ok(lib.FICHAS.find(item => item.id === id)?.ligacoes.some(item => item.para === '/altar?grecia='), id);
});

test('os limites estão escritos: mapa inventado, tradução nossa, reconstrução, maldição só como história; nada é guardado', () => {
  const T = lib.TEXTOS_DA_GRECIA, historia = T.historia.map(item => item.texto).join(' ');
  assert.match(T.mapaDeOnde, /inventado/); assert.match(T.maximasDeOnde, /tradução é do app/); assert.match(T.raizesDeOnde, /discordava/); assert.match(historia, /reconstrução moderna/); assert.match(historia, /aqui não se ensina/); assert.match(historia, /escravizada/);
  assert.match(lib.LUGARES.find(item => item.id === 'hades').cuidado, /188/); assert.match(lib.LUGARES.find(item => item.id === 'sono').cuidado, /procure atendimento/); assert.match(lib.LUGARES.find(item => item.id === 'delfos').cuidado, /Não respire/);
  assert.ok(T.fontes.length >= 10 && T.fontes.every(fonte => fonte.url.startsWith('https://')));
  assert.doesNotMatch(tela, /localStorage|addAltar|registrar/);
});
