import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Chakras (ADR-017), fase 2: ritmos, meditação, poses do catálogo, registro opcional e o ciclo comum.
const out = await build({ stdin: { contents: `export * from './src/lib/chakras/praticas'; export { IDS_DOS_CHAKRAS } from './src/lib/chakras/chakras';
  export { YOGA_POSES } from './src/constants/yoga-poses'; export { toRecords } from './src/lib/sync/records';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { IDS_DOS_CHAKRAS, MINUTOS_DA_MEDITACAO, MINUTOS_DA_RESPIRACAO, POSES, RITMOS, YOGA_POSES, duracaoDaRespiracao, faseDaRespiracao,
  lerPraticasDosChakras, linhaDaMeditacao, refDoCiclo, roteiroDaMeditacao, toRecords } = mod.exports;

test('respiração: os ritmos e durações aprovados, sem reter o ar, terminando num ciclo inteiro', () => {
  assert.deepEqual(RITMOS.map(r => [r.inspirar, r.soltar]), [[4, 4], [4, 6]]);
  assert.deepEqual([...MINUTOS_DA_RESPIRACAO], [2, 3, 5]);
  assert.deepEqual([...MINUTOS_DA_MEDITACAO], [3, 5, 10]);
  for (const ritmo of RITMOS) for (const minutos of MINUTOS_DA_RESPIRACAO) {
    const total = duracaoDaRespiracao(ritmo, minutos), ciclo = ritmo.inspirar + ritmo.soltar;
    assert.equal(total % ciclo, 0);
    assert.ok(total >= minutos * 60 && total < minutos * 60 + ciclo);
  }
  const longo = RITMOS[1];
  assert.deepEqual(faseDaRespiracao(longo, 0), { fase: 'inspirar', resta: 4 });
  assert.deepEqual(faseDaRespiracao(longo, 3.9), { fase: 'inspirar', resta: 1 });
  assert.deepEqual(faseDaRespiracao(longo, 4), { fase: 'soltar', resta: 6 });
  assert.deepEqual(faseDaRespiracao(longo, 10), { fase: 'inspirar', resta: 4 });
});

test('meditação: um roteiro por chakra, percorrido do começo ao fim', () => {
  for (const id of IDS_DOS_CHAKRAS) assert.equal(roteiroDaMeditacao(id).length, 6);
  assert.equal(linhaDaMeditacao(180, 6, 0), 0);
  assert.equal(linhaDaMeditacao(180, 6, 30), 1);
  assert.equal(linhaDaMeditacao(180, 6, 180), 5);
});

test('yoga: as poses do ADR existem no catálogo', () => {
  const todas = IDS_DOS_CHAKRAS.flatMap(id => POSES[id]);
  assert.equal(todas.length, 13);
  for (const pose of todas) assert.ok(YOGA_POSES.some(item => item.id === pose), pose);
});

const pratica = (id, feitaEm) => ({ id, tipo: 'pratica', dia: feitaEm.slice(0, 10), feitaEm, chakra: 'raiz', pratica: 'respiracao', minutos: 2 });

test('anotar paga uma vez por dia (ADR-031), apagar mantém os pontos e desmarcar os tira; vai no sync como prática e não se confunde com leitura', async () => {
  const f = fixture(), { core } = f, s = () => core.getState();
  const pontos = () => [s().user.xp_water, s().user.totalScore], antes = pontos();
  s().registrarPraticaDosChakras(pratica('p1', '2026-12-16T10:00:00.000Z'));
  s().registrarPraticaDosChakras(pratica('p2', '2026-12-16T11:00:00.000Z'));
  assert.deepEqual(lerPraticasDosChakras(s().leiturasDosChakras).map(p => p.id), ['p2', 'p1']);
  const pagos = pontos();
  assert.ok(pagos[0] > antes[0] && pagos[1] > antes[1]);
  s().apagarLeiturasDosChakras();
  assert.equal(s().leiturasDosChakras.length, 2);
  const copia = JSON.parse(await f.createProgressBackup(f.captureProgress('http://fixture.test')));
  const linhas = toRecords({ core: copia.stores.core.state, fitness: copia.stores.fitness.state }).filter(r => r.table === 'chakra_entries');
  assert.deepEqual(linhas.map(r => r.kind), ['pratica', 'pratica']);
  s().apagarPraticaDosChakras('p1');
  assert.deepEqual(lerPraticasDosChakras(s().leiturasDosChakras).map(p => p.id), ['p2']);
  assert.deepEqual(pontos(), pagos, 'apagar não tira pontos');
  s().desmarcarPraticaDosChakras('p2');
  assert.ok(pontos()[0] < pagos[0], 'desmarcar tira');
  assert.deepEqual(lerPraticasDosChakras([{ id: 'x', tipo: 'pratica' }, { id: 'l' }, null]), []);
});

test('o ciclo comum de um chakra, de antes da ADR-031, continua comum e é reconhecido, sem pagar nada ao criar', () => {
  const { core } = fixture(), s = () => core.getState();
  const xp = JSON.stringify(s().user);
  s().addHabit({ title: 'Prática do chakra Raiz', sourceRefId: refDoCiclo('raiz'), areaId: 'area-espiritualidade', elementId: 'agua', recurrenceType: 'DAILY' });
  const criado = s().habits.find(h => h.sourceRefId === 'chakra:raiz');
  assert.ok(criado);
  assert.equal(criado.sourceModule, undefined);
  assert.equal(JSON.stringify(s().user), xp);
});

test('o ciclo comum e a prática do mesmo chakra pagam uma vez só no dia, em qualquer ordem', () => {
  const montar = () => {
    const { core } = fixture(), s = () => core.getState();
    s().addHabit({ title: 'Prática do chakra Raiz', sourceRefId: refDoCiclo('raiz'), areaId: 'area-espiritualidade', elementId: 'agua', recurrenceType: 'DAILY', startDate: new Date(2026, 11, 1) });
    return { s, id: s().habits.find(h => h.sourceRefId === 'chakra:raiz').id, xp: () => s().user.xp_water };
  };
  const dia = new Date(2026, 11, 16, 12), feita = pratica('p1', '2026-12-16T10:00:00.000Z');
  const so = montar(); so.s().completeHabit(so.id, 0, dia); const doCiclo = so.xp();
  const avulsa = montar(); avulsa.s().registrarPraticaDosChakras(feita); const daPratica = avulsa.xp();
  assert.ok(doCiclo > 0 && daPratica > 0);

  const depois = montar(); depois.s().registrarPraticaDosChakras(feita); depois.s().completeHabit(depois.id, 0, dia);
  assert.equal(depois.xp(), doCiclo, 'prática e depois o ciclo');
  const antes = montar(); antes.s().completeHabit(antes.id, 0, dia); antes.s().registrarPraticaDosChakras(feita);
  assert.equal(antes.xp(), doCiclo, 'ciclo e depois a prática');
  assert.equal(lerPraticasDosChakras(antes.s().leiturasDosChakras).length, 1, 'a prática fica no histórico');
  antes.s().uncompleteHabit(antes.id, dia);
  assert.equal(antes.xp(), daPratica, 'desmarcado o ciclo, vale a prática');
  antes.s().completeHabit(antes.id, 0, dia); antes.s().apagarPraticaDosChakras('p1');
  assert.equal(antes.xp(), doCiclo, 'apagar não tira pontos');

  const outro = montar(); outro.s().completeHabit(outro.id, 0, dia); outro.s().registrarPraticaDosChakras({ ...feita, chakra: 'cardiaco' });
  assert.equal(outro.xp(), doCiclo + daPratica, 'outro chakra continua pagando');
});
