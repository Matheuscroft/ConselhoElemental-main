import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// A magia natural (ADR-031, seção 40; Matheus, 25/12/2026): o horto que se toca, os quatro testes de cozinha, a peneira e o que se tem à mão.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/natural'; export { acharSala } from './src/lib/altar/guias/salas'; export { modeloPorId } from './src/lib/altar/modelos'; export { FICHAS } from './src/lib/altar/compendio'; export { LIMITES } from './src/lib/altar/tipos'; export { DESTINOS } from './src/lib/altar/guias/magia';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': './src' }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, SALAS = lib.SALAS_NATURAIS, textos = lib.TEXTOS_NATURAIS, tela = readFileSync('src/components/altar/PaginaNatural.tsx', 'utf8'), rotas = readFileSync('src/App.tsx', 'utf8'), altar = readFileSync('src/pages/Altar.tsx', 'utf8');
const cena = id => { const caminho = `public/compendio/natural/cenas/${id}.webp`; assert.ok(existsSync(caminho) && statSync(caminho).size > 3_000 && statSync(caminho).size < 130_000, caminho); };
const todas = SALAS.flatMap(sala => sala.cenas), por = Object.fromEntries(todas.map(item => [item.id, item]));
/** O caminho sem o que vem depois do `?`, e, no Altar, o parâmetro que ele lê. */
const existe = para => { const [rota, busca] = para.split('?'); assert.ok(rotas.includes(`path="${rota}"`), para); if (rota === '/altar' && busca) assert.ok(altar.includes(`params.get('${busca.split('=')[0]}')`), para); };

test('são oito cantos, com cinco forças, cinco plantas, quatro ânimos e seis cenas da terra', () => {
  assert.deepEqual(Object.fromEntries(SALAS.map(sala => [sala.id, sala.cenas.length])), { historia: 0, anima: 4, assinaturas: 5, forcas: 5, terra: 6, experiencias: 0, peneira: 0, hoje: 0 });
  const ids = [...SALAS, ...todas, ...lib.EXPERIENCIAS].map(item => item.id); assert.equal(new Set(ids).size, ids.length);
  for (const id of ['horto', 'historia', 'peneira', 'hoje', ...lib.EXPERIENCIAS.map(item => item.id)]) cena(id);
  for (const item of todas) { cena(item.id); assert.ok(item.tema && item.linhas.length === 3 && item.linhas.every(([nome, texto]) => nome && texto.length > 5), item.id); assert.equal(item.linhas[2][0], 'Na vida real', item.id); assert.ok(lib.acharSala(SALAS, item.id).cenas.includes(item)); }
  assert.equal(lib.acharSala(SALAS, ''), undefined); assert.ok(altar.includes("params.get('natural')"));
});

test('os toques do horto não se encostam na tela mais estreita', () => {
  for (const a of SALAS) { assert.ok(a.x >= 10 && a.x <= 90 && a.y >= 10 && a.y <= 90, a.id); for (const b of SALAS) if (a !== b) assert.ok(Math.abs(a.x - b.x) / 100 * 288 >= 48 || Math.abs(a.y - b.y) / 100 * 336 >= 48, `${a.id} e ${b.id}`); }
});

test('o gesto cabe num encargo e não fala de crença; todo atalho leva a algo que existe', () => {
  for (const item of [...todas, ...lib.EXPERIENCIAS, ...lib.A_MAO]) {
    assert.equal(item.gestos.length, 3, item.id); assert.match(item.observe, /\?$/);
    for (const gesto of item.gestos) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, /simpatia|magia|ritual|altar|santo|reza|amuleto|feiti[çc]o|deus|esp[íi]rito|energia|pachamama/i); }
    if (item.atalho) existe(item.atalho.para); if (item.modelo) assert.ok(lib.modeloPorId(item.modelo), item.modelo);
  }
  for (const item of lib.A_MAO) { existe(item.para); assert.ok(por[item.cena], item.cena); } assert.equal(new Set(lib.A_MAO.map(item => item.cena)).size, lib.A_MAO.length);
  assert.ok(readFileSync('src/lib/altar/guias/alquimia.ts', 'utf8').includes("'em-casa'")); for (const item of textos.tres) if (item.para) existe(item.para);
});

test('as fichas do Compêndio e o "O que é magia" abrem o horto', () => {
  for (const id of ['magia-natural', 'paracelsismo', 'bruxaria-verde']) { const ligacao = lib.FICHAS.find(item => item.id === id)?.ligacoes.find(item => item.para.startsWith('/altar?natural=')); assert.ok(ligacao, id); const pedida = ligacao.para.split('=')[1]; assert.ok(!pedida || lib.acharSala(SALAS, pedida), ligacao.para); }
  assert.ok(lib.DESTINOS.some(item => item.para === '/altar?natural='));
});

test('cada teste tem um palpite certo só, e o cuidado escrito', () => {
  assert.equal(lib.EXPERIENCIAS.length, 4);
  for (const item of lib.EXPERIENCIAS) { assert.equal(item.palpites.length, 3, item.id); assert.equal(item.palpites.filter(palpite => palpite.certo).length, 1, item.id); assert.match(item.pergunta, /\?$/); assert.ok(item.passos.length >= 3 && item.precisa.length >= 3 && item.acontece && item.porque && item.cuidado, item.id); }
  const [alho, agulha, pente] = lib.EXPERIENCIAS; assert.match(alho.cuidado, /engolido, fura o intestino/); assert.match(agulha.cuidado, /adulto por perto/); assert.match(pente.cuidado, /álcool, gás ou gasolina/);
});

test('a peneira tem três frases em cada monte e conta os acertos', () => {
  for (const monte of lib.DESTINOS_DA_PENEIRA) assert.equal(lib.FRASES_DA_PENEIRA.filter(item => item.cai === monte.id).length, 3, monte.id);
  const certas = lib.FRASES_DA_PENEIRA.map(item => item.cai); assert.equal(lib.contarAcertos(certas), 9); assert.equal(lib.contarAcertos([]), 0); assert.equal(lib.contarAcertos(certas.map(() => 'simbolo')), 3); assert.equal(lib.contarAcertos([certas[0], undefined, certas[2]]), 2);
  assert.doesNotMatch(tela, /localStorage|sessionStorage|addAltar|registrar/);
});

test('o que pode fazer mal tem o aviso escrito', () => {
  assert.match(por.jarrinha.cuidado, /Não beba/); assert.match(por.jarrinha.cuidado, /0800 722 6001/); assert.match(por.jarrinha.linhas[1][1], /rim e causa câncer/);
  assert.match(por.eufrasia.cuidado, /Não pingue/); assert.match(por.pulmonaria.cuidado, /atendimento/); assert.match(por.salgueiro.cuidado, /criança, grávida/); assert.match(por.claridade.cuidado, /menos de um ano não come mel/); assert.match(por.perfume.cuidado, /não se bebe/); assert.match(por.descalco.cuidado, /diabetes/);
  assert.match(textos.aviso, /não substituem médico/); assert.match(textos.aviso, /0800 722 6001/); assert.match(textos.aviso, /192/); assert.match(lib.acharSala(SALAS, 'anima').deOnde, /188/);
});

test('fé viva não vira receita, a dúvida está escrita e nada promete cura', () => {
  assert.match(por.pachamama.cuidado, /religião viva/); assert.match(por.pachamama.cuidado, /não vira receita/); assert.match(por.descalco.linhas[1][1], /poucos e pequenos/); assert.match(por.linhas.linhas[1][1], /não acharam/); assert.match(textos.deOnde, /Falta a leitura de quem/);
  assert.doesNotMatch(JSON.stringify([SALAS, textos, lib.EXPERIENCIAS, lib.A_MAO]), /garantid|cura tudo|cura garantida|avatar/i);
  assert.ok(textos.fontes.length >= 20 && textos.fontes.every(fonte => fonte.url.startsWith('https://') && fonte.nome)); assert.equal(new Set(textos.fontes.map(fonte => fonte.url)).size, textos.fontes.length);
});
