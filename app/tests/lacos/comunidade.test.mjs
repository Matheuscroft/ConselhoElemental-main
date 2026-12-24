import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Comunidade (ADR-019): cada ação é um encargo em Voluntariado, que vale 20 na primeira hora e 10 nas seguintes, vezes o esforço; com segunda área, o total se divide 70/30.
const out = await build({ stdin: { contents: `export * from './src/lib/lacos/comunidade'; export { AREAS } from './src/constants';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const loja = () => { const f = fixture(); return () => f.core.getState(); };
const pontos = s => { const u = s().user; return [u.xp_earth, u.xp_water, u.xp_fire, u.xp_air, u.pranaLevel, u.totalScore]; };

test('a área e a subárea existem no catálogo, em Água, e nenhuma ação pronta fala de dinheiro', () => {
  const area = lib.AREAS.find(item => item.id === lib.AREA_DA_COMUNIDADE);
  assert.equal(area.elementId, 'agua'); assert.ok(area.subareas.some(item => item.id === lib.SUBAREA_DO_VOLUNTARIADO));
  const acoes = lib.ACOES.flatMap(grupo => grupo.acoes);
  assert.equal(new Set(acoes.map(acao => acao.id)).size, acoes.length);
  assert.ok(acoes.every(acao => acao.nome.length <= lib.ACAO_NOME_MAX && !/dinheiro|pix|r\$/i.test(acao.nome)));
});

const criar = (s, entrada) => { const { id } = s().addTask(lib.encargoDaAcao(entrada)); s().updateTask(id, { sourceModule: lib.MODULO_DA_COMUNIDADE }); return s().tasks.find(task => task.id === id); };

test('vale 20 na primeira hora, na proporção, e 10 em cada hora seguinte, vezes o esforço', () => {
  assert.deepEqual([[0, 1], [30, 3], [60, 3], [60, 4], [120, 3], [180, 3], [240, 4], [480, 3]].map(([min, esforco]) => lib.pontosDoVoluntariado(min, esforco)), [20, 15, 30, 40, 45, 60, 100, 135]);
  const s = loja();
  assert.throws(() => lib.encargoDaAcao({ nome: ' ' }), /qual é a ação/); assert.throws(() => lib.encargoDaAcao({ nome: 'x', dia: 'sábado' }), /dia/);
  assert.throws(() => lib.encargoDaAcao({ nome: 'x', tambem: 'area-comunidade' }), /área/); assert.throws(() => lib.encargoDaAcao({ nome: 'x', minutos: 0 }), /tempo/); assert.throws(() => lib.encargoDaAcao({ nome: 'x', esforco: 9 }), /esforço/);
  const antes = pontos(s), acao = criar(s, { nome: ' Plantar  na praça ', onde: 'Praça da matriz', nota: 'levar luva', minutos: 180, esforco: 3 });
  assert.deepEqual([acao.title, acao.description, acao.elementId], ['Plantar na praça', 'Praça da matriz · levar luva', 'agua']);
  assert.deepEqual(pontos(s), antes, 'combinar não paga');
  assert.equal(s().completeTask(acao.id), 60); s().uncompleteTask(acao.id); assert.deepEqual(pontos(s), antes, 'desfazer devolve tudo');
  assert.equal(s().completeTask(acao.id, 300), 90, 'o tempo cronometrado vale mais que o previsto'); s().uncompleteTask(acao.id);
  assert.equal(s().completeTask(acao.id, 0.2), 60, 'cronômetro ligado por engano não conta');
  // À mão, na mesma subárea, continua um encargo comum; e a ação mudada de área também.
  const mao = s().addTask({ title: 'x', areaId: 'area-comunidade', subareaId: 'sub-comunidade-voluntariado', effortLevel: 3 }); assert.equal(s().completeTask(mao.id), 2);
  const outra = criar(s, { nome: 'y' }); s().updateTask(outra.id, { areaId: 'area-familia', subareaId: 'sub-familia-pais' }); assert.ok(s().completeTask(outra.id) < 20);
});

test('toda ação pronta vem com a área, o tempo e o esforço, e a própria pode ir para qualquer área menos a Comunidade', () => {
  const areas = lib.AREAS_TAMBEM.flatMap(grupo => grupo.areas.map(area => area.id)), elemento = id => lib.AREAS.find(area => area.id === id)?.elementId;
  for (const acao of lib.ACOES.flatMap(grupo => grupo.acoes)) {
    assert.ok(areas.includes(acao.tambem) && elemento(acao.tambem) !== 'agua', acao.nome);
    assert.ok(lib.TEMPOS.some(tempo => tempo.minutos === acao.minutos) && acao.esforco >= 1 && acao.esforco <= 5, acao.nome);
  }
  assert.equal(areas.length, lib.AREAS.filter(area => ['terra', 'fogo', 'ar', 'agua'].includes(area.elementId)).length - 1); assert.ok(!areas.includes('area-comunidade'));
});

test('com a segunda área o mesmo total se divide 70/30, nela e nos passos; desfazer devolve cada parte', () => {
  const s = loja(), xp = () => { const u = s().user; return { terra: u.xp_earth, agua: u.xp_water, fogo: u.xp_fire, ar: u.xp_air }; }, perto = (a, b) => assert.ok(Math.abs(a - b) < 0.001, `${a} ≠ ${b}`);
  const elemento = id => lib.AREAS.find(area => area.id === id)?.elementId;
  for (const id of ['area-natureza', 'area-comunicacao', 'area-lideranca', 'area-familia']) {
    const antes = xp(), acao = criar(s, { nome: 'Ação', tambem: id }), total = s().completeTask(acao.id), depois = xp(), el = elemento(id);
    const faisca = s().tasks.find(task => task.id === acao.id).completionXp;
    assert.deepEqual([total, faisca.amount], [30, 30]);
    perto(depois.agua - antes.agua, total * (el === 'agua' ? 1 : 0.7)); if (el !== 'agua') perto(depois[el] - antes[el] - (el === 'fogo' ? faisca.fireSpark : 0), total * 0.3); // a Faísca de Fogo é à parte, como em todo encargo
    assert.deepEqual(faisca.xpShares.map(parte => [parte.areaId, parte.subareaId]), [['area-comunidade', 'sub-comunidade-voluntariado'], [id, null]]);
    s().uncompleteTask(acao.id);
    for (const chave of Object.keys(antes)) perto(xp()[chave], antes[chave]);
  }
  // Num passo, a divisão é a do encargo.
  const inicio = xp(), pai = s().addTask(lib.encargoDaAcao({ nome: 'Mutirão', tambem: 'area-natureza' }));
  s().addTaskItem(pai.id, { title: 'Levar as mudas', baseValue: 10 });
  s().completeTaskItem(pai.id, s().tasks.find(task => task.id === pai.id).childItems[0].id);
  perto(xp().agua - inicio.agua, 8.4); perto(xp().terra - inicio.terra, 3.6);
  // Só o voluntariado divide: um encargo de outra área com segunda área continua inteiro na principal.
  const antes = xp(), outro = s().addTask({ title: 'Outro', areaId: 'area-familia', subareaId: 'sub-familia-pais', areaSecondaryId1: 'area-natureza', baseValue: 10 }), total = s().completeTask(outro.id);
  perto(xp().agua - antes.agua, total); perto(xp().terra, antes.terra);
});

test('combinadas em ordem de dia, feitas da mais nova para a mais antiga, e só as da subárea', () => {
  const s = loja(), por = (nome, dia) => s().addTask(lib.encargoDaAcao({ nome, dia }));
  por('Sem dia'); por('Mutirão', '2027-03-20'); const feita = por('Doar sangue', '2027-02-01'); s().addTask({ title: 'Pagar conta', areaId: 'area-financas' });
  assert.deepEqual(lib.acoesCombinadas(s().tasks).map(acao => [acao.nome, acao.dia]), [['Doar sangue', '2027-02-01'], ['Mutirão', '2027-03-20'], ['Sem dia', '']]);
  s().completeTask(feita.id);
  assert.deepEqual(lib.acoesFeitas(s().tasks).map(acao => acao.nome), ['Doar sangue']);
  assert.match(lib.acoesFeitas(s().tasks)[0].dia, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(lib.acoesCombinadas(s().tasks).length, 2);
});
