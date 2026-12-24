import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Comunidade (ADR-019): cada ação é um encargo comum em Voluntariado e paga exatamente como ele; nada próprio.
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

test('combinadas em ordem de dia, feitas da mais nova para a mais antiga, e só as da subárea', () => {
  const s = loja(), por = (nome, dia) => s().addTask(lib.encargoDaAcao({ nome, dia }));
  por('Sem dia'); por('Mutirão', '2027-03-20'); const feita = por('Doar sangue', '2027-02-01'); s().addTask({ title: 'Pagar conta', areaId: 'area-financas' });
  assert.deepEqual(lib.acoesCombinadas(s().tasks).map(acao => [acao.nome, acao.dia]), [['Doar sangue', '2027-02-01'], ['Mutirão', '2027-03-20'], ['Sem dia', '']]);
  s().completeTask(feita.id);
  assert.deepEqual(lib.acoesFeitas(s().tasks).map(acao => acao.nome), ['Doar sangue']);
  assert.match(lib.acoesFeitas(s().tasks)[0].dia, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(lib.acoesCombinadas(s().tasks).length, 2);
});
