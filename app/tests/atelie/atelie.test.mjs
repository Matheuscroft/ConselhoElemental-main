import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';

// Ateliê (ADR-022), fase 1: a divisão 70/30 por tipo de sessão, o ciclo por arte, a regra atelie-v1 e dois aparelhos.
const out = await build({ stdin: { contents: `export * from './src/lib/atelie/pontos'; export * from './src/lib/atelie/tipos'; export * from './src/lib/atelie/registros'; export * from './src/lib/atelie/atividades'; export * from './src/lib/atelie/plano';
  export * from './src/lib/sync/record-sync'; export * from './src/lib/sync/sync-transport';
  export { collectLedger, xpByElement } from './src/lib/domain/ledger'; export { recordedShares } from './src/lib/cycles/area-split';
  export { encodeCore, decodeCore } from './src/lib/domain/format2'; export { AREAS_WITH_SUBAREAS } from './src/constants/areas-with-subareas';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const centavos = valor => Math.round(valor * 100);

// Uma quarta-feira no passado: os testes não dependem do dia em que rodam.
const DIA = '2026-03-04', OUTRO = '2026-03-05', INICIO = '2026-01-01';

function ateliê(tipo = 'danca', f = fixture()) {
  const s = () => f.core.getState();
  const arte = s().addArte({ nome: 'Dança contemporânea', tipo, situacao: 'praticando', esforco: 1 });
  f.core.setState(state => ({ atelieItens: state.atelieItens.map(item => item.kind === 'arte' ? { ...item, cadastro: INICIO } : item) }));
  return { f, s, arte };
}
const ciclo = (s, arteId) => s().habits.find(habit => habit.sourceModule === 'modulo_atelie' && habit.sourceRefId === arteId);
const fogo = s => s().user.xp_fire, terra = s => s().user.xp_earth, agua = s => s().user.xp_water, ar = s => s().user.xp_air;
const total = s => fogo(s) + terra(s) + agua(s) + ar(s);

test('catálogo: cada tipo tem subárea que existe em Fogo, musa conhecida e campos', () => {
  const arte = lib.AREAS_WITH_SUBAREAS.find(area => area.id === 'area-arte');
  assert.equal(arte.elementId, 'fogo');
  const subareas = new Set(arte.subareas.map(sub => sub.id));
  for (const tipo of lib.TIPOS) {
    assert.ok(subareas.has(tipo.subarea), `${tipo.id}: subárea ${tipo.subarea}`);
    assert.ok(!tipo.musa || lib.musaDe(tipo.musa), `${tipo.id}: musa`);
    assert.ok(tipo.campos.length > 0);
  }
  assert.equal(arte.subareas.find(sub => sub.id === 'sub-arte-pintura').name, 'Desenho e pintura');
  assert.equal(lib.tipoDe('violao').id, 'instrumento', 'tipo desconhecido volta ao primeiro');
});

test('a prática de dança: 70% Fogo na subárea Dança e 30% Técnica (Terra); a régua vale uma vez', () => {
  const { s, arte } = ateliê('danca');
  const antes = { fogo: fogo(s), terra: terra(s) };
  s().registrarSessao(arte.id, { dia: DIA, tipo: 'pratica', minutos: 60 });
  const habit = ciclo(s, arte.id);
  assert.equal(habit.id, `atelie-${arte.id}`);
  assert.equal(habit.completions.length, 1);
  const [feita] = habit.completions;
  assert.equal(feita.xpRuleset, 'atelie-v1');
  assert.ok(feita.xpAwarded > 0);
  const [primeira, segunda] = feita.xpShares;
  assert.deepEqual(plain([primeira.areaId, primeira.subareaId, primeira.elementId]), ['area-arte', 'sub-arte-danca', 'fogo']);
  assert.deepEqual(plain([segunda.areaId, segunda.subareaId, segunda.elementId]), ['area-tecnica', null, 'terra']);
  assert.equal(centavos(primeira.xp), centavos(feita.xpAwarded * 0.7));
  assert.equal(centavos(primeira.xp + segunda.xp), centavos(feita.xpAwarded));
  assert.ok(feita.fireSpark > 0, 'a Faísca do motor entra na sessão, como em Idiomas');
  assert.equal(centavos(fogo(s) - antes.fogo), centavos(primeira.xp + feita.fireSpark), 'Fogo recebe a sua parte mais a Faísca');
  assert.equal(centavos(terra(s) - antes.terra), centavos(segunda.xp));
});

test('criação vai a Emoções, estudo a Estudos, ensaio fica todo em Fogo; toda prática vai a Técnica', () => {
  const dado = (tipo, sessao) => {
    const { s, arte } = ateliê(tipo);
    s().registrarSessao(arte.id, { dia: DIA, ...sessao });
    return ciclo(s, arte.id).completions[0].xpShares.map(parcela => parcela.areaId);
  };
  assert.deepEqual(dado('instrumento', { tipo: 'criacao', minutos: 45 }), ['area-arte', 'area-emocoes']);
  assert.deepEqual(dado('instrumento', { tipo: 'estudo', minutos: 45 }), ['area-arte', 'area-estudos']);
  assert.deepEqual(dado('instrumento', { tipo: 'ensaio', minutos: 45 }), ['area-arte']);
  assert.deepEqual(dado('ceramica', { tipo: 'pratica', minutos: 45 }), ['area-arte', 'area-tecnica']);
  assert.deepEqual(dado('instrumento', { tipo: 'pratica', minutos: 45 }), ['area-arte', 'area-tecnica']);
  assert.deepEqual(dado('instrumento', { tipo: 'pratica', minutos: 45, secundaria: 'area-casa' }), ['area-arte', 'area-tecnica'], 'não há mais escolha: a entrada antiga é ignorada');
});

test('um dia com várias sessões: uma conclusão, a régua uma vez sobre a soma, a soma das parcelas fecha', () => {
  const junto = ateliê('instrumento'), separado = ateliê('instrumento');
  for (const [tipo, minutos] of [['pratica', 20], ['estudo', 20], ['criacao', 10], ['ensaio', 10]]) junto.s().registrarSessao(junto.arte.id, { dia: DIA, tipo, minutos });
  separado.s().registrarSessao(separado.arte.id, { dia: DIA, tipo: 'ensaio', minutos: 60 });
  const [feita] = ciclo(junto.s, junto.arte.id).completions;
  assert.equal(ciclo(junto.s, junto.arte.id).completions.length, 1);
  assert.equal(feita.timeSpentMinutes, 60);
  assert.equal(feita.xpAwarded, ciclo(separado.s, separado.arte.id).completions[0].xpAwarded, 'mesma régua para os mesmos 60 minutos');
  assert.equal(feita.xpShares.length, 4);
  assert.equal(centavos(feita.xpShares.reduce((soma, parcela) => soma + parcela.xp, 0)), centavos(feita.xpAwarded));
  assert.equal(feita.atelie.partes.length, 4);
  assert.equal(centavos(feita.atelie.partes.reduce((soma, parte) => soma + parte.pontos, 0)), centavos(feita.xpAwarded));
  assert.ok(lib.recordedShares(feita), 'a conclusão passa na regra atelie-v1');
});

test('atelie-v1: de 1 a 5 parcelas; as outras regras continuam de 2 a 3', () => {
  const partes = quantas => Array.from({ length: quantas }, (_, i) => ({ areaId: `a${i}`, subareaId: null, elementId: 'fogo', xp: 2 }));
  for (const quantas of [1, 2, 3, 4, 5]) assert.equal(lib.recordedShares({ xpAwarded: quantas * 2, xpShares: partes(quantas), xpRuleset: 'atelie-v1' })?.length, quantas);
  assert.equal(lib.recordedShares({ xpAwarded: 12, xpShares: partes(6), xpRuleset: 'atelie-v1' }), null);
  assert.equal(lib.recordedShares({ xpAwarded: 8, xpShares: partes(4) }), null, 'sem a regra, quatro parcelas continuam incompatíveis');
  assert.equal(lib.recordedShares({ xpAwarded: 2, xpShares: partes(1) }), null, 'uma parcela só vale com atelie-v1 ou liceu-v1');
  assert.equal(lib.recordedShares({ xpAwarded: 7, xpShares: partes(4), xpRuleset: 'atelie-v1' }), null, 'a soma tem de dar o total');
  assert.equal(lib.recordedShares({ xpAwarded: 4, xpShares: partes(2) }).length, 2);
});

test('apagar a sessão tira os pontos; o livro-razão confere com o total', () => {
  const { s, arte } = ateliê('instrumento');
  const antes = total(s);
  const sessao = s().registrarSessao(arte.id, { dia: DIA, tipo: 'pratica', minutos: 40 });
  s().registrarSessao(arte.id, { dia: DIA, tipo: 'criacao', minutos: 20 });
  assert.ok(total(s) > antes);
  const livro = lib.xpByElement(lib.collectLedger({ core: s() }));
  assert.equal(centavos(livro.fogo), centavos(fogo(s)));
  assert.equal(centavos(livro.agua), centavos(agua(s)));
  assert.equal(centavos(livro.terra), centavos(terra(s)));
  s().removerSessao(sessao.id);
  assert.equal(ciclo(s, arte.id).completions[0].timeSpentMinutes, 20);
  s().desfazerCicloDoAtelie(ciclo(s, arte.id), new Date(`${DIA}T12:00:00`));
  assert.equal(ciclo(s, arte.id).completions.length, 0);
  assert.equal(centavos(total(s)), centavos(antes));
});

test('o ciclo: id fixo, fora da rotina sem dias, na rotina com dias; pausar encerra; remover guarda o histórico', () => {
  const { s, arte } = ateliê('instrumento');
  assert.ok(ciclo(s, arte.id).recurrenceConfig.until, 'sem dias, nasce encerrado');
  s().updateArte(arte.id, { nome: 'Violão', tipo: 'instrumento', situacao: 'praticando', esforco: 1, dias: [1, 3, 5], minutos: 45 });
  assert.deepEqual([ciclo(s, arte.id).recurrenceConfig.daysOfWeek, ciclo(s, arte.id).plannedTimeMinutes, ciclo(s, arte.id).recurrenceConfig.until, ciclo(s, arte.id).title], [[1, 3, 5], 45, undefined, 'Violão']);
  s().updateArte(arte.id, { nome: 'Violão', tipo: 'instrumento', situacao: 'pausada', esforco: 1, dias: [1, 3, 5], minutos: 45 });
  assert.ok(ciclo(s, arte.id).recurrenceConfig.until, 'pausada sai da rotina');
  s().registrarSessao(arte.id, { dia: DIA, tipo: 'pratica', minutos: 30 });
  assert.equal(s().atelieItens.find(item => item.id === arte.id).situacao, 'praticando', 'registrar volta a praticar');
  const pontos = total(s);
  s().addObra(arte.id, { titulo: 'Asa Branca' });
  s().removerArte(arte.id);
  assert.equal(s().atelieItens.length, 0);
  assert.equal(ciclo(s, arte.id).completions.length, 1, 'o histórico fica');
  assert.equal(centavos(total(s)), centavos(pontos));
});

test('regras de entrada: dia futuro, antes do cadastro, minutos, obra e atividade de outra arte', () => {
  const { s, arte } = ateliê('instrumento');
  const outra = s().addArte({ nome: 'Desenho', tipo: 'desenho', situacao: 'praticando', esforco: 1 });
  const obra = s().addObra(outra.id, { titulo: 'Retrato' });
  assert.throws(() => s().registrarSessao(arte.id, { dia: '2999-01-01', tipo: 'pratica', minutos: 10 }), /até hoje/);
  assert.throws(() => s().registrarSessao(arte.id, { dia: '2025-12-31', tipo: 'pratica', minutos: 10 }), /antes do cadastro/);
  assert.throws(() => s().registrarSessao(arte.id, { dia: DIA, tipo: 'pratica', minutos: 0 }), /minutos/);
  assert.throws(() => s().registrarSessao(arte.id, { dia: DIA, tipo: 'pratica', minutos: 10, obraId: obra.id }), /outra arte/);
  assert.throws(() => s().registrarSessao(arte.id, { dia: DIA, tipo: 'pratica', atividade: 'aquecimento-vocal', minutos: 10 }), /não é desta arte/);
  assert.throws(() => s().addArte({ nome: 'X', tipo: 'instrumento', situacao: 'praticando', esforco: 1, minutos: 9999 }), /minutos/);
});

test('obras e ideias não pagam; tirar a obra devolve as ideias à arte e deixa o pagamento como estava', () => {
  const { s, arte } = ateliê('instrumento');
  const antes = total(s);
  const obra = s().addObra(arte.id, { titulo: 'Asa Branca', situacao: 'aprendendo' });
  s().updateObra(obra.id, { titulo: 'Asa Branca', situacao: 'pronto' });
  const ideia = s().addIdeia(obra.id, 'Trocar a intro');
  s().registrarSessao(arte.id, { dia: DIA, tipo: 'pratica', minutos: 30, obraId: obra.id });
  const pago = total(s);
  assert.ok(pago > antes);
  s().removerObra(obra.id);
  assert.equal(s().atelieItens.find(item => item.id === ideia.id).paiId, arte.id);
  assert.equal(s().atelieRegistros[0].obraId, undefined);
  assert.equal(centavos(total(s)), centavos(pago));
  assert.throws(() => s().addIdeia('nao-existe', 'x'), /não encontrada/);
});

test('marcar o ciclo em Ciclos vira uma sessão de prática com o tempo previsto, e o cronômetro soma', () => {
  const { s, arte } = ateliê('instrumento');
  s().updateArte(arte.id, { nome: 'Violão', tipo: 'instrumento', situacao: 'praticando', esforco: 1, dias: [3], minutos: 30 });
  const habit = ciclo(s, arte.id);
  const dia = new Date(`${DIA}T12:00:00`);
  s().concluirCicloDoAtelie(habit, dia, 0, false);
  assert.deepEqual(plain(s().atelieRegistros.map(registro => [registro.tipo, registro.minutos])), [['pratica', 30]]);
  s().concluirCicloDoAtelie(ciclo(s, arte.id), dia, 0, false);
  assert.equal(s().atelieRegistros.length, 1, 'marcar de novo não duplica');
  s().concluirCicloDoAtelie(ciclo(s, arte.id), dia, 15, true);
  assert.equal(ciclo(s, arte.id).completions[0].timeSpentMinutes, 45);
});

test('Santuário e backup: as listas do Ateliê entram nas cópias e no sync', () => {
  const { f } = ateliê('instrumento');
  const salvo = plain(f.core.persist.getOptions().partialize(f.core.getState()));
  assert.ok(Array.isArray(salvo.atelieItens) && Array.isArray(salvo.atelieRegistros));
  const volta = lib.decodeCore(plain(lib.encodeCore(salvo)));
  assert.equal(volta.atelieItens.length, 1);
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

test('dois aparelhos: a arte viaja inteira e cada um registra uma sessão do mesmo dia', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const aparelho = () => {
    const f = fixture(), base = lib.memoryBase(), transport = lib.createSyncTransport(clientFor(userId), userId);
    const sync = lib.createRecordSync({ transport, base,
      readSaved: () => ({ core: lib.encodeCore(plain(f.core.persist.getOptions().partialize(f.core.getState()))), fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) }),
      writeSaved: next => { f.core.setState(lib.decodeCore(plain(next.core))); f.fitness.setState(next.fitness); f.core.getState().acertarAtelie(); } });
    return { f, s: () => f.core.getState(), sync: () => sync.sync() };
  };
  const celular = aparelho(), note = aparelho();
  const { arte } = ateliê('instrumento', celular.f);
  celular.s().addObra(arte.id, { titulo: 'Asa Branca' });
  await celular.sync(); await note.sync();
  assert.equal(note.s().atelieItens.length, celular.s().atelieItens.length);
  celular.s().registrarSessao(arte.id, { dia: DIA, tipo: 'pratica', minutos: 30 });
  note.s().registrarSessao(arte.id, { dia: DIA, tipo: 'criacao', minutos: 30 });
  await celular.sync(); await note.sync(); await celular.sync(); await note.sync(); await celular.sync();
  for (const lado of [celular, note]) {
    assert.equal(lado.s().atelieRegistros.length, 2);
    const feitas = ciclo(lado.s, arte.id).completions;
    assert.equal(feitas.length, 1);
    assert.equal(feitas[0].timeSpentMinutes, 60);
    assert.equal(feitas[0].atelie.partes.length, 2);
  }
  assert.equal(centavos(total(celular.s)), centavos(total(note.s)));
  assert.equal(centavos(fogo(celular.s)), centavos(fogo(note.s)));
});

test('o servidor guarda as duas tabelas do Ateliê só para a própria conta', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const tabelas = (await db.query('select progress_sync.tables() as t')).rows[0].t;
  assert.ok(tabelas.includes('art_items') && tabelas.includes('art_records'));
  assert.ok(tabelas.includes('study_items') && tabelas.includes('health_records'), 'as tabelas dos outros módulos continuam na lista');
  const acesso = (await db.query(`select has_table_privilege('authenticated', 'progress_sync.art_items', 'select') as itens, has_table_privilege('anon', 'progress_sync.art_records', 'select') as registros`)).rows[0];
  assert.deepEqual([acesso.itens, acesso.registros], [false, false]);
});

// ---------- Fase 5 (19/12/2026): área Técnica, atividades por arte, metas com data e sessões antigas ----------

test('área Técnica: Terra, no catálogo universal, com as cinco subáreas', () => {
  const tecnica = lib.AREAS_WITH_SUBAREAS.find(area => area.id === 'area-tecnica');
  assert.equal(tecnica.elementId, 'terra');
  assert.deepEqual(plain(tecnica.subareas.map(sub => sub.name)), ['Corpo e voz', 'Instrumento', 'Mãos e materiais', 'Equipamento e edição', 'Escrita']);
  assert.equal(lib.SECUNDARIAS[0].id, 'area-tecnica');
});

test('atividades: cada tipo tem as suas, com ids únicos, e a atividade decide o tipo da sessão', () => {
  for (const tipo of lib.TIPOS) {
    const lista = lib.atividadesDe(tipo.id);
    assert.ok(lista.length >= 3, `${tipo.id}: atividades`);
    assert.equal(new Set(lista.map(item => item.id)).size, lista.length, `${tipo.id}: ids únicos`);
    for (const item of lista) assert.ok(lib.TIPOS_DE_SESSAO.some(sessao => sessao.id === item.tipo), `${tipo.id}/${item.id}: tipo`);
  }
  const { s, arte } = ateliê('canto');
  const tecnica = lib.atividadesDe('canto').find(item => item.tipo === 'pratica'), teoria = lib.atividadesDe('canto').find(item => item.tipo === 'estudo');
  const sessao = s().registrarSessao(arte.id, { dia: DIA, tipo: 'criacao', atividade: teoria.id, minutos: 30 });
  assert.equal(sessao.tipo, 'estudo', 'a atividade manda, não o tipo enviado');
  assert.equal(sessao.atividade, teoria.id);
  s().registrarSessao(arte.id, { dia: DIA, tipo: 'pratica', atividade: tecnica.id, minutos: 30 });
  assert.deepEqual(plain(ciclo(s, arte.id).completions[0].xpShares.map(parcela => parcela.areaId).sort()), ['area-arte', 'area-estudos', 'area-tecnica']);
});

test('sessões de antes da fase 5 guardam o destino ao recalcular: Saúde Física e Casa continuam onde estavam', () => {
  const { f, s, arte } = ateliê('danca');
  s().registrarSessao(arte.id, { dia: DIA, tipo: 'pratica', minutos: 40 });
  assert.deepEqual(plain(ciclo(s, arte.id).completions[0].xpShares.map(parcela => parcela.areaId)), ['area-arte', 'area-tecnica']);
  // Como estava gravado antes de 19/12: prática de dança para Saúde Física.
  f.core.setState(state => ({ atelieRegistros: state.atelieRegistros.map(item => item.kind === 'sessao' ? { ...item, pratica: 'area-saude-fisica' } : item) }));
  s().acertarAtelie();
  assert.deepEqual(plain(ciclo(s, arte.id).completions[0].xpShares.map(parcela => parcela.areaId)), ['area-arte', 'area-saude-fisica']);
  f.core.setState(state => ({ atelieRegistros: state.atelieRegistros.map(item => item.kind === 'sessao' ? { ...item, pratica: 'area-tecnica', secundaria: 'area-casa' } : item) }));
  s().acertarAtelie();
  assert.deepEqual(plain(ciclo(s, arte.id).completions[0].xpShares.map(parcela => parcela.areaId)), ['area-arte', 'area-casa'], 'a troca antiga também fica');
});

test('meta com data: vira um encargo em Fogo › Arte na subárea da arte, ligado a ela; tirar a arte leva as não feitas', () => {
  const { s, arte } = ateliê('instrumento');
  const amanha = new Date(Date.now() + 86_400_000);
  const chave = `${amanha.getFullYear()}-${String(amanha.getMonth() + 1).padStart(2, '0')}-${String(amanha.getDate()).padStart(2, '0')}`;
  assert.throws(() => s().addMetaDaArte(arte.id, { titulo: ' ', dia: chave }), /Escreva/);
  assert.throws(() => s().addMetaDaArte(arte.id, { titulo: 'Asa Branca', dia: '2026-01-01' }), /de hoje em diante/);
  const meta = s().addMetaDaArte(arte.id, { titulo: 'Asa Branca inteira', dia: chave });
  assert.equal(meta.areaId, 'area-arte');
  assert.equal(meta.subareaId, arte.subarea);
  assert.equal(meta.sourceModule, 'modulo_atelie');
  assert.equal(meta.sourceRefId, arte.id);
  assert.equal(String(meta.dueDate).slice(0, 10), chave);
  assert.equal(meta.title, `Asa Branca inteira · ${arte.nome}`);
  s().removerMetaDaArte(meta.id);
  assert.ok(!s().tasks.some(task => task.id === meta.id));
  const outra = s().addMetaDaArte(arte.id, { titulo: 'Escalas em ré', dia: chave });
  s().removerArte(arte.id);
  assert.ok(!s().tasks.some(task => task.id === outra.id));
});

test('plano: o próximo tópico é o em estudo, depois o de revisar, depois o primeiro não visto; o nivelamento pega os não vistos', () => {
  const topico = (id, nivel, ordem, estado) => ({ id, kind: 'topico', paiId: 'a', nivel, ordem, estado, titulo: id });
  const lista = [topico('c', 'intermediario', 1, 'nao-vi'), topico('a', 'base', 2, 'nao-vi'), topico('b', 'base', 1, 'domino')];
  assert.equal(lib.proximoTopico(lista).id, 'a');
  assert.deepEqual(lib.filaDoNivelamento(lista).map(item => item.id), ['a', 'c']);
  assert.equal(lib.proximoTopico([...lista, topico('r', 'avancado', 1, 'revisar')]).id, 'r');
  assert.equal(lib.proximoTopico([...lista, topico('r', 'avancado', 1, 'revisar'), topico('e', 'avancado', 2, 'estudando')]).id, 'e');
  assert.equal(lib.proximoTopico([topico('b', 'base', 1, 'domino')]), null);
  assert.deepEqual(plain(lib.nivelAtual(lista)), { nivel: 'base', domino: 1, total: 2 });
});
