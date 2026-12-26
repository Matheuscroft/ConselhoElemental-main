import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// A magia popular brasileira (ADR-031, seção 35; Matheus, 25/12/2026): a vila que se toca, a fitinha de três nós e o que combina com hoje.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/popular'; export { acharSala } from './src/lib/altar/guias/salas'; export { modeloPorId } from './src/lib/altar/modelos'; export { FICHAS } from './src/lib/altar/compendio'; export { LIMITES } from './src/lib/altar/tipos';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': './src' }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, SALAS = lib.SALAS_POPULARES, textos = lib.TEXTOS_POPULARES, tela = readFileSync('src/components/altar/PaginaPopular.tsx', 'utf8'), rotas = readFileSync('src/App.tsx', 'utf8'), altar = readFileSync('src/pages/Altar.tsx', 'utf8');
const cena = id => { const caminho = `public/compendio/popular/cenas/${id}.webp`; assert.ok(existsSync(caminho) && statSync(caminho).size > 3_000 && statSync(caminho).size < 130_000, caminho); };
const todas = SALAS.flatMap(sala => sala.cenas), por = Object.fromEntries(todas.map(item => [item.id, item]));

test('são nove lugares, com sete ervas, cinco males, seis amuletos, seis simpatias, quatro de junho, cinco da virada e cinco promessas', () => {
  assert.deepEqual(Object.fromEntries(SALAS.map(sala => [sala.id, sala.cenas.length])), { promessas: 5, benzimento: 5, amuletos: 6, junho: 4, ervas: 7, simpatias: 6, fita: 0, virada: 5, historia: 0 });
  const ids = [...SALAS, ...todas].map(item => item.id); assert.equal(new Set(ids).size, ids.length);
  for (const id of ['vila', 'fita', 'historia']) cena(id);
  for (const item of todas) { cena(item.id); assert.ok(item.tema && item.linhas.length === 3 && item.linhas.every(([nome, texto]) => nome && texto.length > 5), item.id); assert.ok(item.linhas.some(([nome]) => nome === 'Na vida real'), item.id); assert.ok(lib.acharSala(SALAS, item.id).cenas.includes(item)); }
  for (const sala of SALAS) assert.equal(lib.acharSala(SALAS, sala.id), sala); assert.equal(lib.acharSala(SALAS, ''), undefined);
});

test('os toques da vila não se encostam na tela mais estreita', () => {
  for (const a of SALAS) { assert.ok(a.x >= 10 && a.x <= 90 && a.y >= 8 && a.y <= 90, a.id); for (const b of SALAS) if (a !== b) assert.ok(Math.abs(a.x - b.x) / 100 * 288 >= 48 || Math.abs(a.y - b.y) / 100 * 336 >= 48, `${a.id} e ${b.id}`); }
});

test('o gesto cabe num encargo e não conta a fé de ninguém; todo atalho leva a algo que existe', () => {
  for (const item of [...todas, lib.FITA]) {
    assert.equal(item.gestos.length, 3, item.id); assert.match(item.observe, /\?$/);
    for (const gesto of item.gestos) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, /simpatia|benz|magia|ritual|altar|santo|promessa|novena|reza|figa|amuleto|mau.?olhado|inveja|orix|vela|feiti[çc]o|deus|m[ée]dium/i); }
    if (item.atalho) assert.ok(rotas.includes(`path="${item.atalho.para}"`), item.atalho.para); if (item.modelo) assert.ok(lib.modeloPorId(item.modelo), item.modelo);
  }
  for (const id of ['tres-nos', 'sete-ondas', 'novena']) { assert.ok(lib.modeloPorId(id).passos.length >= 4); assert.ok(tela.includes(`modelo=${id}`), id); }
  assert.ok(altar.includes("params.get('popular')"));
});

test('as fichas do Compêndio abrem a vila, no lugar certo', () => {
  for (const id of ['benzimento', 'simpatias', 'carranca', 'promessa-e-ex-voto', 'fitinha-cirio-e-lavagem', 'mau-olhado-e-figa']) { const ligacao = lib.FICHAS.find(item => item.id === id)?.ligacoes.find(item => item.para.startsWith('/altar?popular=')); assert.ok(ligacao, id); assert.ok(lib.acharSala(SALAS, ligacao.para.split('=')[1]), ligacao.para); }
});

test('a fitinha só fecha com os três pedidos, e nada do que se escreve é guardado', () => {
  assert.equal(lib.NOS_DA_FITA.length, 3); assert.equal(lib.fitaPronta([]), false); assert.equal(lib.fitaPronta(['a', '  ', 'c']), false); assert.equal(lib.fitaPronta(['a', 'b', 'c']), true);
  assert.ok(lib.CORES_DA_FITA.length >= 6); assert.equal(new Set(lib.CORES_DA_FITA.map(item => item.cor)).size, lib.CORES_DA_FITA.length);
  assert.doesNotMatch(tela, /localStorage|sessionStorage|addAltar|registrar/); assert.match(lib.acharSala(SALAS, 'fita').abertura, /Nada do que você escrever fica guardado/);
  for (const item of lib.PARA_HOJE) assert.ok(por[item.cena], item.frase); assert.equal(new Set(lib.PARA_HOJE.map(item => item.cena)).size, lib.PARA_HOJE.length);
});

test('todo mal que se benze manda procurar atendimento, e as urgências têm número', () => {
  for (const item of lib.acharSala(SALAS, 'benzimento').cenas) assert.match(item.cuidado, /médico|atendimento|urgência/, item.id);
  assert.match(por.cobreiro.cuidado, /72 horas/); assert.match(por.cobreiro.cuidado, /olho/); assert.match(por.espinhela.cuidado, /192/); assert.match(por['vento-virado'].cuidado, /Nunca vire a criança/);
  assert.match(textos.aviso, /substitui médico, remédio, vacina/); assert.match(textos.aviso, /188/); assert.match(textos.aviso, /cobra caro/);
});

test('as plantas venenosas, o fogo, o mar e o balão têm o aviso escrito', () => {
  assert.match(por['comigo-ninguem-pode'].cuidado, /0800 722 6001/); assert.match(por['comigo-ninguem-pode'].cuidado, /não force o vômito/); assert.match(por.guine.cuidado, /tóxica/); assert.match(por.arruda.cuidado, /Grávida não deve usar/); assert.match(por.espada.cuidado, /cachorro e gato/);
  assert.match(por['sao-joao'].cuidado, /balão é crime/); assert.match(por['sete-ondas'].cuidado, /nunca sozinho/); assert.match(por.vela.cuidado, /Não deixe vela acesa sozinha/); assert.match(por.uvas.cuidado, /engasga/); assert.match(por['santo-antonio'].cuidado, /Amor não se amarra/);
});

test('o que é religião não vira folclore, nenhuma reza é copiada e a dúvida está escrita', () => {
  const historia = textos.historia.map(item => item.texto).join(' '), tudo = JSON.stringify([SALAS, textos]);
  assert.match(historia, /Umbanda, candomblé e jurema são religiões/); assert.match(historia, /não copiamos nenhuma reza/); assert.match(historia, /1890/); assert.match(historia, /1940/); assert.match(historia, /não tem prova/);
  assert.match(por.balangandas.linhas[1][1], /mulheres negras da Bahia/); assert.match(por.branco.linhas[1][1], /Iemanjá/); assert.match(por['sete-ondas'].linhas[1][1], /afro-brasileiras/); assert.match(textos.deOnde, /Falta a leitura de quem benze/);
  assert.doesNotMatch(tudo, /comprovad|garante|cura tudo|macumba|amarração/i);
  assert.ok(textos.fontes.length >= 20 && textos.fontes.every(fonte => fonte.url.startsWith('https://'))); assert.equal(new Set(textos.fontes.map(fonte => fonte.url)).size, textos.fontes.length);
});
