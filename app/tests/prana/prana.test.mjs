import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Prana (ADR-040; Matheus, 26/12/2026): o que enche, o que gasta e os cuidados. Calculado, nunca salvo, e sem efeito nos pontos.
const out = await build({ stdin: { contents: `export * from './src/lib/prana/prana'; export { REFEICOES_PADRAO } from './src/lib/alimentacao/dia';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;

const D1 = '2027-01-04', D2 = '2027-01-05', D3 = '2027-01-06';
const em = (dia, hora = 12, minuto = 0) => { const [a, m, d] = dia.split('-').map(Number); return new Date(a, m - 1, d, hora, minuto); };
const vazio = () => ({ habits: [], tasks: [], sleepEntries: [], foodEntries: [], refeicoes: lib.REFEICOES_PADRAO, altarRegistros: [], chakras: [], arcadiaRegistros: [] });
const noite = (dia, minutos, fim = em(dia, 7)) => ({ id: `n-${dia}`, tipo: 'noite', dia, minutos, metaMinutos: 480, fim: fim.toISOString() });
const ciclo = (id, extra, feitas) => ({ id, title: id, areaId: 'area-profissao', subareaId: null, effortLevel: 1, plannedTimeMinutes: 0, childHabits: [], ...extra,
  completions: feitas.map(([dia, minutos, mais]) => ({ id: `${id}-${dia}`, habitId: id, completionDate: em(dia), dateKey: dia, timeSpentMinutes: minutos, ...mais })) });
const respirar = (dia, minutos, pratica = 'respiracao') => ({ id: `r-${dia}-${pratica}-${minutos}`, kind: 'feito', dia, nome: 'x', pratica, minutos });
const agua = goles => ({ id: 'agua', title: 'Água', sourceModule: 'modulo_hidratacao', completions: [], childHabits: [], dailyTracking: { target: 2000, unit: 'ml' }, dailyEntries: goles.map(([dia, quantity], i) => ({ id: `a${i}`, dateKey: dia, quantity, unit: 'ml', target: 2000, recordedAt: em(dia).toISOString() })) });
const refeicoes = (dia, quantas) => lib.REFEICOES_PADRAO.filter(item => item.principal).slice(0, quantas).map(item => ({ id: `${dia}-${item.id}`, dia, refeicaoId: item.id, origem: 'rapido' }));
/** O dia `desde` fechado: olha do meio do dia seguinte. */
const fechado = (fontes, desde = D1) => lib.diasDoPrana(fontes, em(D3), desde)[0];
const linha = (dia, id) => dia.enche.find(item => item.id === id);
const perto = (valor, esperado) => assert.ok(Math.abs(valor - esperado) < 0.01, `${valor} em vez de ${esperado}`);

test('o dia comum do documento: 28 que enche, 86 que gasta', () => {
  const fontes = { ...vazio(), sleepEntries: [noite(D1, 480)], foodEntries: refeicoes(D1, 3), altarRegistros: [respirar(D1, 3)],
    habits: [agua([[D1, 2000]]), ciclo('trabalho', { effortLevel: 3 }, [[D1, 480]]), ciclo('treino', { effortLevel: 4, sourceModule: 'modulo_treino' }, [[D1, 60]]), ciclo('estudo', { effortLevel: 2 }, [[D1, 60]]), ciclo('leves', {}, [[D1, 30]])] };
  const dia = fechado(fontes);
  perto(dia.enche.slice(1).reduce((s, i) => s + i.valor, 0), 28);
  perto(dia.acordado.valor + dia.gasta.reduce((s, i) => s + i.valor, 0), 86);
  perto(dia.valor, 42);
  assert.deepEqual(dia.gasta.map(item => item.nome), ['trabalho', 'treino', 'estudo', 'leves'], 'o que mais gastou vem primeiro');
  assert.ok(dia.enche.every(item => !item.suposto));
});

test('o tempo pesa, não a quantidade: vinte tarefas curtas não zeram o dia, e tempo igual gasta igual', () => {
  const curtas = { ...vazio(), tasks: Array.from({ length: 20 }, (_, i) => ({ id: `t${i}`, title: 't', isCompleted: true, completedAt: em(D1), actualTimeMinutes: 5, effortLevel: 1, childItems: [] })) };
  const uma = { ...vazio(), tasks: [{ id: 't', title: 't', isCompleted: true, completedAt: em(D1), actualTimeMinutes: 100, effortLevel: 1, childItems: [] }] };
  perto(fechado(curtas).valor, fechado(uma).valor); assert.ok(fechado(curtas).valor > 80);
});

test('o sono é a maior recarga, na proporção da meta', () => {
  const maior = Object.entries(lib.TETO).sort((a, b) => b[1] - a[1])[0]; assert.equal(maior[0], 'sono');
  perto(linha(fechado({ ...vazio(), sleepEntries: [noite(D1, 300)] }), 'sono').valor, 37.5);
  perto(linha(fechado({ ...vazio(), sleepEntries: [noite(D1, 700)] }), 'sono').valor, 60);
});

test('respirar tem limite por dia, soma Altar, Sopro e Chakras, e a prática forte não rende mais', () => {
  const dia = fechado({ ...vazio(), altarRegistros: [respirar(D1, 4), respirar(D1, 3, 'nidra')], chakras: [{ tipo: 'pratica', dia: D1, minutos: 2 }, { id: 'leitura' }] });
  perto(linha(dia, 'respiracao').valor, 9);
  perto(linha(fechado({ ...vazio(), altarRegistros: [respirar(D1, 90)] }), 'respiracao').valor, 15);
});

test('sol, natureza e lazer enchem; ciclo numa área de descanso enche em vez de gastar', () => {
  const dia = fechado({ ...vazio(), arcadiaRegistros: [{ id: 'l', kind: 'momento', dia: D1, minutos: 30 }], habits: [ciclo('Trilha', { areaId: 'area-natureza', effortLevel: 4 }, [[D1, 12]]), ciclo('Meditar', { areaId: 'area-espiritualidade', subareaId: 'sub-espiritualidade-meditacao' }, [[D1, 10]])] });
  perto(linha(dia, 'lazer').valor, 7); perto(linha(dia, 'respiracao').valor, 10); assert.equal(dia.gasta.length, 0);
  perto(linha(fechado({ ...vazio(), altarRegistros: [respirar(D1, undefined, 'banho-sol')] }), 'lazer').valor, 5);
});

test('o que não foi anotado vale um dia normal, e nem jejum nem dia vazio descontam', () => {
  const dia = fechado(vazio());
  perto(linha(dia, 'sono').valor, 60); perto(linha(dia, 'comida').valor, 15); perto(linha(dia, 'agua').valor, 10);
  assert.ok(['sono', 'comida', 'agua'].every(id => linha(dia, id).suposto)); perto(dia.valor, 93);
  assert.equal(lib.diasDoPrana(vazio(), em(D3), D1).length, 3);
  const jejum = fechado({ ...vazio(), foodEntries: [{ id: 'j', dia: D1, refeicaoId: 'almoco', origem: 'nao_comi' }] });
  assert.ok(jejum.gasta.length === 0 && linha(jejum, 'comida').valor >= 0);
});

test('hoje, quem usa o módulo vê subir a cada registro', () => {
  const base = { ...vazio(), habits: [agua([[D1, 2000]])] }, com = { ...vazio(), habits: [agua([[D1, 2000], [D2, 500]])] };
  const hoje = fontes => lib.diasDoPrana(fontes, em(D2, 15), D1).at(-1);
  perto(linha(hoje(base), 'agua').valor, 0); perto(linha(hoje(com), 'agua').valor, 2.5);
  assert.ok(lib.encheuAnotado(hoje(com)) > lib.encheuAnotado(hoje(base)));
  perto(hoje(com).acordado.valor, 16);
});

test('de madrugada, sem noite anotada, o sono ainda não entrou', () => {
  const [ontem, hoje] = lib.diasDoPrana({ ...vazio(), habits: [ciclo('t', { effortLevel: 4 }, [[D1, 600]])] }, em(D2, 2), D1);
  perto(hoje.valor, ontem.valor); perto(linha(hoje, 'sono').valor, 0);
});

test('nunca sai de 0 a 100, e antes da regra a barra fica cheia', () => {
  const pesado = fechado({ ...vazio(), habits: [ciclo('t', { effortLevel: 5 }, [[D1, 900]])] }); assert.equal(pesado.valor, 0);
  for (const dia of lib.diasDoPrana(vazio(), em(D3), D1)) assert.ok(dia.valor >= 0 && dia.valor <= 100);
  assert.equal(lib.diasDoPrana(vazio(), em('2026-12-01')).length, 0);
});

test('passos não contam duas vezes com o pai, em encargo e em ciclo', () => {
  const task = { id: 'p', title: 'p', isCompleted: true, completedAt: em(D1), actualTimeMinutes: 60, effortLevel: 1, childItems: [{ id: 'a', title: 'a', isCompleted: true, actualTimeMinutes: 30, effortLevel: 1, childItems: [] }, { id: 'b', title: 'b', isCompleted: false, plannedTimeMinutes: 90, childItems: [] }] };
  perto(fechado({ ...vazio(), tasks: [task] }).gasta.reduce((s, i) => s + i.minutos, 0), 30);
  const pai = ciclo('pai', { childHabits: [ciclo('passo', {}, [[D1, 20]])] }, [[D1, 20]]);
  perto(fechado({ ...vazio(), habits: [pai] }).gasta.reduce((s, i) => s + i.minutos, 0), 20);
});

test('no app: concluir gasta, desfazer devolve, e nada muda no que é salvo nem nos pontos', () => {
  const f = fixture(), s = () => f.core.getState(), agora = new Date(), hoje = lib.diasDoPrana(vazio(), agora).at(-1)?.dia;
  assert.ok(hoje);
  const fontes = () => ({ ...vazio(), habits: s().habits, tasks: s().tasks, altarRegistros: s().altarRegistros, chakras: s().leiturasDosChakras });
  const minutos = () => lib.diasDoPrana(fontes(), new Date()).at(-1).gasta.reduce((soma, item) => soma + item.minutos, 0);
  const antes = minutos(), salvo = s().user.pranaLevel;
  const id = s().addTask({ title: 'Arrumar', areaId: 'area-casa', elementId: 'terra', effortLevel: 3, baseValue: 5 })?.id ?? s().tasks.find(item => item.title === 'Arrumar').id;
  s().completeTask(id, 60); assert.equal(minutos() - antes, 60);
  s().uncompleteTask(id); assert.equal(minutos(), antes);
  const xp = JSON.stringify([s().user.xp_earth, s().user.xp_water, s().user.xp_fire, s().user.xp_air]);
  lib.diasDoPrana(fontes(), new Date());
  assert.equal(JSON.stringify([s().user.xp_earth, s().user.xp_water, s().user.xp_fire, s().user.xp_air]), xp); assert.equal(s().user.pranaLevel, salvo);
});
