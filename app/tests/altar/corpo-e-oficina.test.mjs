import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// A seção 36 do ADR-031 (Matheus, 25/12/2026): "Como estou hoje?" e os quatro gestos, as três forças do tai chi, a espagíria e o laboratório em casa.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/corpo'; export * from './src/lib/altar/guias/jin'; export * from './src/lib/altar/guias/oficina-da-alquimia'; export { RETRATOS } from './src/lib/altar/guias/elemental'; export { TEXTOS_DA_ALQUIMIA } from './src/lib/altar/guias/alquimia'; export { LIMITES } from './src/lib/altar/tipos'; export { LIMITES as DA_LISTA } from './src/lib/listas/tipos';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': './src' }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, ler = nome => readFileSync(`src/components/altar/${nome}.tsx`, 'utf8'), telas = ['ComoEstouHoje', 'AvancoCedoEscuto', 'OficinaDaAlquimia'].map(ler), ELEMENTOS = ['fogo', 'agua', 'ar', 'terra'];
const cena = (pasta, id) => { const caminho = `public/compendio/${pasta}/cenas/${id}.webp`; assert.ok(existsSync(caminho) && statSync(caminho).size > 3_000 && statSync(caminho).size < 100_000, caminho); };
const gestosBons = item => { assert.equal(item.gestos.length, 3); assert.match(item.observe, /\?$/); for (const gesto of item.gestos) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, /element|alqu[ií]|espag|\bjin\b|\btao|magia|ritual|altar|esp[íi]rito|merc[úu]rio/i); } };

test('as duas qualidades dão o elemento certo, o mesmo que está no retrato dele', () => {
  assert.deepEqual([['quente', 'seco'], ['quente', 'umido'], ['frio', 'umido'], ['frio', 'seco']].map(([calor, umidade]) => lib.elementoDaRoda({ calor, umidade })), ['fogo', 'ar', 'agua', 'terra']);
  assert.equal(lib.elementoDaRoda({}), undefined); assert.equal(lib.elementoDaRoda({ calor: 'frio' }), undefined);
  assert.deepEqual(ELEMENTOS.map(id => lib.RETRATOS[id].qualidades), ['Quente e seco', 'Fria e úmida', 'Quente e úmido', 'Fria e seca']);
  // Tocar na oposta troca; tocar de novo na mesma apaga.
  const fogo = lib.escolher(lib.escolher({}, 'quente'), 'seco'); assert.equal(lib.elementoDaRoda(lib.escolher(fogo, 'frio')), 'terra'); assert.equal(lib.elementoDaRoda(lib.escolher(fogo, 'seco')), undefined);
});

test('a roda põe as opostas de frente e a luz no quarto entre as duas acesas', () => {
  const por = Object.fromEntries(lib.QUALIDADES.map(item => [item.id, item])); assert.deepEqual([por.quente.x, por.quente.y + por.frio.y, por.seco.x + por.umido.x, por.seco.y], [50, 100, 100, 50]);
  // O giro leva o quarto do alto à direita até o canto do elemento, em sentido horário.
  const canto = { 0: ['umido', 'quente'], 90: ['umido', 'frio'], 180: ['seco', 'frio'], 270: ['seco', 'quente'] };
  for (const id of ELEMENTOS) { const [umidade, calor] = canto[lib.ELEMENTO_NA_RODA[id].giro]; assert.equal(lib.elementoDaRoda({ calor, umidade }), id); }
});

test('trocar uma qualidade conta o que virou, e o que equilibra é o elemento de frente', () => {
  assert.equal(lib.comoVirou('fogo', 'terra'), 'O fogo esfriou e virou terra.'); assert.equal(lib.comoVirou('agua', 'ar'), 'A água esquentou e virou ar.'); assert.equal(lib.comoVirou('terra', 'agua'), 'A terra umedeceu e virou água.'); assert.equal(lib.comoVirou('ar', 'fogo'), 'O ar secou e virou fogo.');
  assert.equal(lib.comoVirou('fogo', 'agua'), 'Mudaram as duas qualidades: o fogo virou água.'); assert.equal(lib.comoVirou(undefined, 'ar'), ''); assert.equal(lib.comoVirou('ar', 'ar'), '');
  for (const id of ELEMENTOS) { const estado = lib.ESTADOS[id]; gestosBons(estado); assert.equal(lib.ESTADOS[estado.oposto].oposto, id); assert.match(lib.comoVirou(id, estado.oposto), /^Mudaram as duas/); }
});

test('são quatro gestos de um minuto, com cuidado escrito e a origem de verdade', () => {
  assert.deepEqual(lib.GESTOS_DO_CORPO.map(item => item.nome), ['Moldar', 'Fluir', 'Voar', 'Irradiar']); cena('elemental', 'roda-das-qualidades');
  for (const item of lib.GESTOS_DO_CORPO) { cena('elemental', `mover-${item.id}`); assert.equal(item.passos.length * lib.SEGUNDOS_DO_PASSO, 60); assert.match(item.passos[0], /^Sinta/); }
  assert.match(lib.TEXTOS_DO_CORPO.cuidado, /pare e sente/); assert.match(lib.TEXTOS_DO_CORPO.corpo, /sentado/); assert.match(lib.TEXTOS_DO_CORPO.deOnde, /Aristóteles.*budista.*Chekhov.*ideia do app/s);
  assert.doesNotMatch(JSON.stringify([lib.TEXTOS_DO_CORPO, lib.GESTOS_DO_CORPO, lib.JEITOS, lib.TEXTOS_DO_JIN]), /avatar|dobra(dor)? de/i);
});

test('sem ouvir ou sem calma se escuta; com prazo ou limite se avança; sem eles dá para ceder', () => {
  const [S, N] = [true, false];
  for (const prazo of [S, N]) for (const limite of [S, N]) { for (const [ouvi, calmo] of [[N, N], [N, S], [S, N]]) assert.equal(lib.qualJeito([ouvi, calmo, prazo, limite]), 'escutar'); assert.equal(lib.qualJeito([S, S, prazo, limite]), prazo || limite ? 'avancar' : 'ceder'); }
  assert.equal(lib.qualJeito([]), undefined); assert.equal(lib.qualJeito([S, S, N]), undefined); assert.equal(lib.PERGUNTAS_DO_JEITO.length, 4);
  for (const item of lib.JEITOS) { cena('taoismo', `jin-${item.id}`); gestosBons(item); assert.ok(item.serve && item.atrapalha && item.naVida && item.noTreino); }
  assert.match(lib.TEXTOS_DO_JIN.aviso, /190.*180/); assert.match(lib.TEXTOS_DO_JIN.palavras, /não é jing/);
});

test('a planta se separa em três e a situação só se junta com as três escritas', () => {
  cena('alquimia', 'espagiria'); assert.deepEqual(lib.PARTES_DA_PLANTA.map(item => item.id).sort(), [...lib.ORDEM_DE_SEPARAR].sort()); gestosBons(lib.JUNTAR);
  assert.ok(!lib.separouTudo({})); assert.ok(!lib.separouTudo({ sal: 'a', enxofre: '  ', mercurio: 'b' })); assert.ok(lib.separouTudo({ sal: 'a', enxofre: 'c', mercurio: 'b' }));
  const pontos = [...lib.PARTES_DA_PLANTA, { id: 'juntar', ...lib.LUGAR_DE_JUNTAR }]; for (const a of pontos) for (const b of pontos) if (a !== b) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) * 2.4 >= 48, `${a.id} e ${b.id}`);
  assert.match(lib.TEXTOS_DA_OFICINA.historia, /discordam/); assert.match(lib.TEXTOS_DA_OFICINA.historia, /não é aceita/);
});

test('as receitas são comida ou perfume, com quando jogar fora, e nada nelas promete cura', () => {
  const por = Object.fromEntries(lib.RECEITAS.map(item => [item.id, item])); assert.deepEqual(Object.keys(por), ['casa-vinagre', 'casa-pao', 'casa-sal', 'casa-oleo']);
  for (const item of lib.RECEITAS) { cena('alquimia', item.id); gestosBons(item); assert.ok(item.passos.length >= 5 && item.fora && item.pronto && item.cuidado, item.id); for (const nome of item.leva) assert.ok(nome.length <= lib.DA_LISTA.nome, nome); assert.doesNotMatch(JSON.stringify(item), /\bcura|trata |remédio|emagrec|detox|\bdose\b|imunidade/i); }
  assert.match(por['casa-vinagre'].cuidado, /não para conserva fora da geladeira.*longe de crianças/s); assert.match(por['casa-pao'].fora, /rosa ou laranja/); assert.match(por['casa-pao'].cuidado, /farinha crua/); assert.match(por['casa-sal'].cuidado, /pressão alta/); assert.match(por['casa-oleo'].cuidado, /não para comer.*botulismo/s);
  assert.match(lib.TEXTOS_DA_OFICINA.casa, /não remédio/); assert.match(lib.TEXTOS_DA_OFICINA.soContado, /destilar álcool/); assert.match(lib.TEXTOS_DA_ALQUIMIA.aviso, /Não tente.*Laboratório em casa/s);
});

test('nada disso é guardado nem vale pontos', () => {
  for (const tela of telas) assert.doesNotMatch(tela, /localStorage|addAltar|registrar|\bxp\b|pontos\(/i);
  for (const { fontes } of [lib.TEXTOS_DO_CORPO, lib.TEXTOS_DO_JIN]) assert.ok(fontes.length >= 3 && fontes.every(fonte => /^https?:\/\//.test(fonte.url)));
});
