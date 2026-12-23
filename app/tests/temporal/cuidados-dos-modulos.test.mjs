import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { webcrypto } from 'node:crypto';

// "A cada N dias, da última vez" dos módulos na linha "Desta semana" (ADR-009 §8): Espelho (ADR-024) e Boca (ADR-027).
// Os da Morada estão em tests/morada/morada-na-semana.test.mjs. Loja de verdade, sem navegador nem conta.
const out = await build({
  stdin: { contents: `
    export { useAppStore } from './src/stores/appStore';
    export { linhasDoPeriodo, VistaDoPeriodo } from './src/components/temporal/ListaDoPeriodo';
    export { alternarCuidadoDoModulo } from './src/components/temporal/cuidados-dos-modulos';
    export { periodOf, keyOf } from './src/lib/temporal/periodo';
    export { recurrenceMatchesDate } from './src/lib/temporal/recurrence';
    export { renderToStaticMarkup } from 'react-dom/server';
    export { createElement } from 'react';
    export { MemoryRouter } from 'react-router-dom';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent', loader: { '.css': 'empty' }, jsx: 'automatic',
  alias: { '@': `${process.cwd()}/src` }, define: { 'import.meta.env': '{}' },
});
const memory = new Map();
const storage = { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value), removeItem: key => memory.delete(key) };
const mod = { exports: {} };
new Function('require', 'module', 'exports', 'window', 'localStorage', 'crypto', out.outputFiles[0].text)(createRequire(import.meta.url), mod, mod.exports, { localStorage: storage }, storage, webcrypto);
const { useAppStore, linhasDoPeriodo, VistaDoPeriodo, alternarCuidadoDoModulo, periodOf, keyOf, recurrenceMatchesDate, renderToStaticMarkup, createElement: h, MemoryRouter } = mod.exports;
const s = () => useAppStore.getState();
const agora = new Date(), hoje = keyOf(agora), semana = periodOf('week', hoje);
/** O dia de hoje mais N: a loja só aceita marcar hoje como hoje, então as contas partem do dia de verdade. */
const dia = n => keyOf(new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + n, 12));
const linhas = (range = semana) => linhasDoPeriodo(s().tasks, s().habits, range, hoje, s().espelhoItens);
const linha = (titulo, range) => linhas(range).find(item => item.titulo === titulo);
/** O toque na linha, como a tela faz. */
const tocar = titulo => alternarCuidadoDoModulo(linha(titulo), hoje, s());
const conclusoes = titulo => s().habits.find(item => item.title === titulo).completions;
const desenhar = () => renderToStaticMarkup(h(MemoryRouter, null, h(VistaDoPeriodo, { range: semana, today: hoje, linhas: linhas(), onAlternar: () => {} })));

test('Espelho, em casa: a manutenção espera na lista da semana e a linha conclui pela ação do módulo', () => {
  s().addManutencaoDoCatalogo('aparar-a-barba', dia(-10));
  const habit = s().habits.find(item => item.title === 'Aparar a barba');
  assert.equal(recurrenceMatchesDate(habit, agora), false, 'nunca é "do dia": sem a linha, não aparece em lugar nenhum');
  assert.ok(linha('Aparar a barba'), 'venceu: espera na lista (ADR-024)');
  assert.match(linha('Aparar a barba').meta, /^Espelho · a cada 7 dias, da última vez · desde \d\d\/\d\d, sem custo$/);
  assert.match(desenhar(), /aria-label="Concluir Aparar a barba"/);

  const antes = s().user.xp_earth;
  assert.equal(tocar('Aparar a barba'), null);
  assert.deepEqual(conclusoes('Aparar a barba').map(item => [item.dateKey, item.xpAwarded]), [[hoje, 5]], 'base 5, a mesma do "Fiz" do Espelho');
  assert.equal(s().user.xp_earth - antes, 5);
  assert.equal(linha('Aparar a barba').feito, true);
  tocar('Aparar a barba');
  assert.equal(conclusoes('Aparar a barba').length, 0, 'tocar de novo desfaz a de hoje');
  assert.equal(s().user.xp_earth, antes);
});

test('Espelho, com profissional: só o "Fui" paga, então a linha leva ao Espelho', () => {
  s().addManutencaoDoCatalogo('corte-de-cabelo', dia(-40));
  assert.match(desenhar(), /aria-label="Abrir o Espelho: Corte de cabelo"/);
  assert.equal(tocar('Corte de cabelo').rota, '/espelho');
  assert.equal(conclusoes('Corte de cabelo').length, 0, 'nada foi concluído');
});

test('a troca da escova não entra na semana: é só um aviso na Boca, mesmo atrasada (Matheus, 23/12/2026)', () => {
  s().addManutencaoDoCatalogo('troca-da-escova', dia(-120));
  const { titulo } = s().espelhoItens.find(item => item.tipo === 'troca-da-escova');
  assert.ok(s().habits.some(item => item.title === titulo), 'o ciclo continua, com o relógio da Boca');
  assert.equal(linha(titulo), undefined);
});

test('Boca: a troca do alinhador aparece, conclui e desfaz pela linha', () => {
  s().ligarTrocaDoAlinhador(14, hoje);
  assert.match(linha('Trocar o alinhador').meta, /^Boca · a cada 14 dias, da última vez · vence hoje$/);
  tocar('Trocar o alinhador');
  assert.equal(conclusoes('Trocar o alinhador').length, 1);
  tocar('Trocar o alinhador');
  assert.equal(conclusoes('Trocar o alinhador').length, 0);
});

test('o que ainda não vence fica na semana dele, e o arquivado sai mesmo se estava atrasado', () => {
  s().addManutencaoDoCatalogo('unha-da-mao', hoje);
  assert.equal(linha('Unha da mão'), undefined);
  assert.match(linha('Unha da mão', periodOf('week', dia(14))).meta, /vence /);
  s().addManutencaoDoCatalogo('unha-do-pe', dia(-60));
  assert.ok(linha('Unha do pé'));
  s().arquivarManutencao(s().espelhoItens.find(item => item.tipo === 'unha-do-pe').id, true);
  assert.equal(linha('Unha do pé'), undefined, 'arquivar tira do dia a dia');
});

test('os outros módulos continuam com a contagem deles', () => {
  s().addHabit({ title: 'Frasco da Botica', elementId: 'terra', sourceModule: 'modulo_botica', sourceRefId: 'x', recurrenceType: 'INTERVAL', recurrenceConfig: { everyDays: 30, anchor: dia(-3), fromLast: true } });
  assert.equal(linha('Frasco da Botica'), undefined, 'ADR-009: a Botica tem contagem própria');
});

test('Bestiário: o cuidado de cada bicho é uma linha, conclui pela ação do módulo e paga base 5 por bicho', () => {
  const [nina, rex] = ['Nina', 'Rex'].map(apelido => s().addBicho({ apelido, especie: 'gato' }, []));
  s().addCuidadoDoBicho([nina, rex], { titulo: 'Antipulgas', cadaDias: 30, ultimaVez: dia(-33) });
  assert.match(linha('Antipulgas · Nina').meta, /^Bestiário · a cada 30 dias, da última vez · desde/);
  const antes = s().user.xp_water;
  assert.equal(tocar('Antipulgas · Nina'), null);
  tocar('Antipulgas · Rex');
  assert.equal(s().user.xp_water - antes, 10);
  assert.equal(linha('Antipulgas · Nina').feito, true);
  tocar('Antipulgas · Nina');
  assert.equal(s().user.xp_water - antes, 5, 'tocar de novo desfaz só o dela');
  s().guardarBicho(rex, true);
  assert.equal(linha('Antipulgas · Rex')?.feito ?? true, true, 'bicho guardado não deixa nada pendente');
});
