import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';

// Caldeirão (ADR-011), fase 1: metas e limites de segurança, os alimentos, o ciclo "Sustento do dia" (+10 de Terra pelo dia
// registrado), a Harmonia, a falta de marcos, o peso da Hidratação, a cópia e a sincronização.
const empacotar = async conteudo => {
  const out = await build({ stdin: { contents: conteudo, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false,
    alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
  return mod.exports;
};
const sync = await empacotar(`export * from './src/lib/sync/record-sync'; export * from './src/lib/sync/sync-transport'; export { toRecords } from './src/lib/sync/records'; export { canonicalJson } from './src/lib/domain/format2';`);
const { createRecordSync, createSyncTransport, memoryBase, toRecords, canonicalJson } = sync;
const c = await empacotar(`export * from './src/lib/alimentacao/metas'; export * from './src/lib/alimentacao/alimentos'; export * from './src/lib/alimentacao/dia';
  export { chaveDoDia, diasAntes } from './src/lib/repouso/noites'; export { collectLedger } from './src/lib/domain/ledger';`);

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });

const ha = dias => c.diasAntes(new Date(), dias);
const dia = dias => c.chaveDoDia(ha(dias));
const ciclo = s => s().habits.find(habit => habit.sourceModule === 'modulo_alimentacao');
const xp = s => [s().user.xp_earth, s().user.xp_fire, s().user.xp_water, s().user.xp_air];
const comer = (s, refeicaoId, dias = 0, kcal = 500) => s().addQuickFood({ dia: dia(dias), refeicaoId }, { kcal });
const pular = (s, refeicaoId, dias = 0) => s().skipMeal({ dia: dia(dias), refeicaoId });

const corpo = { pesoKg: 70, alturaCm: 175 };
const perfil = { sexo: 'masculino', atividade: 'moderado', objetivo: 'manter' };

test('a conta da meta: Mifflin-St Jeor, atividade, objetivo e os macros', () => {
  const { meta } = c.calcularMeta(corpo, perfil, 30);
  // 10×70 + 6,25×175 − 5×30 + 5 = 1648,75 → 1649; × 1,55 = 2556
  assert.deepEqual([meta.basal, meta.gasto, meta.kcal, meta.proteina, meta.gordura, meta.carbo], [1649, 2556, 2556, 98, 71, 381]);
  assert.equal(c.calcularMeta(corpo, { ...perfil, sexo: 'feminino' }, 30).meta.basal, 1483);
  assert.equal(c.calcularMeta(corpo, { ...perfil, sexo: 'nao_informar' }, 30).meta.basal, 1566);
  assert.equal(c.calcularMeta({ ...corpo, gorduraPct: 20 }, perfil, 30).meta.basal, 1580, 'com % de gordura, Katch-McArdle');
  assert.deepEqual(c.calcularMeta({}, {}, null).falta, ['peso', 'altura', 'data de nascimento', 'nível de atividade', 'objetivo']);
});

test('a meta nunca fica abaixo do basal, nem no sedentário nem ajustada à mão', () => {
  const sedentario = c.calcularMeta(corpo, { ...perfil, atividade: 'sedentario', objetivo: 'perder' }, 30).meta;
  assert.deepEqual([sedentario.kcal, sedentario.seguradaNoBasal], [sedentario.basal, true]);
  const manual = c.calcularMeta(corpo, { ...perfil, metaKcal: 900 }, 30).meta;
  assert.deepEqual([manual.kcal, manual.seguradaNoBasal], [manual.basal, true]);
});

test('IMC baixo não corta calorias; menor de 18, gestante e lactante ficam sem meta', () => {
  const magro = { pesoKg: 50, alturaCm: 175 };
  assert.deepEqual(c.objetivosDisponiveis(magro), ['manter', 'ganhar_massa', 'ganhar_peso']);
  assert.equal(c.calcularMeta(magro, { ...perfil, objetivo: 'recomposicao' }, 30).meta.objetivo, 'manter');
  assert.equal(c.calcularMeta(corpo, perfil, 17).semMeta, 'menor');
  assert.equal(c.calcularMeta(corpo, { ...perfil, gestante: true }, 30).semMeta, 'gestante');
  assert.equal(c.calcularMeta(corpo, { ...perfil, lactante: true }, 30).semMeta, 'lactante');
});

const pao = { nome: 'Pão de forma', base: 'g', kcal: 250, carbo: 45, proteina: 9, gordura: 3, fibra: 4, sodio: 400,
  acucares: null, acucaresAdicionados: null, saturadas: null, trans: null, medidas: [{ nome: '1 fatia', quantidade: 25 }] };

test('o alimento da despensa é por 100 g, a medida converte e editar depois não reescreve o passado', () => {
  const { core } = fixture();
  const s = () => core.getState();
  const alimento = s().savePantryFood(pao);
  const item = s().addFood({ dia: dia(0), refeicaoId: 'cafe' }, alimento, 'despensa', { quantidade: 2, medida: 0 });
  assert.deepEqual([item.gramas, item.unidade, item.kcal, item.proteina, item.sodio, item.acucares], [50, '1 fatia', 125, 4.5, 200, null]);
  s().savePantryFood({ ...pao, kcal: 300 }, alimento.id);
  assert.equal(s().foodEntries[0].kcal, 125);
  assert.throws(() => s().savePantryFood({ ...pao, nome: ' ' }), /nome/);
  assert.throws(() => s().savePantryFood({ ...pao, kcal: 1000 }), /valor energético/);
  assert.equal(c.caloriasEstranhas(pao), null);
  assert.equal(c.caloriasEstranhas({ ...pao, kcal: 25 }), 243);
  assert.deepEqual(c.buscarAlimentos([{ nome: 'Feijão preto' }, { nome: 'Pão francês' }], 'pao fran').map(i => i.nome), ['Pão francês']);
});

test('o dia registrado: as refeições principais com alimento ou "não comi", e pelo menos um alimento', () => {
  const { core } = fixture();
  const s = () => core.getState();
  const registrado = () => c.diaRegistrado(s().foodEntries, c.REFEICOES_PADRAO, dia(0));
  pular(s, 'cafe'); pular(s, 'almoco'); pular(s, 'jantar');
  assert.equal(registrado(), false, 'só "não comi" não registra o dia');
  comer(s, 'lanche');
  assert.equal(registrado(), true);
  comer(s, 'cafe');
  assert.equal(s().foodEntries.filter(item => item.refeicaoId === 'cafe').length, 1, 'o alimento tira o "não comi"');
  assert.throws(() => pular(s, 'cafe'), /já tem lançamento/);
  assert.throws(() => comer(s, 'cafe', 8), /7 dias/);
  assert.throws(() => comer(s, 'cafe', -1), /não chegou/);
});

test('com o ciclo, +10 de Terra e a Faísca pelo dia registrado; desfazer o registro tira; sem o ciclo, nada', () => {
  const sem = fixture().core;
  ['cafe', 'almoco', 'jantar'].forEach(r => comer(sem.getState, r));
  assert.deepEqual(xp(sem.getState), [0, 0, 0, 0]);

  const { core } = fixture();
  const s = () => core.getState();
  const prana = s().user.pranaLevel;
  const habit = s().putCaldeiraoInCycles();
  assert.deepEqual([habit.title, habit.areaId, habit.subareaId, habit.elementId, habit.baseValue, habit.plannedTimeMinutes],
    ['Sustento do dia', 'area-nutricao', 'sub-nutricao-alimentacao-saudavel', 'terra', 10, 0]);
  assert.equal(s().putCaldeiraoInCycles().id, habit.id, 'um ciclo só');
  comer(s, 'cafe'); comer(s, 'almoco');
  s().completeHabit(habit.id, 0);
  assert.equal(ciclo(s).completions.length, 0, 'nenhum caminho conclui sem o dia registrado');
  const jantar = comer(s, 'jantar', 0, 9000);
  assert.equal(ciclo(s).completions.length, 1, 'passar da meta de calorias não muda nada');
  assert.deepEqual(xp(s), [10, 1, 0, 0]);
  s().removeFoodEntry(jantar.id);
  assert.deepEqual([ciclo(s).completions.length, ...xp(s)], [0, 0, 0, 0, 0]);
  pular(s, 'jantar');
  assert.equal(ciclo(s).completions.length, 1);
  assert.equal(s().user.pranaLevel, prana);
  s().removeAllFood();
  assert.deepEqual([s().foodEntries.length, s().pantryFoods.length, ciclo(s).completions.length, ...xp(s)], [0, 0, 0, 0, 0, 0, 0]);
});

test('repetir da véspera copia os valores e pode concluir o dia', () => {
  const { core } = fixture();
  const s = () => core.getState();
  s().putCaldeiraoInCycles();
  s().updateHabit(ciclo(s).id, { startDate: ha(10) });
  const ids = ['cafe', 'almoco', 'jantar'].map(r => comer(s, r, 1, 300).id);
  assert.equal(s().repeatFoods(ids, { dia: dia(0) }), 3);
  assert.equal(c.somar(c.doDia(s().foodEntries, dia(0))).kcal, 900);
  assert.equal(ciclo(s).completions.length, 2);
});

test('fora da Harmonia do dia e sem marcos de semana nem de mês', () => {
  const dias = Array.from({ length: 30 }, (_, i) => `2026-11-${String(i + 1).padStart(2, '0')}`);
  const nucleo = feitas => ({
    habits: [
      { id: 'mesa', sourceModule: 'modulo_alimentacao', completions: feitas.map(d => ({ id: `m${d}`, completionDate: `${d}T12:00:00.000Z`, score: 10 })) },
      { id: 'outro', completions: dias.map(d => ({ id: `o${d}`, completionDate: `${d}T12:00:00.000Z`, score: 5 })) },
    ],
    tasks: [],
    user: { dayCloses: dias.map(d => ({ id: d, due: [{ ref: 'habit:mesa', element: 'terra' }, { ref: 'habit:outro', element: 'agua' }] })) },
  });
  const de = (feitas, source) => c.collectLedger({ core: nucleo(feitas) }).filter(event => event.source === source);
  assert.equal(de([], 'harmony').length, 30 * 4, 'dia sem registro nunca impede o dia impecável');
  assert.equal(de(dias, 'milestone').filter(event => event.subjectId === 'mesa').length, 0);
  assert.ok(de(dias, 'milestone').some(event => event.subjectId === 'outro'), 'os outros ciclos seguem com marcos');
});

test('a sugestão de profissional só depois de 7 dias registrados seguidos muito abaixo do basal', () => {
  const item = (d, kcal) => ['cafe', 'almoco', 'jantar'].map(r => ({ id: `${d}${r}`, dia: dia(d), refeicaoId: r, origem: 'rapido', kcal: kcal / 3, criadoEm: '' }));
  const baixos = [1, 2, 3, 4, 5, 6, 7].flatMap(d => item(d, 900));
  const sugerir = lista => c.sugerirProfissional(lista, c.REFEICOES_PADRAO, 1600, dia(0));
  assert.equal(sugerir(baixos), true);
  assert.equal(sugerir(baixos.slice(3)), false);
  assert.equal(sugerir([...baixos.filter(l => l.dia !== dia(1)), ...item(1, 2000)]), false);
});

test('a Hidratação usa o peso medido no Treino', () => {
  const f = fixture();
  f.fitness.getState().addBodyMeasurement({ weightKg: 75 });
  assert.equal(f.core.getState().user.hydration, undefined, 'quem não usa a Hidratação só se pesa');
  f.core.getState().saveHydrationProfile({ clima: 'ameno' });
  f.fitness.getState().addBodyMeasurement({ weightKg: 80 });
  assert.equal(f.core.getState().hydrationSettings().perfil.pesoKg, 80);
  f.fitness.getState().addBodyMeasurement({ waistCm: 90 });
  assert.equal(f.core.getState().hydrationSettings().perfil.pesoKg, 80);
  const mesmoInstante = new Date(Date.now() + 1000).toISOString();
  for (const weightKg of [82, 84]) f.fitness.getState().addBodyMeasurement({ weightKg, measuredAt: mesmoInstante });
  assert.equal(f.core.getState().hydrationSettings().perfil.pesoKg, 84, 'no mesmo horário, vale a gravada por último');
});

async function copiaCom(prepare) {
  const f = fixture(); prepare(f.core.getState);
  const text = await f.createProgressBackup(f.captureProgress('http://fixture.test'));
  const archive = JSON.parse(text);
  return { states: { core: archive.stores.core.state, fitness: archive.stores.fitness.state } };
}

test('a cópia leva o diário e a despensa, uma linha cada; sem registro, fica como antes', async () => {
  const sem = await copiaCom(() => {});
  assert.equal('foodEntries' in sem.states.core || 'pantryFoods' in sem.states.core, false);
  const com = await copiaCom(s => { s().savePantryFood(pao); comer(s, 'cafe'); });
  const linhas = toRecords(com.states).filter(row => row.table === 'food_entries' || row.table === 'pantry_foods');
  assert.deepEqual(linhas.map(row => row.table).sort(), ['food_entries', 'pantry_foods']);
  assert.ok(linhas.every(row => row.id === row.data.id && row.kind === null && row.parentId === null));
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
function aparelho(userId, start) {
  let state = structuredClone(start);
  const rec = createRecordSync({ transport: createSyncTransport(clientFor(userId), userId), base: memoryBase(), readSaved: () => structuredClone(state), writeSaved: next => { state = structuredClone(next); } });
  return { sync: () => rec.sync(), edit: fn => fn(state.core), get state() { return state; } };
}

test('dois aparelhos: o lançamento e o alimento vão, apagar chega; as tabelas ficam fechadas para a conta', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const { states } = await copiaCom(() => {});
  const celular = aparelho(userId, states), notebook = aparelho(userId, states);
  await celular.sync(); await notebook.sync();
  celular.edit(core => { core.foodEntries = [{ id: 'l1', dia: '2026-12-09', kcal: 500 }]; core.pantryFoods = [{ id: 'a1', nome: 'Pão' }]; });
  await celular.sync(); await notebook.sync();
  assert.deepEqual([notebook.state.core.foodEntries[0].kcal, notebook.state.core.pantryFoods[0].nome], [500, 'Pão']);
  assert.equal(canonicalJson(celular.state), canonicalJson(notebook.state));
  celular.edit(core => { delete core.foodEntries; });
  await celular.sync(); await notebook.sync();
  assert.equal(notebook.state.core.foodEntries?.length ?? 0, 0);
  for (const tabela of ['food_entries', 'pantry_foods']) {
    const aberta = await db.query(`select has_table_privilege('authenticated', 'progress_sync.${tabela}', 'select') as ler, relrowsecurity as rls from pg_class where oid = 'progress_sync.${tabela}'::regclass`);
    assert.deepEqual([aberta.rows[0].ler, aberta.rows[0].rls], [false, true], tabela);
  }
});

test('a TACO que vai no app: citada, sem repetição e com valores dentro do possível por 100 g', async () => {
  const { readFile } = await import('node:fs/promises');
  const taco = JSON.parse(await readFile('public/dados/taco.json', 'utf8'));
  assert.match(taco.fonte, /NEPA\/UNICAMP/);
  assert.equal(taco.alimentos.length, 593);
  assert.equal(new Set(taco.alimentos.map(linha => linha[0])).size, 593);
  for (const [numero, nome, kcal, ...resto] of taco.alimentos) {
    assert.ok(nome && kcal >= 0 && kcal <= 900 && resto.length === 5, String(numero));
    assert.ok(resto.slice(0, 4).every(v => v === null || (v >= 0 && v <= 100)), String(numero));
  }
  assert.deepEqual(taco.alimentos.find(linha => linha[0] === 3), [3, 'Arroz, tipo 1, cozido', 128, 28.1, 2.5, 0.2, 1.6, 1]);
});

test('o complemento do IBGE: citado, sem repetir nome (nem o da TACO) e dentro do possível por 100 g', async () => {
  const { readFile } = await import('node:fs/promises');
  const ler = async nome => JSON.parse(await readFile(`public/dados/${nome}.json`, 'utf8'));
  const [taco, ibge] = [await ler('taco'), await ler('ibge')];
  assert.match(ibge.fonte, /IBGE/);
  assert.equal(ibge.alimentos.length, 1293);
  assert.equal(new Set(ibge.alimentos.map(linha => linha[0])).size, 1293);
  const nomes = ibge.alimentos.map(linha => linha[1].toLowerCase());
  assert.equal(new Set(nomes).size, 1293);
  const daTaco = new Set(taco.alimentos.map(linha => linha[1].toLowerCase()));
  assert.ok(nomes.every(nome => !daTaco.has(nome)));
  for (const [codigo, nome, kcal, ...resto] of ibge.alimentos) {
    assert.ok(nome && nome.length <= 80 && kcal >= 0 && kcal <= 900 && resto.length === 5, codigo);
    assert.ok(resto.slice(0, 4).every(v => v === null || (v >= 0 && v <= 100)), codigo);
  }
  assert.deepEqual(ibge.alimentos.find(linha => linha[0] === '7900101'), ['7900101', 'Leite de vaca integral', 60, 4.5, 3.2, 3.2, 0, 40]);
});

test('o ciclo com o nome antigo ganha o atual, sem mexer em pontos; um nome dado pela pessoa fica', async () => {
  const { core } = fixture();
  const s = () => core.getState();
  s().putCaldeiraoInCycles();
  comer(s, 'almoco');
  s().updateHabit(ciclo(s).id, { title: 'Diário da mesa' });
  const antes = [ciclo(s).completions, xp(s)];
  s().renomearCicloDoCaldeirao();
  assert.equal(ciclo(s).title, 'Sustento do dia');
  assert.deepEqual([ciclo(s).completions, xp(s)], antes);
  s().updateHabit(ciclo(s).id, { title: 'Minha mesa' });
  s().renomearCicloDoCaldeirao();
  assert.equal(ciclo(s).title, 'Minha mesa');
});
