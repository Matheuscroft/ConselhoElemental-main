// O Espiritismo por dentro (ADR-031, seção 56; Matheus, 26/12/2026).
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { build } from 'esbuild';

const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/espiritismo'; export { LIMITES } from './src/lib/altar/tipos'; export { PORTAS, PAGINAS_DO_ALTAR } from './src/lib/altar/explorar'; export { fichaPorId } from './src/lib/altar/compendio'; export { companhia } from './src/lib/altar/guarda';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': './src' }, logLevel: 'silent' });
const mod = { exports: {} }; new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, pagina = readFileSync('src/components/altar/PaginaDoEspiritismo.tsx', 'utf8');
const respostas = lib.LUGARES_DO_ESPIRITISMO.flatMap(([, itens]) => itens), epocas = lib.ORIGEM_DO_ESPIRITISMO.cenas, tudo = JSON.stringify([lib.NOITE_NO_CENTRO, respostas, epocas, lib.ESPIRITISMO_E_UMBANDA, { ...lib.TEXTOS_DO_ESPIRITISMO, fontes: [] }]);
const CRENCA = /(?<!\p{L})(deus|anjos?|daimon|gênio|almas?|espíritos?|magia|ritual|altar|oferendas?|sagrad[oa]|orar|rezar|oração|prece|passe)(?!\p{L})/iu, ler = id => respostas.find(item => item.id === id).texto;

test('cada endereço leva a um lugar só, e toda seção existe na página', () => {
  const ids = [...respostas, ...epocas].map(item => item.id).concat(lib.LUGARES_DO_ESPIRITISMO.map(([secao]) => secao)); assert.equal(new Set(ids).size, ids.length);
  for (const [secao] of lib.LUGARES_DO_ESPIRITISMO) assert.ok(pagina.includes(`id="espiritismo-${secao}"`), secao);
  assert.deepEqual(epocas.map(item => item.id), ['batidas', 'professor', 'salvador', 'lei', 'medico', 'lapis']); assert.equal(lib.epocaEspirita('lei').id, 'lei'); assert.equal(lib.epocaEspirita('nada'), undefined);
});

test('a viagem tem seis pontos com espaço para o dedo', () => {
  assert.equal(lib.VIAGEM.length, 6);
  // Num celular de 320 px, o desenho tem 254 por 339.
  for (const [i, a] of lib.VIAGEM.entries()) { assert.ok(a.x >= 9 && a.x <= 91 && a.y >= 7 && a.y <= 93, a.id); for (const b of lib.VIAGEM.slice(i + 1)) assert.ok(Math.hypot((a.x - b.x) * 2.54, (a.y - b.y) * 3.39) >= 44, `${a.id} e ${b.id}`); }
});

test('as épocas têm texto, pergunta e gestos sem crença que cabem num encargo', () => {
  for (const item of epocas) { assert.ok(item.linhas.length >= 2 && item.observe.endsWith('?'), item.id); assert.equal(item.gestos.length, 2); for (const gesto of item.gestos) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, CRENCA); } }
  assert.doesNotMatch(tudo, /—/);
});

test('o cuidado de saúde vem antes, e o app não diz quem é médium nem quem tem obsessor', () => {
  assert.match(ler('doenca'), /o app não diz que alguém tem obsessor/); assert.match(ler('doenca'), /médico/); assert.match(ler('doenca'), /192.*188/); assert.match(ler('visao'), /médico/); assert.match(ler('passe-funciona'), /não troca tratamento/);
  const { limite, deOnde } = lib.TEXTOS_DO_ESPIRITISMO; assert.match(limite, /descobrir se você é médium/); assert.match(limite, /médico, remédio ou terapia/); assert.match(deOnde, /Falta a leitura de alguém da religião.*não vale pontos/); assert.ok(pagina.includes('tel:188') && pagina.includes('.limite}'));
  assert.doesNotMatch(tudo, /invoque|evoque|chame o espírito|teste sua mediunidade/i);
});

test('conta também o que se discute: prova, dinheiro, atendimento a sós e racismo', () => {
  assert.match(ler('provas'), /não aceita como provado/); assert.match(ler('cobram'), /^Não deveriam/); assert.match(ler('a-sos'), /^Não aceite/); assert.match(ler('a-sos'), /180.*100.*190/); assert.match(ler('racismo'), /^Sim\./); assert.match(ler('exorcismo'), /^Não\./); assert.match(ler('carta'), /ninguém pode prometer/);
  assert.match(lib.TEXTOS_DO_ESPIRITISMO.lado, /duas religiões/); for (const linha of lib.ESPIRITISMO_E_UMBANDA) assert.equal(linha.length, 3);
});

test('todos os desenhos existem, sem sobra e leves', () => {
  const pasta = 'public/compendio/espiritismo/cenas', usados = [...lib.NOITE_NO_CENTRO, ...epocas].map(item => item.id).concat('viagem', 'conversa', 'escrita');
  assert.deepEqual(readdirSync(pasta).sort(), usados.map(id => `${id}.webp`).sort()); for (const id of usados) { const kb = statSync(`${pasta}/${id}.webp`).size / 1024; assert.ok(kb > 3 && kb < 80, `${id} ${kb}`); }
});

test('acha-se por Explorar, pelo Compêndio, pelo mentor e pelo obsessor', () => {
  assert.ok(lib.PORTAS.find(porta => porta.id === 'crista').paginas.includes('espiritismo')); assert.ok(lib.PAGINAS_DO_ALTAR.some(item => item.para === '/altar?espiritismo='));
  for (const id of ['espiritismo', 'passe-espirita', 'mediunidade-e-psicografia']) assert.ok(lib.fichaPorId(id).ligacoes.some(item => item.para.startsWith('/altar?espiritismo=')), id);
  for (const id of ['mentor', 'obsessor']) assert.ok(lib.companhia(id).atalho.para.startsWith('/altar?espiritismo='), id);
  const fontes = lib.TEXTOS_DO_ESPIRITISMO.fontes.map(item => item.url); assert.ok(fontes.length >= 10); assert.equal(new Set(fontes).size, fontes.length); for (const url of fontes) assert.match(url, /^https:\/\//);
});
