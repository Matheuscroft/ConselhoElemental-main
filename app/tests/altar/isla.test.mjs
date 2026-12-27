// O Islã por dentro (ADR-031, seção 61; Matheus, 26/12/2026: "desenvolver o islamismo, islamismo esotérico existe, né?").
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { build } from 'esbuild';

const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/isla'; export * from './src/lib/altar/guias/padrao-de-estrelas'; export { cenaCrista } from './src/lib/altar/guias/cristianismo'; export { LIMITES } from './src/lib/altar/tipos'; export { PORTAS, PAGINAS_DO_ALTAR } from './src/lib/altar/explorar'; export { fichaPorId } from './src/lib/altar/compendio';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': './src' }, logLevel: 'silent' });
const mod = { exports: {} }; new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, pagina = readFileSync('src/components/altar/PaginaDoIsla.tsx', 'utf8');
const respostas = lib.LUGARES_DO_ISLA.flatMap(([, itens]) => itens), cenas = [...lib.HISTORIAS_DO_ISLA.cenas, ...lib.QUEM_VIVEU.cenas], tudo = JSON.stringify([lib.PASSOS_DO_PADRAO, respostas, lib.HISTORIAS_DO_ISLA, lib.QUEM_VIVEU, { ...lib.TEXTOS_DO_ISLA, fontes: [] }]);
const CRENCA = /(?<!\p{L})(deus|anjos?|daimon|gênio|almas?|espíritos?|magia|ritual|altar|oferendas?|sagrad[oa]|orar|rezar|oração|prece|passe)(?!\p{L})/iu, ler = id => respostas.find(item => item.id === id).texto;

test('cada endereço leva a um lugar só, e toda seção existe na página', () => {
  const ids = [...respostas, ...cenas].map(item => item.id).concat(lib.LUGARES_DO_ISLA.map(([secao]) => secao), lib.HISTORIAS_DO_ISLA.id, lib.QUEM_VIVEU.id); assert.equal(new Set(ids).size, ids.length);
  for (const [secao] of lib.LUGARES_DO_ISLA) assert.ok(pagina.includes(`id="isla-${secao}"`), secao);
});

test('o padrão nasce de oito pontos e enche a parede sem sobrar nem faltar', () => {
  assert.deepEqual(lib.PASSOS_DO_PADRAO.map(item => item.id), ['circulo', 'pontos', 'quadrados', 'estrela', 'sem-fim']); for (const item of lib.PASSOS_DO_PADRAO) assert.ok(item.pergunta.endsWith('?'), item.id);
  assert.equal(lib.OITO.length, 8); for (const [x, y] of lib.OITO) assert.ok(Math.abs(Math.hypot(x, y) - lib.RAIO) < .02);
  assert.equal(lib.ESTRELA.split(' ').length, 16); assert.ok(lib.QUADRADOS_DA_ESTRELA.every(pontos => pontos.split(' ').length === 4)); assert.doesNotMatch(lib.ESTRELA + lib.MIOLO, /NaN/);
  assert.equal(lib.ESTRELAS.length, 25); assert.deepEqual(lib.ESTRELAS.filter(item => !item.onda), [{ x: lib.LADO_DO_PADRAO / 2, y: lib.LADO_DO_PADRAO / 2, onda: 0 }]); assert.equal(Math.min(...lib.ESTRELAS.map(item => item.x)), lib.RAIO); assert.equal(Math.max(...lib.ESTRELAS.map(item => item.x)), lib.LADO_DO_PADRAO - lib.RAIO);
});

test('a viagem tem a partida, sete vales e o espelho, com espaço para o dedo', () => {
  assert.deepEqual(lib.VALES.map(item => item.id), ['partida', 'busca', 'amor', 'saber', 'desapego', 'unidade', 'espanto', 'nada', 'espelho']); assert.match(ler('espelho'), /trinta pássaros/);
  // Num celular de 320 px, o desenho tem 254 por 339.
  for (const [i, a] of lib.VALES.entries()) { assert.ok(a.x >= 9 && a.x <= 91 && a.y >= 7 && a.y <= 93, a.id); for (const b of lib.VALES.slice(i + 1)) assert.ok(Math.hypot((a.x - b.x) * 2.54, (a.y - b.y) * 3.39) >= 44, `${a.id} e ${b.id}`); }
});

test('as cenas têm texto, pergunta e gestos sem crença que cabem num encargo', () => {
  assert.equal(lib.HISTORIAS_DO_ISLA.cenas.length, 6); assert.equal(lib.QUEM_VIVEU.cenas.length, 8);
  for (const item of cenas) { assert.ok(item.linhas.length >= 2 && item.observe.endsWith('?'), item.id); assert.equal(item.gestos.length, 2); for (const gesto of item.gestos) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, CRENCA); } }
  assert.doesNotMatch(tudo, /—/);
});

test('responde se existe um Islã esotérico, e não o separa da religião', () => {
  assert.match(ler('esoterico'), /^Existe/); assert.match(ler('esoterico'), /sufismo/); assert.match(ler('sufismo'), /segue a religião por inteiro/); assert.match(ler('mestre'), /abuso/); assert.match(ler('centros'), /Não são os chakras/); assert.match(ler('aceitam'), /^Não\./);
});

test('não prega, não ofende e não manda trocar o médico', () => {
  const { limite, deOnde } = lib.TEXTOS_DO_ISLA; assert.match(limite, /não prega/); assert.match(limite, /não ensina a chamar jinn/); assert.match(limite, /médico, remédio ou terapia/); assert.match(deOnde, /não vale pontos/); assert.ok(pagina.includes('tel:188') && pagina.includes('.limite}'));
  assert.match(ler('jinn-ou-doenca'), /pede médico/); assert.match(ler('jinn-mau'), /^Não\./); assert.match(ler('gay-e-muculmano'), /Ninguém é um erro/); assert.match(ler('islamofobia'), /é crime.*Disque 100/);
  assert.match(lib.cenaCrista(lib.HISTORIAS_DO_ISLA, 'majnun').cuidado, /é crime/); assert.match(lib.cenaCrista(lib.HISTORIAS_DO_ISLA, 'borboletas').cuidado, /machuca/);
  assert.doesNotMatch(tudo, /infiel|única verdade|fanátic|maometan/i); assert.match(ler('ramada'), /doente, grávida/);
});

test('o que é lenda aparece como lenda, e os profetas não são desenhados', () => {
  assert.ok(lib.cenaCrista(lib.QUEM_VIVEU, 'rabia').linhas.some(([titulo]) => titulo === 'A lenda')); assert.match(JSON.stringify(lib.cenaCrista(lib.QUEM_VIVEU, 'fatima')), /duvidam que tenha existido/); assert.match(ler('imagem'), /o app respeita/);
  const desenhos = readFileSync('scripts/desenhos/cenas-do-isla.mjs', 'utf8'), pintura = id => desenhos.split(`\n  ${id}: tela(`)[1].split('\n')[0]; for (const id of ['khadija', 'bilal']) assert.doesNotMatch(pintura(id), /tunica\(|deTurbante\(|comVeu\(|comBracos\(|sentado\(|gente\(/, id);
});

test('todos os desenhos existem, sem sobra e leves', () => {
  const pasta = 'public/compendio/isla/cenas', usados = cenas.map(item => item.id).concat('patio', 'giro', 'vales', 'cha', 'jinn');
  assert.deepEqual(readdirSync(pasta).sort(), usados.map(id => `${id}.webp`).sort()); for (const id of usados) { const kb = statSync(`${pasta}/${id}.webp`).size / 1024; assert.ok(kb > 3 && kb < 90, `${id} ${kb}`); }
});

test('acha-se por Explorar e pelo Compêndio, e leva a módulos que existem', () => {
  assert.ok(lib.PORTAS.find(porta => porta.id === 'crista').paginas.includes('isla')); assert.ok(lib.PAGINAS_DO_ALTAR.some(item => item.para === '/altar?isla='));
  const destinos = new Set([...respostas, ...cenas].map(item => item.id).concat('', lib.LUGARES_DO_ISLA.map(([secao]) => secao)));
  for (const id of ['isla', 'dhikr', 'ruqyah', 'marabuto-e-zar', 'amuleto-escrito-islamico-ta-wiz']) { const elo = lib.fichaPorId(id).ligacoes.find(item => item.para.startsWith('/altar?isla=')); assert.ok(elo && destinos.has(elo.para.split('=')[1]), id); }
  const app = readFileSync('src/App.tsx', 'utf8'), rotas = [...lib.PARA_LEVAR_DO_ISLA.flatMap(item => item.elo ?? []), ...cenas.flatMap(item => item.atalho ?? [])].map(item => item.para.split('?')[0]);
  for (const rota of rotas) assert.ok(app.includes(`"${rota}"`), rota);
  const fontes = lib.TEXTOS_DO_ISLA.fontes.map(item => item.url); assert.ok(fontes.length >= 20); assert.equal(new Set(fontes).size, fontes.length); for (const url of fontes) assert.match(url, /^https:\/\//);
});
