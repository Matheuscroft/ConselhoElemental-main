import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from '../cycles/load-store.mjs';
import { loadComponent } from '../elemental/load-component.mjs';

const lib = loadComponent('src/lib/botica/itens.ts');
const assistente = loadComponent('src/lib/botica/assistente.ts');
const { faseDaPausa, recurrenceMatchesDate, validateRecurrence } = loadComponent('src/lib/temporal/recurrence.ts');
const { listaParaMedico } = loadComponent('src/lib/botica/lista.ts');
const { resumoDaAgenda } = loadComponent('src/components/cycles/RecurrenceEditor.tsx');

const TODOS = [0, 1, 2, 3, 4, 5, 6];
const dia = (chave, mais = 0) => { const [a, m, d] = chave.split('-').map(Number); return new Date(a, m - 1, d + mais, 12); };
const chave = data => `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
const entrada = (extra = {}) => ({
  nome: 'Cartela', forma: 'comprimido', categoria: 'remedio', necessario: false, inicio: '2026-12-01', horarios: [{ hora: '08:00', dose: 1 }],
  recurrenceType: 'DAILY', recurrenceConfig: { daysOfWeek: TODOS, onDays: 21, restDays: 7 }, ...extra,
});
const itemDe = extra => ({ id: 'i', ...lib.validarItem(entrada(extra), () => 'h') });

test('21 com e 7 sem: o dia 22 para, o 29 volta, e a conta segue sozinha nas levas seguintes', () => {
  const agenda = { recurrenceType: 'DAILY', recurrenceConfig: { daysOfWeek: TODOS, onDays: 21, restDays: 7, restAnchor: '2026-12-01' }, createdAt: dia('2026-12-01') };
  const tem = mais => recurrenceMatchesDate(agenda, dia('2026-12-01', mais));
  assert.deepEqual([0, 20, 21, 27, 28, 48, 49, 56].map(tem), [true, true, false, false, true, true, false, true]);
  assert.equal(Array.from({ length: 280 }, (_, i) => tem(i)).filter(Boolean).length, 210, 'dez levas de 21');
  assert.deepEqual(faseDaPausa(agenda.recurrenceConfig, '2026-12-01', dia('2026-12-01', 22)), { emPausa: true, dia: 2, de: 7, faltam: 6 });
  assert.equal(faseDaPausa({ daysOfWeek: TODOS }, '2026-12-01', dia('2026-12-01')), null);
});

test('quem já está no meio da cartela diz o dia em que ela começou, mesmo antes do início no app', () => {
  const item = itemDe({ inicio: '2026-12-15', recurrenceConfig: { daysOfWeek: TODOS, onDays: 21, restDays: 7, restAnchor: '2026-12-05' } });
  assert.deepEqual(lib.pausaDoItem(item, dia('2026-12-15')), { emPausa: false, dia: 11, de: 21, faltam: 11, muda: '2026-12-26' });
  assert.deepEqual([lib.itemNoDia(item, dia('2026-12-25')), lib.itemNoDia(item, dia('2026-12-26')), lib.itemNoDia(item, dia('2027-01-02'))], [true, false, true]);
  assert.equal(lib.pausaDoItem(item, dia('2026-12-14')), null, 'antes do início não há o que dizer');
  assert.equal(itemDe({}).recurrenceConfig.restAnchor, '2026-12-01', 'sem dizer, conta do início');
});

test('dia de pausa não tem dose nem vira esquecida; o estoque dura contando a pausa', () => {
  const item = itemDe({}), settings = { ...lib.boticaVazia(), itens: [item] };
  const [hoje, ...resto] = lib.adesaoDosDias(settings, new Map(), dia('2026-12-24'), 5);
  assert.equal(hoje.doses.length, 0);
  assert.deepEqual(resto.map(d => [d.dateKey, d.doses.length, d.esquecidas]), [['2026-12-23', 0, 0], ['2026-12-22', 0, 0], ['2026-12-21', 1, 1], ['2026-12-20', 1, 1]]);
  assert.equal(lib.consumoDiario(item), 0.75);
  assert.equal(lib.situacaoDoEstoque(item, 21).diasRestantes, 28, 'uma cartela de 21 dura 28 dias');
  assert.equal(lib.totalDeDoses({ ...item, fim: '2027-01-25' }), 42);
});

test('o ciclo nos Ciclos segue a mesma pausa e não paga nada a mais', () => {
  const { store } = fixture(), s = () => store.getState();
  const hoje = new Date(), ha = n => chave(new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate() - n, 12));
  const item = s().saveBoticaItem(entrada({ inicio: ha(22) }));
  const ciclo = () => s().habits.find(h => h.sourceRefId === item.id);
  assert.deepEqual([ciclo().recurrenceConfig.onDays, ciclo().recurrenceConfig.restDays, ciclo().recurrenceConfig.restAnchor], [21, 7, ha(22)]);
  assert.equal(s().getHabitsForDate(hoje).some(h => h.id === ciclo().id), false, 'hoje é o segundo dia de pausa');
  assert.equal(s().getHabitsForDate(dia(ha(2))).some(h => h.id === ciclo().id), true);
  assert.equal(ciclo().plannedPoints, 1);
  // Editar sem mexer na pausa a mantém; tirar a pausa devolve a agenda comum.
  const rascunho = assistente.rascunhoDe(s().boticaSettings().itens[0], null, false);
  assert.deepEqual(rascunho.pausa, { com: '21', sem: '7', desde: '' });
  s().saveBoticaItem(assistente.entradaDe({ ...rascunho, nome: 'Outra' }), item.id);
  assert.equal(ciclo().recurrenceConfig.restDays, 7);
  s().saveBoticaItem(assistente.entradaDe({ ...rascunho, pausa: null }), item.id);
  assert.equal(ciclo().recurrenceConfig.restDays, undefined);
  assert.equal(s().getHabitsForDate(hoje).some(h => h.id === ciclo().id), true);
});

test('cadastro: a pausa só vale para todo dia e dias da semana, com números de 1 a 365', () => {
  const base = { ...assistente.rascunhoNovo(), nome: 'X', pausa: { com: '24', sem: '4', desde: '' } };
  assert.equal(assistente.validarEtapa('frequencia', base), null);
  assert.equal(assistente.entradaDe(base).recurrenceConfig.onDays, 24);
  assert.match(assistente.validarEtapa('frequencia', { ...base, pausa: { com: '0', sem: '4', desde: '' } }), /1 a 365/);
  assert.match(assistente.validarEtapa('frequencia', { ...base, pausa: { com: '21', sem: '', desde: '' } }), /1 a 365/);
  const mensal = { ...base, agenda: { type: 'MONTHLY', config: { daysOfMonth: [5] } } };
  assert.equal(assistente.entradaDe(mensal).recurrenceConfig.onDays, undefined);
  assert.throws(() => validateRecurrence('MONTHLY', { daysOfMonth: [5], onDays: 21, restDays: 7 }), /todo dia/);
  assert.equal(resumoDaAgenda({ type: 'DAILY', config: entrada().recurrenceConfig }), 'Todos os dias, 21 dias com e 7 sem');
});

test('de 8 em 8 horas: a primeira hora preenche o dia, e mudar a primeira leva as outras junto', () => {
  const horas = lista => lista.map(h => h.hora);
  const uma = [{ id: 'a', hora: '07:30', dose: '2' }];
  const tres = assistente.horariosACada(uma, 8);
  assert.deepEqual(horas(tres), ['07:30', '15:30', '23:30']);
  assert.deepEqual(tres.map(h => h.dose), ['2', '2', '2']);
  assert.equal(tres[0].id, 'a', 'o horário que já existia continua sendo o mesmo');
  assert.deepEqual(horas(assistente.horariosACada([{ hora: '22:00', dose: '1' }], 6)), ['22:00', '04:00', '10:00', '16:00']);
  assert.equal(assistente.horariosACada(uma, 4).length, 6);
  assert.deepEqual([uma, tres, assistente.horariosACada(uma, 12)].map(assistente.intervaloDosHorarios), [24, 8, 12]);
  // O item salvo volta em ordem de relógio, e continua sendo de 8 em 8.
  assert.equal(assistente.intervaloDosHorarios([{ hora: '00:00' }, { hora: '08:00' }, { hora: '16:00' }]), 8);
  assert.equal(assistente.intervaloDosHorarios([{ hora: '08:00' }, { hora: '12:00' }, { hora: '20:00' }]), null);
  assert.deepEqual(horas(assistente.mudarHora(tres, 0, '06:00')), ['06:00', '14:00', '22:00']);
  assert.deepEqual(horas(assistente.mudarHora(tres, 1, '16:00')), ['07:30', '16:00', '23:30'], 'mexer num horário do meio ajusta só ele');
  assert.deepEqual(horas(assistente.mudarHora([{ hora: '08:00', dose: '1' }, { hora: '12:00', dose: '1' }], 0, '09:00')), ['09:00', '12:00']);
  assert.deepEqual(horas(assistente.horariosACada(tres, 24)), ['07:30']);
  const salvo = lib.validarItem(assistente.entradaDe({ ...assistente.rascunhoNovo(), nome: 'X', horarios: tres }), () => 'novo');
  assert.deepEqual(horas(salvo.horarios), ['07:30', '15:30', '23:30']);
});

test('comprei com a validade da embalagem nova troca a do item; sem ela, a que estava fica', () => {
  const { store } = fixture(), s = () => store.getState();
  const item = s().saveBoticaItem(entrada({ validade: '2026-12-10' }));
  s().addBoticaPurchase(item.id, 21);
  assert.equal(s().boticaSettings().itens[0].validade, '2026-12-10');
  s().addBoticaPurchase(item.id, 21, undefined, '2028-05-31');
  assert.equal(s().boticaSettings().itens[0].validade, '2028-05-31');
  assert.equal(s().boticaSettings().lancamentos.length, 2);
  assert.throws(() => s().addBoticaPurchase(item.id, 21, undefined, '2028-02-31'));
});

test('lista para o médico: diz a pausa e quantas vezes o "quando necessário" foi usado', () => {
  const avulso = { ...itemDe({ nome: 'Dipirona', necessario: true, horarios: [] }), id: 'd' };
  const uso = (id, dateKey) => ({ id, itemId: 'd', dose: 1, dateKey, recordedAt: `${dateKey}T12:00:00.000Z` });
  const vezes = lib.usosRecentes({ usos: [uso('1', '2026-12-24'), uso('2', '2026-11-25'), uso('3', '2026-11-24')] }, dia('2026-12-24'), 30);
  assert.equal(vezes.get('d'), 2);
  const descrever = item => resumoDaAgenda({ type: item.recurrenceType, config: item.recurrenceConfig });
  const texto = listaParaMedico([itemDe({}), avulso], '2026-12-24', descrever, undefined, { dias: 30, vezes });
  assert.match(texto, /1 comprimido às 08:00\. Todos os dias, 21 dias com e 7 sem\./);
  assert.match(texto, /Uso: quando necessário\. Usado 2 vezes nos últimos 30 dias\./);
  assert.match(listaParaMedico([avulso], '2026-12-24', descrever, undefined, { dias: 30, vezes: new Map() }), /Sem uso nos últimos 30 dias\./);
});
