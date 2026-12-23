import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { webcrypto } from 'node:crypto';

// Morada (ADR-026) na linha "Desta semana", em Ciclos e no Temporal: os cuidados "a cada N dias, da última vez", o prazo por uso
// (`dueBy`) e as listas de limpeza com ritmo "a cada N dias". Loja de verdade, sem navegador nem conta.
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
const cuidadoDe = bem => s().moradaItens.find(item => item.kind === 'cuidado' && item.paiId === bem.id);
const detalhes = cuidado => s().moradaRegistros.filter(item => item.kind === 'historico' && item.paiId === cuidado.id);

test('o cuidado que venceu espera na semana e conclui pelo "Fiz" da Morada, com a base 5 de sempre', () => {
  const ar = s().addBem({ nome: 'Ar da sala', tipo: 'ar-condicionado', cuidados: [{ titulo: 'Limpar o filtro', cadaDias: 90, ultimaVez: dia(-93) }] });
  const titulo = 'Limpar o filtro · Ar da sala', cuidado = cuidadoDe(ar);
  assert.equal(recurrenceMatchesDate(s().habits.find(item => item.title === titulo), agora), false, 'nunca é "do dia": sem a linha, não aparece em lugar nenhum');
  assert.ok(linha(titulo), 'ADR-026: entra na Lista Diária');
  assert.match(linha(titulo).meta, /^Morada · a cada 90 dias, da última vez · desde \d\d\/\d\d, sem custo$/);

  const antes = s().user.xp_earth;
  assert.equal(tocar(titulo), null);
  assert.deepEqual(conclusoes(titulo).map(item => [item.dateKey, item.xpAwarded]), [[hoje, 5]]);
  assert.equal(s().user.xp_earth - antes, 5);
  assert.deepEqual(detalhes(cuidado).map(item => [item.dia, item.quem]), [[hoje, 'eu']], 'o histórico do bem também sabe');

  // Feito, a próxima cai em outra semana: a linha fica riscada nesta e o toque desfaz.
  assert.equal(linha(titulo).feito, true);
  assert.match(linha(titulo).meta, /feito em .* · próxima /);
  assert.equal(tocar(titulo), null);
  assert.equal(conclusoes(titulo).length, 0);
  assert.equal(detalhes(cuidado).length, 0);
  assert.equal(s().user.xp_earth, antes);
});

test('desfazer pela linha não apaga o que a pessoa contou: leva à Morada', () => {
  const filtro = s().addBem({ nome: 'Filtro', tipo: 'filtro', cuidados: [{ titulo: 'Trocar o refil', cadaDias: 180, ultimaVez: dia(-180) }] });
  const cuidado = cuidadoDe(filtro);
  s().fazerCuidado(cuidado.id, { quem: 'profissional', onde: 'Loja X', valor: 9000 });
  const volta = tocar('Trocar o refil · Filtro');
  assert.equal(volta.rota, '/morada');
  assert.match(volta.aviso, /histórico/);
  assert.equal(detalhes(cuidado)[0].valor, 9000);
  assert.equal(conclusoes('Trocar o refil · Filtro').length, 1);
});

test('o prazo por uso (dueBy) traz o cuidado para a semana, e a linha lembra da leitura', () => {
  const carro = s().addBem({ nome: 'Carro', tipo: 'carro', cuidados: [{ titulo: 'Trocar o óleo', cadaDias: 365, ultimaVez: dia(-100), cadaUso: 10000, usoNaUltimaVez: 40000 }] });
  const titulo = 'Trocar o óleo · Carro', cuidado = cuidadoDe(carro);
  assert.equal(linha(titulo), undefined, 'pelo tempo, faltam 265 dias');
  s().registrarUsoDoBem(carro.id, { dia: dia(-1), valor: 49800 });
  s().acertarUsoDaMorada([]);
  assert.match(linha(titulo).meta, /^Morada · pelo uso · vence hoje$/);
  const volta = tocar(titulo);
  assert.equal(conclusoes(titulo).length, 1);
  assert.match(volta.aviso, /leitura/);
  assert.equal(volta.rota, '/morada');
  s().fazerCuidado(cuidado.id, { quem: 'eu', uso: 49900 });
  assert.equal(conclusoes(titulo).length, 1, 'a leitura entra depois, sem pagar de novo');
  assert.equal(detalhes(cuidado)[0].uso, 49900);
});

test('lista de limpeza "a cada N dias": aparece, abre a Morada e só a faxina paga', () => {
  const lista = s().addLista({ titulo: 'Banheiro', esforco: 2, itens: ['Pia', 'Box'], ritmo: { tipo: 'cada', cadaDias: 30 } });
  assert.match(linha('Banheiro').meta, /^Morada · a cada 30 dias, da última vez · vence hoje$/);
  assert.match(desenhar(), /aria-label="Abrir a Morada: Banheiro"/);
  const antes = s().user.totalScore;
  assert.deepEqual(tocar('Banheiro'), { rota: '/morada' }, 'sem ?lista=, que ligaria o cronômetro');
  assert.equal(conclusoes('Banheiro').length, 0);
  assert.equal(s().user.totalScore, antes);
  s().registrarFaxina(lista.id, { dia: hoje, minutos: 0, marcados: [lista.itens[0].id] });
  assert.equal(linha('Banheiro').feito, true);
  assert.deepEqual(tocar('Banheiro'), { rota: '/morada' }, 'nem para desfazer: a linha não apaga a faxina');
  assert.equal(conclusoes('Banheiro').length, 1);
});

test('lista sem ritmo, bem arquivado e cuidado tirado não esperam na semana', () => {
  s().addLista({ titulo: 'Sem ritmo', esforco: 1, itens: ['Item'] });
  assert.equal(linha('Sem ritmo'), undefined);
  const caixa = s().addBem({ nome: 'Caixa', tipo: 'caixa-dagua', cuidados: [{ titulo: 'Limpar', cadaDias: 180, ultimaVez: dia(-300) }] });
  assert.ok(linha('Limpar · Caixa'));
  s().arquivarBem(caixa.id, true);
  assert.equal(linha('Limpar · Caixa'), undefined);
  s().arquivarBem(caixa.id, false);
  assert.ok(linha('Limpar · Caixa'));
  s().removerCuidado(cuidadoDe(caixa).id);
  assert.equal(linha('Limpar · Caixa'), undefined);
});
