import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// Maré, fase 2: o mês, o que mais aparece, os motivos por tipo de dia, os cruzamentos e a Lua. Tudo só leitura.
const out = await build({ stdin: { contents: `export * from './src/lib/mare/padroes'; export * from './src/lib/mare/registros';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const m = mod.exports;

let n = 0;
const reg = (dia, valor, extra = {}) => ({ id: `r${n++}`, registradoEm: `${dia}T15:00:00.000Z`, dia, tipo: 'dia', valor, energia: null, emocoes: [], motivos: [], ...extra });
const dia = d => `2026-12-${String(d).padStart(2, '0')}`;

test('o mês vem em semanas de domingo a sábado, com os dias de fora marcados e o humor de cada dia', () => {
  const semanas = m.mesDe([reg(dia(9), 2), reg(dia(9), 3), reg(dia(10), -1)], 2026, 11);
  assert.equal(semanas.length, 5);
  assert.ok(semanas.every(semana => semana.length === 7));
  const celulas = semanas.flat();
  assert.deepEqual([celulas[0].dia, celulas[0].doMes], ['2026-11-29', false], 'dezembro de 2026 começa numa terça');
  assert.equal(celulas.filter(item => item.doMes).length, 31);
  const nove = celulas.find(item => item.dia === dia(9));
  assert.deepEqual([nove.valor, nove.registros], [3, 2], '2,5 arredonda para cima');
  assert.equal(celulas.find(item => item.dia === dia(11)).valor, null);
});

test('emoções e motivos mais frequentes, na janela pedida', () => {
  const lista = [reg(dia(1), 1, { emocoes: ['calmo', 'grato'], motivos: ['familia'] }), reg(dia(2), 1, { emocoes: ['calmo'], motivos: ['familia', 'sono'] }),
    reg(dia(3), -1, { emocoes: ['cansado'], motivos: ['sono'] })];
  assert.deepEqual(m.emocoesMaisFrequentes(lista).map(i => [i.nome, i.vezes]), [['Calmo', 2], ['Cansado', 1], ['Grato', 1]]);
  assert.deepEqual(m.motivosMaisFrequentes(lista, 1).map(i => [i.nome, i.vezes]), [['Família', 2]]);
  const recentes = m.naJanela(lista, new Date(2026, 11, 3, 12), 2);
  assert.deepEqual(recentes.map(i => i.dia), [dia(2), dia(3)]);
  assert.equal(m.naJanela(lista, new Date(2026, 11, 3, 12)).length, 3);
});

test('motivos dos dias agradáveis e dos desagradáveis; o dia neutro fica de fora', () => {
  const lista = [reg(dia(1), 2, { motivos: ['familia'] }), reg(dia(2), -2, { motivos: ['trabalho', 'sono'] }), reg(dia(3), -1, { motivos: ['trabalho'] }), reg(dia(4), 0, { motivos: ['clima'] })];
  const r = m.motivosPorTipoDeDia(lista);
  assert.deepEqual([r.diasAgradaveis, r.diasDesagradaveis], [1, 2]);
  assert.deepEqual(r.agradaveis.map(i => i.id), ['familia']);
  assert.deepEqual(r.desagradaveis.map(i => [i.id, i.vezes]), [['trabalho', 2], ['sono', 1]]);
});

test('cruzamento só aparece com dias suficientes dos dois lados e diz a diferença, sem afirmar causa', () => {
  const dias = [1, 2, 3, 4, 5, 6];
  const lista = dias.map(d => reg(dia(d), d <= 3 ? 2 : -1));
  const treino = new Set([dia(1), dia(2), dia(3)]);
  const [r] = m.cruzamentos(lista, [{ id: 'treino', nome: 'Treinar', dias: treino }]);
  assert.deepEqual([r.diasCom, r.diasSem, r.mediaCom, r.mediaSem, r.diferenca], [3, 3, 2, -1, 3]);
  assert.deepEqual(m.cruzamentos(lista, [{ id: 'x', nome: 'X', dias: new Set([dia(1), dia(2)]) }]), [], 'dois dias não bastam');
  assert.deepEqual(m.cruzamentos(lista, [{ id: 'y', nome: 'Y', dias: new Set() }]), [], 'nenhum dia com a atividade');
});

test('humor por fase da Lua: só fases com dias suficientes, e a fase vem de quem pergunta', () => {
  const lista = [1, 2, 3, 4].map(d => reg(dia(d), d));
  const fase = data => data.getDate() <= 3 ? { name: 'Lua Cheia', icon: 'C' } : { name: 'Lua Nova', icon: 'N' };
  const r = m.humorPorFaseDaLua(lista, fase);
  assert.deepEqual(r.map(i => [i.nome, i.dias, i.media]), [['Lua Cheia', 3, 2]]);
});

test('padrões de energia: quadrantes e cruzamentos só com os dias que informaram a energia', () => {
  const { quadrantes, cruzamentosDeEnergia, energiaDoDia } = m;
  const r = (dia, valor, energia) => ({ id: dia + valor, registradoEm: dia + 'T12:00:00', dia, tipo: 'dia', valor, energia, emocoes: [], motivos: [] });
  assert.equal(quadrantes([r('2026-12-01', -2, 3), r('2026-12-02', 1, null)]), null, 'abaixo do mínimo');
  const q = quadrantes([r('2026-12-01', -2, 3), r('2026-12-02', -2, -3), r('2026-12-03', 2, 0), r('2026-12-04', 2, null)]);
  assert.equal(q.total, 3);
  assert.deepEqual(q.porLado.desagradavel, { baixa: 1, media: 0, alta: 1 });
  assert.equal(q.porLado.agradavel.media, 1);
  assert.equal(energiaDoDia([r('2026-12-04', 2, null)], '2026-12-04'), null);
  const regs = ['01', '02', '03', '04', '05', '06'].map((d, i) => r('2026-12-' + d, 0, i < 3 ? 3 : -3));
  const [c] = cruzamentosDeEnergia(regs, [{ id: 'treino', nome: 'Treino', dias: new Set(['2026-12-01', '2026-12-02', '2026-12-03']) }]);
  assert.deepEqual([c.mediaCom, c.mediaSem], [3, -3]);
});
