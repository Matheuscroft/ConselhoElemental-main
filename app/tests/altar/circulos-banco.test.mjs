import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';

// ADR-038: o que o servidor garante nos círculos, contra um banco com todas as migrações.
let db;
const conta = n => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const [ana, bia, caio, fora] = [1, 2, 3, 4].map(conta);
const uma = async (quem, sql, args = [], papel) => Object.values((await userQuery(db, quem, sql, args, papel)).rows[0] ?? {})[0];
const ler = quem => uma(quem, 'select circulo_ler()');
const criar = (quem, nome = 'Lua cheia', eu = 'Ana') => uma(quem, 'select circulo_criar($1,$2,$3)', [nome, 'Cuidar uns dos outros', eu]);
const convidar = async (quem, id) => { await uma(quem, 'select circulo_convidar($1,true)', [id]); return (await ler(quem)).find(c => c.id === id).convite; };
const entrar = (quem, codigo, nome) => uma(quem, 'select circulo_entrar($1,$2)', [codigo, nome]);
const RITUAL = { id: conta(77), nome: 'Roda de silêncio', intencao: 'Calma', passos: [{ tipo: 'silencio', texto: 'Fique em silêncio.' }], segredo: 'não vai' };
const marcar = (quem, id, quando = 'now()', ritual = RITUAL) => uma(quem, `select circulo_marcar($1,$2,${quando})`, [id, JSON.stringify(ritual)]);
const falha = (promessa, codigo) => assert.rejects(promessa, erro => { assert.match(erro.message, codigo); return true; });
const grupo = async () => { const id = await criar(ana), codigo = await convidar(ana, id); await entrar(bia, codigo, 'Bia'); await entrar(caio, codigo, 'Caio');
  // O relógio deste banco só conta milissegundos: sem isto, os dois podem entrar no mesmo instante, e a ordem deles vira sorteio.
  await db.query("update altar_grupo.membros set entrou_em = entrou_em + interval '1 second' where circulo_id = $1 and nome = 'Caio'", [id]);
  return { id, codigo }; };

before(async () => { db = await createAccountDatabase(); for (let n = 1; n <= 45; n++) await db.query('insert into auth.users(id) values ($1)', [conta(n)]); });
after(() => db?.close());

test('ninguém lê nem escreve as tabelas direto, e sem conta nenhuma função responde', async () => {
  for (const tabela of ['circulos', 'membros', 'encontros', 'presencas']) for (const papel of ['authenticated', 'anon']) await falha(userQuery(db, ana, `select * from altar_grupo.${tabela}`, [], papel), /permission denied/);
  await falha(userQuery(db, ana, 'select altar_grupo.eu()'), /permission denied/);
  await falha(userQuery(db, null, 'select circulo_ler()', [], 'anon'), /permission denied/);
  await falha(criar(null), /circulo_sem_conta/);
  const abertas = await db.query("select p.proname from pg_proc p where p.pronamespace='public'::regnamespace and p.proname like 'circulo%' and (has_function_privilege('anon',p.oid,'execute') or not has_function_privilege('authenticated',p.oid,'execute') or not p.prosecdef or p.proconfig is null)");
  assert.deepEqual(abertas.rows, []);
});

test('convite: mostra o bastante antes de entrar, vence, e o de um círculo não abre outro', async () => {
  const id = await criar(ana), codigo = await convidar(ana, id);
  assert.match(codigo, /^[0-9A-F]{12}$/);
  assert.deepEqual(await uma(bia, 'select circulo_ver_convite($1)', [`${codigo.slice(0, 4)}-${codigo.slice(4, 8)} ${codigo.slice(8).toLowerCase()}`]), { nome: 'Lua cheia', intencao: 'Cuidar uns dos outros', quemCuida: 'Ana', pessoas: 1, jaParticipo: false });
  assert.equal(await entrar(bia, codigo, '  Bia   do  mar '), id);
  assert.equal(await entrar(bia, codigo, 'Outra'), id, 'entrar de novo não repete');
  const visto = (await ler(bia)).find(c => c.id === id);
  assert.deepEqual(visto.pessoas.map(p => [p.nome, p.cuida, p.eu]), [['Ana', true, false], ['Bia do mar', false, true]]);
  assert.equal(visto.convite, null, 'só quem cuida vê o código');
  assert.ok(!JSON.stringify(visto).includes(ana), 'a conta de ninguém aparece');
  await falha(uma(bia, 'select circulo_convidar($1,true)', [id]), /circulo_so_quem_cuida/);
  await db.query("update altar_grupo.circulos set convite_vence = now() - interval '1 second' where id=$1", [id]);
  await falha(entrar(caio, codigo, 'Caio'), /circulo_convite_invalido/);
  for (const ruim of ['', null, 'ABC']) await falha(entrar(caio, ruim, 'Caio'), /circulo_convite_invalido/);
});

test('quem está de fora não vê, não marca, não confirma e não descobre se o círculo existe', async () => {
  const { id } = await grupo(), encontro = await marcar(ana, id);
  assert.deepEqual(await ler(fora), []);
  for (const alvo of [id, conta(99)]) {
    await falha(marcar(fora, alvo), /circulo_nao_encontrado/);
    await falha(uma(fora, 'select circulo_sair($1)', [alvo]), /circulo_nao_encontrado/);
    await falha(uma(fora, 'select circulo_ajustar($1,$2,null)', [alvo, 'Meu']), /circulo_nao_encontrado/);
  }
  for (const alvo of [encontro, conta(99)]) {
    await falha(uma(fora, 'select circulo_presenca($1,true)', [alvo]), /circulo_nao_encontrado/);
    await falha(uma(fora, 'select circulo_desmarcar($1)', [alvo]), /circulo_nao_encontrado/);
  }
});

test('encontro: só sobe nome, intenção e passos; a hora e o tamanho têm limite', async () => {
  const { id } = await grupo();
  await marcar(bia, id);
  const [encontro] = (await ler(caio)).find(c => c.id === id).encontros;
  assert.deepEqual(Object.keys(encontro.ritual).sort(), ['id', 'intencao', 'nome', 'passos']);
  for (const quando of ["now() - interval '2 hours'", "now() + interval '400 days'", 'null']) await falha(marcar(bia, id, quando), /circulo_hora_invalida/);
  for (const ruim of [[], { nome: 'x' }, { nome: 'x', passos: [] }, { nome: '', passos: [1] }, { passos: [1] }, { nome: 'x', passos: Array(21).fill(1) }, { nome: 'x', passos: ['a'.repeat(41000)] }]) await falha(marcar(bia, id, 'now()', ruim), /circulo_ritual_invalido/);
  for (let i = 0; i < 20; i++) await marcar(bia, id, "now() + interval '2 days'");
  await falha(marcar(bia, id, "now() + interval '2 days'"), /circulo_muitos_encontros/);
});

test('presença: na janela, uma por pessoa, com palavra que se troca e se tira', async () => {
  const { id } = await grupo(), agora = await marcar(ana, id), depois = await marcar(ana, id, "now() + interval '2 hours'");
  const presencas = async () => (await ler(ana)).find(c => c.id === id).encontros.find(e => e.id === agora).presencas;
  await uma(bia, 'select circulo_presenca($1,true,$2)', [agora, 'Paz']);
  await uma(bia, 'select circulo_presenca($1,true,$2)', [agora, 'Calma']);
  assert.deepEqual((await presencas()).map(p => p.palavra), ['Calma']);
  await uma(bia, 'select circulo_presenca($1,false)', [agora]);
  assert.deepEqual(await presencas(), []);
  await falha(uma(bia, 'select circulo_presenca($1,true)', [depois]), /circulo_fora_da_hora/);
  await falha(uma(bia, 'select circulo_presenca($1,true,$2)', [agora, 'a'.repeat(141)]), /circulo_texto_longo/);
  await db.query("update altar_grupo.encontros set quando = now() - interval '8 days' where id=$1", [agora]);
  await falha(uma(bia, 'select circulo_presenca($1,true)', [agora]), /circulo_fora_da_hora/);
});

test('desmarcar é de quem marcou ou de quem cuida', async () => {
  const { id } = await grupo(), daBia = await marcar(bia, id), daAna = await marcar(ana, id);
  await falha(uma(caio, 'select circulo_desmarcar($1)', [daBia]), /circulo_so_quem_marcou/);
  await falha(uma(bia, 'select circulo_desmarcar($1)', [daAna]), /circulo_so_quem_marcou/);
  await uma(ana, 'select circulo_desmarcar($1)', [daBia]);
  assert.deepEqual((await ler(bia)).find(c => c.id === id).encontros.map(e => e.id), [daAna]);
});

test('tirar alguém leva as presenças, derruba o convite e o código antigo não serve de volta', async () => {
  const { id, codigo } = await grupo(), encontro = await marcar(ana, id), pessoa = (await ler(bia)).find(c => c.id === id).pessoas.find(p => p.eu).id;
  await uma(bia, 'select circulo_presenca($1,true,$2)', [encontro, 'Oi']);
  await falha(uma(caio, 'select circulo_tirar($1,$2)', [id, pessoa]), /circulo_so_quem_cuida/);
  await uma(ana, 'select circulo_tirar($1,$2)', [id, pessoa]);
  assert.ok(!(await ler(bia)).some(c => c.id === id));
  assert.deepEqual((await ler(ana)).find(c => c.id === id).encontros[0].presencas, []);
  await falha(entrar(bia, codigo, 'Bia'), /circulo_convite_invalido/);
  const eu = (await ler(ana)).find(c => c.id === id).pessoas.find(p => p.eu).id;
  await falha(uma(ana, 'select circulo_tirar($1,$2)', [id, eu]), /circulo_use_sair/);
});

test('sair: o mais antigo passa a cuidar, o encontro fica sem nome, e o último fecha o círculo', async () => {
  const { id } = await grupo();
  await marcar(ana, id);
  await uma(ana, 'select circulo_sair($1)', [id]);
  const visto = (await ler(bia)).find(c => c.id === id);
  assert.deepEqual(visto.pessoas.map(p => [p.nome, p.cuida]), [['Bia', true], ['Caio', false]]);
  assert.equal(visto.encontros[0].marcadoPor, null);
  await uma(bia, 'select circulo_sair($1)', [id]); await uma(caio, 'select circulo_sair($1)', [id]);
  assert.equal((await db.query('select count(*)::int n from altar_grupo.circulos where id=$1', [id])).rows[0].n, 0);
  assert.equal((await db.query('select count(*)::int n from altar_grupo.encontros where circulo_id=$1', [id])).rows[0].n, 0);
});

test('apagar a conta apaga a participação e as palavras, e o círculo segue com os outros', async () => {
  const dona = conta(40), id = await criar(dona, 'Fogueira', 'Dona'), codigo = await convidar(dona, id), encontro = await marcar(dona, id);
  await entrar(bia, codigo, 'Bia'); await uma(dona, 'select circulo_presenca($1,true,$2)', [encontro, 'Minha palavra']);
  await uma(dona, 'select account_delete_self($1,$2)', [dona, 'EXCLUIR MINHA CONTA']);
  const visto = (await ler(bia)).find(c => c.id === id);
  assert.deepEqual(visto.pessoas.map(p => [p.nome, p.cuida]), [['Bia', true]]);
  assert.ok(!JSON.stringify(visto).includes('Minha palavra'));
});

test('limites: 30 pessoas no círculo e 10 círculos por conta', async () => {
  const id = await criar(conta(5), 'Cheio', 'Cinco'), codigo = await convidar(conta(5), id);
  for (let n = 6; n <= 34; n++) await entrar(conta(n), codigo, `P${n}`);
  await falha(entrar(conta(35), codigo, 'P35'), /circulo_cheio/);
  for (let i = 0; i < 10; i++) await criar(conta(36), `C${i}`, 'Eu');
  await falha(criar(conta(36)), /circulo_muitos/);
  await falha(entrar(conta(36), codigo, 'Eu'), /circulo_muitos/);
  await falha(uma(conta(37), 'select circulo_criar($1,null,$2)', ['   ', 'Eu']), /circulo_sem_nome/);
  await falha(uma(conta(37), 'select circulo_criar($1,null,$2)', ['Nome', '']), /circulo_sem_meu_nome/);
});
