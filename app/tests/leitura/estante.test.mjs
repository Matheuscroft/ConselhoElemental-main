import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';

// Leitura (ADR-006), fase 1: a estante na loja, na cópia de segurança e na sincronização.
const out = await build({ stdin: { contents: `export * from './src/lib/sync/record-sync'; export * from './src/lib/sync/sync-transport'; export { toRecords } from './src/lib/sync/records'; export { canonicalJson } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { createRecordSync, createSyncTransport, memoryBase, toRecords, canonicalJson } = mod.exports;

const puro = await build({ stdin: { contents: `export * from './src/lib/leitura/meta'; export * from './src/lib/leitura/livros'; export * from './src/lib/leitura/capa-foto'; export * from './src/lib/leitura/extras';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const doPuro = { exports: {} };
new Function('module', 'exports', 'require', puro.outputFiles[0].text)(doPuro, doPuro.exports, () => ({}));
const leitura = doPuro.exports;

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });

const livro = (extra = {}) => ({ titulo: '1984', paginas: 416, genero: 'ficcao', ...extra });

test('a loja confere o livro: lido começa no fim, ISBN não repete, corrigir o total puxa a página', () => {
  const { core } = fixture();
  const s = () => core.getState();
  const lido = s().addBook(livro({ estado: 'lido', isbn: '9788535914849' }));
  assert.deepEqual([lido.paginaInicial, lido.paginaAtual], [416, 416]);
  assert.throws(() => s().addBook(livro({ isbn: '978-85-359-1484-9' })), /já está na estante/);
  assert.throws(() => s().addBook(livro({ titulo: ' ' })), /título/);
  const outro = s().addBook(livro({ titulo: 'Duna', paginaInicial: 300 }));
  assert.equal(s().updateBook(outro.id, { paginas: 200 }).paginaAtual, 200);
  assert.equal(s().updateBook(outro.id, { estado: 'lido' }).paginaAtual, 200, 'marcar como lido não mexe na página');
  s().removeBook(outro.id);
  assert.deepEqual(s().books.map(item => item.id), [lido.id]);
});

test('o livro da vez vira um ciclo só: base 5, 70/30 pelo gênero, uma sessão por dia, e parar guarda o feito', () => {
  const { core } = fixture();
  const s = () => core.getState();
  const plano = (extra = {}) => ({ meta: { porDia: 20 }, recurrenceType: 'DAILY', recurrenceConfig: {}, minutos: 30, ...extra });
  const magia = s().addBook(livro({ titulo: 'Magia', genero: 'espiritualidade' }));
  const duna = s().addBook(livro({ titulo: 'Duna' }));
  assert.throws(() => s().startReading(magia.id, plano({ minutos: 0 })), /minutos/);
  assert.throws(() => s().startReading(magia.id, plano({ meta: { ate: '2000-01-01' } })), /dia de leitura/);
  s().startReading(magia.id, plano());
  const ciclos = () => s().habits.filter(habit => habit.sourceModule === 'modulo_leitura');
  const [ciclo] = ciclos();
  assert.deepEqual([ciclo.title, ciclo.areaId, ciclo.elementId, ciclo.areaSecondaryId1, ciclo.baseValue, ciclo.plannedTimeMinutes],
    ['Ler: Magia', 'area-leitura', 'ar', 'area-espiritualidade', 5, 30]);
  assert.equal(s().books.find(item => item.id === magia.id).estado, 'lendo');
  s().completeHabit(ciclo.id, 30);
  const [feita] = ciclos()[0].completions;
  assert.deepEqual(feita.xpShares.map(share => share.elementId), ['ar', 'agua']);

  s().startReading(duna.id, plano({ minutos: 20 }));
  assert.equal(ciclos().length, 1, 'trocar de livro não cria outro ciclo');
  assert.deepEqual([ciclos()[0].title, ciclos()[0].sourceRefId, ciclos()[0].areaSecondaryId1], ['Ler: Duna', duna.id, null]);
  assert.deepEqual(ciclos()[0].completions[0].xpShares, feita.xpShares, 'a sessão feita não muda');

  s().updateBook(duna.id, { estado: 'abandonado' });
  assert.ok(ciclos()[0].recurrenceConfig.until, 'largar o livro tira o ciclo da rotina');
  assert.equal(ciclos()[0].completions.length, 1);
  s().startReading(magia.id, plano());
  assert.equal(ciclos()[0].recurrenceConfig.until, undefined);
  s().removeBook(magia.id);
  assert.ok(ciclos()[0].recurrenceConfig.until);
});

test('trocar o livro no ciclo e registrar página e foco não mexem nos pontos', () => {
  const { core } = fixture();
  const s = () => core.getState();
  const a = s().addBook(livro({ titulo: 'A', paginaInicial: 10 }));
  const b = s().addBook(livro({ titulo: 'B' }));
  s().startReading(a.id, { meta: { porDia: 20 }, recurrenceType: 'DAILY', recurrenceConfig: {}, minutos: 30 });
  const ciclo = () => s().habits.find(habit => habit.sourceModule === 'modulo_leitura');
  const pagina = id => s().books.find(item => item.id === id).paginaAtual;
  const hoje = new Date();
  assert.throws(() => s().registrarLeitura(hoje, { pagina: 30 }), /Marque a leitura/);
  s().trocarLivroDaVez(b.id);
  assert.deepEqual([ciclo().title, ciclo().sourceRefId, ciclo().plannedTimeMinutes], ['Ler: B', b.id, 30]);
  s().completeHabit(ciclo().id, 30, hoje);
  const [feita] = ciclo().completions;
  assert.equal(feita.leitura.bookId, b.id);
  s().trocarLivroDaVez(a.id);
  assert.equal(ciclo().completions[0].leitura.bookId, b.id, 'o dia continua com o livro lido');
  const xp = s().user.xp_air;
  assert.throws(() => s().registrarLeitura(hoje, { pagina: 999 }), /vai de 0 a 416/);
  s().registrarLeitura(hoje, { pagina: 42, foco: 'imerso' });
  assert.deepEqual(ciclo().completions[0].leitura, { bookId: b.id, pagina: 42, foco: 'imerso' });
  assert.deepEqual([pagina(b.id), pagina(a.id)], [42, 10]);
  assert.deepEqual([ciclo().completions[0].scoreEarned, s().user.xp_air], [feita.scoreEarned, xp]);
  s().uncompleteHabit(ciclo().id, hoje);
  assert.equal(pagina(b.id), 0, 'desmarcar devolve a página');
});

test('bônus do livro: 1 ponto a cada 3 páginas, nos quatro marcos, 70/30, sem Faísca; voltar a página desfaz; reler paga de novo', () => {
  const { core } = fixture();
  const s = () => core.getState();
  const magia = s().addBook(livro({ titulo: 'Magia', paginas: 300, genero: 'espiritualidade' }));
  s().startReading(magia.id, { meta: { porDia: 20 }, recurrenceType: 'DAILY', recurrenceConfig: {}, minutos: 30 });
  const ciclo = () => s().habits.find(habit => habit.sourceModule === 'modulo_leitura');
  const atual = () => s().books.find(item => item.id === magia.id);
  const marcos = () => (atual().marcos ?? []).map(marco => [marco.percentual, marco.pontos]);
  const dia = n => { const d = new Date(); d.setDate(d.getDate() - n); return d; };
  const ler = (n, pagina) => { s().completeHabit(ciclo().id, 30, dia(n)); s().registrarLeitura(dia(n), { pagina }); };
  s().completeHabit(ciclo().id, 30, dia(5));
  const xp = () => [s().user.xp_air, s().user.xp_water, s().user.xp_fire];
  const semBonus = xp();
  s().registrarLeitura(dia(5), { pagina: 74 });
  assert.deepEqual([marcos(), xp()], [[], semBonus]);
  s().registrarLeitura(dia(5), { pagina: 75 });
  assert.deepEqual(marcos(), [[25, 25]]);
  const depois = xp();
  assert.deepEqual([depois[0] - semBonus[0], depois[1] - semBonus[1], depois[2]].map(v => Math.round(v * 1000) / 1000), [17.5, 7.5, semBonus[2]], '70/30 e sem Faísca');
  s().registrarLeitura(dia(5), { pagina: 70 });
  assert.deepEqual([marcos(), xp()], [[], semBonus], 'corrigir para trás desfaz');
  s().registrarLeitura(dia(5), { pagina: 160 });
  assert.deepEqual(marcos(), [[25, 25], [50, 25]]);
  ler(4, 300);
  assert.deepEqual(marcos(), [[25, 25], [50, 25], [75, 25], [100, 25]]);
  s().updateBook(magia.id, { estado: 'abandonado' });
  assert.equal(marcos().length, 4, 'largar mantém');

  s().relerLivro(magia.id);
  assert.deepEqual([atual().paginaAtual, atual().volta, marcos().length], [0, 1, 4]);
  s().startReading(magia.id, { meta: { porDia: 20 }, recurrenceType: 'DAILY', recurrenceConfig: {}, minutos: 30 });
  ler(3, 90);
  assert.deepEqual(marcos().slice(4), [[25, 25]], 'releitura paga de novo');
  s().uncompleteHabit(ciclo().id, dia(3));
  assert.deepEqual([atual().paginaAtual, marcos().length], [0, 4], 'desmarcar tira o marco daquela leitura');
});

test('marcos ultrapassados no cadastro não pagam; audiolivro paga igual', () => {
  const { core } = fixture();
  const s = () => core.getState();
  const plano = { meta: { porDia: 20 }, recurrenceType: 'DAILY', recurrenceConfig: {}, minutos: 30 };
  const meio = s().addBook(livro({ titulo: 'Meio', paginas: 100, paginaInicial: 60 }));
  s().startReading(meio.id, plano);
  const ciclo = () => s().habits.find(habit => habit.sourceModule === 'modulo_leitura');
  s().completeHabit(ciclo().id, 30);
  s().registrarLeitura(new Date(), { pagina: 100 });
  assert.deepEqual(s().books[0].marcos.map(marco => [marco.percentual, marco.pontos]), [[75, 5], [100, 8]], 'fecha em 40 páginas / 3 = 13');
  s().uncompleteHabit(ciclo().id, new Date());
  const audio = s().addBook(livro({ titulo: 'Áudio', paginas: 100, formato: 'audiolivro' }));
  s().startReading(audio.id, plano);
  s().completeHabit(ciclo().id, 30);
  s().registrarLeitura(new Date(), { pagina: 100 });
  assert.deepEqual(s().books.find(item => item.id === audio.id).marcos.map(marco => marco.pontos), [8, 9, 8, 8], '100 páginas ouvidas = 33');
});

async function savedCopy(prepare) {
  const f = fixture(); prepare(f.core.getState);
  const text = await f.createProgressBackup(f.captureProgress('http://fixture.test'));
  const archive = JSON.parse(text);
  return { f, text, states: { core: archive.stores.core.state, fitness: archive.stores.fitness.state } };
}

test('a cópia de segurança leva os livros; sem livro, fica como antes', async () => {
  const sem = await savedCopy(() => {});
  assert.equal('books' in sem.states.core, false);
  assert.equal(toRecords(sem.states).some(row => row.table === 'books'), false);
  const com = await savedCopy(s => { s().addBook(livro()); });
  assert.equal(com.states.core.books.length, 1);
  assert.deepEqual(toRecords(com.states).filter(row => row.table === 'books').map(row => row.data.titulo), ['1984']);
});

const clientFor = userId => ({
  auth: { getUser: async () => ({ data: { user: { id: userId } }, error: null }) },
  rpc: async (name, args) => {
    const sql = name === 'sync_push' ? 'select public.sync_push($1,$2,$3::jsonb) as value' : 'select public.sync_pull($1,$2,$3) as value';
    const params = name === 'sync_push' ? [args.p_expected_user_id, args.p_operation_id, JSON.stringify(args.p_changes)] : [args.p_expected_user_id, args.p_since, args.p_limit];
    try { return { data: (await userQuery(db, userId, sql, params)).rows[0].value, error: null }; }
    catch (error) { return { data: null, error: { message: error.message } }; }
  },
});
function device(userId, start) {
  let state = structuredClone(start);
  const sync = createRecordSync({ transport: createSyncTransport(clientFor(userId), userId), base: memoryBase(), readSaved: () => structuredClone(state), writeSaved: next => { state = structuredClone(next); } });
  return { sync: () => sync.sync(), edit: fn => fn(state.core), get state() { return state; } };
}

test('dois aparelhos: o livro vai, a edição de cada lado fica e a remoção chega', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const { states } = await savedCopy(() => {});
  const phone = device(userId, states), notebook = device(userId, states);
  await phone.sync(); await notebook.sync();
  phone.edit(core => { core.books = [{ id: 'l1', titulo: 'Duna', paginas: 600, estado: 'quero-ler' }]; });
  await phone.sync(); await notebook.sync();
  assert.deepEqual(notebook.state.core.books.map(item => item.titulo), ['Duna']);
  phone.edit(core => { core.books[0].estado = 'lendo'; });
  notebook.edit(core => { core.books[0].paginas = 612; });
  await phone.sync(); await notebook.sync(); await phone.sync();
  assert.equal(canonicalJson(phone.state), canonicalJson(notebook.state));
  assert.deepEqual([phone.state.core.books[0].estado, phone.state.core.books[0].paginas], ['lendo', 612]);
  phone.edit(core => { core.books[0].aprendizados = [{ id: 'a1', texto: 'No celular', dia: '2026-12-23' }]; });
  notebook.edit(core => { core.books[0].aprendizados = [{ id: 'a2', texto: 'No notebook', pagina: 12, dia: '2026-12-23' }]; });
  await phone.sync(); await notebook.sync(); await phone.sync();
  assert.equal(canonicalJson(phone.state), canonicalJson(notebook.state));
  assert.deepEqual(phone.state.core.books[0].aprendizados.map(item => item.texto).sort(), ['No celular', 'No notebook'], 'o que se escreveu em cada aparelho fica');
  phone.edit(core => { delete core.books; });
  await phone.sync(); await notebook.sync();
  assert.equal(notebook.state.core.books?.length ?? 0, 0);
  assert.deepEqual(await notebook.sync(), { rounds: 1, pulled: 0, pushed: 0, merged: 0, dropped: 0 });
});

test('o ritmo sai só das sessões cronometradas com página; e-book em % cai na página do marco', () => {
  const { ritmoDoLivro, minutosNoRitmo, paginaDoPercentual, percentualDaPagina } = leitura;
  const sessao = (dia, pagina, timedSeconds) => ({ dateKey: `2026-12-0${dia}`, completionDate: new Date(2026, 11, dia), timedSeconds, leitura: { bookId: 'x', pagina } });
  const doLivro = { id: 'x', paginaInicial: 10 };
  assert.equal(ritmoDoLivro([sessao(1, 30, undefined)], doLivro), null, 'tempo previsto não é medida');
  // 20 páginas em 40 min; a sem página quebra a conta; a seguinte volta a valer.
  const ritmo = ritmoDoLivro([sessao(4, 90, 1200), sessao(1, 30, 2400), sessao(2, undefined, 600), sessao(3, 80, 600)], doLivro);
  assert.equal(ritmo, 30 / 60);
  assert.equal(minutosNoRitmo(20, ritmo), 40);
  assert.equal(paginaDoPercentual(25, 301), 76);
  assert.equal(percentualDaPagina(76, 301), 25);
  assert.equal(paginaDoPercentual(100, 301), 301);
});

test('a previsão de término anda pelos dias da agenda no mesmo tanto por sessão', () => {
  const { previsaoDeTermino, sessoesDoRitmo } = leitura;
  const sessao = (dia, pagina, foco) => ({ dateKey: `2026-12-0${dia}`, completionDate: new Date(2026, 11, dia), leitura: { bookId: 'x', pagina, foco } });
  const doLivro = { id: 'x', paginas: 100, paginaInicial: 0, paginaAtual: 40 };
  const diaria = { recurrenceType: 'DAILY', recurrenceConfig: {}, createdAt: new Date(2026, 11, 1) };
  const feitas = [sessao(1, 20, 'ok'), sessao(2, 40, 'imerso')];
  // 20 por sessão, faltam 60: três dias, contando hoje (dia 3).
  assert.equal(previsaoDeTermino(feitas, doLivro, diaria, new Date(2026, 11, 3)).getDate(), 5);
  // Com a de hoje feita, começa amanhã.
  assert.equal(previsaoDeTermino(feitas, doLivro, diaria, new Date(2026, 11, 2)).getDate(), 5);
  assert.equal(previsaoDeTermino(feitas.slice(0, 1), doLivro, diaria, new Date(2026, 11, 3)), null, 'uma sessão só não prevê');
  assert.deepEqual(sessoesDoRitmo(feitas, doLivro).map(s => [s.paginas, s.segundos, s.foco]), [[20, null, 'ok'], [20, null, 'imerso']]);
});

test('a foto da capa vive na pasta da conta; excluir a conta apaga todas antes, ou nada', async () => {
  const { enviarCapa, urlDaCapa, apagarCapa, apagarCapasDaConta, validarLivro } = leitura;
  const guardados = new Set();
  let falhar = false;
  const cliente = { storage: { from: balde => {
    assert.equal(balde, 'capas');
    return {
      upload: async caminho => { guardados.add(caminho); return { error: null }; },
      createSignedUrl: async caminho => ({ data: { signedUrl: `https://servidor/${caminho}?t=1` } }),
      list: async pasta => ({ data: [...guardados].filter(c => c.startsWith(`${pasta}/`)).slice(0, 2).map(c => ({ name: c.split('/')[1] })), error: null }),
      remove: async caminhos => { if (falhar) return { data: null, error: { message: 'x' } }; caminhos.forEach(c => guardados.delete(c)); return { data: caminhos, error: null }; },
    };
  } } };
  const capa = await enviarCapa(cliente, 'u1', new Blob(['x']));
  assert.match(capa, /^foto:u1\/[0-9a-f-]+\.jpg$/);
  const livroComFoto = validarLivro({ titulo: 'A', paginas: 10, genero: 'ficcao', capa }, 'id', 'agora');
  assert.equal(livroComFoto.capa, capa, 'o livro aceita a foto');
  assert.equal(validarLivro({ titulo: 'A', paginas: 10, genero: 'ficcao', capa: 'foto:../x.jpg' }, 'id', 'agora').capa, null);
  assert.match(await urlDaCapa(cliente, capa), /^https:\/\/servidor\/u1\//);
  await apagarCapa(cliente, capa);
  assert.equal(guardados.size, 0);
  for (let i = 0; i < 5; i++) await enviarCapa(cliente, 'u1', new Blob(['x']));
  await enviarCapa(cliente, 'u2', new Blob(['x']));
  falhar = true;
  await assert.rejects(apagarCapasDaConta(cliente, 'u1'), /conta não foi excluída/);
  falhar = false;
  await apagarCapasDaConta(cliente, 'u1');
  assert.deepEqual([...guardados].map(c => c.split('/')[0]), ['u2'], 'só a pasta da própria conta');
});

test('o que aprendi fica no livro, com página opcional, corrige e apaga sem dar pontos', () => {
  const { core } = fixture();
  const s = () => core.getState();
  const b = s().addBook(livro({ paginas: 100 }));
  const guardado = () => s().books.find(item => item.id === b.id);
  const xp = JSON.stringify(Object.entries(s().user).filter(([campo]) => campo.startsWith('xp')));
  const um = { id: 'a1', texto: '  Quem controla o passado controla o futuro.\nVale para mim.  ', pagina: 40, dia: '2026-12-23' };
  s().updateBook(b.id, { aprendizados: [um, { id: 'a2', texto: 'Fora do livro', pagina: 999, dia: '2026-12-23' }, { id: 'a3', texto: '   ', dia: '2026-12-23' }] });
  assert.deepEqual(guardado().aprendizados, [
    { id: 'a1', dia: '2026-12-23', texto: 'Quem controla o passado controla o futuro.\nVale para mim.', pagina: 40 },
    { id: 'a2', dia: '2026-12-23', texto: 'Fora do livro' },
  ], 'página fora do livro sai; vazio não entra');
  s().updateBook(b.id, { titulo: 'Outro nome', estado: 'lido' });
  s().relerLivro(b.id);
  assert.equal(guardado().aprendizados.length, 2, 'editar, terminar e reler mantêm');
  const cheio = Array.from({ length: leitura.APRENDIZADOS_POR_LIVRO + 1 }, (_, i) => ({ id: `n${i}`, texto: 'x', dia: '2026-12-23' }));
  assert.throws(() => s().updateBook(b.id, { aprendizados: cheio }), /até 200/);
  assert.equal(guardado().aprendizados.length, 2, 'passar do limite não apaga nada');
  s().updateBook(b.id, { aprendizados: [] });
  assert.equal(guardado().aprendizados, undefined);
  assert.equal(JSON.stringify(Object.entries(s().user).filter(([campo]) => campo.startsWith('xp'))), xp, 'nada disso paga');
});

test('a meta do ano conta leituras terminadas no app; citação, empréstimo e duração ficam no livro sem dar pontos', () => {
  const { leiturasNoAno, tempoDeAudio } = leitura;
  const { core } = fixture();
  const s = () => core.getState();
  const ano = new Date().getFullYear();
  s().addBook(livro({ titulo: 'Antigo', estado: 'lido' }));
  const b = s().addBook(livro({ titulo: 'Novo', paginas: 100, formato: 'audiolivro', duracaoMin: 600 }));
  assert.equal(leiturasNoAno(s().books, ano), 0, 'cadastrado já lido não conta');
  s().updateBook(b.id, { estado: 'lido' });
  assert.equal(leiturasNoAno(s().books, ano), 1);
  s().updateBook(b.id, { estado: 'lendo' });
  assert.equal(leiturasNoAno(s().books, ano), 0, 'desfeito');
  s().updateBook(b.id, { estado: 'lido' });
  s().relerLivro(b.id);
  assert.equal(leiturasNoAno(s().books, ano), 1, 'reler mantém a anterior');
  s().updateBook(b.id, { citacoes: [{ id: 'c1', texto: '  Um trecho  ', pagina: 5, dia: '2026-12-08' }], emprestimo: { quem: 'Ana', desde: '2026-12-08' }, paginaAtual: 25 });
  const guardado = () => s().books.find(item => item.id === b.id);
  assert.deepEqual([guardado().citacoes[0].texto, guardado().emprestimo.quem], ['Um trecho', 'Ana']);
  assert.equal(tempoDeAudio(guardado()), '2 h 30 min de 10 h ouvidos');
  s().updateBook(b.id, { emprestimo: undefined });
  assert.equal(guardado().emprestimo, undefined);
  assert.equal(guardado().citacoes.length, 1);
  assert.equal(guardado().marcos, undefined, 'nada disso paga');
});
