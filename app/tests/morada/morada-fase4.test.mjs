import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase } from '../backup/load-account-db.mjs';

// Morada (ADR-026), fase 4: a ficha do bem (compra, garantia com recado, manual por link, nota fiscal no espaço privado).
const out = await build({ stdin: { contents: `export * from './src/lib/morada/ficha'; export * from './src/lib/morada/arquivos'; export { recadosDaMorada } from './src/lib/recados/fontes/morada';`,
  resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));

const HOJE = '2026-03-10';
const casa = () => { const f = fixture(); return { f, s: () => f.core.getState() }; };
const bemDe = (s, id) => s().moradaItens.find(item => item.id === id);
const hojeReal = () => new Date().toLocaleDateString('sv-SE');
const somar = (dia, n) => { const d = new Date(`${dia}T12:00:00`); d.setDate(d.getDate() + n); return d.toLocaleDateString('sv-SE'); };

test('link do manual: só http e https, com endereço completo; sem esquema vira https', () => {
  assert.equal(lib.linkValido('https://fabricante.com/manual.pdf'), 'https://fabricante.com/manual.pdf');
  assert.equal(lib.linkValido('fabricante.com/manual'), 'https://fabricante.com/manual');
  assert.equal(lib.linkValido('http://a.com'), 'http://a.com/');
  for (const ruim of ['javascript:alert(1)', 'data:text/html,x', 'ftp://a.com/x', 'file:///c:/x', 'https://semponto', '', '   ', `https://a.com/${'x'.repeat(300)}`]) assert.equal(lib.linkValido(ruim), null, ruim);
});

test('a ficha: confere datas, valor e link; vazio não guarda nada', () => {
  const ok = lib.conferirFicha({ compra: '2026-01-05', valor: 249900, loja: '  Loja X ', garantiaAte: '2027-01-05', manual: 'fabricante.com/m' }, HOJE);
  assert.deepEqual(plain(ok), { compra: '2026-01-05', valor: 249900, loja: 'Loja X', garantiaAte: '2027-01-05', manual: 'https://fabricante.com/m' });
  assert.deepEqual(plain(lib.conferirFicha({}, HOJE)), {});
  assert.deepEqual(plain(lib.conferirFicha({ compra: '', valor: null, loja: ' ', garantiaAte: '', manual: '' }, HOJE)), {});
  assert.throws(() => lib.conferirFicha({ compra: '2026-04-01' }, HOJE), /futuro/);
  assert.throws(() => lib.conferirFicha({ compra: 'ontem' }, HOJE), /dia da compra/);
  assert.throws(() => lib.conferirFicha({ compra: '2026-02-01', garantiaAte: '2026-01-01' }, HOJE), /antes da compra/);
  assert.throws(() => lib.conferirFicha({ valor: -5 }, HOJE), /valor válido/);
  assert.throws(() => lib.conferirFicha({ valor: 10.5 }, HOJE), /valor válido/);
  assert.throws(() => lib.conferirFicha({ manual: 'javascript:alert(1)' }, HOJE), /link do manual/);
});

test('guardar a ficha no bem: não paga ponto, mantém as notas e some quando fica vazia', () => {
  const { s } = casa();
  const geladeira = s().addBem({ nome: 'Geladeira', tipo: 'ar-condicionado' });
  const antes = s().user.totalScore;
  s().guardarFichaDoBem(geladeira.id, { compra: '2026-01-05', valor: 349900, loja: 'Loja X', garantiaAte: '2027-01-05', manual: 'https://a.com/m' });
  assert.equal(bemDe(s, geladeira.id).ficha.valor, 349900);
  assert.equal(s().user.totalScore, antes);
  s().arquivosDaNotaDoBem(geladeira.id, ['morada:u/1.jpg']);
  s().guardarFichaDoBem(geladeira.id, { compra: '2026-01-05', loja: 'Outra' });
  assert.deepEqual(plain(bemDe(s, geladeira.id).ficha), { compra: '2026-01-05', loja: 'Outra', notas: ['morada:u/1.jpg'] }, 'as notas ficam; o que saiu do formulário sai');
  s().arquivosDaNotaDoBem(geladeira.id, []);
  s().guardarFichaDoBem(geladeira.id, {});
  assert.equal(bemDe(s, geladeira.id).ficha, undefined);
  assert.throws(() => s().guardarFichaDoBem('nada', {}), /não encontrado/);
  assert.throws(() => s().arquivosDaNotaDoBem(geladeira.id, ['a', 'b', 'c', 'd']), /até 3/);
});

test('atualizar o bem não apaga a ficha; tirar o bem devolve os arquivos para limpar do servidor', () => {
  const { s } = casa();
  const bem = s().addBem({ nome: 'Fogão', tipo: 'ar-condicionado' });
  s().guardarFichaDoBem(bem.id, { loja: 'Loja X' });
  s().arquivosDaNotaDoBem(bem.id, ['morada:u/a.jpg', 'morada:u/b.pdf']);
  s().updateBem(bem.id, { nome: 'Fogão 5 bocas', tipo: 'ar-condicionado' });
  assert.equal(bemDe(s, bem.id).ficha.loja, 'Loja X');
  s().arquivarBem(bem.id, true);
  assert.equal(bemDe(s, bem.id).ficha.notas.length, 2);
  assert.deepEqual(s().removerBem(bem.id), ['morada:u/a.jpg', 'morada:u/b.pdf']);
  assert.deepEqual(s().removerBem('nada'), []);
});

test('situação da garantia: vale, perto (até 30 dias), venceu, sem', () => {
  const bem = garantia => ({ id: 'b', kind: 'bem', nome: 'TV', tipo: 'ar-condicionado', cadastro: '2026-01-01', ficha: garantia ? { garantiaAte: garantia } : undefined });
  assert.equal(lib.situacaoDaGarantia(bem(undefined), HOJE).estado, 'sem');
  assert.equal(lib.situacaoDaGarantia(bem('2026-12-31'), HOJE).estado, 'vale');
  assert.equal(lib.situacaoDaGarantia(bem('2026-04-09'), HOJE).estado, 'perto', '30 dias, no limite');
  assert.equal(lib.situacaoDaGarantia(bem('2026-04-10'), HOJE).estado, 'vale', '31 dias');
  const hoje = lib.situacaoDaGarantia(bem(HOJE), HOJE);
  assert.equal(hoje.estado, 'perto');
  assert.match(hoje.texto, /hoje/);
  const passou = lib.situacaoDaGarantia(bem('2026-03-09'), HOJE);
  assert.equal(passou.estado, 'venceu');
  assert.match(passou.texto, /venceu/);
  assert.deepEqual(lib.garantiasPerto([bem('2026-03-20'), { ...bem('2026-03-12'), id: 'c' }, { ...bem('2026-03-11'), id: 'd', arquivado: true }, bem(undefined)], HOJE).map(g => [g.bem.id, g.emDias]), [['c', 2], ['b', 10]]);
});

test('recados: garantia que acaba em até 30 dias avisa; vencida ou arquivada não; texto genérico sem nomes', () => {
  const { s } = casa();
  const hoje = hojeReal();
  const tv = s().addBem({ nome: 'TV da sala', tipo: 'ar-condicionado' });
  const estado = () => ({ tasks: s().tasks, habits: s().habits, user: s().user, metasDoCeu: [], mares: [], cofreItens: [], cofreLancamentos: [], lacosItens: [], lacosMomentos: [], moradaItens: s().moradaItens, moradaRegistros: s().moradaRegistros });
  const agora = new Date(`${hoje}T10:00:00`);
  s().guardarFichaDoBem(tv.id, { garantiaAte: somar(hoje, 90) });
  assert.deepEqual(plain(lib.recadosDaMorada(estado(), agora, { nomes: true })), [], 'longe do fim');
  s().guardarFichaDoBem(tv.id, { garantiaAte: somar(hoje, 12) });
  const [com] = lib.recadosDaMorada(estado(), agora, { nomes: true });
  assert.equal(com.tipo, 'atencao');
  assert.match(com.titulo, /garantia de TV da sala acaba em 12 dias/);
  assert.match(com.id, new RegExp(`^morada:garantias:${tv.id}@${somar(hoje, 12)}$`));
  const [sem] = lib.recadosDaMorada(estado(), agora, { nomes: false });
  assert.doesNotMatch(sem.titulo, /TV/);
  s().arquivarBem(tv.id, true);
  assert.deepEqual(plain(lib.recadosDaMorada(estado(), agora, { nomes: true })), [], 'arquivado não avisa');
  s().arquivarBem(tv.id, false);
  s().guardarFichaDoBem(tv.id, { garantiaAte: somar(hoje, -1) });
  assert.deepEqual(plain(lib.recadosDaMorada(estado(), agora, { nomes: true })), [], 'vencida: o recado some');
});

test('arquivos da nota: caminho na pasta da conta com nome sorteado, prefixo próprio, limpeza no servidor', async () => {
  const chamadas = [];
  const balde = nome => ({
    upload: async (caminho, conteudo, opcoes) => { chamadas.push(['upload', nome, caminho, opcoes.contentType]); return { error: null }; },
    createSignedUrl: async (caminho, segundos) => { chamadas.push(['url', nome, caminho, segundos]); return { data: { signedUrl: `https://x/${caminho}` } }; },
    remove: async caminhos => { chamadas.push(['remove', nome, caminhos]); return { data: caminhos.map(name => ({ name })), error: null }; },
    list: async () => ({ data: [], error: null }),
  });
  const cliente = { storage: { from: balde } };
  const foto = await lib.enviarNota(cliente, 'u1', new Blob(['x']), 'foto'), pdf = await lib.enviarNota(cliente, 'u1', new Blob(['x']), 'pdf');
  assert.match(foto, /^morada:u1\/[0-9a-f-]{36}\.jpg$/);
  assert.match(pdf, /\.pdf$/);
  assert.equal(chamadas[0][1], 'morada');
  assert.equal(lib.tipoDaNota(pdf), 'pdf');
  assert.equal(lib.tipoDaNota(foto), 'foto');
  assert.equal(await lib.urlDaNota(cliente, 'arquivo:u1/x.jpg'), null, 'um arquivo da Enfermaria não abre aqui');
  assert.equal(await lib.urlDaNota(cliente, foto), `https://x/${foto.slice(7)}`);
  await lib.apagarNotas(cliente, [foto, 'arquivo:u1/da-saude.jpg']);
  assert.deepEqual(chamadas.at(-1), ['remove', 'morada', [foto.slice(7)]], 'só apaga o que é da Morada');
  await assert.rejects(() => lib.enviarNota({ storage: { from: () => ({ upload: async () => ({ error: new Error('x') }) }) } }, 'u1', new Blob(['x']), 'foto'), /Não foi possível guardar/);
  await lib.apagarNotasDaMoradaDaConta(cliente, 'u1');
  const grande = new File([new Uint8Array(6 * 1024 * 1024)], 'nota.pdf', { type: 'application/pdf' });
  await assert.rejects(() => lib.prepararNota(grande), /5 MB/);
  await assert.rejects(() => lib.prepararNota(new File(['x'], 'a.txt', { type: 'text/plain' })), /foto ou um PDF/);
  assert.equal((await lib.prepararNota(new File(['x'], 'nota.pdf', { type: 'application/pdf' }))).tipo, 'pdf');
});

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });

test('o servidor: balde privado "morada" só para a pasta da própria conta', async () => {
  const balde = await db.query(`select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'morada'`);
  assert.equal(balde.rows.length, 1);
  assert.equal(balde.rows[0].public, false);
  assert.equal(Number(balde.rows[0].file_size_limit), 5 * 1024 * 1024);
  assert.deepEqual(balde.rows[0].allowed_mime_types, ['image/jpeg', 'application/pdf']);
  const politicas = await db.query(`select polname from pg_policy where polname like 'morada_%' order by polname`);
  assert.deepEqual(politicas.rows.map(r => r.polname), ['morada_apagar_as_proprias', 'morada_enviar_as_proprias', 'morada_ver_as_proprias']);
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  await db.query(`insert into progress_sync.home_items(user_id, id, kind, rev, data) values($1, 'b', 'bem', 1, $2::jsonb)`, [userId, JSON.stringify({ ficha: { loja: 'x', notas: ['morada:u/a.jpg'] } })]);
});
