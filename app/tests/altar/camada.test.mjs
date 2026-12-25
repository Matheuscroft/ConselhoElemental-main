import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';

// Altar (ADR-031), fase 4: intenção no app, sigilos, servidores, presenças, preparos, projeção e o cuidado com a ayahuasca. Nada paga.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/camada'; export { MODELOS } from './src/lib/altar/modelos'; export { elementosDosPassos } from './src/lib/altar/tipos'; export { validarSonho, filtrarSonhos } from './src/lib/repouso/sonhos';
  export * from './src/lib/sync/record-sync'; export * from './src/lib/sync/sync-transport'; export { encodeCore, decodeCore } from './src/lib/domain/format2'; export { dailyDateKey } from './src/lib/cycles/daily-tracking';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));

const HOJE = lib.dailyDateKey(new Date());
const mais = dias => { const d = new Date(`${HOJE}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + dias); return d.toISOString().slice(0, 10); };
const novo = (f = fixture()) => ({ f, s: () => f.core.getState() });
const itens = (s, kind) => s().altarItens.filter(item => item.kind === kind);

test('intenção: uma por alvo, muda sem perder o dia, some sem frase e não paga', () => {
  const { s } = novo(), antes = s().user.totalScore;
  s().porIntencao('ciclo:h1', 'Correr', ' Por quem não pode ');
  s().porIntencao('ciclo:h1', 'Correr', 'Pela minha mãe');
  assert.deepEqual(plain(itens(s, 'intencao')), [{ id: 'intencao:ciclo:h1', kind: 'intencao', alvo: 'ciclo:h1', nome: 'Correr', frase: 'Pela minha mãe', cadastro: HOJE }]);
  assert.equal(lib.fraseDe(s().altarItens, ['treino:t1', 'ciclo:h1']), 'Pela minha mãe');
  assert.equal(lib.fraseDe(s().altarItens, [undefined, 'encargo:h1']), undefined);
  for (const alvo of ['h1', 'ciclo:', 'casa:1']) assert.throws(() => s().porIntencao(alvo, 'x', 'y'), /onde/);
  s().porIntencao('ciclo:h1', 'Correr', ' ');
  assert.deepEqual([itens(s, 'intencao').length, s().user.totalScore], [0, antes]);
});

test('feito com intenção: vem do encargo, do ciclo e do treino, só desde o dia em que ela foi posta', () => {
  const intencao = (alvo, cadastro = mais(-2)) => ({ id: `intencao:${alvo}`, kind: 'intencao', alvo, nome: alvo, frase: 'f', cadastro });
  const fonte = {
    tasks: [{ id: 'e1', isCompleted: true, completedAt: new Date(`${mais(-1)}T12:00:00`) }, { id: 'e2', isCompleted: false }],
    habits: [{ id: 'h1', completions: [{ dateKey: mais(-5) }, { dateKey: mais(-2) }, { dateKey: HOJE }, { dateKey: HOJE }] }],
    treinos: [{ templateId: 't1', status: 'completed', completedAt: `${HOJE}T12:00:00` }, { templateId: 't1', status: 'active' }],
  };
  assert.deepEqual(plain(lib.oferecidos([intencao('encargo:e1'), intencao('encargo:e2'), intencao('ciclo:h1'), intencao('treino:t1')], fonte, lib.dailyDateKey)).map(item => [item.dia, item.nome]),
    [[HOJE, 'ciclo:h1'], [HOJE, 'treino:t1'], [mais(-1), 'encargo:e1'], [mais(-2), 'ciclo:h1']]);
});

test('sigilo: guarda traços limpos, recusa vazio e longo demais, e o arquivo é um desenho sem script', () => {
  const { s } = novo(), sigilo = s().guardarSigilo({ nome: 'Foco', frase: 'Eu termino', tracos: [[-5, 10.4, 500, 2000], [7], [300, 300]] });
  assert.deepEqual(plain(sigilo.tracos), [[0, 10, 500, 1000], [300, 300]]);
  assert.throws(() => s().guardarSigilo({ nome: 'x', tracos: [] }), /Desenhe/);
  assert.throws(() => s().guardarSigilo({ nome: ' ', tracos: [[1, 1]] }), /nome/);
  assert.throws(() => s().guardarSigilo({ nome: 'x', tracos: Array(241).fill([1, 1]) }), /longo/);
  assert.equal(lib.caminhoDoTraco([1, 2, 3, 4, 5, 6]), 'M1 2L3 4L5 6');
  assert.equal(lib.caminhoDoTraco([1, 2]), 'M1 2L1 2');
  assert.match(lib.svgDoSigilo(sigilo.tracos), /^<svg [^>]+viewBox="0 0 1000 1000".*<path d="M0 10L500 1000"\/>.*<\/svg>$/);
  assert.equal(lib.letrasDoSigilo('Eu não páro'), 'E U N A O P R');
  assert.equal(s().guardarSigilo({ nome: 'Foco 2', tracos: [[1, 1]] }, sigilo.id).id, sigilo.id);
  assert.equal(itens(s, 'sigilo').length, 1);
  // O que aconteceu fica junto dele, sobrevive a uma mudança no desenho, não paga e pode voltar atrás.
  const antes = s().user.totalScore, resultado = () => plain(itens(s, 'sigilo')[0].resultado ?? null);
  s().anotarSigilo(sigilo.id, 'nao', ' Não me mexi '); assert.deepEqual(resultado(), { estado: 'nao', nota: 'Não me mexi', dia: HOJE });
  s().guardarSigilo({ nome: 'Foco 3', tracos: [[2, 2]] }, sigilo.id); assert.equal(resultado().estado, 'nao'); assert.equal(s().user.totalScore, antes);
  assert.throws(() => s().anotarSigilo(sigilo.id, 'talvez'), /Escolha/); s().anotarSigilo(sigilo.id); assert.equal(resultado(), null);
});

test('servidor: tem prazo, pede para encerrar no dia e perde o sigilo apagado', () => {
  const { s } = novo(), sigilo = s().guardarSigilo({ nome: 'S', tracos: [[1, 1]] }), { id } = s().addServidor({ nome: 'Guarda', funcao: 'Beber água', ate: mais(2), sigiloId: sigilo.id }), atual = () => s().altarItens.find(item => item.id === id);
  for (const ate of [HOJE, mais(-1), '']) assert.throws(() => s().addServidor({ nome: 'G', funcao: 'f', ate }), /dia/);
  assert.throws(() => s().addServidor({ nome: 'G', funcao: ' ', ate: mais(1) }), /função/);
  assert.deepEqual([mais(1), mais(2), mais(9)].map(dia => lib.estadoDoServidor(atual(), dia)), ['ativo', 'encerrar', 'encerrar']);
  s().removerDaCamada(sigilo.id);
  assert.equal(atual().sigiloId, undefined);
  s().encerrarServidor(id);
  assert.equal(lib.estadoDoServidor(atual(), HOJE), 'encerrado');
  s().updateServidor(id, { nome: 'Guarda', funcao: 'Beber água', ate: mais(5) });
  assert.equal(lib.estadoDoServidor(atual(), HOJE), 'ativo');
});

test('presença: dia da semana e data do ano, com 29 de fevereiro; guardar não apaga', () => {
  const { s } = novo(), base = { nome: 'São Jorge', tipo: 'santo' }, ritual = s().addRitual({ nome: 'R', passos: [{ tipo: 'palavra', texto: 'x' }] });
  const nova = s().guardarPresenca({ ...base, semana: 2, data: '04-23', oferece: 'Flores', ritualIds: [ritual.id, 'sumiu'] });
  assert.deepEqual(plain(nova.ritualIds), [ritual.id]);
  assert.deepEqual(['2027-04-23', '2027-04-27', '2027-04-26'].map(dia => lib.ehDiaDela(nova, dia)), [true, true, false]);
  assert.equal(s().guardarPresenca({ ...base, data: '02-29' }).data, '02-29');
  for (const data of ['02-30', '13-01', '4-2']) assert.throws(() => s().guardarPresenca({ ...base, data }), /mês/);
  assert.throws(() => s().guardarPresenca({ ...base, semana: 7 }), /semana/);
  s().arquivarNoAltar(nova.id, true);
  assert.equal(s().guardarPresenca({ ...base, nome: 'Jorge' }, nova.id).guardada, true, 'mudar não traz de volta sozinho');
  s().arquivarNoAltar(nova.id, false);
  assert.equal(s().altarItens.find(item => item.id === nova.id).guardada, undefined);
});

test('preparo: a receita é da pessoa, o que se bebe leva aviso e só plantas que existem ficam ligadas', () => {
  const { f, s } = novo();
  f.core.setState({ jardimItens: [{ id: 'alecrim', kind: 'planta', nome: 'Alecrim', rega: { cadaDias: 7 }, cadastro: HOJE }] });
  const banho = s().guardarPreparo({ nome: 'Banho de alecrim', tipo: 'banho', plantaIds: ['alecrim', 'alecrim', 'sumiu'], guardarAte: mais(1) });
  assert.deepEqual([plain(banho.plantaIds), lib.ingere(banho), lib.passouDoPrazo(banho, mais(1)), lib.passouDoPrazo(banho, mais(2))], [['alecrim'], false, false, true]);
  assert.deepEqual(['pocao', 'garrafada', 'tintura'].map(tipo => lib.ingere({ tipo })), [true, true, true]);
  assert.equal(lib.ingere({ tipo: 'agua', beber: true }), true);
  assert.throws(() => s().guardarPreparo({ nome: 'x', tipo: 'banho', guardarAte: mais(-1) }), /prazo/);
  assert.deepEqual(plain(s().addRitual({ nome: 'R', passos: [{ tipo: 'palavra', texto: 'x' }], plantaIds: ['alecrim', 'sumiu'] }).plantaIds), ['alecrim']);
});

test('repetições: de 2 a 108, guardadas no passo, sem mudar os pontos', () => {
  const { s } = novo(), passo = vezes => ({ tipo: 'canto', texto: 'Om', vezes }), antes = s().user.totalScore;
  const ritual = s().addRitual({ nome: 'Japamala', passos: [passo(108), passo(undefined)] });
  assert.deepEqual(ritual.passos.map(item => item.vezes ?? null).join(), '108,');
  for (const vezes of [1, 109, 2.5]) assert.throws(() => s().addRitual({ nome: 'x', passos: [passo(vezes)] }), /vezes/);
  s().registrarRitual(ritual.id);
  assert.equal(s().user.totalScore, antes + 5);
});

test('ayahuasca: reconhece o antidepressivo pelo nome, pelo composto e até 60 dias depois de parar', () => {
  const item = (nome, extra = {}) => ({ nome, inicio: mais(-90), ...extra });
  assert.deepEqual(plain(lib.remediosSensiveis([item('Escitalopram 10 mg'), item('Do coração', { principioAtivo: 'Losartana' }), item('Remédio da noite', { compostos: [{ nome: 'Cloridrato de Sertralina' }] }), item('Lítio'), item('Vitamina D')], HOJE)), ['Escitalopram 10 mg', 'Remédio da noite', 'Lítio']);
  assert.deepEqual([mais(-30), mais(-61)].map(fim => lib.remediosSensiveis([item('Fluoxetina', { fim })], HOJE).length), [1, 0]);
});

test('projeção: um selo do sonho, que filtra e não aparece quando não foi marcado', () => {
  const sonho = projecao => lib.validarSonho({ dia: HOJE, texto: 'Vi o quarto de cima', projecao }, String(projecao));
  assert.equal('projecao' in sonho(false).sonho, false);
  assert.deepEqual(lib.filtrarSonhos([sonho(true), sonho(false)], { projecao: true }).map(item => item.id), ['true']);
});

test('modelos: a bênção da casa é só Água', () => {
  assert.deepEqual(lib.elementosDosPassos(lib.MODELOS.find(item => item.id === 'bencao-casa').passos), ['agua']);
});

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });
const salvo = f => ({ core: lib.encodeCore(plain(f.core.persist.getOptions().partialize(f.core.getState()))), fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) });
const clienteDe = userId => ({ auth: { getUser: async () => ({ data: { user: { id: userId } }, error: null }) }, rpc: async (name, args) => {
  try {
    const sql = name === 'sync_push' ? 'select public.sync_push($1,$2,$3::jsonb) as value' : 'select public.sync_pull($1,$2,$3) as value';
    const params = name === 'sync_push' ? [args.p_expected_user_id, args.p_operation_id, JSON.stringify(args.p_changes)] : [args.p_expected_user_id, args.p_since, args.p_limit];
    return { data: (await userQuery(db, userId, sql, params)).rows[0].value, error: null };
  } catch (error) { return { data: null, error: { message: error.message } }; }
} });
const aparelhoDe = (userId, { f, s }) => {
  const sync = lib.createRecordSync({ transport: lib.createSyncTransport(clienteDe(userId), userId), base: lib.memoryBase(), readSaved: () => salvo(f),
    writeSaved: next => { f.core.setState(lib.decodeCore(plain(next.core))); f.fitness.setState(next.fitness); } });
  return { s, sync: () => sync.sync() };
};

test('dois aparelhos: os cinco tipos novos chegam ao outro', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const casa = novo(), s = casa.s;
  s().porIntencao('encargo:e1', 'Ligar', 'Com calma');
  s().guardarSigilo({ nome: 'S', tracos: [[1, 1, 50, 50]] });
  s().addServidor({ nome: 'G', funcao: 'f', ate: mais(3) });
  s().guardarPresenca({ nome: 'Avó', tipo: 'antepassado', semana: 1 });
  s().guardarPreparo({ nome: 'Óleo', tipo: 'oleo' });
  const celular = aparelhoDe(userId, casa), note = aparelhoDe(userId, novo());
  await celular.sync(); await note.sync();
  const porId = lista => plain(lista).sort((a, b) => a.id.localeCompare(b.id));
  assert.deepEqual(porId(note.s().altarItens), porId(s().altarItens));
  assert.equal(note.s().altarItens.length, 5);
  assert.deepEqual(plain(s().apagarTudoDoAltar()), []);
  await celular.sync(); await note.sync();
  assert.equal(note.s().altarItens.length, 0);
});
