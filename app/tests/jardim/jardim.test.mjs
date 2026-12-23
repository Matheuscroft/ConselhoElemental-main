import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';

// Jardim (ADR-029), a base: quem precisa de água hoje, "ainda úmida", os três níveis de pontos e as tabelas do servidor.
const out = await build({ stdin: { contents: `export * from './src/lib/jardim/tipos'; export * from './src/lib/jardim/rega'; export * from './src/lib/jardim/pontos';
  export { SYNC_TABLES } from './src/lib/sync/records'; export { AREAS_WITH_SUBAREAS } from './src/constants/areas-with-subareas';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));

const HOJE = '2026-03-20';
const planta = (id, extra = {}) => ({ id, kind: 'planta', nome: id, cadastro: '2026-03-01', rega: { cadaDias: 7 }, ...extra });
const cuidado = (id, paiId, tipo, extra = {}) => ({ id, kind: 'cuidado', paiId, tipo, titulo: tipo, nivel: 'leve', cadaDias: 60, cadastro: '2026-03-01', ...extra });
const regada = (id, dia, extra = {}) => ({ id: lib.idDaRega(id, dia), kind: 'rega', paiId: id, dia, resposta: 'regada', ...extra });
const nomes = linhas => plain(linhas.map(linha => linha.planta.id));

test('rega do dia: entra quem venceu, a mais atrasada primeiro; em dia, guardada e já respondida ficam de fora', () => {
  const itens = [planta('emdia', { ultimaRega: '2026-03-18' }), planta('hoje', { ultimaRega: '2026-03-13' }), planta('atrasada', { ultimaRega: '2026-03-05' }),
    planta('guardada', { ultimaRega: '2026-01-01', guardada: true }), planta('feita', { ultimaRega: '2026-03-01' })];
  const { faltam, respondidas } = lib.regaDoDia(itens, [regada('feita', HOJE)], HOJE);
  assert.deepEqual(nomes(faltam), ['atrasada', 'hoje']);
  assert.deepEqual(nomes(respondidas), ['feita']);
});

test('planta nova sem última rega é convidada no dia do cadastro', () => {
  assert.deepEqual(nomes(lib.regaDoDia([planta('nova', { cadastro: HOJE })], [], HOJE).faltam), ['nova']);
});

test('"ainda úmida" adia a planta sem contar como rega, e ela volta no dia combinado', () => {
  const p = planta('jiboia', { ultimaRega: '2026-03-13' }), umida = lib.registrarUmida(p, HOJE);
  assert.equal(umida.voltarEm, '2026-03-22');
  assert.equal(lib.relogioDaRega(p, [umida], HOJE).ultimo, '2026-03-13', 'o relógio não recomeça');
  assert.deepEqual(nomes(lib.regaDoDia([p], [umida], '2026-03-21').faltam), []);
  assert.deepEqual(nomes(lib.regaDoDia([p], [umida], '2026-03-22').faltam), ['jiboia']);
  assert.deepEqual(plain(lib.diaDoJardim([umida], HOJE)), [], 'não paga');
  assert.equal(lib.registrarUmida(p, HOJE, 5).voltarEm, '2026-03-25');
  assert.equal(lib.registrarUmida(p, HOJE, 0).voltarEm, '2026-03-22', 'valor inválido usa os 2 dias');
  // Mudou de ideia e regou: a resposta do dia é uma só. Regar durante a espera vale, porque o prazo já tinha vencido.
  assert.equal(lib.registrarRega(p, [umida], HOJE).id, umida.id);
  assert.equal(lib.registrarRega(p, [umida], '2026-03-21').antes, undefined);
});

test('meses frios: o segundo ritmo vale só nos meses que a pessoa escolheu', () => {
  const rega = { cadaDias: 7, frio: { cadaDias: 14, meses: [6, 7, 8] } }, p = planta('p', { rega, ultimaRega: '2026-07-01' });
  assert.equal(lib.intervaloDaRega(rega, '2026-07-10'), 14);
  assert.equal(lib.intervaloDaRega(rega, '2026-10-10'), 7);
  assert.deepEqual(nomes(lib.regaDoDia([p], [], '2026-07-10').faltam), []);
  assert.deepEqual(nomes(lib.regaDoDia([p], [], '2026-07-15').faltam), ['p']);
});

test('ritmo real: oferecido com três regas e só quando é diferente do atual', () => {
  const p = planta('p'), regas = ['2026-03-01', '2026-03-10', '2026-03-19'].map(dia => regada('p', dia));
  assert.equal(lib.ritmoSugerido(p, regas.slice(0, 2), HOJE), null);
  assert.equal(lib.ritmoSugerido(p, regas, HOJE), 9);
  assert.equal(lib.ritmoSugerido(planta('p', { rega: { cadaDias: 9 } }), regas, HOJE), null);
});

test('os três níveis pagam por faixa, até o teto do dia (tabela aprovada em 23/12/2026)', () => {
  const casos = {
    leve: [[0, 0], [1, 5], [4, 5], [5, 5], [6, 10], [10, 10], [20, 20], [46, 50], [200, 50]],
    medio: [[0, 0], [1, 5], [2, 5], [3, 10], [4, 10], [10, 25], [20, 50], [21, 50]],
    pesado: [[0, 0], [1, 10], [4, 40], [10, 100], [11, 100]],
  };
  for (const [nivel, pares] of Object.entries(casos)) for (const [plantas, pontos] of pares) assert.equal(lib.pontosDoNivel(nivel, plantas), pontos, `${nivel}, ${plantas} plantas`);
  for (const invalido of [-1, 1.5, NaN]) assert.equal(lib.pontosDoNivel('leve', invalido), 0);
});

test('cada tipo de cuidado conta separado: regar 10 e podar 4 dá 20, em Terra › Jardinagem', () => {
  const regas = Array.from({ length: 10 }, (_, i) => regada(`p${i}`, HOJE));
  const podas = Array.from({ length: 4 }, (_, i) => lib.registrarCuidado(cuidado(`c${i}`, `p${i}`, 'podar', { titulo: 'Podar', nivel: 'medio' }), [], HOJE));
  const dia = lib.diaDoJardim([...regas, ...podas, regada('p0', '2026-03-19')], HOJE);
  assert.deepEqual(plain(dia.map(item => [item.chave, item.plantas, item.pontos])), [['rega', 10, 10], ['podar', 4, 10]]);
  assert.deepEqual(plain(dia[0].parcelas), [{ areaId: 'area-casa', subareaId: 'sub-casa-jardinagem', elementId: 'terra', xp: 10 }]);
  const area = lib.AREAS_WITH_SUBAREAS.find(item => item.id === lib.AREA_DO_JARDIM);
  assert.equal(area.elementId, 'terra');
  assert.ok(area.subareas.some(item => item.id === lib.SUBAREA_JARDINAGEM), 'a subárea existe no catálogo');
});

test('a mesma planta conta uma vez por dia em cada tipo, mesmo com dois cuidados iguais', () => {
  const a = lib.registrarCuidado(cuidado('c1', 'p', 'proprio', { titulo: 'Trocar a água', nivel: 'medio' }), [], HOJE);
  const b = lib.registrarCuidado(cuidado('c2', 'p', 'proprio', { titulo: '  trocar a AGUA ', nivel: 'medio' }), [], HOJE);
  assert.deepEqual(plain(lib.diaDoJardim([a, b], HOJE).map(item => [item.plantas, item.pontos])), [[1, 5]]);
});

test('regar antes do prazo recomeça o relógio e não soma; no prazo ou atrasada, soma', () => {
  const p = planta('p', { ultimaRega: '2026-03-18' }), cedo = lib.registrarRega(p, [], HOJE);
  assert.equal(cedo.antes, true);
  assert.equal(lib.relogioDaRega(p, [cedo], HOJE).proximo, '2026-03-27');
  assert.deepEqual(plain(lib.diaDoJardim([cedo], HOJE).map(item => [item.plantas, item.antes, item.pontos])), [[0, 1, 0]]);
  assert.equal(lib.registrarRega(planta('p', { ultimaRega: '2026-03-13' }), [], HOJE).antes, undefined);
  assert.equal(lib.registrarRega(planta('p', { ultimaRega: '2026-02-01' }), [], HOJE).antes, undefined);
});

test('mudar o ritmo ou o nível depois não mexe no que já foi pago', () => {
  const p = planta('p', { ultimaRega: '2026-03-13' }), feita = lib.registrarRega(p, [], HOJE);
  const vaso = cuidado('c', 'p', 'vaso', { titulo: 'Trocar de vaso', nivel: 'pesado' }), trocado = lib.registrarCuidado(vaso, [], HOJE);
  p.rega.cadaDias = 30; vaso.nivel = 'leve';
  assert.deepEqual(plain(lib.diaDoJardim([feita, trocado], HOJE).map(item => item.pontos)), [5, 10]);
});

test('adubar cedo não soma, salvo na primeira vez; os outros cuidados contam no dia em que são feitos', () => {
  const adubo = cuidado('a', 'p', 'adubar'), primeira = lib.registrarCuidado(adubo, [], HOJE);
  assert.equal(primeira.antes, undefined, 'sem nenhuma anterior não há excesso');
  assert.equal(lib.registrarCuidado(adubo, [primeira], '2026-03-30').antes, true);
  assert.equal(lib.registrarCuidado(adubo, [primeira], '2026-05-19').antes, undefined, '60 dias depois');
  for (const tipo of ['girar', 'pragas', 'podar', 'folhas', 'vaso', 'proprio']) {
    const outro = cuidado('o', 'p', tipo, { ultimaVez: '2026-03-19' });
    assert.equal(lib.registrarCuidado(outro, [], HOJE).antes, undefined, tipo);
  }
});

test('o catálogo segue os níveis aprovados', () => {
  assert.deepEqual(plain(Object.fromEntries(lib.CUIDADOS.map(item => [item.id, item.nivel]))),
    { adubar: 'leve', girar: 'leve', pragas: 'medio', podar: 'medio', folhas: 'medio', vaso: 'pesado' });
});

// ---------- Servidor (banco local em memória; nada é aplicado na conta de verdade) ----------

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });

test('o servidor e o app conhecem as mesmas tabelas, e as do Jardim ficam fechadas', async () => {
  const tabelas = (await db.query('select progress_sync.tables() as t')).rows[0].t;
  assert.deepEqual([...tabelas].sort(), [...lib.SYNC_TABLES].sort());
  for (const tabela of ['plant_items', 'plant_records']) {
    const { rows: [linha] } = await db.query(`select has_table_privilege('authenticated', $1, 'select') as logado, has_table_privilege('anon', $1, 'select') as anonimo,
      (select relrowsecurity from pg_class where oid = $1::regclass) as rls`, [`progress_sync.${tabela}`]);
    assert.deepEqual([linha.logado, linha.anonimo, linha.rls], [false, false, true], tabela);
  }
});

test('uma planta e uma rega vão e voltam pela sincronização, só para a própria conta', async () => {
  const dono = randomUUID(), outra = randomUUID();
  for (const id of [dono, outra]) await db.query('insert into auth.users(id) values($1)', [id]);
  const p = planta('jiboia'), rega = lib.registrarRega(p, [], HOJE);
  const linha = (table, item, parentId) => ({ table, id: item.id, kind: item.kind, parentId, position: 0, baseRev: null, data: item });
  await userQuery(db, dono, 'select public.sync_push($1,$2,$3::jsonb) as value', [dono, randomUUID(), JSON.stringify([linha('plant_items', p, null), linha('plant_records', rega, p.id)])]);
  const guardadas = async tabela => (await db.query(`select id, kind, parent_id, data from progress_sync.${tabela} where user_id = $1`, [dono])).rows;
  assert.deepEqual(plain(await guardadas('plant_items')), [{ id: 'jiboia', kind: 'planta', parent_id: null, data: plain(p) }]);
  assert.deepEqual(plain(await guardadas('plant_records')), [{ id: rega.id, kind: 'rega', parent_id: 'jiboia', data: plain(rega) }]);
  const puxar = async id => JSON.stringify((await userQuery(db, id, 'select public.sync_pull($1,$2,$3) as value', [id, 0, 100])).rows[0].value);
  assert.match(await puxar(dono), /jiboia/);
  assert.doesNotMatch(await puxar(outra), /jiboia/);
});

test('a frase do relógio é curta, no gênero certo, e não cobra', () => {
  const rega = (extra, umida) => lib.fraseDoRelogio(lib.relogioDaRega(planta('a', extra), [], HOJE), HOJE, 'Regada', umida);
  assert.equal(rega({ ultimaRega: '2026-03-08' }), 'Regada há 12 dias · era dia 15');
  assert.equal(rega({ ultimaRega: '2026-03-13' }), 'Regada há 7 dias · é hoje');
  assert.equal(rega({ ultimaRega: '2026-03-19' }), 'Regada ontem · volta dia 26');
  assert.equal(rega({}), 'Ainda sem rega · olhe a terra');
  assert.equal(rega({}, '2026-03-22'), 'Ainda úmida · volta dia 22');
  assert.equal(lib.fraseDoRelogio(lib.relogioDoCuidado(cuidado('c', 'a', 'podar'), [], HOJE), HOJE, 'Feito'), 'Primeira vez 30/04');
});
