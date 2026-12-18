import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';

// Ateliê (ADR-022), fase 2: o plano de ensino. Mapas, estados, revisão espaçada, nivelamento e plano próprio. Nada paga.
const out = await build({ stdin: { contents: `export * from './src/lib/atelie/mapas'; export * from './src/lib/atelie/plano'; export * from './src/lib/atelie/tipos';
  export * from './src/lib/sync/record-sync'; export * from './src/lib/sync/sync-transport';
  export { somarDias, INTERVALOS_DE_REVISAO } from './src/lib/idiomas/conveniencia'; export { dailyDateKey } from './src/lib/cycles/daily-tracking';
  export { encodeCore, decodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const centavos = valor => Math.round(valor * 100);
const DIA = '2026-03-04', INICIO = '2026-01-01';
const hoje = () => lib.dailyDateKey(new Date());

function arte(tipo = 'instrumento', f = fixture()) {
  const s = () => f.core.getState();
  const a = s().addArte({ nome: 'Violão', tipo, situacao: 'praticando', esforco: 1 });
  f.core.setState(state => ({ atelieItens: state.atelieItens.map(item => item.kind === 'arte' ? { ...item, cadastro: INICIO } : item) }));
  return { f, s, arte: a };
}
const topicos = (s, arteId) => lib.topicosDe(s().atelieItens, arteId);
const total = s => s().user.xp_fire + s().user.xp_earth + s().user.xp_water + s().user.xp_air;

test('os mapas: ids únicos, níveis e trilhas válidos, tipos do catálogo, todos em rascunho', () => {
  const niveis = new Set(lib.NIVEIS.map(n => n.id)), trilhas = new Set(lib.TRILHAS.map(t => t.id)), tipos = new Set(lib.TIPOS.map(t => t.id));
  assert.deepEqual(lib.MAPAS.map(m => m.id), ['violao', 'piano', 'canto', 'desenho', 'danca', 'teatro']);
  for (const mapa of lib.MAPAS) {
    assert.equal(mapa.situacao, 'rascunho', `${mapa.id} pede revisão`);
    assert.equal(new Set(mapa.topicos.map(t => t.id)).size, mapa.topicos.length, `${mapa.id}: ids repetidos`);
    assert.ok(mapa.tipos.every(tipo => tipos.has(tipo)));
    for (const topico of mapa.topicos) {
      assert.ok(niveis.has(topico.nivel) && trilhas.has(topico.trilha), `${mapa.id}/${topico.id}`);
      assert.match(topico.id, /^[a-z0-9-]+$/);
    }
    assert.ok(mapa.topicos.some(t => t.nivel === 'base') && mapa.topicos.some(t => t.nivel === 'avancado'));
  }
  assert.ok(lib.MAPAS.find(m => m.id === 'danca').topicos.filter(t => t.trilha === 'estilo').length >= 5, 'dança tem a base comum e os estilos');
  assert.deepEqual(lib.mapasDoTipo('instrumento').map(m => m.id), ['violao', 'piano']);
  assert.deepEqual(lib.mapasDoTipo('fotografia'), []);
});

test('carregar o mapa: tópicos com id fixo, ordem, estado "não vi"; de novo só traz o que falta; mapa de outro tipo é recusado', () => {
  const { s, arte: a } = arte('instrumento');
  const n = s().carregarMapaDaArte(a.id, 'violao');
  assert.equal(n, lib.mapaDe('violao').topicos.length);
  const lista = topicos(s, a.id);
  assert.equal(lista[0].id, `topico:${a.id}:postura-pegada`);
  assert.ok(lista.every((t, i) => t.estado === 'nao-vi' && t.origem === 'mapa' && t.ordem === i + 1));
  assert.equal(s().atelieItens.find(i => i.id === a.id).mapaId, 'violao');
  assert.equal(s().carregarMapaDaArte(a.id, 'violao'), 0);
  assert.equal(topicos(s, a.id).length, n);
  assert.throws(() => s().carregarMapaDaArte(a.id, 'canto'), /não serve/);
  assert.throws(() => s().carregarMapaDaArte(a.id, 'nao-existe'), /não serve/);
});

test('estados e revisão espaçada: domino volta amanhã, lembrar espaça, esquecer volta amanhã, revisar é hoje', () => {
  const { s, arte: a } = arte();
  s().carregarMapaDaArte(a.id, 'violao');
  const [um, dois] = topicos(s, a.id);
  const dado = id => topicos(s, a.id).find(t => t.id === id);
  s().estadoDoTopicoDaArte(um.id, 'domino');
  assert.deepEqual([dado(um.id).estado, dado(um.id).caixa, dado(um.id).proxima], ['domino', 1, lib.somarDias(hoje(), 1)]);
  s().revisarTopicoDaArte(um.id, true);
  assert.deepEqual([dado(um.id).caixa, dado(um.id).proxima], [2, lib.somarDias(hoje(), 3)]);
  s().revisarTopicoDaArte(um.id, false);
  assert.deepEqual([dado(um.id).estado, dado(um.id).caixa, dado(um.id).proxima], ['revisar', 0, lib.somarDias(hoje(), 1)]);
  s().estadoDoTopicoDaArte(dois.id, 'revisar');
  assert.equal(dado(dois.id).proxima, hoje());
  s().estadoDoTopicoDaArte(dois.id, 'estudando');
  assert.equal(dado(dois.id).proxima, undefined, 'estudando sai da revisão');
  const vencidos = lib.paraRevisar(s().atelieItens, new Set([a.id]), hoje());
  assert.deepEqual(vencidos.map(t => t.id), [], 'só vence o que chegou a data');
  s().estadoDoTopicoDaArte(dois.id, 'revisar');
  assert.deepEqual(lib.paraRevisar(s().atelieItens, new Set([a.id]), hoje()).map(t => t.id), [dois.id]);
});

test('domino todo o nível e nivelamento: só mudam os que faltam; escondido fica de fora', () => {
  const { s, arte: a } = arte();
  s().carregarMapaDaArte(a.id, 'violao');
  const base = topicos(s, a.id).filter(t => t.nivel === 'base');
  s().removerTopicoDaArte(base[0].id);
  assert.equal(s().estadoDoNivelDaArte(a.id, 'base', 'domino'), base.length - 1);
  assert.equal(topicos(s, a.id).find(t => t.id === base[0].id).estado, 'nao-vi', 'o escondido não muda');
  assert.equal(s().estadoDoNivelDaArte(a.id, 'base', 'domino'), 0);
  const inter = topicos(s, a.id).filter(t => t.nivel === 'intermediario');
  assert.equal(s().nivelarArte(a.id, [inter[0].id, inter[1].id, base[1].id]), 2, 'o que já era domino não conta');
  assert.deepEqual(plain(lib.progressoPorNivel(topicos(s, a.id)).map(l => [l.nivel, l.domino, l.total])),
    [['base', base.length - 1, base.length - 1], ['intermediario', 2, inter.length], ['avancado', 0, topicos(s, a.id).filter(t => t.nivel === 'avancado').length]]);
});

test('plano próprio: o da pessoa é apagado, o do mapa é escondido e volta; recarregar não ressuscita', () => {
  const { s, arte: a } = arte();
  s().carregarMapaDaArte(a.id, 'violao');
  const proprio = s().addTopicoDaArte(a.id, { titulo: '  Escala de ré menor ', nivel: 'intermediario', trilha: 'teoria' });
  assert.deepEqual([proprio.titulo, proprio.origem, proprio.estado], ['Escala de ré menor', 'proprio', 'nao-vi']);
  assert.equal(proprio.ordem, lib.mapaDe('violao').topicos.length + 1);
  s().updateTopicoDaArte(proprio.id, { titulo: 'Escala de mi menor', nivel: 'avancado' });
  assert.deepEqual([topicos(s, a.id).at(-1).titulo, topicos(s, a.id).at(-1).nivel, topicos(s, a.id).at(-1).trilha], ['Escala de mi menor', 'avancado', 'teoria']);
  s().removerTopicoDaArte(proprio.id);
  assert.equal(topicos(s, a.id).some(t => t.id === proprio.id), false);
  const doMapa = topicos(s, a.id)[0];
  s().removerTopicoDaArte(doMapa.id);
  assert.equal(topicos(s, a.id)[0].oculto, true);
  assert.equal(s().carregarMapaDaArte(a.id, 'violao'), 0, 'não ressuscita o escondido');
  assert.equal(topicos(s, a.id)[0].oculto, true);
  s().mostrarTopicoDaArte(doMapa.id);
  assert.equal(topicos(s, a.id)[0].oculto, undefined);
  assert.throws(() => s().addTopicoDaArte(a.id, { titulo: ' ', nivel: 'base' }), /título/);
  assert.throws(() => s().addTopicoDaArte(a.id, { titulo: 'x', nivel: 'mestre' }), /nível/);
  assert.throws(() => s().estadoDoTopicoDaArte('nao-existe', 'domino'), /não encontrado/);
});

test('o plano não paga: estados, nível, nivelamento e revisão não mexem em ponto algum', () => {
  const { s, arte: a } = arte();
  const antes = total(s);
  s().carregarMapaDaArte(a.id, 'violao');
  const [um] = topicos(s, a.id);
  s().estadoDoTopicoDaArte(um.id, 'domino');
  s().estadoDoNivelDaArte(a.id, 'base', 'domino');
  s().nivelarArte(a.id, topicos(s, a.id).map(t => t.id));
  s().revisarTopicoDaArte(um.id, true);
  s().revisarTopicoDaArte(um.id, false);
  assert.equal(centavos(total(s)), centavos(antes));
  assert.equal(s().habits.find(h => h.sourceModule === 'modulo_atelie').completions.length, 0);
});

test('a sessão com tópico: paga igual, guarda o tópico na conclusão, recusa tópico de outra arte', () => {
  const comTopico = arte(), semTopico = arte();
  comTopico.s().carregarMapaDaArte(comTopico.arte.id, 'violao');
  const [topico] = topicos(comTopico.s, comTopico.arte.id);
  comTopico.s().registrarSessao(comTopico.arte.id, { dia: DIA, tipo: 'estudo', minutos: 30, topicoId: topico.id });
  semTopico.s().registrarSessao(semTopico.arte.id, { dia: DIA, tipo: 'estudo', minutos: 30 });
  const ciclo = x => x.s().habits.find(h => h.sourceModule === 'modulo_atelie').completions[0];
  assert.equal(ciclo(comTopico).xpAwarded, ciclo(semTopico).xpAwarded);
  assert.equal(ciclo(comTopico).atelie.partes[0].topicoId, topico.id);
  assert.equal(comTopico.s().atelieRegistros[0].topicoId, topico.id);
  const outra = comTopico.s().addArte({ nome: 'Piano', tipo: 'instrumento', situacao: 'praticando', esforco: 1 });
  comTopico.f.core.setState(state => ({ atelieItens: state.atelieItens.map(item => item.id === outra.id ? { ...item, cadastro: INICIO } : item) }));
  assert.throws(() => comTopico.s().registrarSessao(outra.id, { dia: DIA, tipo: 'pratica', minutos: 10, topicoId: topico.id }), /outra arte/);
  assert.throws(() => comTopico.s().registrarSessao(comTopico.arte.id, { dia: DIA, tipo: 'pratica', minutos: 10, topicoId: 'nao-existe' }), /não encontrado/);
});

test('tirar a arte leva os tópicos; as cópias de segurança guardam o plano', () => {
  const { f, s, arte: a } = arte();
  s().carregarMapaDaArte(a.id, 'violao');
  s().estadoDoTopicoDaArte(topicos(s, a.id)[0].id, 'domino');
  const salvo = plain(f.core.persist.getOptions().partialize(s()));
  const volta = lib.decodeCore(plain(lib.encodeCore(salvo)));
  assert.equal(volta.atelieItens.filter(i => i.kind === 'topico').length, lib.mapaDe('violao').topicos.length);
  s().removerArte(a.id);
  assert.equal(s().atelieItens.length, 0);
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

test('dois aparelhos: os dois carregam o mapa sem rede e a junção não duplica; cada um marca um tópico', async () => {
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
  const { arte: a } = arte('instrumento', celular.f);
  await celular.sync(); await note.sync();
  celular.s().carregarMapaDaArte(a.id, 'violao');
  note.s().carregarMapaDaArte(a.id, 'violao');
  const n = lib.mapaDe('violao').topicos.length;
  await celular.sync(); await note.sync(); await celular.sync(); await note.sync();
  assert.equal(topicos(celular.s, a.id).length, n);
  assert.equal(topicos(note.s, a.id).length, n);
  const [um, dois] = topicos(celular.s, a.id);
  celular.s().estadoDoTopicoDaArte(um.id, 'domino');
  note.s().estadoDoTopicoDaArte(dois.id, 'estudando');
  await celular.sync(); await note.sync(); await celular.sync(); await note.sync();
  for (const lado of [celular, note]) {
    const lista = topicos(lado.s, a.id);
    assert.deepEqual([lista.find(t => t.id === um.id).estado, lista.find(t => t.id === dois.id).estado], ['domino', 'estudando']);
    assert.equal(lista.length, n);
  }
});
