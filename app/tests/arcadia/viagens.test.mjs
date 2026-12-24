import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';
import { fixture } from '../backup/load-progress.mjs';

// O plano de viagem (ADR-025): datas, roteiro, mala, Cofre, sem pontos, e a tabela das Listas sem SQL novo.
const out = await build({ stdin: { contents: `export * from './src/lib/arcadia/viagens'; export { listasDe } from './src/lib/listas/tipos'; export { recordsFaithfully, toRecords } from './src/lib/sync/records'; export { encodeCore, decodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, (await import('node:module')).createRequire(import.meta.url));
const lib = mod.exports, plain = value => JSON.parse(JSON.stringify(value));
const loja = () => { const f = fixture(), s = () => f.core.getState(); return { f, s, id: s().guardarNaFila({ titulo: 'Paraty', tipo: 'viagem' }).id }; };
const passeio = (nome, extra = {}) => ({ nome, tipo: 'passeio', ...extra });
const plano = (s, id) => plain(lib.planoDa(s().listasItens, id)), nomes = (s, id, ida) => plain(lib.roteiro(lib.paradasDa(s().listasItens, id), ida)).map(d => [d.dia ?? '', d.numero ?? 0, d.paradas.map(p => p.nome)]);

test('o plano confere as datas, guarda só o preenchido e sobrevive à edição do ingresso', () => {
  const { s, id } = loja();
  assert.deepEqual(plano(s, id), { filaId: id });
  assert.throws(() => s().guardarPlanoDaViagem(id, { ida: '2027-02-10', volta: '2027-02-09' }), /antes da ida/);
  assert.throws(() => s().guardarPlanoDaViagem(id, { previsto: 0 }), /valor/);
  assert.throws(() => s().guardarPlanoDaViagem('outra', {}), /não encontrada/);
  assert.throws(() => s().guardarPlanoDaViagem(s().guardarNaFila({ titulo: 'Duna', tipo: 'filme' }).id, {}), /não encontrada/);
  s().guardarPlanoDaViagem(id, { ida: '2027-02-10', volta: '2027-02-14', previsto: 200000, nota: ' ' });
  s().guardarNaFila({ id, titulo: 'Paraty e Trindade', tipo: 'viagem', situacao: 'quero' });
  assert.deepEqual(plano(s, id), { filaId: id, ida: '2027-02-10', volta: '2027-02-14', previsto: 200000 });
  assert.deepEqual(lib.listasDe(s().listasItens), [], 'não aparece entre as listas da pessoa');
  const falado = hoje => lib.quandoE({ ida: '2027-02-10', volta: '2027-02-14' }, hoje);
  assert.deepEqual(['2027-02-01', '2027-02-09', '2027-02-10', '2027-02-14', '2027-02-15'].map(falado), ['Faltam 9 dias', 'É amanhã', 'Dia 1 da viagem', 'Dia 5 da viagem', 'Já passou']);
  assert.equal(lib.quandoE({}, '2027-02-01'), '');
});

test('o roteiro separa por dia e por hora, e editar mantém o que estava marcado', () => {
  const { s, id } = loja();
  assert.throws(() => s().guardarParada(id, passeio(' ')), /o que é/);
  assert.throws(() => s().guardarParada(id, passeio('Barco', { link: 'javascript:alert(1)' })), /link/);
  assert.throws(() => s().guardarParada(id, passeio('Barco', { tipo: 'nave' })), /tipo/);
  assert.throws(() => s().guardarParada(id, passeio('Barco', { dia: '2027-02-11', hora: '25:00' })), /hora/);
  const barco = s().guardarParada(id, passeio('Barco', { dia: '2027-02-11', hora: '14:00', link: 'exemplo.com/barco' }));
  s().guardarParada(id, passeio('Trilha', { dia: '2027-02-11', hora: '08:30' })); s().guardarParada(id, passeio('Ônibus', { tipo: 'transporte', dia: '2027-02-10' })); s().guardarParada(id, passeio('Protetor', { tipo: 'outro', hora: '09:00' }));
  assert.equal(barco.parada.link, 'https://exemplo.com/barco');
  assert.deepEqual(nomes(s, id, '2027-02-10'), [['', 0, ['Protetor']], ['2027-02-10', 1, ['Ônibus']], ['2027-02-11', 2, ['Trilha', 'Barco']]]);
  s().marcarParada(barco.id, true);
  s().guardarParada(id, passeio('Passeio de barco', { valor: 12000 }), barco.id);
  const depois = lib.paradasDa(s().listasItens, id).find(item => item.id === barco.id);
  assert.deepEqual(plain([depois.nome, depois.marcado, depois.parada]), ['Passeio de barco', true, { tipo: 'passeio', valor: 12000 }]);
  s().marcarParada(barco.id, false); s().tirarParada(barco.id);
  assert.equal(lib.paradasDa(s().listasItens, id).length, 3);
});

test('mala e meta uma vez só, valor lançado uma vez; apagar a viagem leva o plano e deixa a mala, a meta e o gasto', () => {
  const { s, id } = loja(), outra = s().guardarNaFila({ titulo: 'Ouro Preto', tipo: 'viagem' }).id, conta = () => { const u = s().user; return [u.xp_earth, u.xp_water, u.xp_fire, u.xp_air, u.totalXP, u.pranaLevel, s().tasks.length, s().habits.length]; }, antes = conta();
  s().guardarParada(outra, passeio('Igreja'));
  assert.throws(() => s().juntarParaViagem(id), /quanto pretende/);
  const hotel = s().guardarParada(id, passeio('Pousada', { tipo: 'hospedagem', valor: 80000 })), mala = s().malaDaViagem(id, 'mala:praia'), meta = s().juntarParaViagem(id);
  assert.deepEqual([meta.valor, meta.nome, s().malaDaViagem(id, 'mala:frio'), s().juntarParaViagem(id).id], [80000, 'Paraty', mala, meta.id]);
  s().guardarPlanoDaViagem(id, { ida: '2027-02-10' });
  assert.deepEqual([plano(s, id).malaId, plano(s, id).metaId], [mala, meta.id], 'ajustar o plano não solta as ligações');
  s().paradaNoCofre(hotel.id);
  assert.throws(() => s().paradaNoCofre(hotel.id), /já está/);
  assert.throws(() => s().guardarParada(id, passeio('Pousada', { valor: 1 }), hotel.id), /no Cofre/);
  assert.equal(s().cofreLancamentos.length, 1);
  assert.match(JSON.stringify(s().cofreLancamentos), /Pousada · Paraty/);
  s().apagarDaFila(id);
  assert.deepEqual([lib.paradasDa(s().listasItens, id).length, plano(s, id).ida, lib.paradasDa(s().listasItens, outra).length], [0, undefined, 1]);
  assert.ok(s().listasItens.some(item => item.id === mala) && s().cofreItens.some(item => item.id === meta.id) && s().cofreLancamentos.length === 1);
  assert.deepEqual(conta(), antes, 'nem ponto, nem Prana, nem encargo, nem ciclo');
});

test('viaja nas cópias e o servidor aceita, sem SQL novo', async () => {
  const { f, s, id } = loja();
  s().guardarPlanoDaViagem(id, { ida: '2027-02-10' }); s().guardarParada(id, passeio('Barco', { dia: '2027-02-11' }));
  const core = plain(lib.encodeCore(plain(f.core.persist.getOptions().partialize(s())))), progresso = { core, fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) };
  assert.deepEqual(plain(lib.decodeCore(core).listasItens), plain(s().listasItens));
  assert.ok(lib.recordsFaithfully(progresso));
  const linhas = plain(lib.toRecords(progresso)).filter(linha => linha.table === 'list_items'), db = await createAccountDatabase(), conta = randomUUID();
  try {
    await db.query('insert into auth.users(id) values($1)', [conta]);
    await userQuery(db, conta, 'select public.sync_push($1,$2,$3::jsonb) as value', [conta, randomUUID(), JSON.stringify(linhas.map(linha => ({ ...linha, baseRev: null })))]);
    const { rows } = await db.query('select parent_id from progress_sync.list_items where user_id=$1 order by parent_id', [conta]);
    assert.deepEqual(rows.map(linha => linha.parent_id), [lib.idDoPlano(id), 'viagens'].sort());
  } finally { await db.close(); }
});
