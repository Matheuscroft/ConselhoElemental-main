import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// O som, a voz e a palavra (ADR-031, seção 41; Matheus, 25/12/2026): o vale que se toca, a frase dita, a voz no corpo, os instrumentos, a placa de areia e o que tem prova.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/som'; export { acharSala } from './src/lib/altar/guias/salas'; export { modeloPorId } from './src/lib/altar/modelos'; export { FICHAS } from './src/lib/altar/compendio'; export { LIMITES } from './src/lib/altar/tipos'; export { DESTINOS, PECAS } from './src/lib/altar/guias/magia'; export { DURACAO } from './src/components/altar/som-do-vale'; export { partirSilaba } from './src/components/altar/voz';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': `${process.cwd()}/src` } });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, SALAS = lib.SALAS_DO_SOM, textos = lib.TEXTOS_DO_SOM, tela = readFileSync('src/components/altar/PaginaDoSom.tsx', 'utf8'), aparelho = readFileSync('src/components/altar/som-do-vale.ts', 'utf8'), rotas = readFileSync('src/App.tsx', 'utf8'), altar = readFileSync('src/pages/Altar.tsx', 'utf8');
const cena = id => { const caminho = `public/compendio/som/cenas/${id}.webp`; assert.ok(existsSync(caminho) && statSync(caminho).size > 3_000 && statSync(caminho).size < 130_000, caminho); };
const todas = SALAS.flatMap(sala => sala.cenas), por = Object.fromEntries(todas.map(item => [item.id, item]));
/** O caminho sem o que vem depois do `?`, e, no Altar, o parâmetro que ele lê. */
const existe = para => { const [rota, busca] = para.split('?'); assert.ok(rotas.includes(`path="${rota}"`), para); if (rota === '/altar' && busca) { const pedidos = new URLSearchParams(busca), primeiro = [...pedidos.keys()][0]; assert.ok(primeiro === 'aba' || altar.includes(`params.get('${primeiro}')`), para); if (pedidos.get('modelo')) assert.ok(lib.modeloPorId(pedidos.get('modelo')), para); } };

test('são nove cantos, com sete começos, cinco repetições e seis palavras', () => {
  assert.deepEqual(Object.fromEntries(SALAS.map(sala => [sala.id, sala.cenas.length])), { 'primeiro-som': 7, porque: 0, instrumentos: 0, repetir: 5, dizer: 0, palavras: 6, vibra: 0, areia: 0, 'voz-hoje': 0 });
  const ids = [...SALAS, ...todas, ...lib.INSTRUMENTOS].map(item => item.id); assert.equal(new Set(ids).size, ids.length);
  for (const id of ['vale', 'porque', 'dizer', 'vibra', 'voz-hoje', ...todas.map(item => item.id), ...lib.INSTRUMENTOS.map(item => item.id)]) cena(id);
  for (const item of todas) { assert.ok(item.tema && item.linhas.length === 3 && item.linhas.every(([nome, texto]) => nome && texto.length > 5), item.id); assert.equal(item.linhas[2][0], 'Na vida real', item.id); assert.ok(lib.acharSala(SALAS, item.id).cenas.includes(item)); }
  assert.equal(lib.acharSala(SALAS, ''), undefined); assert.ok(altar.includes("params.get('som')"));
});

test('os toques do vale não se encostam na tela mais estreita', () => {
  for (const a of SALAS) { assert.ok(a.x >= 10 && a.x <= 90 && a.y >= 10 && a.y <= 90, a.id); for (const b of SALAS) if (a !== b) assert.ok(Math.abs(a.x - b.x) / 100 * 288 >= 48 || Math.abs(a.y - b.y) / 100 * 336 >= 48, `${a.id} e ${b.id}`); }
});

test('o gesto cabe num encargo e não fala de crença; todo atalho leva a algo que existe', () => {
  for (const item of [...todas, ...lib.VOZ_HOJE]) {
    assert.equal(item.gestos.length, 3, item.id); assert.match(item.observe, /\?$/);
    for (const gesto of item.gestos) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, /simpatia|magia|ritual|altar|santo|reza|amuleto|feiti[çc]o|deus|esp[íi]rito|energia|mantra|orix/i); }
    if (item.atalho) existe(item.atalho.para); if (item.modelo) assert.ok(lib.modeloPorId(item.modelo), item.modelo);
  }
  for (const item of lib.VOZ_HOJE) { existe(item.para); assert.ok(lib.acharSala(SALAS, item.canto), item.canto); }
});

test('o Compêndio, o "O que é magia" e as suas cinco peças abrem o vale', () => {
  assert.ok(lib.FICHAS.find(item => item.id === 'mantra').ligacoes.some(item => item.para === '/altar?som=repetir'));
  assert.ok(lib.DESTINOS.some(item => item.para === '/altar?som=')); assert.equal(lib.PECAS.cenas.find(item => item.id === 'palavra').atalho.para, '/altar?som=');
});

test('a frase se monta com as duas partes, e o passo cabe num encargo', () => {
  const [pedido, plano] = lib.TIPOS_DE_FRASE;
  assert.equal(lib.montarFrase(pedido, ' Um trabalho perto  de casa. ', 'Mandar três currículos!'), 'Eu quero um trabalho perto de casa. A minha parte é mandar três currículos.');
  assert.equal(lib.montarFrase(plano, 'terminar o café', ''), ''); assert.equal(lib.montarFrase(plano, '   ', 'andar'), ''); assert.equal(lib.montarFrase(plano, '...', 'andar'), '');
  assert.equal(lib.passoDaFrase(' ligar para ela. '), 'Ligar para ela'); assert.equal(lib.passoDaFrase(' '), ''); assert.ok(lib.LIMITE_DA_FRASE <= lib.LIMITES.nome);
  for (const tipo of lib.TIPOS_DE_FRASE) { const frase = lib.montarFrase(tipo, tipo.campos[0].exemplo, tipo.campos[1].exemplo); assert.match(frase, /^[A-Z].*\.$/, tipo.id); assert.match(tipo.observe, /\?$/); for (const campo of tipo.campos) assert.ok(campo.exemplo.length <= lib.LIMITE_DA_FRASE); }
});

test('nada do que se diz é gravado, e o som só começa com um toque', () => {
  for (const codigo of [tela, aparelho]) assert.doesNotMatch(codigo, /localStorage|sessionStorage|getUserMedia|mediaDevices|addAltar|registrar|fetch\(/);
  assert.doesNotMatch(tela, /autoPlay/); assert.match(tela, /onClick=\{soa \? calar : ouvir\}/); assert.match(tela, /prefers-reduced-motion/); assert.match(aparelho, /visibilitychange/);
  assert.deepEqual(Object.keys(lib.DURACAO).sort(), lib.INSTRUMENTOS.map(item => item.id).sort());
  for (const som of lib.SONS_DO_CORPO) for (const silaba of som.silabas) assert.equal(lib.partirSilaba(silaba).vogais[0], silaba, som.id);
});

test('a placa fica quieta nas diagonais, e a nota mais aguda faz mais linhas', () => {
  // Conta quantas vezes a placa troca de lado ao longo de uma linha: é o número de riscos de areia que ela corta.
  const riscos = ({ n, m }) => { let vezes = 0, antes = 0; for (let i = 0; i <= 400; i++) { const x = i / 400, y = .31, v = Math.sign(Math.cos(n * Math.PI * x) * Math.cos(m * Math.PI * y) - Math.cos(m * Math.PI * x) * Math.cos(n * Math.PI * y)); if (v && antes && v !== antes) vezes++; if (v) antes = v; } return vezes; };
  for (const { n, m } of lib.PLACAS) { assert.notEqual(n, m); for (const x of [.1, .37, .8]) assert.ok(lib.tremorDaPlaca(n, m, x, x) < 1e-9); for (let i = 0; i < 60; i++) { const v = lib.tremorDaPlaca(n, m, (i * 7 % 60) / 60, i / 60); assert.ok(v >= 0 && v <= 1); } }
  assert.deepEqual(lib.PLACAS.map(item => item.hz), lib.PLACAS.map(item => item.hz).sort((a, b) => a - b)); assert.ok(riscos(lib.PLACAS.at(-1)) > riscos(lib.PLACAS[0]));
});

test('o que é prova, o que é uso e o que é fé vêm separados', () => {
  assert.deepEqual([...new Set(lib.RAZOES.map(item => item.prova))].sort(), ['fe', 'medido', 'uso']); assert.match(lib.RAZOES.find(item => item.prova === 'fe').texto, /não julga/);
  const dito = Object.fromEntries(lib.DIZEM.map(item => [item.id, item.veredito])); assert.deepEqual(dito, { 'vibra-tudo': 'em parte', forma: 'sim', 'agua-emoto': 'sem prova', hz432: 'sem prova', hz528: 'sem prova', positiva: 'em parte' });
  assert.match(por.universo.linhas[1][1], /não prova que tudo começou com um som/); assert.match(por.abracadabra.cuidado, /Malária mata/);
});

test('fé viva não vira receita, o cuidado está escrito e nada promete cura', () => {
  assert.match(por['palavra-alma'].cuidado, /religião viva/); assert.match(por.ponto.cuidado, /não copiamos letra/); assert.match(por.dhikr.cuidado, /não ensinada/); assert.match(por.mantras.cuidado, /mestre para aluno/); assert.match(por.om.cuidado, /com respeito/);
  assert.match(textos.aviso, /188/); assert.match(textos.aviso, /três semanas/); assert.match(lib.ZUMBIDO.porque, /Não é remédio/); assert.match(textos.deOnde, /Falta a leitura de quem/);
  assert.doesNotMatch(JSON.stringify([SALAS, textos, lib.RAZOES, lib.INSTRUMENTOS, lib.VOZ_HOJE]), /garantid|cura tudo|cura garantida|avatar/i);
  assert.ok(textos.fontes.length >= 30 && textos.fontes.every(fonte => fonte.url.startsWith('https://') && fonte.nome)); assert.equal(new Set(textos.fontes.map(fonte => fonte.url)).size, textos.fontes.length);
});
