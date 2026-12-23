import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';

// Espelho (ADR-024), fase 2: profissionais e serviços com fotos, "o que deu certo", "Lançar no Cofre". Só regras que já existem:
// o "Fui" é o ciclo da manutenção (base 5, um por dia); profissional, serviço, foto, estrela e Cofre não pagam.
const out = await build({ stdin: { contents: `export * from './src/lib/espelho/tipos'; export * from './src/lib/espelho/relogio'; export * from './src/lib/espelho/foto';
  export * from './src/lib/sync/record-sync'; export * from './src/lib/sync/sync-transport'; export { recordsFaithfully, SYNC_TABLES } from './src/lib/sync/records';
  export { encodeCore, decodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const centavos = valor => Math.round(valor * 100);
const terra = s => s().user.xp_earth, total = s => terra(s) + s().user.xp_water + s().user.xp_fire + s().user.xp_air;
// O dia do aparelho, como no app: em UTC, este teste quebrava à noite no Brasil.
const hoje = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

const espelho = () => { const f = fixture(); return { f, s: () => f.core.getState() }; };
const barbearia = s => {
  s().salvarAjustesDoEspelho({ interruptores: { cabelo: true, barba: true } });
  return s().addManutencaoDoCatalogo('corte-de-cabelo');
};
/** O que um ciclo comum (base 5, sem tempo previsto, da última vez) paga ao ser concluído hoje: a régua de referência, com a Faísca. */
const doCicloComum = () => {
  const { s } = espelho(), antes = total(s);
  const h = s().addHabit({ title: 'comum', recurrenceType: 'INTERVAL', recurrenceConfig: { everyDays: 30, fromLast: true }, baseValue: 5, plannedPoints: 5, plannedTimeMinutes: 0, effortLevel: 1,
    elementId: 'terra', areaId: 'area-cuidado-pessoal', subareaId: 'sub-cuidado-cabelo' });
  s().completeHabitChild(h.id, 0, new Date());
  return centavos(total(s) - antes);
};
const FOTO = n => `foto:u1/${n}.jpg`;

// ---------- Profissionais ----------

test('profissional: nome e o que faz são obrigatórios; preço em centavos; não paga nada', () => {
  const { s } = espelho();
  const antes = s().user.totalScore;
  const pro = s().addProfissional({ nome: '  Zé da Barbearia  ', funcao: 'barbeiro', lugar: 'Rua das Flores', contato: '@ze', preco: 3500 });
  assert.deepEqual(plain([pro.nome, pro.funcao, pro.preco, pro.kind]), ['Zé da Barbearia', 'barbeiro', 3500, 'profissional']);
  assert.equal(s().user.totalScore, antes, 'cadastrar não paga');
  assert.throws(() => s().addProfissional({ nome: ' ', funcao: 'barbeiro' }), /nome/);
  assert.throws(() => s().addProfissional({ nome: 'X', funcao: 'curandeiro' }), /o que o profissional faz/);
  assert.throws(() => s().addProfissional({ nome: 'X', funcao: 'barbeiro', preco: -5 }), /valor válido/);
  assert.throws(() => s().addProfissional({ nome: 'X', funcao: 'barbeiro', preco: 12.5 }), /valor válido/);
  assert.equal(s().addProfissional({ nome: 'Sem preço', funcao: 'outro', preco: null }).preco, undefined);
  s().updateProfissional(pro.id, { nome: 'Zé', funcao: 'cabeleireiro', preco: null });
  const atual = s().espelhoItens.find(item => item.id === pro.id);
  assert.deepEqual([atual.nome, atual.funcao, atual.preco, atual.lugar], ['Zé', 'cabeleireiro', undefined, undefined]);
  s().arquivarProfissional(pro.id, true);
  assert.equal(s().espelhoItens.find(item => item.id === pro.id).arquivado, true);
  s().arquivarProfissional(pro.id, false);
  assert.equal('arquivado' in s().espelhoItens.find(item => item.id === pro.id), false);
});

test('tirar o profissional solta o nome dos serviços e do cuidado, sem apagar nada', () => {
  const { s } = espelho();
  const corte = barbearia(s), pro = s().addProfissional({ nome: 'Zé', funcao: 'barbeiro' });
  s().definirProfissionalDaManutencao(corte.id, pro.id);
  const { servico } = s().registrarServico({ manutencaoId: corte.id, profissionalId: pro.id });
  assert.equal(s().espelhoItens.find(item => item.id === corte.id).profissionalId, pro.id);
  s().removerProfissional(pro.id);
  assert.equal(s().espelhoItens.some(item => item.id === pro.id), false);
  assert.equal(s().espelhoItens.find(item => item.id === servico.id).profissionalId, undefined);
  assert.equal(s().espelhoItens.find(item => item.id === corte.id).profissionalId, undefined);
  assert.throws(() => s().definirProfissionalDaManutencao(corte.id, 'nada'), /não encontrado/);
});

// ---------- Serviço e o "Fui" ----------

test('o "Fui": registra o serviço com o que foi pedido e paga a base 5, uma vez por dia', () => {
  const { s } = espelho();
  const corte = barbearia(s), pro = s().addProfissional({ nome: 'Zé', funcao: 'barbeiro' });
  assert.equal(corte.quem, 'profissional', 'o corte do catálogo é com profissional');
  const antes = total(s), antesTerra = terra(s);
  const { servico, pontos } = s().registrarServico({ manutencaoId: corte.id, profissionalId: pro.id, pedido: 'Máquina 2 dos lados, tesoura em cima', preco: 4500, nota: 'Ficou bom', referencia: [FOTO('a')], resultado: [FOTO('b')] });
  assert.equal(centavos(pontos), 500, 'a base 5 do ciclo da manutenção');
  assert.equal(centavos(terra(s) - antesTerra), 500, 'cai em Terra');
  assert.equal(centavos(total(s) - antes), doCicloComum(), 'o total é o de um ciclo comum (Terra 5 e a Faísca em Fogo)');
  const pago = total(s);
  assert.deepEqual(plain([servico.dia, servico.titulo, servico.pedido, servico.preco, servico.nota, servico.referencia, servico.resultado, servico.manutencaoId]),
    [hoje(), 'Corte de cabelo', 'Máquina 2 dos lados, tesoura em cima', 4500, 'Ficou bom', [FOTO('a')], [FOTO('b')], corte.id]);
  const segundo = s().registrarServico({ manutencaoId: corte.id, preco: 1000 });
  assert.equal(segundo.pontos, 0, 'um segundo serviço no mesmo dia registra e não paga de novo');
  assert.equal(total(s), pago, 'nada a mais');
  assert.equal(lib.servicosDe(s().espelhoItens, corte.id).length, 2);
  const relogio = lib.relogioDaManutencao(s().espelhoItens.find(item => item.id === corte.id), lib.diasDoCiclo(s().habits, corte.id), hoje());
  assert.equal(relogio.haDias, 0, 'o relógio recomeça do "Fui"');
  assert.ok(!JSON.stringify(plain(s().habits.flatMap(habit => habit.completions))).toLowerCase().includes('prana'), 'sem Prana');
});

test('o "Fui" de outro dia conta daquele dia; futuro e cuidado em casa são recusados', () => {
  const { s } = espelho();
  const corte = barbearia(s);
  s().registrarServico({ manutencaoId: corte.id, dia: '2026-03-01' });
  assert.deepEqual(plain(lib.diasDoCiclo(s().habits, corte.id)), ['2026-03-01']);
  assert.throws(() => s().registrarServico({ manutencaoId: corte.id, dia: '2999-01-01' }), /futuro/);
  assert.throws(() => s().registrarServico({ manutencaoId: corte.id, dia: 'ontem' }), /futuro/);
  const casa = s().addManutencao({ titulo: 'Aparar a barba', cadaDias: 7, subarea: 'sub-cuidado-barba-pelos', quem: 'casa' });
  assert.throws(() => s().registrarServico({ manutencaoId: casa.id }), /feito em casa/);
  assert.throws(() => s().registrarServico({ manutencaoId: 'nada' }), /não encontrado/);
  assert.equal(lib.servicosDe(s().espelhoItens).length, 1, 'nada ficou pela metade');
});

test('validações do serviço: preço em centavos, fotos só do espaço privado e no máximo três de cada', () => {
  const { s } = espelho();
  const corte = barbearia(s);
  assert.throws(() => s().registrarServico({ manutencaoId: corte.id, preco: 0 }), /valor válido/);
  assert.throws(() => s().registrarServico({ manutencaoId: corte.id, preco: 10.5 }), /valor válido/);
  assert.throws(() => s().registrarServico({ manutencaoId: corte.id, referencia: ['https://x.com/a.jpg'] }), /Foto inválida/);
  assert.throws(() => s().registrarServico({ manutencaoId: corte.id, resultado: [FOTO('1'), FOTO('2'), FOTO('3'), FOTO('4')] }), /Até 3 fotos/);
  assert.throws(() => s().registrarServico({ manutencaoId: corte.id, profissionalId: 'nada' }), /Profissional não encontrado/);
  assert.equal(s().registrarServico({ manutencaoId: corte.id, resultado: [FOTO('1'), FOTO('1')] }).servico.resultado.length, 1, 'a mesma foto não conta duas vezes');
  assert.equal(s().espelhoItens.filter(item => item.kind === 'servico').length, 1, 'os recusados não ficaram');
});

test('ajustar o serviço devolve as fotos que saíram, e apagar devolve todas; os pontos ficam', () => {
  const { s } = espelho();
  const corte = barbearia(s);
  const { servico } = s().registrarServico({ manutencaoId: corte.id, referencia: [FOTO('a'), FOTO('b')], resultado: [FOTO('c')] });
  const pontos = s().user.totalScore;
  const saiu = s().updateServico(servico.id, { referencia: [FOTO('a')], nota: 'Curto atrás' });
  assert.deepEqual(plain(saiu), [FOTO('b')]);
  assert.equal(s().espelhoItens.find(item => item.id === servico.id).nota, 'Curto atrás');
  assert.deepEqual(plain(s().updateServico(servico.id, { pedido: 'Igual da última vez' })), [], 'sem foto removida, nada a apagar');
  assert.equal(s().user.totalScore, pontos, 'ajustar não paga nem tira');
  assert.deepEqual(plain(s().removerServico(servico.id).sort()), [FOTO('a'), FOTO('c')]);
  assert.equal(s().user.totalScore, pontos, 'apagar o serviço não desfaz o "Fui"');
  assert.throws(() => s().removerServico(servico.id), /não encontrado/);
});

test('o que deu certo: uma estrela por cuidado, e vai para o topo', () => {
  const { s } = espelho();
  const corte = barbearia(s), unha = s().addManutencao({ titulo: 'Unha', cadaDias: 14, subarea: 'sub-cuidado-unhas', quem: 'profissional' });
  const a = s().registrarServico({ manutencaoId: corte.id, dia: '2026-03-01' }).servico, b = s().registrarServico({ manutencaoId: corte.id, dia: '2026-03-20' }).servico;
  const u = s().registrarServico({ manutencaoId: unha.id, dia: '2026-03-02' }).servico;
  assert.deepEqual(plain(lib.servicosDe(s().espelhoItens, corte.id).map(item => item.id)), [b.id, a.id], 'sem estrela, o mais recente primeiro');
  s().estrelarServico(a.id, true);
  s().estrelarServico(u.id, true);
  assert.deepEqual(plain(lib.servicosDe(s().espelhoItens, corte.id).map(item => item.id)), [a.id, b.id], 'o que deu certo fica no topo');
  s().estrelarServico(b.id, true);
  const estrelas = s().espelhoItens.filter(item => item.kind === 'servico' && item.estrela).map(item => item.id).sort();
  assert.deepEqual(plain(estrelas), [b.id, u.id].sort(), 'uma por cuidado: marcar outro tira a anterior; o outro cuidado não muda');
  s().estrelarServico(b.id, false);
  assert.equal(s().espelhoItens.find(item => item.id === b.id).estrela, undefined);
});

test('tirar o cuidado leva os serviços e devolve as fotos; arquivar o cuidado os mantém', () => {
  const { s } = espelho();
  const corte = barbearia(s);
  s().registrarServico({ manutencaoId: corte.id, referencia: [FOTO('a')], resultado: [FOTO('b')] });
  s().arquivarManutencao(corte.id, true);
  assert.equal(lib.servicosDe(s().espelhoItens, corte.id).length, 1, 'arquivar guarda o histórico');
  s().arquivarManutencao(corte.id, false);
  assert.deepEqual(plain(s().removerManutencao(corte.id).sort()), [FOTO('a'), FOTO('b')]);
  assert.equal(lib.servicosDe(s().espelhoItens).length, 0);
});

// ---------- Cofre ----------

test('"Lançar no Cofre": o preço vira gasto uma vez só e não paga ponto; depois o valor fica travado', () => {
  const { s } = espelho();
  const corte = barbearia(s), pro = s().addProfissional({ nome: 'Zé', funcao: 'barbeiro' });
  const { servico } = s().registrarServico({ manutencaoId: corte.id, dia: '2026-03-02', profissionalId: pro.id, preco: 4500 });
  const sem = s().registrarServico({ manutencaoId: corte.id, dia: '2026-03-03' }).servico;
  assert.throws(() => s().lancarServicoNoCofre(sem.id), /não tem valor/);
  const antes = s().user.totalScore, lancamentos = s().cofreLancamentos.length;
  const id = s().lancarServicoNoCofre(servico.id);
  assert.equal(s().cofreLancamentos.length, lancamentos + 1);
  const entrada = s().cofreLancamentos.find(l => l.id === id);
  assert.deepEqual(plain([entrada.kind, entrada.valor, entrada.dia, entrada.descricao]), ['out', 4500, '2026-03-02', 'Corte de cabelo · Zé']);
  assert.equal(s().espelhoItens.find(item => item.id === servico.id).noCofre, id);
  assert.equal(s().user.totalScore, antes, 'lançar no Cofre não paga');
  assert.throws(() => s().lancarServicoNoCofre(servico.id), /já está no Cofre/);
  assert.throws(() => s().updateServico(servico.id, { preco: 5000 }), /já está no Cofre/);
  s().updateServico(servico.id, { nota: 'Ainda dá para ajustar a nota' });
  assert.equal(s().cofreLancamentos.length, lancamentos + 1, 'o Espelho não soma nem repete o gasto');
});

// ---------- Fotos no servidor ----------

test('fotos: espaço privado "espelho", pasta da conta, nome sorteado, só apaga o que é dele', async () => {
  const chamadas = [];
  const balde = nome => ({
    upload: async (caminho) => { chamadas.push(['upload', nome, caminho]); return { error: null }; },
    createSignedUrl: async (caminho) => ({ data: { signedUrl: `https://x/${caminho}` }, error: null }),
    remove: async lista => { chamadas.push(['remove', nome, lista]); return { error: null }; },
    list: async () => ({ data: [], error: null }),
  });
  const cliente = { storage: { from: balde } };
  const foto = await lib.enviarFotoDoEspelho(cliente, 'u1', new Blob(['x']));
  assert.match(foto, /^foto:u1\/[0-9a-f-]{36}\.jpg$/);
  assert.deepEqual(chamadas[0].slice(0, 2), ['upload', 'espelho']);
  assert.equal(await lib.urlDaFotoDoEspelho(cliente, foto), `https://x/${foto.slice(5)}`);
  await lib.apagarFotosDoEspelho(cliente, [foto]);
  assert.deepEqual(chamadas.at(-1), ['remove', 'espelho', [foto.slice(5)]]);
  await lib.apagarFotosDoEspelho(cliente, []);
  assert.equal(chamadas.filter(c => c[0] === 'remove').length, 1, 'sem foto, nada é pedido ao servidor');
  await assert.rejects(() => lib.enviarFotoDoEspelho({ storage: { from: () => ({ upload: async () => ({ error: new Error('x') }) }) } }, 'u1', new Blob(['x'])), /Não foi possível guardar/);
  await lib.apagarFotosDoEspelhoDaConta(cliente, 'u1');
});

// ---------- Cópias, sincronização e servidor ----------

test('cópias e sync: profissionais e serviços viajam nas linhas do servidor, com as fotos só como referência', () => {
  const { f, s } = espelho();
  const corte = barbearia(s), pro = s().addProfissional({ nome: 'Zé', funcao: 'barbeiro' });
  s().registrarServico({ manutencaoId: corte.id, profissionalId: pro.id, pedido: 'igual', referencia: [FOTO('a')] });
  const salvo = plain(f.core.persist.getOptions().partialize(f.core.getState()));
  const volta = lib.decodeCore(plain(lib.encodeCore(salvo)));
  assert.deepEqual(plain(volta.espelhoItens.map(item => item.kind).sort()), ['ajustes', 'manutencao', 'profissional', 'servico']);
  const linhas = lib.recordsFaithfully({ core: lib.encodeCore(salvo), fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) });
  assert.ok(linhas, 'o progresso volta igual das linhas');
  assert.deepEqual(plain([...new Set(linhas.filter(linha => linha.table === 'self_care_items').map(linha => linha.kind))].sort()), ['ajustes', 'manutencao', 'profissional', 'servico']);
  assert.ok(!JSON.stringify(plain(linhas)).includes('signedUrl'), 'nenhum endereço de foto vai para o servidor');
});

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });
const clientFor = userId => ({
  auth: { getUser: async () => ({ data: { user: { id: userId } }, error: null }) },
  rpc: (name, args) => (async () => {
    try {
      const sql = name === 'sync_push' ? 'select public.sync_push($1,$2,$3::jsonb) as value' : 'select public.sync_pull($1,$2,$3) as value';
      const params = name === 'sync_push' ? [args.p_expected_user_id, args.p_operation_id, JSON.stringify(args.p_changes)] : [args.p_expected_user_id, args.p_since, args.p_limit];
      return { data: (await userQuery(db, userId, sql, params)).rows[0].value, error: null };
    } catch (error) { return { data: null, error: { message: error.message } }; }
  })(),
});

test('dois aparelhos: profissional e serviço (com o pedido e as fotos) chegam ao outro, e o "Fui" paga uma vez só', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const aparelho = () => {
    const f = fixture(), base = lib.memoryBase(), transport = lib.createSyncTransport(clientFor(userId), userId);
    const sync = lib.createRecordSync({ transport, base,
      readSaved: () => ({ core: lib.encodeCore(plain(f.core.persist.getOptions().partialize(f.core.getState()))), fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) }),
      writeSaved: next => { f.core.setState(lib.decodeCore(plain(next.core))); f.fitness.setState(next.fitness); } });
    return { f, s: () => f.core.getState(), sync: () => sync.sync() };
  };
  const celular = aparelho(), note = aparelho();
  const corte = barbearia(celular.s), pro = celular.s().addProfissional({ nome: 'Zé', funcao: 'barbeiro', preco: 4500 });
  const { servico } = celular.s().registrarServico({ manutencaoId: corte.id, dia: '2026-03-01', profissionalId: pro.id, pedido: 'Máquina 2', preco: 4500, referencia: [FOTO('a')] });
  await celular.sync(); await note.sync(); await celular.sync();
  const doNote = note.s().espelhoItens.find(item => item.id === servico.id);
  assert.deepEqual(plain([doNote.pedido, doNote.preco, doNote.referencia, doNote.profissionalId]), ['Máquina 2', 4500, [FOTO('a')], pro.id]);
  assert.equal(note.s().espelhoItens.find(item => item.id === pro.id).nome, 'Zé');
  note.s().estrelarServico(servico.id, true);
  await note.sync(); await celular.sync();
  assert.equal(celular.s().espelhoItens.find(item => item.id === servico.id).estrela, true, 'a estrela volta ao primeiro aparelho');
  assert.equal(centavos(total(celular.s)), centavos(total(note.s)), 'os dois chegam ao mesmo XP');
});

test('o servidor: a tabela aceita profissional e serviço, recusa o que não conhece, e o balde "espelho" é privado', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  for (const kind of ['ajustes', 'manutencao', 'rotina', 'profissional', 'servico']) {
    await db.query(`insert into progress_sync.self_care_items(user_id, id, kind, rev, data) values($1, $2, $3, 1, '{}'::jsonb)`, [userId, `${kind}-1`, kind]);
  }
  await assert.rejects(() => db.query(`insert into progress_sync.self_care_items(user_id, id, kind, rev, data) values($1, 'x', 'progresso', 1, '{}'::jsonb)`, [userId]));
  const balde = await db.query(`select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'espelho'`);
  assert.equal(balde.rows.length, 1);
  assert.equal(balde.rows[0].public, false);
  assert.equal(Number(balde.rows[0].file_size_limit), 1024 * 1024);
  assert.deepEqual(balde.rows[0].allowed_mime_types, ['image/jpeg']);
  const politicas = await db.query(`select polname from pg_policy where polname like 'espelho_%' order by polname`);
  assert.deepEqual(politicas.rows.map(r => r.polname), ['espelho_apagar_as_proprias', 'espelho_enviar_as_proprias', 'espelho_ver_as_proprias']);
  const tabelas = (await db.query('select progress_sync.tables() as t')).rows[0].t;
  assert.ok(tabelas.includes('self_care_items') && tabelas.includes('home_items'), 'a lista de tabelas segue inteira');
});
