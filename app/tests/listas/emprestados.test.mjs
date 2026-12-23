import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';
import { fixture } from '../backup/load-progress.mjs';

// Emprestados (ADR-028, fase 3): o que está com os outros e o que é dos outros, com o Laços, o recado da devolução e o servidor.
const out = await build({ stdin: { contents: `export * from './src/lib/listas/emprestados'; export { recadosDasListas } from './src/lib/recados/fontes/listas';
  export { FONTES } from './src/lib/recados/fontes'; export { MODULOS_DE_RECADO } from './src/lib/recados/tipos';
  export { recordsFaithfully, toRecords } from './src/lib/sync/records'; export { encodeCore, decodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent', loader: { '.css': 'empty' }, define: { 'import.meta.env': '{}' } });
const mod = { exports: {} };
const req = (await import('node:module')).createRequire(import.meta.url);
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, req);
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const chave = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dia = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return chave(d); };

const loja = () => { const f = fixture(); return { f, s: () => f.core.getState() }; };
const pessoa = (id, apelido, extra = {}) => ({ id, kind: 'pessoa', apelido, circulo: 'amigos', datas: [], lembrar: [], ritmo: null, guardada: false, ...extra });
const comLacos = (...pessoas) => { const l = loja(); l.f.core.setState({ lacosItens: pessoas }); return l; };
const novo = (extra = {}) => ({ sentido: 'emprestei', nome: 'Furadeira', quem: 'João', desde: dia(0), ...extra });

test('guardar pede o que é, quem emprestou e com quem, e as datas fazem sentido', () => {
  const { s } = loja(), item = s().addEmprestado(novo({ nome: '  Furadeira  ', nota: ' ', ate: '' }));
  assert.deepEqual(plain(item), { id: item.id, kind: 'emprestado', nome: 'Furadeira', sentido: 'emprestei', quem: 'João', desde: dia(0), cadastro: dia(0) }, 'campo vazio não é gravado');
  assert.throws(() => s().addEmprestado(novo({ nome: ' ' })), /o que é/);
  assert.throws(() => s().addEmprestado(novo({ quem: '' })), /com quem/);
  assert.throws(() => s().addEmprestado(novo({ sentido: 'dei' })), /quem emprestou/);
  assert.throws(() => s().addEmprestado(novo({ desde: dia(1) })), /já passou/);
  assert.throws(() => s().addEmprestado(novo({ ate: dia(-1) })), /antes do começo/);
  assert.equal(lib.emprestadosDe(s().listasItens).length, 1);
});

test('alguém do Laços: vale o apelido de hoje e, se a pessoa sair de lá, o nome do dia', () => {
  const { f, s } = comLacos(pessoa('ana', 'Ana'));
  const { id } = s().addEmprestado(novo({ pessoaId: 'ana', quem: '' })), item = () => lib.emprestadosDe(s().listasItens).find(outro => outro.id === id);
  assert.equal(item().quem, 'Ana');
  f.core.setState({ lacosItens: [pessoa('ana', 'Aninha')] });
  assert.equal(lib.comQuemEsta(item(), s().lacosItens), 'Aninha');
  s().apagarPessoaDoLacos('ana');
  assert.equal(lib.comQuemEsta(item(), s().lacosItens), 'Ana');
  s().updateEmprestado(id, novo({ quem: 'Bia' }));
  assert.deepEqual([item().pessoaId, item().quem], [undefined, 'Bia']);
});

test('ordem: os com dia combinado primeiro, depois os mais antigos; devolver vai para o histórico e volta', () => {
  const { s } = loja();
  s().addEmprestado(novo({ nome: 'Antigo', desde: dia(-90) })); s().addEmprestado(novo({ nome: 'Depois', ate: dia(9) }));
  s().addEmprestado(novo({ nome: 'Novo' })); const livro = s().addEmprestado(novo({ nome: 'Livro', sentido: 'peguei', ate: dia(1) }));
  const nomes = () => plain(lib.emAberto(s().listasItens).map(item => item.nome));
  assert.deepEqual(nomes(), ['Livro', 'Depois', 'Antigo', 'Novo']);
  s().marcarDevolvido(livro.id, true);
  assert.deepEqual(nomes(), ['Depois', 'Antigo', 'Novo']);
  assert.equal(lib.emprestadosDe(s().listasItens).find(item => item.id === livro.id).devolvido, dia(0));
  s().marcarDevolvido(livro.id, false);
  assert.equal(nomes()[0], 'Livro');
  s().removerEmprestado(livro.id);
  assert.equal(nomes().length, 3);
  assert.throws(() => s().marcarDevolvido(livro.id, true), /não encontrado/);
  assert.equal(lib.combinadoFalado({ ate: '2026-12-20' }, '2026-12-23'), 'Era para 20/12');
  assert.equal(lib.combinadoFalado({ ate: '2026-12-24' }, '2026-12-23'), 'Devolução: amanhã');
});

// ---------- O recado ----------
const HOJE = '2026-12-23', agora = new Date(2026, 11, 23, 12);
const item = (id, ate, extra = {}) => ({ id, kind: 'emprestado', nome: 'Furadeira', sentido: 'emprestei', quem: 'João', desde: '2026-12-01', ate, cadastro: '2026-12-01', ...extra });
const recado = (itens, { nomes = true, lacosItens = [] } = {}) => lib.recadosDasListas({ tasks: [], habits: [], lacosItens, listasItens: itens }, agora, { nomes });

test('recado: de dois dias antes em diante, num cartão só; sem dia combinado ou já devolvido, nada', () => {
  assert.ok(lib.MODULOS_DE_RECADO.some(modulo => modulo.id === 'listas') && lib.FONTES.includes(lib.recadosDasListas));
  for (const nada of [[], [item('a', undefined)], [item('a', '2026-12-26')], [item('a', HOJE, { devolvido: HOJE })]]) assert.deepEqual(plain(recado(nada)), []);
  const [amanha] = recado([item('a', '2026-12-24')]);
  assert.deepEqual([amanha.titulo, amanha.apoio, amanha.acao.rota], ['Devolução combinada amanhã', 'Furadeira, com João', '/listas?aba=outras&ver=emprestados']);
  assert.deepEqual(plain(amanha.dispensar), { ate: '2026-12-24' }, 'dispensado antes, volta no dia');
  const [passou] = recado([item('a', '2026-12-20', { sentido: 'peguei', nome: 'Livro' })]);
  assert.deepEqual([passou.titulo, passou.apoio, plain(passou.dispensar)], ['Uma devolução passou do dia', 'Livro, de João', { dias: 7 }]);
  const varios = recado([item('a', '2026-12-24'), item('b', HOJE, { nome: 'Livro' }), item('c', '2026-12-25', { nome: 'Mala' })]);
  assert.equal(varios.length, 1);
  assert.deepEqual([varios[0].titulo, varios[0].apoio], ['3 devoluções combinadas', 'Livro, Furadeira e mais 1']);
});

test('recado: sem nomes nada escapa, e quem está guardado no Laços não é citado', () => {
  for (const sentido of ['emprestei', 'peguei']) assert.doesNotMatch(JSON.stringify(recado([item('a', HOJE, { sentido })], { nomes: false })), /Furadeira|João/);
  assert.doesNotMatch(JSON.stringify(recado([item('a', HOJE), item('b', HOJE)], { nomes: false })), /Furadeira|João/);
  const guardada = { lacosItens: [pessoa('j', 'João', { guardada: true })] };
  assert.equal(recado([item('a', HOJE, { pessoaId: 'j' })], guardada)[0].apoio, 'Furadeira');
});

// ---------- Pontos, cópia e servidor ----------
test('nada paga, viaja nas cópias e o servidor aceita', async () => {
  const { f, s } = loja(), xp = () => { const u = s().user; return [u.xp_earth, u.xp_water, u.xp_fire, u.xp_air, u.totalXP, u.pranaLevel]; }, antes = xp();
  const { id } = s().addEmprestado(novo({ ate: dia(3) }));
  s().marcarDevolvido(id, true);
  assert.deepEqual(xp(), antes);
  const salvo = plain(f.core.persist.getOptions().partialize(f.core.getState())), core = plain(lib.encodeCore(salvo));
  assert.equal(lib.decodeCore(core).listasItens.find(outro => outro.id === id).devolvido, dia(0));
  const progresso = { core, fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) };
  assert.ok(lib.recordsFaithfully(progresso));
  const linha = lib.toRecords(progresso).find(registro => registro.table === 'list_items' && registro.id === id);
  assert.equal(linha.kind, 'emprestado');
  const db = await createAccountDatabase();
  try {
    const conta = randomUUID();
    await db.query('insert into auth.users(id) values($1)', [conta]);
    const enviar = kind => userQuery(db, conta, 'select public.sync_push($1,$2,$3::jsonb) as value', [conta, randomUUID(), JSON.stringify([{ ...plain(linha), id: `${id}-${kind}`, kind, baseRev: null }])]);
    for (const kind of ['emprestado', 'desejo', 'lista', 'item', 'sempre']) await enviar(kind);
    await assert.rejects(enviar('outro'));
    assert.equal((await db.query('select count(*)::int as n from progress_sync.list_items where user_id=$1', [conta])).rows[0].n, 5);
  } finally { await db.close(); }
});
