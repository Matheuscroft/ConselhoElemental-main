import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Altar, fase 2 (ADR-031; Matheus, 23/12/2026): base 5 com a régua dos Ciclos, sem limite por dia, a mesma prática uma vez por dia,
// 70/30 e 40/20/20/20; ponto só sai ao desmarcar.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/tipos'; export * from './src/lib/altar/pontos'; export * from './src/lib/altar/praticas'; export * from './src/lib/altar/ciclos'; export { AREAS_WITH_SUBAREAS } from './src/constants/areas-with-subareas';
  export { recordedShares } from './src/lib/cycles/area-split'; export { lerPraticasDosChakras } from './src/lib/chakras/praticas'; export { dailyDateKey } from './src/lib/cycles/daily-tracking';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));

const HOJE = lib.dailyDateKey(new Date());
const mais = dias => { const d = new Date(`${HOJE}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + dias); return d.toISOString().slice(0, 10); };
const novo = () => { const f = fixture(); return { f, s: () => f.core.getState() }; };
const xp = s => { const { xp_earth: terra, xp_fire: fogo, xp_water: agua, xp_air: ar } = s().user; return { terra, fogo, agua, ar }; };
const total = s => { const soma = Object.values(xp(s)).reduce((a, b) => a + b, 0); assert.ok(Number.isFinite(soma), 'XP legível'); return Math.round(soma * 1000) / 1000; };
const ciclo = (s, id) => s().habits.find(habit => habit.id === id);
const parte = (s, id, dia = HOJE) => ciclo(s, id)?.completions.find(feita => feita.dateKey === dia);
const pagoEm = (s, id) => parte(s, id).xpAwarded;
const TODO_DIA = { type: 'WEEKLY', config: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] } };
const passos = (...elementos) => elementos.map(elemento => ({ tipo: 'gesto', texto: 'Faça.', ...(elemento ? { elemento } : {}) }));
const chakra = (extra = {}) => ({ id: crypto.randomUUID(), tipo: 'pratica', dia: HOJE, feitaEm: new Date().toISOString(), chakra: 'raiz', pratica: 'respiracao', minutos: 3, ...extra });

test('divisão: 100, 70/30, 60/20/20 e 40/20/20/20, com a Água na frente e a soma exata', () => {
  const partes = (pontos, ...outros) => plain(lib.dividirNoAltar(pontos, ['agua', ...outros]).map(item => [item.elementId, item.xp]));
  assert.deepEqual(partes(5), [['agua', 5]]);
  assert.deepEqual(partes(5, 'fogo'), [['agua', 3.5], ['fogo', 1.5]]);
  assert.deepEqual(partes(5, 'terra', 'ar'), [['agua', 3], ['terra', 1], ['ar', 1]]);
  assert.deepEqual(partes(5, 'fogo', 'ar', 'terra'), [['agua', 2], ['fogo', 1], ['ar', 1], ['terra', 1]]);
  for (const pontos of [5, 7, 8, 11, 23]) for (const outros of [['fogo'], ['ar', 'fogo'], ['fogo', 'ar', 'terra']]) {
    const parcelas = lib.dividirNoAltar(pontos, outros);
    assert.ok(Math.abs(parcelas.reduce((soma, item) => soma + item.xp, 0) - pontos) < 1e-9);
    assert.ok(lib.recordedShares({ xpAwarded: pontos, xpShares: parcelas, xpRuleset: 'altar-v1' }));
  }
  assert.equal(lib.dividirNoAltar(0, ['agua']).length, 0);
});

test('toda prática cai em áreas e subáreas que existem; um dia com todas elas paga todas e cabe no recibo', () => {
  const areas = new Map(lib.AREAS_WITH_SUBAREAS.map(area => [area.id, area]));
  const todas = lib.PRATICAS_DO_ALTAR.flatMap(pratica => lib.dividirNoAltar(5, lib.elementosDaPratica(pratica), pratica));
  for (const { areaId, subareaId, elementId } of [...todas, ...lib.dividirNoAltar(5, ['agua', 'fogo', 'ar', 'terra'])]) {
    assert.equal(areas.get(areaId)?.elementId, elementId, areaId);
    if (subareaId) assert.ok(areas.get(areaId).subareas.some(sub => sub.id === subareaId), subareaId);
  }
  const { s } = novo();
  for (const pratica of lib.PRATICAS_DO_ALTAR) s().registrarPratica(pratica.id);
  s().registrarRitual(s().addRitual({ nome: 'Quatro', passos: passos('fogo', 'ar', 'terra', 'agua') }).id);
  const feita = parte(s, 'altar-dia');
  assert.equal(feita.xpAwarded, (lib.PRATICAS_DO_ALTAR.length + 1) * 5, 'sem limite de práticas por dia');
  assert.ok(lib.recordedShares(feita), `${feita.xpShares.length} partes`);
});

test('uma prática paga base 5; repetir no mesmo dia só soma minutos na régua; outra prática paga também', () => {
  const { s } = novo();
  s().registrarPratica('oracao');
  assert.equal(pagoEm(s, 'altar-dia'), 5);
  s().registrarPratica('oracao');
  assert.equal(pagoEm(s, 'altar-dia'), 5, 'a mesma prática, uma vez por dia');
  s().registrarPratica('oracao', { minutos: 20 });
  const comTempo = pagoEm(s, 'altar-dia');
  assert.ok(comTempo > 5, 'a régua de tempo dos Ciclos');
  s().registrarPratica('gratidao');
  assert.equal(pagoEm(s, 'altar-dia'), comTempo + 5);
  s().registrarPratica('oracao', { dia: mais(-1) });
  assert.equal(parte(s, 'altar-dia', mais(-1)).xpAwarded, 5);
  assert.throws(() => s().registrarPratica('oracao', { minutos: 0 }), /minutos/);
});

test('a prática paga o mesmo que um ciclo comum de base 5 com o mesmo tempo', () => {
  for (const minutos of [1, 10, 20, 45]) {
    const { s } = novo();
    const comum = s().addHabit({ title: 'Comum', elementId: 'agua', areaId: 'area-espiritualidade', recurrenceType: 'WEEKLY', recurrenceConfig: TODO_DIA.config, plannedPoints: 5, baseValue: 5, effortLevel: 1 });
    s().completeHabit(comum.id, minutos, new Date());
    s().registrarPratica('oracao', { minutos });
    assert.equal(pagoEm(s, 'altar-dia'), ciclo(s, comum.id).completions[0].xpAwarded, `${minutos} min`);
  }
});

test('trataka divide 70/30 com Vontade; o ritual dos quatro elementos divide 40/20/20/20', () => {
  const { s } = novo();
  s().registrarPratica('trataka');
  assert.deepEqual(plain(parte(s, 'altar-dia').xpShares), [
    { areaId: 'area-espiritualidade', subareaId: 'sub-espiritualidade-meditacao', elementId: 'agua', xp: 3.5 }, { areaId: 'area-vontade', subareaId: 'sub-vontade-foco', elementId: 'fogo', xp: 1.5 }]);
  const outro = novo().s, ritual = outro().addRitual({ nome: 'Os quatro', passos: passos('terra', 'agua', 'ar', 'fogo', undefined) });
  outro().registrarRitual(ritual.id);
  assert.deepEqual(plain(parte(outro, 'altar-dia').xpShares).map(item => [item.elementId, item.xp]).sort(), [['agua', 2], ['ar', 1], ['fogo', 1], ['terra', 1]]);
});

test('o ciclo do dia fica fora da rotina e não diz o que foi feito', () => {
  const { s } = novo();
  s().registrarPratica('passe', { intencao: 'segredo' });
  const habit = ciclo(s, 'altar-dia');
  assert.equal(habit.title, 'Práticas do Altar');
  assert.equal(habit.recurrenceConfig.until, mais(-1));
  assert.ok(!JSON.stringify(habit).match(/passe|segredo/i));
  s().completeHabit('altar-dia', 30, new Date());
  assert.equal(pagoEm(s, 'altar-dia'), 5, 'marcar o ciclo do dia não paga');
});

test('desmarcar tira os pontos; apagar do diário não tira e não deixa rastro do que foi', () => {
  const { s } = novo(), antes = total(s), feito = s().registrarPratica('passe', { intencao: 'segredo', nota: 'íntimo', sentir: 'leve' }), depois = total(s);
  assert.ok(depois > antes);
  s().removerDoDiarioDoAltar(feito.id);
  assert.equal(lib.diarioDoAltar(s().altarRegistros).length, 0);
  assert.equal(lib.feitosNoDia(s().altarRegistros, HOJE).length, 0);
  assert.ok(!JSON.stringify(s().altarRegistros).match(/passe|segredo|íntimo|leve/i));
  s().acertarAltar();
  assert.equal(total(s), depois, 'o acerto ao abrir não tira');
  const outro = s().registrarPratica('oracao');
  assert.equal(pagoEm(s, 'altar-dia'), 10);
  s().desmarcarNoAltar(outro.id);
  assert.equal(total(s), depois);
  assert.equal(s().altarRegistros.length, 1);
});

test('duas vezes da mesma prática: apagar uma, ou as duas, segue valendo uma só', () => {
  const { s } = novo(), a = s().registrarPratica('oracao'), b = s().registrarPratica('oracao');
  s().removerDoDiarioDoAltar(a.id);
  s().acertarAltar();
  assert.equal(pagoEm(s, 'altar-dia'), 5);
  s().removerDoDiarioDoAltar(b.id);
  s().acertarAltar();
  assert.equal(pagoEm(s, 'altar-dia'), 5);
  assert.ok(!JSON.stringify(s().altarRegistros).includes('oracao'));
});

test('o que foi anotado antes da regra, sem o carimbo, não paga; um palpite também não', () => {
  const { f, s } = novo();
  f.core.setState({ altarRegistros: [{ id: 'velho', kind: 'feito', dia: HOJE, nome: 'Oração', pratica: 'oracao', elementos: ['agua'] }], leiturasDosChakras: [chakra()] });
  s().addPalpite('Vai chover');
  s().acertarAltar();
  assert.equal(ciclo(s, 'altar-dia'), undefined);
  s().removerDoDiarioDoAltar('velho');
  assert.ok(!s().altarRegistros.some(item => item.id === 'velho'));
});

test('Chakras: respiração e meditação pagam como as do Altar, uma vez por dia entre os dois', () => {
  const { s } = novo();
  s().registrarPraticaDosChakras(chakra());
  assert.deepEqual(plain(parte(s, 'altar-dia').xpShares).map(item => [item.areaId, item.elementId]), [['area-espiritualidade', 'agua'], ['area-respiracao', 'ar']]);
  const umaVez = pagoEm(s, 'altar-dia');
  s().registrarPratica('respiracao');
  assert.equal(pagoEm(s, 'altar-dia'), umaVez, 'a mesma prática nos dois lugares');
  s().registrarPraticaDosChakras(chakra({ pratica: 'meditacao', minutos: 1 }));
  assert.ok(pagoEm(s, 'altar-dia') > umaVez);
});

test('Chakras: apagar do histórico não tira pontos; desmarcar tira', () => {
  const { s } = novo(), primeira = chakra(), segunda = chakra({ pratica: 'meditacao' });
  s().registrarPraticaDosChakras(primeira);
  const pago = total(s);
  s().apagarPraticaDosChakras(primeira.id);
  s().acertarAltar();
  assert.equal(total(s), pago);
  assert.equal(lib.lerPraticasDosChakras(s().leiturasDosChakras).length, 0);
  assert.ok(!JSON.stringify(s().leiturasDosChakras).includes('raiz'));
  s().registrarPraticaDosChakras(segunda);
  assert.ok(total(s) > pago);
  s().desmarcarPraticaDosChakras(segunda.id);
  assert.equal(total(s), pago);
});

test('repetir: o ciclo nasce com o nome escolhido, marcar anota no diário e paga uma vez só', () => {
  const { s } = novo(), ritual = s().addRitual({ nome: 'Novena', passos: passos('fogo') }), chave = lib.chaveDoRitual(ritual.id), id = lib.idDoCicloDoAltar(chave);
  assert.throws(() => s().repetirNoAltar(chave, { nome: ' ', agenda: TODO_DIA }), /nome/);
  assert.throws(() => s().repetirNoAltar(chave, { nome: 'x', agenda: { type: 'WEEKLY', config: { daysOfWeek: [] } } }), /dia da semana/);
  assert.throws(() => s().repetirNoAltar('ritual:nada', { nome: 'x', agenda: TODO_DIA }));
  s().repetirNoAltar(chave, { nome: 'Meu momento', agenda: TODO_DIA, minutos: 10 });
  assert.deepEqual([ciclo(s, id).title, ciclo(s, id).sourceModule, ciclo(s, id).elementId], ['Meu momento', 'modulo_altar', 'agua']);
  const antes = total(s);
  assert.ok(s().completeHabit(id, 0, new Date()) > 0);
  assert.equal(lib.feitosNoDia(s().altarRegistros, HOJE).length, 1);
  assert.deepEqual(plain(parte(s, id).xpShares).map(item => item.xp), [3.5, 1.5]);
  assert.equal(ciclo(s, 'altar-dia'), undefined, 'não paga nos dois');
  assert.equal(s().completeHabit(id, 0, new Date()), 0);
  s().registrarRitual(ritual.id);
  assert.equal(pagoEm(s, id), 5);
  s().uncompleteHabit(id, new Date());
  assert.equal(total(s), antes);
  assert.equal(parte(s, id), undefined);
});

test('feito antes de repetir: o ciclo nasce marcado, sem pagar de novo; parar de repetir volta ao avulso', () => {
  const { s } = novo(), chave = lib.chaveDaPratica('respiracao'), id = lib.idDoCicloDoAltar(chave);
  s().registrarPratica('respiracao');
  s().registrarPraticaDosChakras(chakra({ minutos: 1 }));
  const antes = total(s);
  s().repetirNoAltar(chave, { nome: 'Respirar', agenda: TODO_DIA });
  assert.equal(total(s), antes);
  assert.ok(parte(s, id));
  assert.equal(parte(s, 'altar-dia'), undefined);
  s().pararDeRepetirNoAltar(chave);
  s().acertarAltar();
  assert.equal(total(s), antes);
  assert.equal(s().registrarPratica('respiracao').ciclo, undefined);
  assert.equal(total(s), antes, 'no mesmo dia continua no ciclo');
  s().registrarPratica('respiracao', { dia: mais(-1) });
  assert.ok(parte(s, 'altar-dia', mais(-1)));
});

test('desmarcar nos Ciclos guarda no diário o que tem nota, sem pagar', () => {
  const { s } = novo(), chave = lib.chaveDaPratica('oracao'), id = lib.idDoCicloDoAltar(chave), antes = total(s);
  s().repetirNoAltar(chave, { nome: 'Oração', agenda: TODO_DIA });
  s().registrarPratica('oracao', { nota: 'Quero guardar.' });
  s().registrarPratica('oracao');
  s().uncompleteHabit(id, new Date());
  assert.equal(total(s), antes);
  assert.deepEqual(plain(lib.diarioDoAltar(s().altarRegistros).map(item => [item.nota, !!item.paga])), [['Quero guardar.', false]]);
});

test('apagar o ritual, o ciclo ou tudo não tira pontos nem deixa o nome para trás', () => {
  const { s } = novo(), ritual = s().addRitual({ nome: 'Novena secreta', passos: passos(undefined) }), chave = lib.chaveDoRitual(ritual.id), id = lib.idDoCicloDoAltar(chave);
  s().repetirNoAltar(chave, { nome: 'Novena secreta', agenda: TODO_DIA });
  s().completeHabit(id, 0, new Date());
  s().registrarPratica('oracao');
  const pago = total(s);
  s().removerRitual(ritual.id);
  assert.equal(ciclo(s, id).recurrenceConfig.until, mais(-1));
  assert.equal(total(s), pago);
  s().apagarTudoDoAltar();
  assert.equal(total(s), pago);
  assert.ok(!s().habits.some(habit => habit.sourceModule === 'modulo_altar'));
  assert.ok(!JSON.stringify([s().user, s().habits, s().actions, s().altarItens, s().altarRegistros]).includes('secreta'));
  s().acertarAltar();
  assert.equal(total(s), pago);
});

test('dois aparelhos: a união dos registros dá o mesmo valor nos dois', () => {
  const a = novo(), b = novo(), feitoA = a.s().registrarPratica('oracao'), feitoB = b.s().registrarPratica('oracao', { minutos: 20 }), c = b.s().registrarPratica('trataka');
  a.f.core.setState({ altarRegistros: [feitoA, feitoB, c] }); b.f.core.setState({ altarRegistros: [c, feitoB, feitoA] });
  a.s().acertarAltar(); b.s().acertarAltar();
  assert.equal(pagoEm(a.s, 'altar-dia'), pagoEm(b.s, 'altar-dia'));
  assert.deepEqual(xp(a.s), xp(b.s));
});

test('telas: diz se já paga naquele dia, soma o ganho por elemento e respeita a data final da repetição', () => {
  const { s } = novo();
  s().registrarPraticaDosChakras(chakra());
  const paga = (chave, dia = HOJE) => lib.jaFoiPaga(s().altarRegistros, s().leiturasDosChakras, chave, dia);
  assert.deepEqual([paga('pratica:respiracao'), paga('pratica:respiracao', mais(-1)), paga('pratica:trataka')], [true, false, false]);
  s().registrarPratica('trataka');
  const ganho = lib.ganhoDoDia(s().habits, HOJE);
  assert.deepEqual([ganho.total, lib.ganhoDoDia(s().habits, mais(-1)).total], [pagoEm(s, 'altar-dia'), 0]);
  assert.ok(ganho.total > 5);
  assert.equal(ganho.partes.find(item => item.elementId === 'fogo').xp, 1.5);
  assert.equal(lib.minutosDosPassos([{ minutos: 3 }, {}, { minutos: 5 }]), 8);
  const chave = 'pratica:oracao', until = mais(3);
  s().repetirNoAltar(chave, { nome: 'Pausa', agenda: { ...TODO_DIA, config: { ...TODO_DIA.config, until } } });
  assert.equal(ciclo(s, lib.idDoCicloDoAltar(chave)).recurrenceConfig.until, until);
  s().registrarPratica('oracao');
  assert.equal(pagoEm(s, lib.idDoCicloDoAltar(chave)), 5, 'com data final à frente, continua na rotina');
  s().pararDeRepetirNoAltar(chave);
  assert.ok(ciclo(s, lib.idDoCicloDoAltar(chave)).recurrenceConfig.until < HOJE);
});

test('Sol: mais tempo não vale mais pontos, nem no Altar nem nos Ciclos', () => {
  const { s } = novo(), antes = s().user.totalScore;
  assert.ok(!s().registrarPratica('banho-sol', { minutos: 180 }).minutos);
  assert.equal(s().user.totalScore - antes, 5);
  s().registrarPratica('banho-sol', { minutos: 180 });
  assert.equal(s().user.totalScore - antes, 5, 'uma vez por dia');
  s().repetirNoAltar('pratica:saudar-sol', { nome: 'Sol', agenda: TODO_DIA, minutos: 60 });
  const ciclo = s().habits.find(habit => habit.sourceRefId === 'pratica:saudar-sol');
  assert.ok(!ciclo.plannedTimeMinutes);
  s().concluirCicloDoAltar(ciclo, new Date(), 180);
  assert.equal(s().user.totalScore - antes, 10);
});

test('Sol: Água e Fogo, com o aviso de não olhar direto, e o ciclo sem cronômetro', () => {
  for (const id of ['saudar-sol', 'banho-sol']) {
    const pratica = lib.praticaPorId(id);
    assert.deepEqual(plain(lib.elementosDaPratica(pratica)), ['agua', 'fogo']);
    assert.match(pratica.aviso, /Nunca olhe direto para o Sol/);
    assert.equal(lib.cicloSemTempo({ sourceModule: 'modulo_altar', sourceRefId: `pratica:${id}` }), true);
  }
  for (const habit of [{ sourceModule: 'modulo_altar', sourceRefId: 'pratica:trataka' }, { sourceModule: 'modulo_altar', sourceRefId: 'ritual:x' }, { sourceRefId: 'pratica:banho-sol' }, {}]) assert.equal(lib.cicloSemTempo(habit), false);
});

test('um passo ligado a um ciclo: o fim do ritual marca só o que a pessoa confirmou, e cada ciclo paga o que pagaria nos Ciclos', () => {
  const { s } = novo(), criar = (title, extra = {}) => s().addHabit({ title, areaId: 'area-saude-mental', recurrenceType: 'WEEKLY', recurrenceConfig: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] }, plannedTimeMinutes: 10, ...extra });
  criar('Meditar'); criar('Meditar à parte'); criar('Alongar');
  const id = nome => s().habits.find(habit => habit.title === nome).id;
  // A referência: o mesmo ciclo marcado nos Ciclos.
  s().completeHabit(id('Meditar à parte'), 10, new Date());
  const ritual = s().addRitual({ nome: 'Manhã', passos: [{ tipo: 'meditacao', texto: 'Medite.', cicloId: id('Meditar') }, { tipo: 'silencio', texto: 'De novo.', cicloId: id('Meditar') }, { tipo: 'movimento', texto: 'Alongue.', cicloId: id('Alongar') }, { tipo: 'gesto', texto: 'Feche.', cicloId: 'nao-existe' }] });
  assert.equal(ritual.passos[3].cicloId, undefined, 'ciclo que não existe não fica ligado');
  assert.deepEqual(plain(lib.ciclosDoRitual(ritual.passos, s().habits, HOJE)).map(item => [item.nome, item.feito]), [['Meditar', false], ['Alongar', false]], 'na ordem, sem repetir');

  s().registrarRitual(ritual.id, { ciclos: [id('Meditar'), id('Meditar à parte'), 'outro'] });
  assert.equal(pagoEm(s, 'altar-dia'), 5, 'o ritual vale o mesmo');
  assert.ok(pagoEm(s, id('Meditar')) > 0);
  assert.equal(pagoEm(s, id('Meditar')), pagoEm(s, id('Meditar à parte')));
  assert.equal(parte(s, id('Alongar')), undefined, 'o que ela tirou não é marcado');

  const antes = total(s);
  s().registrarRitual(ritual.id, { ciclos: [id('Meditar')] });
  assert.equal(total(s), antes, 'repetir no dia não paga de novo');
  assert.equal(ciclo(s, id('Meditar')).completions.length, 1);
  assert.equal(lib.ciclosDoRitual(ritual.passos, s().habits, HOJE)[0].feito, true);
});

test('só se liga ciclo da própria pessoa que se marca num toque, e só vale no dia dele', () => {
  const { s } = novo(), semana = new Date(`${HOJE}T12:00:00`).getDay();
  s().addHabit({ title: 'Outro dia', areaId: 'area-saude-mental', recurrenceType: 'WEEKLY', recurrenceConfig: { daysOfWeek: [(semana + 1) % 7] }, plannedTimeMinutes: 10 });

  const outro = s().habits.find(habit => habit.title === 'Outro dia');
  assert.equal(lib.podeLigar(outro, HOJE), true);
  assert.deepEqual(plain(lib.ciclosDoRitual([{ cicloId: outro.id }], s().habits, HOJE)), []);
  for (const muda of [{ sourceModule: 'modulo_sono' }, { parentId: 'x' }, { childHabits: [outro] }, { dailyTracking: { target: 3, step: 1, unit: 'copo' } }, { recurrenceConfig: { until: mais(-1) } }]) assert.equal(lib.podeLigar({ ...outro, ...muda }, HOJE), false, Object.keys(muda)[0]);
});
