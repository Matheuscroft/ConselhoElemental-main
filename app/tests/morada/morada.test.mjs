import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';

// Morada (ADR-026), fase 1: a conta B das listas, as travas, o relógio "da última vez", o ciclo por lista e por cuidado, os recados e dois aparelhos.
const out = await build({ stdin: { contents: `export * from './src/lib/morada/pontos'; export * from './src/lib/morada/tipos'; export * from './src/lib/morada/registros'; export * from './src/lib/morada/cuidados';
  export * from './src/lib/temporal/ultima-vez'; export { recadosDaMorada } from './src/lib/recados/fontes/morada'; export { recadosDe } from './src/lib/recados/fontes/index';
  export * from './src/lib/sync/record-sync'; export * from './src/lib/sync/sync-transport'; export { recordsFaithfully, SYNC_TABLES } from './src/lib/sync/records';
  export { recordedShares } from './src/lib/cycles/area-split'; export { encodeCore, decodeCore } from './src/lib/domain/format2'; export { AREAS_WITH_SUBAREAS } from './src/constants/areas-with-subareas';
  export { MODULOS_DE_RECADO } from './src/lib/recados/tipos';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const centavos = valor => Math.round(valor * 100);

// Dias no passado: os testes não dependem do dia em que rodam.
const INICIO = '2026-01-01', DIA = '2026-03-04', OUTRO = '2026-03-05';
const terra = s => s().user.xp_earth, agua = s => s().user.xp_water, fogo = s => s().user.xp_fire, ar = s => s().user.xp_air;
const total = s => terra(s) + agua(s) + fogo(s) + ar(s);

function casa(f = fixture()) {
  const s = () => f.core.getState();
  return { f, s };
}
/** Uma lista com `itens` itens e esforço `esforco`, cadastrada em janeiro para aceitar faxinas de março. */
function lista(s, f, { itens = 8, esforco = 3, ritmo } = {}) {
  const feita = s().addLista({ titulo: 'Cozinha', comodo: 'Cozinha', esforco, itens: Array.from({ length: itens }, (_, i) => `Item ${i + 1}`), ritmo });
  f.core.setState(state => ({ moradaItens: state.moradaItens.map(item => item.id === feita.id ? { ...item, cadastro: INICIO } : item) }));
  return s().moradaItens.find(item => item.id === feita.id);
}
const cicloDaLista = (s, id) => s().habits.find(habit => habit.id === `morada-lista-${id}`);
const cicloDoCuidado = (s, id) => s().habits.find(habit => habit.id === `morada-cuidado-${id}`);
const idsDe = lista => lista.itens.map(item => item.id);

// ---------- A conta B (aprovada por Matheus em 20/12/2026) ----------

test('conta B: os três exemplos aprovados (12, 32 e 70 pontos)', () => {
  assert.equal(lib.pontosDaFaxina(3, 10, 2).total, 12, '3 itens, 10 min, esforço 2 = 3 + 5 × 1,5 × 1,2');
  assert.equal(lib.pontosDaFaxina(8, 45, 3).total, 32, '8 itens, 45 min, esforço 3 = 8 + 5 × 3,2 × 1,5');
  assert.equal(lib.pontosDaFaxina(25, 180, 4).total, 70, '25 itens, 3 h, esforço 4 = 25 + 5 × 4,5 × 2');
});

test('sem cronômetro só os itens pagam; sem item nada paga', () => {
  assert.deepEqual(plain(lib.pontosDaFaxina(6, 0, 4)), { marcados: 6, pagos: 6, minutos: 0, dosItens: 6, doTempo: 0, total: 6, noTeto: false });
  assert.equal(lib.pontosDaFaxina(0, 60, 3).total, 0);
  assert.equal(lib.pontosDaFaxina(5, 30, 9).total, 0, 'esforço desconhecido não paga');
});

test('trava: com cronômetro, no máximo 1 item pago a cada 2 minutos', () => {
  assert.equal(lib.itensPagos(10, 6), 3);
  assert.equal(lib.itensPagos(10, 1), 0, 'menos de 2 minutos cronometrados não paga item');
  assert.equal(lib.itensPagos(2, 90), 2, 'a trava só corta, nunca soma');
  assert.equal(lib.itensPagos(10, 0), 10, 'sem cronômetro a trava não se aplica');
  // 12 itens em 10 minutos: só 5 pagam; a régua do tempo continua valendo os 10 minutos.
  const conta = lib.pontosDaFaxina(12, 10, 2);
  assert.equal(conta.pagos, 5);
  assert.equal(conta.total, 5 + 5 * 1.5 * 1.2);
  assert.equal(lib.pontosDaFaxina(5, 1, 2).total, 0, 'cronômetro ligado sem item pago não rende tempo');
});

test('teto por esforço do capítulo 02 §2.4 sobre o total', () => {
  assert.deepEqual(plain(lib.TETO_POR_ESFORCO), { 1: 10, 2: 25, 3: 50, 4: 100, 5: 200 });
  const alta = lib.pontosDaFaxina(60, 0, 2);
  assert.equal(alta.total, 25);
  assert.equal(alta.noTeto, true);
  assert.equal(lib.pontosDaFaxina(25, 0, 2).noTeto, false);
  assert.equal(lib.pontosDaFaxina(200, 0, 5).total, 200);
});

test('a faxina vai 100% para a subárea da lista, em Terra › Casa & Ambiente', () => {
  const casaDoCatalogo = lib.AREAS_WITH_SUBAREAS.find(area => area.id === 'area-casa');
  assert.equal(casaDoCatalogo.elementId, 'terra');
  for (const opcao of lib.SUBAREAS_DA_LISTA) assert.ok(casaDoCatalogo.subareas.some(sub => sub.id === opcao.id), opcao.id);
  assert.deepEqual(plain(lib.dividirFaxina(32, 'sub-casa-limpeza')), [{ areaId: 'area-casa', subareaId: 'sub-casa-limpeza', elementId: 'terra', xp: 32 }]);
  assert.deepEqual(plain(lib.dividirFaxina(0, 'sub-casa-limpeza')), []);
});

test('morada-v1: uma parcela só é aceita nesta regra', () => {
  const parcela = [{ areaId: 'area-casa', subareaId: 'sub-casa-limpeza', elementId: 'terra', xp: 12 }];
  assert.equal(lib.recordedShares({ xpAwarded: 12, xpShares: parcela, xpRuleset: 'morada-v1' })?.length, 1);
  assert.equal(lib.recordedShares({ xpAwarded: 12, xpShares: parcela }), null, 'sem a regra, uma parcela continua incompatível');
});

// ---------- O relógio "da última vez" (peça compartilhada com o Espelho) ----------

test('relógio: último há N dias e próximo por volta do dia', () => {
  const r = lib.relogioDaUltimaVez(['2026-03-01'], 30, '2026-03-04');
  assert.equal(r.haDias, 3);
  assert.equal(r.proximo, '2026-03-31');
  assert.equal(r.estado, 'em-dia');
  assert.equal(r.texto, 'Último há 3 dias · próximo por volta do dia 31');
  assert.equal(lib.relogioDaUltimaVez(['2026-03-04'], 90, '2026-03-04').texto, 'Último hoje · próximo por volta do 02/06');
});

test('relógio: passar do ponto só muda a frase', () => {
  const r = lib.relogioDaUltimaVez(['2026-01-01'], 30, '2026-03-04');
  assert.equal(r.estado, 'atrasado');
  assert.equal(r.atraso, 32);
  assert.match(r.texto, /próximo era por volta do/);
  assert.equal(lib.relogioDaUltimaVez(['2026-02-02'], 30, '2026-03-04').estado, 'hoje');
});

test('relógio: sem registro, a referência diz quando é a primeira vez; os dias depois de hoje não contam', () => {
  assert.equal(lib.relogioDaUltimaVez([], 30, '2026-03-04').estado, 'nunca');
  assert.equal(lib.relogioDaUltimaVez([], 30, '2026-03-04', '2026-03-10').texto, 'Ainda sem registro · primeira vez por volta do dia 10');
  assert.equal(lib.relogioDaUltimaVez(['2026-03-20'], 30, '2026-03-04').ultimo, null);
});

test('relógio: com três registros ou mais há a média real, que só se oferece', () => {
  assert.equal(lib.mediaRealDeDias(['2026-01-01', '2026-02-04']), null);
  assert.equal(lib.mediaRealDeDias(['2026-01-01', '2026-02-04', '2026-03-10']), 34);
  assert.equal(lib.relogioDaUltimaVez(['2026-01-01', '2026-02-04', '2026-03-10'], 30, '2026-03-12').mediaReal, 34);
  assert.equal(lib.distanciaCurta(6), 'em 6 dias');
  assert.equal(lib.distanciaCurta(0), 'hoje');
  assert.equal(lib.distanciaCurta(-3), 'faz 3 dias');
});

// ---------- Faxina: o ciclo por lista, o dia calculado a partir das faxinas ----------

test('uma faxina vira a conclusão do dia: itens + tempo, em Terra, com a Faísca e sem Prana', () => {
  const { f, s } = casa(), feita = lista(s, f, { itens: 8, esforco: 3 });
  const antes = { terra: terra(s), fogo: fogo(s), prana: s().user.prana, total: total(s) };
  s().registrarFaxina(feita.id, { dia: DIA, minutos: 45, marcados: idsDe(feita) });
  const habit = cicloDaLista(s, feita.id);
  assert.equal(habit.sourceModule, 'modulo_morada');
  assert.equal(habit.completions.length, 1);
  const [conclusao] = habit.completions;
  assert.equal(conclusao.xpRuleset, 'morada-v1');
  assert.equal(conclusao.xpAwarded, 32);
  assert.equal(conclusao.timeSpentMinutes, 45);
  assert.deepEqual(plain(conclusao.xpShares), [{ areaId: 'area-casa', subareaId: 'sub-casa-limpeza', elementId: 'terra', xp: 32 }]);
  assert.ok(lib.recordedShares(conclusao));
  assert.equal(conclusao.morada.pagos, 8);
  assert.ok(conclusao.fireSpark > 0, 'a Faísca de Fogo paga como nos outros módulos');
  assert.equal(centavos(terra(s) - antes.terra), centavos(32));
  assert.equal(centavos(fogo(s) - antes.fogo), centavos(conclusao.fireSpark));
  assert.equal(s().user.prana, antes.prana, 'a Prana não muda');
});

test('lista pela metade paga o que foi feito; os itens que ficaram aparecem primeiro da próxima vez', () => {
  const { f, s } = casa(), feita = lista(s, f, { itens: 6, esforco: 2 });
  const [a, b, c] = idsDe(feita);
  s().registrarFaxina(feita.id, { dia: DIA, minutos: 0, marcados: [a, b, c] });
  assert.equal(cicloDaLista(s, feita.id).completions[0].xpAwarded, 3, '3 itens sem cronômetro = 3 pontos');
  const ordem = lib.itensNaOrdemDeHoje(s().moradaItens.find(item => item.id === feita.id), s().moradaRegistros, OUTRO);
  assert.deepEqual(plain(ordem.slice(0, 3).map(item => item.id)), plain(idsDe(feita).slice(3)), 'o que ficou vem primeiro');
  assert.equal(ordem.length, 6);
});

test('uma conclusão por dia por lista: a régua vale uma vez e cada item paga uma vez', () => {
  const { f, s } = casa(), feita = lista(s, f, { itens: 6, esforco: 2 });
  const ids = idsDe(feita);
  s().registrarFaxina(feita.id, { dia: DIA, minutos: 10, marcados: ids.slice(0, 3) });
  const primeira = cicloDaLista(s, feita.id).completions[0].xpAwarded;
  s().registrarFaxina(feita.id, { dia: DIA, minutos: 10, marcados: ids.slice(2, 6) });
  const habit = cicloDaLista(s, feita.id);
  assert.equal(habit.completions.length, 1, 'duas faxinas no mesmo dia, uma conclusão');
  assert.equal(habit.completions[0].timeSpentMinutes, 20);
  assert.equal(habit.completions[0].morada.marcados, 6, 'o item 3 marcado nas duas paga uma vez');
  // 6 itens (trava: 20 min → até 10) + 5 × régua(20 min = 2,0) × 1,2 = 6 + 12
  assert.equal(habit.completions[0].xpAwarded, 18);
  assert.ok(habit.completions[0].xpAwarded > primeira);
  assert.equal(habit.completions[0].morada.faxinaIds.length, 2);
});

test('apagar a faxina tira os pontos; o livro-razão confere', () => {
  const { f, s } = casa(), feita = lista(s, f, { itens: 4, esforco: 2 });
  const antes = total(s);
  const faxina = s().registrarFaxina(feita.id, { dia: DIA, minutos: 0, marcados: idsDe(feita) });
  assert.ok(total(s) > antes);
  s().removerFaxina(faxina.id);
  assert.equal(cicloDaLista(s, feita.id).completions.length, 0);
  assert.equal(centavos(total(s)), centavos(antes));
});

test('o teto por esforço vale sobre o total do dia', () => {
  const { f, s } = casa(), feita = lista(s, f, { itens: 40, esforco: 2 });
  s().registrarFaxina(feita.id, { dia: DIA, minutos: 0, marcados: idsDe(feita) });
  assert.equal(cicloDaLista(s, feita.id).completions[0].xpAwarded, 25);
});

test('marcar o ciclo da lista em Ciclos não paga; desmarcar tira as faxinas do dia', () => {
  const { f, s } = casa(), feita = lista(s, f, { itens: 4, esforco: 2, ritmo: { tipo: 'semana', dias: [3] } });
  const antes = total(s), dia = new Date(`${DIA}T12:00:00`);
  const ganho = s().completeHabitChild(cicloDaLista(s, feita.id).id, 0, dia);
  assert.equal(ganho, 0);
  assert.equal(cicloDaLista(s, feita.id).completions.length, 0);
  assert.equal(total(s), antes);
  s().registrarFaxina(feita.id, { dia: DIA, minutos: 0, marcados: idsDe(feita) });
  assert.equal(cicloDaLista(s, feita.id).completions.length, 1);
  s().uncompleteHabitChild(cicloDaLista(s, feita.id).id, dia);
  assert.equal(s().moradaRegistros.filter(registro => registro.kind === 'faxina').length, 0);
  assert.equal(cicloDaLista(s, feita.id).completions.length, 0);
  assert.equal(centavos(total(s)), centavos(antes));
});

test('ritmo opcional: sem ritmo o ciclo fica encerrado; com ritmo entra na rotina como ciclo de período', () => {
  const { f, s } = casa(), semRitmo = lista(s, f, { ritmo: undefined });
  assert.ok(cicloDaLista(s, semRitmo.id).recurrenceConfig.until, 'encerrado');
  const comRitmo = s().addLista({ titulo: 'Banheiro', esforco: 2, itens: ['Box'], ritmo: { tipo: 'cada', cadaDias: 7 } });
  const habit = cicloDaLista(s, comRitmo.id);
  assert.equal(habit.recurrenceType, 'INTERVAL');
  assert.equal(habit.recurrenceConfig.fromLast, true);
  assert.equal(habit.recurrenceConfig.everyDays, 7);
  assert.equal(habit.recurrenceConfig.until, undefined);
  s().updateLista(comRitmo.id, { titulo: 'Banheiro', esforco: 2, itens: [{ id: comRitmo.itens[0].id, titulo: 'Box' }], ritmo: null });
  assert.ok(cicloDaLista(s, comRitmo.id).recurrenceConfig.until, 'tirar o ritmo encerra o ciclo e mantém o histórico');
});

test('validações da lista e da faxina', () => {
  const { f, s } = casa(), feita = lista(s, f);
  assert.throws(() => s().addLista({ titulo: '  ', esforco: 2, itens: ['a'] }), /nome/);
  assert.throws(() => s().addLista({ titulo: 'x', esforco: 2, itens: [] }), /ao menos um item/);
  assert.throws(() => s().addLista({ titulo: 'x', esforco: 2, itens: ['a'], subarea: 'sub-casa-reforma' }), /onde a lista paga/);
  assert.throws(() => s().addLista({ titulo: 'x', esforco: 2, itens: ['a'], ritmo: { tipo: 'cada', cadaDias: 1 } }), /2 a 365/);
  assert.throws(() => s().registrarFaxina(feita.id, { dia: DIA, minutos: 0, marcados: [] }), /ao menos um item/);
  assert.throws(() => s().registrarFaxina(feita.id, { dia: '2999-01-01', minutos: 0, marcados: idsDe(feita) }), /entre o cadastro/);
  assert.throws(() => s().registrarFaxina(feita.id, { dia: DIA, minutos: 0, marcados: ['nao-existe'] }), /ao menos um item/);
  assert.throws(() => s().registrarFaxina('nao-existe', { dia: DIA, minutos: 0, marcados: ['a'] }), /não encontrada/);
});

test('modelos por cômodo: cada um vira uma lista com itens e esforço', () => {
  const { s } = casa();
  for (const modelo of lib.MODELOS_DE_LISTA) {
    const criada = s().addListaDeModelo(modelo.id);
    assert.equal(criada.itens.length, modelo.itens.length);
    assert.equal(criada.esforco, modelo.esforco);
    assert.equal(criada.subarea, 'sub-casa-limpeza');
  }
  assert.throws(() => s().addListaDeModelo('nao-existe'), /não encontrado/);
});

// ---------- Bens e cuidados: o ciclo "a cada N dias, da última vez", base 5 ----------

test('bem com cuidados do modelo: um ciclo INTERVAL da última vez por cuidado, base 5', () => {
  const { s } = casa();
  const bem = s().addBem({ nome: 'Ar da sala', tipo: 'ar-condicionado', cuidados: [{ titulo: 'Limpar o filtro', cadaDias: 90 }, { titulo: 'Manutenção', cadaDias: 365 }] });
  const cuidados = s().moradaItens.filter(item => item.kind === 'cuidado' && item.paiId === bem.id);
  assert.equal(cuidados.length, 2);
  const habit = cicloDoCuidado(s, cuidados[0].id);
  assert.equal(habit.recurrenceType, 'INTERVAL');
  assert.equal(habit.recurrenceConfig.everyDays, 90);
  assert.equal(habit.recurrenceConfig.fromLast, true);
  assert.equal(habit.baseValue, 5);
  assert.equal(habit.areaId, 'area-casa');
  assert.match(habit.title, /Limpar o filtro · Ar da sala/);
});

test('"Fiz": base 5, uma vez por dia, igual para eu e para profissional; o histórico guarda quem, onde, valor e nota', () => {
  const { s } = casa();
  const bem = s().addBem({ nome: 'Ar', tipo: 'ar-condicionado', cuidados: [{ titulo: 'Filtro', cadaDias: 90 }] });
  const cuidado = s().moradaItens.find(item => item.kind === 'cuidado');
  const antes = terra(s);
  const eu = s().fazerCuidado(cuidado.id, { dia: '2026-02-01', quem: 'eu', nota: 'Lavei com água morna' });
  assert.equal(eu, 5);
  assert.equal(s().fazerCuidado(cuidado.id, { dia: '2026-02-01', quem: 'eu' }), 0, 'no mesmo dia não paga duas vezes');
  const prof = s().fazerCuidado(cuidado.id, { dia: '2026-03-01', quem: 'profissional', onde: 'Oficina X', valor: 28000, nota: 'Trocou o dreno' });
  assert.equal(prof, 5, 'profissional vale a mesma base');
  assert.equal(centavos(terra(s) - antes), centavos(10));
  const habit = cicloDoCuidado(s, cuidado.id);
  assert.equal(habit.completions.length, 2);
  assert.equal(habit.completions[0].xpRuleset, 'cycle-xp-v1', 'o cuidado passa pelo motor dos Ciclos');
  const historico = lib.historicoDoCuidado(cuidado, lib.diasDoCiclo(s().habits, cuidado.id), s().moradaRegistros);
  assert.deepEqual(plain(historico.map(linha => [linha.dia, linha.quem, linha.onde, linha.valor, linha.nota])), [
    ['2026-03-01', 'profissional', 'Oficina X', 28000, 'Trocou o dreno'], ['2026-02-01', 'eu', null, null, 'Lavei com água morna'],
  ]);
  void bem;
});

test('"eu" não guarda lugar nem valor; datas e quem fez são conferidos', () => {
  const { s } = casa();
  s().addBem({ nome: 'Filtro', tipo: 'filtro', cuidados: [{ titulo: 'Refil', cadaDias: 180 }] });
  const cuidado = s().moradaItens.find(item => item.kind === 'cuidado');
  s().fazerCuidado(cuidado.id, { dia: '2026-02-01', quem: 'eu', onde: 'Loja', valor: 5000 });
  const detalhe = s().moradaRegistros.find(registro => registro.kind === 'historico');
  assert.equal(detalhe.onde, undefined);
  assert.equal(detalhe.valor, undefined);
  assert.throws(() => s().fazerCuidado(cuidado.id, { dia: '2999-01-01', quem: 'eu' }), /futuro/);
  assert.throws(() => s().fazerCuidado(cuidado.id, { dia: '2026-02-02', quem: 'vizinho' }), /quem fez/);
  assert.throws(() => s().fazerCuidado(cuidado.id, { dia: '2026-02-02', quem: 'profissional', valor: -1 }), /valor válido/);
});

test('desfazer um "fiz" tira o ciclo, o detalhe e os pontos; o relógio volta à vez anterior', () => {
  const { s } = casa();
  s().addBem({ nome: 'Caixa', tipo: 'caixa-dagua', cuidados: [{ titulo: 'Limpar', cadaDias: 180 }] });
  const cuidado = s().moradaItens.find(item => item.kind === 'cuidado');
  const antes = total(s);
  s().fazerCuidado(cuidado.id, { dia: '2026-01-10', quem: 'eu' });
  s().fazerCuidado(cuidado.id, { dia: '2026-03-01', quem: 'eu' });
  assert.equal(lib.relogioDoCuidado(s().moradaItens.find(item => item.id === cuidado.id), lib.diasDoCiclo(s().habits, cuidado.id), '2026-03-04').haDias, 3);
  s().desfazerCuidado(cuidado.id, '2026-03-01');
  assert.equal(lib.relogioDoCuidado(cuidado, lib.diasDoCiclo(s().habits, cuidado.id), '2026-03-04').haDias, 53);
  assert.equal(s().moradaRegistros.filter(registro => registro.dia === '2026-03-01').length, 0);
  s().desfazerCuidado(cuidado.id, '2026-01-10');
  assert.equal(centavos(total(s)), centavos(antes));
});

test('a "última vez" informada acerta o relógio e a primeira data sem pagar nada', () => {
  const { s } = casa();
  const antes = total(s);
  s().addBem({ nome: 'Extintor', tipo: 'extintor', cuidados: [{ titulo: 'Recarga', cadaDias: 365, ultimaVez: '2025-12-20' }] });
  const cuidado = s().moradaItens.find(item => item.kind === 'cuidado');
  const relogio = lib.relogioDoCuidado(cuidado, [], '2026-03-04');
  assert.equal(relogio.ultimo, '2025-12-20');
  assert.equal(relogio.proximo, '2026-12-20');
  assert.equal(cicloDoCuidado(s, cuidado.id).recurrenceConfig.anchor, '2026-12-20');
  assert.equal(total(s), antes);
  assert.throws(() => s().addCuidado(cuidado.paiId, { titulo: 'x', cadaDias: 30, ultimaVez: '2999-01-01' }), /futuro/);
});

test('arquivar o bem tira os cuidados dos Ciclos e guarda o histórico; tirar o bem apaga o detalhe mas não os pontos', () => {
  const { s } = casa();
  const bem = s().addBem({ nome: 'Filtro', tipo: 'filtro', cuidados: [{ titulo: 'Trocar o refil', cadaDias: 60 }] });
  const cuidado = s().moradaItens.find(item => item.kind === 'cuidado');
  s().fazerCuidado(cuidado.id, { dia: '2026-02-01', quem: 'eu' });
  const pago = total(s);
  s().arquivarBem(bem.id, true);
  assert.ok(cicloDoCuidado(s, cuidado.id).recurrenceConfig.until, 'sai dos Ciclos');
  assert.equal(cicloDoCuidado(s, cuidado.id).completions.length, 1);
  s().arquivarBem(bem.id, false);
  assert.equal(cicloDoCuidado(s, cuidado.id).recurrenceConfig.until, undefined, 'volta a usar');
  s().removerBem(bem.id);
  assert.equal(s().moradaItens.length, 0);
  assert.equal(s().moradaRegistros.length, 0);
  assert.equal(centavos(total(s)), centavos(pago), 'os pontos já pagos ficam');
});

test('o cuidado que vence primeiro', () => {
  const { s } = casa();
  s().addBem({ nome: 'Casa', tipo: 'casa', cuidados: [{ titulo: 'Revisão', cadaDias: 365, ultimaVez: '2026-01-01' }, { titulo: 'Gás', cadaDias: 30, ultimaVez: '2026-02-20' }] });
  const bens = new Map(s().moradaItens.filter(item => item.kind === 'bem').map(item => [item.id, item]));
  const lista = s().moradaItens.filter(item => item.kind === 'cuidado').map(cuidado => ({ cuidado, bem: bens.get(cuidado.paiId), relogio: lib.relogioDoCuidado(cuidado, [], '2026-03-04') }));
  assert.equal(lib.proximoCuidado(lista).cuidado.titulo, 'Gás');
});

// ---------- Recados (ADR-023) ----------

const estadoDosRecados = s => ({ tasks: [], habits: s().habits, user: s().user, metasDoCeu: [], mares: [], cofreItens: [], cofreLancamentos: [], lacosItens: [], lacosMomentos: [], moradaItens: s().moradaItens, moradaRegistros: s().moradaRegistros });

test('recados: o módulo Morada existe, só fala com quem usa e respeita "Nomes nos recados"', () => {
  assert.ok(lib.MODULOS_DE_RECADO.some(modulo => modulo.id === 'morada'));
  const { s } = casa();
  assert.deepEqual(plain(lib.recadosDaMorada(estadoDosRecados(s), new Date(`${DIA}T10:00:00`), { nomes: true })), [], 'quem não usa não recebe');
  s().addBem({ nome: 'Ar da sala', tipo: 'ar-condicionado', cuidados: [{ titulo: 'Limpar o filtro', cadaDias: 90, ultimaVez: '2025-12-10' }] });
  const agora = new Date(`${DIA}T10:00:00`);
  const [com] = lib.recadosDaMorada(estadoDosRecados(s), agora, { nomes: true });
  assert.equal(com.tipo, 'atencao');
  assert.match(com.titulo, /Limpar o filtro · Ar da sala/);
  const [sem] = lib.recadosDaMorada(estadoDosRecados(s), agora, { nomes: false });
  assert.match(sem.titulo, /^Um cuidado da casa (vence|passou do ponto)/);
  assert.doesNotMatch(sem.titulo, /filtro|Ar da sala/i);
  assert.doesNotMatch(sem.apoio ?? '', /filtro|Ar da sala/i);
});

test('recados: o id leva a ocorrência, então fazer o cuidado limpa o recado e o próximo ciclo é outro recado', () => {
  const { s } = casa();
  s().addBem({ nome: 'Filtro', tipo: 'filtro', cuidados: [{ titulo: 'Refil', cadaDias: 30, ultimaVez: '2026-02-01' }] });
  const cuidado = s().moradaItens.find(item => item.kind === 'cuidado');
  const agora = new Date(`${DIA}T10:00:00`);
  const [antes] = lib.recadosDaMorada(estadoDosRecados(s), agora, { nomes: true });
  assert.ok(antes.id.startsWith(`morada:cuidados:${cuidado.id}@`));
  s().fazerCuidado(cuidado.id, { dia: DIA, quem: 'eu' });
  assert.deepEqual(plain(lib.recadosDaMorada(estadoDosRecados(s), agora, { nomes: true })), [], 'feito, o recado some sozinho');
  const mais = new Date('2026-04-10T10:00:00');
  const [depois] = lib.recadosDaMorada(estadoDosRecados(s), mais, { nomes: true });
  assert.notEqual(depois.id, antes.id);
});

test('recados: a faxina parada vira convite só depois de ter sido feita alguma vez', () => {
  const { f, s } = casa(), feita = lista(s, f, { itens: 3, esforco: 2 });
  assert.deepEqual(plain(lib.recadosDaMorada(estadoDosRecados(s), new Date('2026-03-30T10:00:00'), { nomes: true })), [], 'lista nova não cobra');
  s().registrarFaxina(feita.id, { dia: DIA, minutos: 0, marcados: idsDe(feita) });
  const [recado] = lib.recadosDaMorada(estadoDosRecados(s), new Date('2026-03-30T10:00:00'), { nomes: true });
  assert.equal(recado.tipo, 'convite');
  assert.match(recado.titulo, /Cozinha/);
  const [sem] = lib.recadosDaMorada(estadoDosRecados(s), new Date('2026-03-30T10:00:00'), { nomes: false });
  assert.doesNotMatch(sem.titulo, /Cozinha/);
  assert.deepEqual(plain(lib.recadosDaMorada(estadoDosRecados(s), new Date('2026-03-10T10:00:00'), { nomes: true })), [], 'menos de 3 semanas');
});

test('recados: a fonte da Morada roda junto das outras e uma que falha não derruba as demais', () => {
  const { s } = casa();
  s().addBem({ nome: 'Ar', tipo: 'ar-condicionado', cuidados: [{ titulo: 'Filtro', cadaDias: 90, ultimaVez: '2025-12-10' }] });
  const todos = lib.recadosDe(estadoDosRecados(s), new Date(`${DIA}T10:00:00`), { nomes: true, hemisferio: 'south' });
  assert.ok(todos.some(recado => recado.modulo === 'morada'));
});

// ---------- Cópia, sync e dois aparelhos ----------

test('cópias e sync: as listas da Morada entram no que é salvo e nas linhas do servidor', () => {
  const { f, s } = casa(), feita = lista(s, f);
  s().registrarFaxina(feita.id, { dia: DIA, minutos: 0, marcados: idsDe(feita) });
  s().addBem({ nome: 'Filtro', tipo: 'filtro', cuidados: [{ titulo: 'Refil', cadaDias: 180 }] });
  const salvo = plain(f.core.persist.getOptions().partialize(f.core.getState()));
  assert.ok(Array.isArray(salvo.moradaItens) && Array.isArray(salvo.moradaRegistros));
  const volta = lib.decodeCore(plain(lib.encodeCore(salvo)));
  assert.equal(volta.moradaItens.length, salvo.moradaItens.length);
  assert.equal(volta.moradaRegistros.length, 1);
  assert.ok(lib.SYNC_TABLES.includes('home_items') && lib.SYNC_TABLES.includes('home_records'));
  const linhas = lib.recordsFaithfully({ core: lib.encodeCore(salvo), fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) });
  assert.ok(linhas, 'o progresso volta igual das linhas');
  assert.deepEqual(plain([...new Set(linhas.filter(linha => linha.table.startsWith('home_')).map(linha => `${linha.table}:${linha.kind}`))].sort()),
    ['home_items:bem', 'home_items:cuidado', 'home_items:lista', 'home_records:faxina']);
});

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });
const clientFor = userId => ({
  auth: { getUser: async () => ({ data: { user: { id: userId } }, error: null }) },
  rpc: (name, args) => (async () => {
    try {
      const sql = name === 'sync_push' ? 'select public.sync_push($1,$2,$3::jsonb) as value' : 'select public.sync_pull($1,$2,$3) as value';
      const params = name === 'sync_push' ? [args.p_expected_user_id, args.p_operation_id, JSON.stringify(args.p_changes)] : [args.p_expected_user_id, args.p_since, args.p_limit];
      return { data: (await userQuery(db, userId, sql, params)).rows[0].value, error: null };
    } catch (error) { return { data: null, error: { message: error.message } }; }
  })(),
});

test('dois aparelhos: a lista viaja inteira e cada um registra uma faxina do mesmo dia; o dia paga uma vez só', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const aparelho = () => {
    const f = fixture(), base = lib.memoryBase(), transport = lib.createSyncTransport(clientFor(userId), userId);
    const sync = lib.createRecordSync({ transport, base,
      readSaved: () => ({ core: lib.encodeCore(plain(f.core.persist.getOptions().partialize(f.core.getState()))), fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) }),
      writeSaved: next => { f.core.setState(lib.decodeCore(plain(next.core))); f.fitness.setState(next.fitness); f.core.getState().acertarMorada(); } });
    return { f, s: () => f.core.getState(), sync: () => sync.sync() };
  };
  const celular = aparelho(), note = aparelho();
  const feita = lista(celular.s, celular.f, { itens: 6, esforco: 2 });
  await celular.sync(); await note.sync();
  assert.equal(note.s().moradaItens.length, 1);
  const ids = idsDe(feita);
  celular.s().registrarFaxina(feita.id, { dia: DIA, minutos: 10, marcados: ids.slice(0, 3) });
  note.s().registrarFaxina(feita.id, { dia: DIA, minutos: 10, marcados: ids.slice(3, 6) });
  await celular.sync(); await note.sync(); await celular.sync(); await note.sync(); await celular.sync();
  for (const lado of [celular, note]) {
    assert.equal(lado.s().moradaRegistros.length, 2);
    const feitas = cicloDaLista(lado.s, feita.id).completions;
    assert.equal(feitas.length, 1, 'uma conclusão por dia');
    assert.equal(feitas[0].timeSpentMinutes, 20);
    assert.equal(feitas[0].morada.marcados, 6);
  }
  assert.equal(centavos(total(celular.s)), centavos(total(note.s)), 'os dois chegam ao mesmo XP');
  assert.equal(centavos(terra(celular.s)), centavos(terra(note.s)));
});

test('o servidor guarda as duas tabelas da Morada só para a própria conta', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const tabelas = (await db.query('select progress_sync.tables() as t')).rows[0].t;
  assert.ok(tabelas.includes('home_items') && tabelas.includes('home_records'));
  assert.ok(tabelas.includes('art_items') && tabelas.includes('health_records'), 'as tabelas dos outros módulos continuam na lista');
  const acesso = (await db.query(`select has_table_privilege('authenticated', 'progress_sync.home_items', 'select') as itens, has_table_privilege('anon', 'progress_sync.home_records', 'select') as registros`)).rows[0];
  assert.deepEqual([acesso.itens, acesso.registros], [false, false]);
});

test('XP: o sync do ciclo da Morada não deixa o total divergir do livro-razão', () => {
  const { f, s } = casa(), feita = lista(s, f, { itens: 5, esforco: 3 });
  s().registrarFaxina(feita.id, { dia: DIA, minutos: 20, marcados: idsDe(feita) });
  s().addBem({ nome: 'Filtro', tipo: 'filtro', cuidados: [{ titulo: 'Refil', cadaDias: 180 }] });
  s().fazerCuidado(s().moradaItens.find(item => item.kind === 'cuidado').id, { dia: DIA, quem: 'eu' });
  const antes = total(s);
  s().recomputeUserProgress();
  assert.equal(centavos(total(s)), centavos(antes), 'recalcular não muda nada');
  assert.equal(agua(s) + ar(s), 0, 'a Morada só paga em Terra (e a Faísca em Fogo)');
});
