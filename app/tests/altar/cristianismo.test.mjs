// O Cristianismo por dentro (ADR-031, seção 58; Matheus, 26/12/2026: "não queria que fosse extremamente crente, com preconceitos").
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { build } from 'esbuild';

const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/cristianismo'; export * from './src/lib/altar/guias/labirinto'; export { LIMITES } from './src/lib/altar/tipos'; export { PORTAS, PAGINAS_DO_ALTAR } from './src/lib/altar/explorar'; export { fichaPorId } from './src/lib/altar/compendio';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': './src' }, logLevel: 'silent' });
const mod = { exports: {} }; new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, pagina = readFileSync('src/components/altar/PaginaDoCristianismo.tsx', 'utf8');
const respostas = lib.LUGARES_DO_CRISTIANISMO.flatMap(([, itens]) => itens), cenas = [...lib.HISTORIAS.cenas, ...lib.GENTE.cenas], tudo = JSON.stringify([lib.PARADAS, respostas, lib.HISTORIAS, lib.GENTE, { ...lib.TEXTOS_DO_CRISTIANISMO, fontes: [] }]);
const CRENCA = /(?<!\p{L})(deus|anjos?|daimon|gênio|almas?|espíritos?|magia|ritual|altar|oferendas?|sagrad[oa]|orar|rezar|oração|prece|passe)(?!\p{L})/iu, ler = id => respostas.find(item => item.id === id).texto;

test('cada endereço leva a um lugar só, e toda seção existe na página', () => {
  const ids = [...respostas, ...cenas].map(item => item.id).concat(lib.LUGARES_DO_CRISTIANISMO.map(([secao]) => secao), lib.HISTORIAS.id, lib.GENTE.id); assert.equal(new Set(ids).size, ids.length);
  for (const [secao] of lib.LUGARES_DO_CRISTIANISMO) assert.ok(pagina.includes(`id="cristianismo-${secao}"`), secao);
  assert.equal(lib.cenaCrista(lib.GENTE, 'teresa').id, 'teresa'); assert.equal(lib.cenaCrista(lib.HISTORIAS, 'teresa'), undefined);
});

test('o labirinto passa uma vez por cada pedaço, chega perto cedo e vai à beirada no fim', () => {
  const { d, quartos, perto, longe } = lib.tracarLabirinto();
  assert.equal(quartos.length, 44); assert.equal(new Set(quartos.map(String)).size, 44); assert.doesNotMatch(d, /NaN|undefined/);
  assert.deepEqual(quartos[0], [5, 0]); assert.deepEqual(quartos.at(-1), [7, 3]); assert.ok(perto > 0 && perto < 120, `${perto}`); assert.ok(longe > 800 && longe < 1000, `${longe}`);
  assert.deepEqual(lib.PARADAS.map(item => item.id), ['entrar', 'perto', 'longe', 'centro', 'voltar']); for (const item of lib.PARADAS) assert.ok(item.pergunta.endsWith('?'), item.id);
});

test('o rio tem oito pontos com espaço para o dedo', () => {
  assert.equal(lib.BRACOS_DO_RIO.length, 8);
  // Num celular de 320 px, o desenho tem 254 por 339.
  for (const [i, a] of lib.BRACOS_DO_RIO.entries()) { assert.ok(a.x >= 9 && a.x <= 91 && a.y >= 7 && a.y <= 93, a.id); for (const b of lib.BRACOS_DO_RIO.slice(i + 1)) assert.ok(Math.hypot((a.x - b.x) * 2.54, (a.y - b.y) * 3.39) >= 44, `${a.id} e ${b.id}`); }
});

test('as cenas têm texto, pergunta e gestos sem crença que cabem num encargo', () => {
  assert.equal(lib.HISTORIAS.cenas.length, 6); assert.equal(lib.GENTE.cenas.length, 9);
  for (const item of cenas) { assert.ok(item.linhas.length >= 2 && item.observe.endsWith('?'), item.id); assert.equal(item.gestos.length, 2); for (const gesto of item.gestos) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, CRENCA); } }
  assert.doesNotMatch(tudo, /—/);
});

test('não prega, não condena ninguém e não cobra perdão de quem foi machucado', () => {
  assert.match(ler('preciso-crer'), /^Não\./); assert.match(ler('lgbt'), /^Você não é um erro/); assert.match(ler('lgbt'), /"Cura gay" não funciona/); assert.match(ler('perdoar'), /nem voltar para quem machucou, nem deixar de denunciar/); assert.match(lib.cenaCrista(lib.HISTORIAS, 'filho').cuidado, /violência/);
  assert.doesNotMatch(tudo, /aceite jesus|única verdade|vai para o inferno|arrependa-se|encardid/i);
  const { limite, deOnde } = lib.TEXTOS_DO_CRISTIANISMO; assert.match(limite, /não prega/); assert.match(limite, /médico, remédio ou terapia/); assert.match(deOnde, /não vale pontos/); assert.ok(pagina.includes('tel:188') && pagina.includes('.limite}'));
  assert.match(lib.cenaCrista(lib.GENTE, 'joao').cuidado, /médico ou psicólogo/); assert.match(lib.cenaCrista(lib.GENTE, 'hildegarda').cuidado, /Não troque tratamento/);
});

test('conta as feridas e diz como pedir ajuda', () => {
  assert.deepEqual(lib.FERIDAS.map(item => item.id), ['fogueiras', 'escravidao', 'judeus', 'terreiros', 'mulheres', 'culpa']); assert.match(ler('terreiros'), /É crime.*Disque 100/); assert.match(ler('judeus'), /Jesus, que era judeu/); assert.match(ler('culpa'), /isso é abuso/);
});

test('todos os desenhos existem, sem sobra e leves', () => {
  const pasta = 'public/compendio/cristianismo/cenas', usados = cenas.map(item => item.id).concat('mesa', 'rio', 'feridas');
  assert.deepEqual(readdirSync(pasta).sort(), usados.map(id => `${id}.webp`).sort()); for (const id of usados) { const kb = statSync(`${pasta}/${id}.webp`).size / 1024; assert.ok(kb > 3 && kb < 90, `${id} ${kb}`); }
});

test('acha-se por Explorar e pelo Compêndio, e leva a módulos que existem', () => {
  assert.equal(lib.PORTAS.find(porta => porta.id === 'crista').paginas[0], 'cristianismo'); assert.ok(lib.PAGINAS_DO_ALTAR.some(item => item.para === '/altar?cristianismo='));
  const destinos = new Set([...respostas, ...cenas].map(item => item.id).concat('', lib.GENTE.id));
  for (const id of ['cristianismo', 'hesicasmo', 'mistica-e-oracao-contemplativa', 'via-sacra-adoracao-romaria', 'pentecostal-e-carismatica', 'catolica-popular']) { const elo = lib.fichaPorId(id).ligacoes.find(item => item.para.startsWith('/altar?cristianismo=')); assert.ok(elo && destinos.has(elo.para.split('=')[1]), id); }
  const app = readFileSync('src/App.tsx', 'utf8'), rotas = [...lib.PARA_LEVAR.flatMap(item => item.elo ?? []), ...cenas.flatMap(item => item.atalho ?? [])].map(item => item.para.split('?')[0]);
  for (const rota of rotas) assert.ok(app.includes(`"${rota}"`), rota);
  const fontes = lib.TEXTOS_DO_CRISTIANISMO.fontes.map(item => item.url); assert.ok(fontes.length >= 20); assert.equal(new Set(fontes).size, fontes.length); for (const url of fontes) assert.match(url, /^https:\/\//);
});
