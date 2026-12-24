import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Comunidade (ADR-019): cada ação é um encargo comum em Voluntariado, com o mesmo total dele; com uma segunda área, o total se divide 70/30.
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

test('paga como o mesmo encargo feito à mão, e desfazer devolve tudo', () => {
  const s = loja(), mao = loja();
  assert.throws(() => lib.encargoDaAcao({ nome: ' ' }), /qual é a ação/); assert.throws(() => lib.encargoDaAcao({ nome: 'x', dia: 'sábado' }), /dia/);
  const antes = pontos(s), acao = s().addTask(lib.encargoDaAcao({ nome: ' Plantar  na praça ', onde: 'Praça da matriz', nota: 'levar luva' }));
  assert.deepEqual([acao.title, acao.description, acao.elementId], ['Plantar na praça', 'Praça da matriz · levar luva', 'agua']);
  assert.deepEqual(pontos(s), antes, 'combinar não paga');
  const igual = mao().addTask({ title: 'Plantar na praça', areaId: 'area-comunidade', subareaId: 'sub-comunidade-voluntariado' });
  s().completeTask(acao.id); mao().completeTask(igual.id);
  assert.deepEqual(pontos(s), pontos(mao)); assert.notDeepEqual(pontos(s), antes);
  s().uncompleteTask(acao.id); assert.deepEqual(pontos(s), antes);
});

test('com a segunda área o mesmo total se divide 70/30, nela e nos passos; desfazer devolve cada parte', () => {
  const s = loja(), xp = () => { const u = s().user; return { terra: u.xp_earth, agua: u.xp_water, fogo: u.xp_fire, ar: u.xp_air }; }, perto = (a, b) => assert.ok(Math.abs(a - b) < 0.001, `${a} ≠ ${b}`);
  const elemento = id => lib.AREAS.find(area => area.id === id)?.elementId;
  assert.ok(lib.TAMBEM.every(area => ['terra', 'fogo', 'ar'].includes(elemento(area.id))), 'nenhuma de Água');
  assert.ok(lib.ACOES.flatMap(grupo => grupo.acoes).every(acao => !acao.tambem || lib.TAMBEM.some(area => area.id === acao.tambem)));
  for (const { id } of lib.TAMBEM) {
    const antes = xp(), acao = s().addTask({ ...lib.encargoDaAcao({ nome: 'Ação', tambem: id }), baseValue: 10 }), total = s().completeTask(acao.id), depois = xp(), el = elemento(id);
    const faisca = s().tasks.find(task => task.id === acao.id).completionXp;
    assert.deepEqual([total, faisca.amount], [12, 12]);
    perto(depois.agua - antes.agua, total * 0.7); perto(depois[el] - antes[el] - (el === 'fogo' ? faisca.fireSpark : 0), total * 0.3); // a Faísca de Fogo é à parte, como em todo encargo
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
