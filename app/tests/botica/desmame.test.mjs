import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from '../cycles/load-store.mjs';
import { loadComponent } from '../elemental/load-component.mjs';

const lib = loadComponent('src/lib/botica/itens.ts');
const fases = loadComponent('src/lib/botica/fases.ts');
const assistente = loadComponent('src/lib/botica/assistente.ts');
const { listaParaMedico } = loadComponent('src/lib/botica/lista.ts');

const TODOS = [0, 1, 2, 3, 4, 5, 6];
const dia = (chave, mais = 0) => { const [a, m, d] = chave.split('-').map(Number); return new Date(a, m - 1, d + mais, 12); };
const chave = data => `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
const entrada = (extra = {}) => ({
  nome: 'Corticoide', forma: 'comprimido', categoria: 'remedio', necessario: false, inicio: '2026-12-01', fim: '2026-12-21', horarios: [{ hora: '08:00', dose: 2 }],
  fases: [{ de: '2026-12-08', doses: [1] }, { de: '2026-12-15', doses: [0.5] }],
  recurrenceType: 'DAILY', recurrenceConfig: { daysOfWeek: TODOS }, ...extra,
});
const itemDe = extra => { let n = 0; return { id: 'i', ...lib.validarItem(entrada(extra), () => `h${n++}`) }; };
const doseEm = (item, d) => fases.horariosNoDia(item, d).map(h => h.dose);

test('a dose vale por fase: muda no dia certo e fica a última até o fim', () => {
  const item = itemDe();
  assert.deepEqual(['2026-12-01', '2026-12-07', '2026-12-08', '2026-12-14', '2026-12-15', '2026-12-21'].map(d => doseEm(item, d)[0]), [2, 2, 1, 1, 0.5, 0.5]);
  assert.deepEqual(fases.planoDaDose(item).map(t => [t.de, t.ate, t.horarios[0].dose]), [['2026-12-01', '2026-12-07', 2], ['2026-12-08', '2026-12-14', 1], ['2026-12-15', '2026-12-21', 0.5]]);
  const agora = fases.momentoDoPlano(item, '2026-12-08');
  assert.deepEqual([agora.numero, agora.total, agora.mudouHoje, agora.anterior.horarios[0].dose, agora.proximo.horarios[0].dose], [2, 3, true, 2, 0.5]);
  assert.equal(fases.momentoDoPlano(item, '2026-12-22'), null);
  assert.equal(fases.momentoDoPlano(itemDe({ fases: undefined }), '2026-12-08'), null);
  assert.equal(lib.quantidadeDoTratamento(item), 24.5, '7 x 2 + 7 x 1 + 7 x 0,5');
});

test('cada horário tem a sua dose em cada fase, mesmo digitado fora de ordem', () => {
  const item = itemDe({ horarios: [{ hora: '20:00', dose: 1 }, { hora: '08:00', dose: 2 }], fases: [{ de: '2026-12-08', doses: [0.5, 1] }] });
  assert.deepEqual(fases.horariosNoDia(item, '2026-12-10').map(h => [h.hora, h.dose]), [['08:00', 1], ['20:00', 0.5]]);
  assert.equal(lib.textoDasDoses(fases.horariosNoDia(item, '2026-12-10'), 'comprimido'), '08:00 (1 comprimido), 20:00 (0,5 comprimido)');
  assert.equal(lib.dosesPorDia(item), 2, 'a dose muda, o número de doses do dia não');
});

test('fase fora de ordem, depois do fim ou com dose impossível não entra', () => {
  assert.throws(() => itemDe({ fases: [{ de: '2026-12-01', doses: [1] }] }), /depois da anterior/);
  assert.throws(() => itemDe({ fases: [{ de: '2026-12-10', doses: [1] }, { de: '2026-12-09', doses: [1] }] }), /depois da anterior/);
  assert.throws(() => itemDe({ fases: [{ de: '2026-12-25', doses: [1] }] }), /depois do fim/);
  assert.throws(() => itemDe({ fases: [{ de: '2026-12-08', doses: [0] }] }), /múltiplo/);
  assert.throws(() => itemDe({ fases: [{ de: '2026-12-08', doses: [0.3] }] }), /múltiplo/);
  // O que chegar malformado da conta não derruba a tela nem inventa dose.
  assert.deepEqual(doseEm({ ...itemDe(), fases: [null, { de: 'x' }, { de: '2026-12-08', doses: { h0: 'muito' } }] }, '2026-12-10'), [2]);
});

test('o estoque é contado com a dose de cada dia e sabe quando dá até o fim', () => {
  const item = itemDe(), em = (estoque, d, tomadas) => lib.situacaoDoEstoque(item, estoque, dia(d), tomadas);
  assert.equal(em(24.5, '2026-12-01').ateOFim, true);
  assert.deepEqual([em(24.5, '2026-12-01').diasRestantes, em(24.5, '2026-12-01').avisar], [null, false]);
  assert.equal(em(24, '2026-12-01').diasRestantes, 20, 'falta meio comprimido no último dia');
  assert.equal(em(16, '2026-12-01').diasRestantes, 9, '7 dias de 2 e 2 dias de 1');
  const ultima = [{ id: 'e', dateKey: '2026-12-21', doseId: 'h0', recordedAt: '', amount: 0.5 }];
  assert.deepEqual([em(0, '2026-12-21', ultima).acabou, em(0, '2026-12-21').acabou], [false, true], 'a última dose tomada zera o estoque sem pedir para repor');
  const antibiotico = { ...itemDe({ fases: undefined, fim: '2026-12-10', horarios: [{ hora: '08:00', dose: 1 }] }) };
  assert.equal(lib.situacaoDoEstoque(antibiotico, 5, dia('2026-12-06')).avisar, false, 'cinco dias e cinco comprimidos: não falta nada');
  assert.equal(lib.situacaoDoEstoque(antibiotico, 4, dia('2026-12-06')).avisar, true);
});

test('marcar a dose desconta a quantidade do dia e o ponto não muda', () => {
  const { store } = fixture(), s = () => store.getState(), hoje = new Date();
  const ha = n => chave(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - n, 12));
  const item = s().saveBoticaItem(entrada({ inicio: ha(3), fim: undefined, fases: [{ de: ha(0), doses: [1] }] }));
  const ciclo = () => s().habits.find(h => h.sourceRefId === item.id);
  s().addBoticaPurchase(item.id, 10);
  s().takeBoticaDose(item.id, item.horarios[0].id, dia(ha(1)));
  s().takeBoticaDose(item.id, item.horarios[0].id, dia(ha(0)));
  assert.deepEqual(ciclo().dailyEntries.map(e => e.amount), [2, 1]);
  assert.equal(lib.estoqueDe(s().boticaSettings().itens[0], s().boticaSettings(), ciclo().dailyEntries), 7);
  assert.deepEqual([ciclo().plannedPoints, ciclo().dailyTracking.target], [1, 1]);
  const doses = lib.dosesDoDia(s().boticaSettings(), new Map(), dia(ha(0)), ha(0));
  assert.equal(doses[0].horario.dose, 1);
});

test('no cadastro a pessoa diz os dias; as datas, o fim e a volta à edição saem disso', () => {
  const base = { ...assistente.rascunhoNovo(), nome: 'X', inicio: '2026-12-01', horarios: [{ hora: '08:00', dose: '2' }], desmame: { dias: '7', depois: [{ dias: '7', doses: ['1'] }, { dias: '7', doses: ['0,5'] }] } };
  assert.deepEqual(assistente.iniciosDasFases(base), ['2026-12-08', '2026-12-15']);
  assert.equal(assistente.fimDe(base), '2026-12-21');
  assert.equal(assistente.validarEtapa('horarios', base), null);
  const item = { id: 'i', ...lib.validarItem(assistente.entradaDe(base), () => 'h0') };
  assert.deepEqual(item.fases, itemDe().fases);
  assert.equal(item.recurrenceConfig.until, '2026-12-21');
  const volta = assistente.rascunhoDe(item, null, false);
  assert.deepEqual(volta.desmame, { dias: '7', depois: [{ dias: '7', doses: ['1'] }, { dias: '7', doses: ['0,5'] }] });
  assert.deepEqual(lib.validarItem(assistente.entradaDe(volta), () => 'h0').fases, item.fases);
  // Sem dias na última, segue sem data final.
  const aberto = { ...base, desmame: { dias: '7', depois: [{ dias: '', doses: ['1'] }] } };
  assert.equal(assistente.fimDe(aberto), '');
  assert.equal(assistente.validarEtapa('horarios', aberto), null);
  assert.equal(assistente.rascunhoDe({ id: 'i', ...lib.validarItem(assistente.entradaDe(aberto), () => 'h0') }, null, false).desmame.depois[0].dias, '');
  // O que falta é dito na própria tela.
  const falta = (dias, doses) => assistente.validarEtapa('horarios', { ...base, desmame: { dias, depois: [{ dias: '', doses }] } });
  assert.match(falta('', ['1']), /quantos dias/);
  assert.match(falta('0', ['1']), /quantos dias/);
  assert.match(falta('7', ['']), /Preencha a dose/);
  assert.match(falta('7', ['0,3']), /múltiplo/);
  assert.equal(assistente.entradaDe({ ...base, desmame: null }).fases, undefined);
});

test('mexer nos horários leva junto a dose de cada fase', () => {
  const r = { horarios: [{ id: 'a', hora: '08:00', dose: '2' }, { id: 'b', hora: '20:00', dose: '1' }], desmame: { dias: '7', depois: [{ dias: '', doses: ['1', '0,5'] }] } };
  assert.deepEqual(assistente.comHorarios(r, [r.horarios[1]]).desmame.depois[0].doses, ['0,5']);
  assert.deepEqual(assistente.comHorarios(r, [...r.horarios, { hora: '12:00', dose: '2' }]).desmame.depois[0].doses, ['1', '0,5', '1']);
  assert.equal(assistente.comHorarios({ ...r, desmame: null }, r.horarios).desmame, undefined);
});

test('a lista para o médico mostra o plano inteiro e onde a pessoa está', () => {
  const texto = listaParaMedico([itemDe()], '2026-12-10', () => 'Todos os dias');
  assert.match(texto, /Às 08:00\. Todos os dias\. A dose muda:/);
  assert.match(texto, /01\/12\/2026 a 07\/12\/2026: 2 comprimidos\n/);
  assert.match(texto, /08\/12\/2026 a 14\/12\/2026: 1 comprimido \(agora\)/);
});
