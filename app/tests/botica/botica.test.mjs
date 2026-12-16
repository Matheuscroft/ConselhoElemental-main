import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from '../cycles/load-store.mjs';
import { loadComponent } from '../elemental/load-component.mjs';

const lib = loadComponent('src/lib/botica/itens.ts');
const hoje = () => new Date();
const chave = (d = hoje()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const entrada = (extra = {}) => ({
  nome: 'Creatina', forma: 'po', categoria: 'suplemento', necessario: false, inicio: chave(),
  horarios: [{ hora: '08:00', dose: 5 }], recurrenceType: 'DAILY', recurrenceConfig: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] }, ...extra,
});
const ciclo = (store, id) => store.getState().habits.find(h => h.sourceModule === 'modulo_botica' && h.sourceRefId === id);
const completo = (store, id) => Boolean(ciclo(store, id).completions.some(c => String(c.dateKey ?? c.completionDate).slice(0, 10) === chave()));

test('validação: dose pelo passo da forma, horários únicos, datas e aviso', () => {
  const nid = () => 'id';
  assert.throws(() => lib.validarItem(entrada({ nome: ' ' }), nid));
  assert.throws(() => lib.validarItem(entrada({ forma: 'comprimido', horarios: [{ hora: '08:00', dose: 0.3 }] }), nid));
  assert.doesNotThrow(() => lib.validarItem(entrada({ forma: 'comprimido', horarios: [{ hora: '08:00', dose: 0.5 }] }), nid));
  assert.throws(() => lib.validarItem(entrada({ horarios: [{ hora: '08:00', dose: 5 }, { hora: '08:00', dose: 5 }] }), nid));
  assert.throws(() => lib.validarItem(entrada({ horarios: [{ hora: '25:00', dose: 5 }] }), nid));
  assert.throws(() => lib.validarItem(entrada({ horarios: [] }), nid));
  assert.throws(() => lib.validarItem(entrada({ fim: '2000-01-01' }), nid));
  assert.throws(() => lib.validarItem(entrada({ avisoDias: 0 }), nid));
  const ok = lib.validarItem(entrada({ horarios: [{ hora: '20:00', dose: 5 }, { hora: '08:00', dose: 5 }], fim: '2099-01-01' }), nid);
  assert.deepEqual(ok.horarios.map(h => h.hora), ['08:00', '20:00']);
  assert.equal(ok.recurrenceConfig.until, '2099-01-01');
  assert.equal(ok.areaId, 'area-nutricao');
  assert.equal(lib.validarItem(entrada({ categoria: 'remedio' }), nid).subareaId, 'sub-saude-fisica-medicamentos');
  assert.equal(lib.validarItem(entrada({ recurrenceType: 'INTERVAL', recurrenceConfig: { everyDays: 3 } }), nid).recurrenceConfig.anchor, chave());
  assert.equal(lib.validarItem(entrada({ necessario: true, horarios: [], recurrenceType: 'DAILY', recurrenceConfig: {} }), nid).horarios.length, 0);
});

test('leitura descarta lixo e a busca acha por nome ou princípio ativo, sem acento', () => {
  assert.deepEqual(lib.readBoticaSettings({ itens: [{ lixo: 1 }], usos: 'x' }), { itens: [], lancamentos: [], usos: [], pulos: [], frascos: [] });
  const itens = [{ nome: 'Dipirona', principioAtivo: 'Metamizol' }, { nome: 'Vitamina D' }];
  assert.equal(lib.buscarItens(itens, 'metamizól').length, 1);
  assert.equal(lib.buscarItens(itens, 'vit').length, 1);
});

test('ciclo do item: criado com alvo = doses, conclui só com todas as doses e desfaz ao desmarcar', () => {
  const { store } = fixture();
  const item = store.getState().saveBoticaItem(entrada({ horarios: [{ hora: '08:00', dose: 5 }, { hora: '20:00', dose: 5 }] }));
  const habit = ciclo(store, item.id);
  assert.equal(habit.dailyTracking.target, 2);
  assert.equal(habit.recurrenceConfig.time, '08:00');
  const [a, b] = item.horarios;
  store.getState().takeBoticaDose(item.id, a.id);
  assert.equal(completo(store, item.id), false);
  store.getState().takeBoticaDose(item.id, a.id);
  assert.equal(ciclo(store, item.id).dailyEntries.length, 1, 'marcar de novo não duplica');
  store.getState().takeBoticaDose(item.id, b.id);
  assert.equal(completo(store, item.id), true);
  store.getState().undoBoticaDose(item.id, b.id);
  assert.equal(completo(store, item.id), false);
});

test('pular não conta como dose; marcar depois tira o pulo', () => {
  const { store } = fixture();
  const item = store.getState().saveBoticaItem(entrada());
  const dose = item.horarios[0];
  store.getState().skipBoticaDose(item.id, dose.id);
  assert.equal(store.getState().boticaSettings().pulos.length, 1);
  assert.equal(ciclo(store, item.id).dailyEntries?.length ?? 0, 0);
  assert.equal(completo(store, item.id), false);
  store.getState().takeBoticaDose(item.id, dose.id, hoje(), new Date());
  assert.equal(store.getState().boticaSettings().pulos.length, 0);
  assert.equal(completo(store, item.id), true);
});

test('estoque: compras e ajustes menos doses e usos; aviso por dias restantes', () => {
  const { store } = fixture();
  const s = store.getState();
  const item = s.saveBoticaItem(entrada({ forma: 'capsula', horarios: [{ hora: '08:00', dose: 2 }], avisoDias: 7 }));
  const leitura = () => { const cfg = store.getState().boticaSettings(); const it = cfg.itens[0]; const doses = ciclo(store, item.id).dailyEntries ?? []; return lib.estoqueDe(it, cfg, doses.map(d => ({ ...d, itemId: item.id }))); };
  s.addBoticaPurchase(item.id, 30);
  assert.equal(leitura(), 30);
  s.takeBoticaDose(item.id, item.horarios[0].id);
  assert.equal(leitura(), 28);
  s.adjustBoticaStock(item.id, -3);
  assert.equal(leitura(), 25);
  const sit = lib.situacaoDoEstoque(store.getState().boticaSettings().itens[0], 25);
  assert.equal(sit.diasRestantes, 12);
  assert.equal(sit.avisar, false);
  assert.equal(lib.situacaoDoEstoque(store.getState().boticaSettings().itens[0], 10).avisar, true);
  assert.throws(() => s.addBoticaPurchase(item.id, 0));
  assert.equal(lib.estoqueDe({ ...store.getState().boticaSettings().itens[0], forma: 'creme' }, store.getState().boticaSettings(), []), null);
});

test('"quando necessário": sem ciclo, sem pontos, desconta do estoque', () => {
  const { store } = fixture();
  const s = store.getState();
  const item = s.saveBoticaItem(entrada({ nome: 'Analgésico', forma: 'comprimido', categoria: 'remedio', necessario: true, horarios: [], recurrenceConfig: {} }));
  assert.equal(ciclo(store, item.id), undefined);
  s.addBoticaPurchase(item.id, 10);
  const uso = s.useBoticaAsNeeded(item.id, 1);
  const cfg = store.getState().boticaSettings();
  assert.equal(lib.estoqueDe(cfg.itens[0], cfg, []), 9);
  assert.throws(() => s.takeBoticaDose(item.id, 'x'));
  s.undoBoticaUse(uso);
  assert.equal(store.getState().boticaSettings().usos.length, 0);
  assert.throws(() => s.saveBoticaItem(entrada(), item.id), /crie outro item/);
});

test('"a cada N dias" no item: só dispara no ritmo, e arquivar encerra a agenda sem apagar o ciclo', () => {
  const { store } = fixture();
  const s = store.getState();
  const item = s.saveBoticaItem(entrada({ recurrenceType: 'INTERVAL', recurrenceConfig: { everyDays: 3, anchor: chave() } }));
  const dia = n => { const d = hoje(); d.setDate(d.getDate() + n); return d; };
  assert.deepEqual([0, 1, 2, 3].map(n => lib.itemNoDia(item, dia(n))), [true, false, false, true]);
  s.setBoticaItemArchived(item.id, true);
  assert.ok(ciclo(store, item.id), 'o ciclo continua, com a agenda encerrada');
  assert.equal(lib.itemNoDia(store.getState().boticaSettings().itens[0], hoje()), false);
  s.setBoticaItemArchived(item.id, false);
  assert.equal(ciclo(store, item.id).recurrenceConfig.until, undefined);
});

test('doses do dia saem em ordem de horário e refletem tomada, pulo e pendência', () => {
  const { store } = fixture();
  const s = store.getState();
  const a = s.saveBoticaItem(entrada({ nome: 'B', horarios: [{ hora: '20:00', dose: 5 }] }));
  const b = s.saveBoticaItem(entrada({ nome: 'A', horarios: [{ hora: '08:00', dose: 5 }, { hora: '12:00', dose: 5 }] }));
  s.takeBoticaDose(b.id, b.horarios[0].id);
  s.skipBoticaDose(b.id, b.horarios[1].id);
  const cfg = store.getState().boticaSettings();
  const entradas = new Map(cfg.itens.map(i => [i.id, (ciclo(store, i.id).dailyEntries ?? [])]));
  const doses = lib.dosesDoDia(cfg, entradas, hoje(), chave());
  assert.deepEqual(doses.map(d => [d.horario.hora, d.estado]), [['08:00', 'tomada'], ['12:00', 'pulada'], ['20:00', 'pendente']]);
  assert.equal(a.nome, 'B');
});

test('área escolhida vale sobre a padrão da categoria; sem escolha segue a categoria', () => {
  const nid = () => 'id';
  const escolhida = lib.validarItem(entrada({ categoria: 'remedio', areaId: 'area-nutricao', subareaId: 'sub-nutricao-suplementacao' }), nid);
  assert.deepEqual([escolhida.areaId, escolhida.subareaId], ['area-nutricao', 'sub-nutricao-suplementacao']);
  assert.equal(lib.validarItem(entrada({ categoria: 'cuidado' }), nid).subareaId, 'sub-saude-fisica-pele');
});

test('duração vira data final (o início conta) e a data final vira duração; total de doses', () => {
  assert.equal(lib.fimPorDuracao('2026-12-05', 10), '2026-12-14');
  assert.equal(lib.fimPorDuracao('2026-12-05', 1), '2026-12-05');
  assert.equal(lib.fimPorDuracao('2026-12-25', 10), '2027-01-03');
  assert.equal(lib.fimPorDuracao('2028-02-27', 3), '2028-02-29');
  assert.equal(lib.fimPorDuracao('2026-12-05', 0), null);
  assert.equal(lib.fimPorDuracao('2026-12-05', 400), null);
  assert.equal(lib.duracaoEmDias('2026-12-05', '2026-12-14'), 10);
  assert.equal(lib.duracaoEmDias('2026-12-05', '2026-12-04'), null);
  const base = { horarios: [{ id: 'a', hora: '08:00', dose: 1 }, { id: 'b', hora: '20:00', dose: 1 }], recurrenceType: 'DAILY', recurrenceConfig: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] }, inicio: '2026-12-05', fim: '2026-12-14', necessario: false };
  assert.equal(lib.totalDeDoses(base), 20, '10 dias, 2 doses por dia');
  assert.equal(lib.totalDeDoses({ ...base, recurrenceType: 'INTERVAL', recurrenceConfig: { everyDays: 2, anchor: '2026-12-05' } }), 10, 'dia sim, dia não: 5 dias x 2');
  assert.equal(lib.totalDeDoses({ ...base, fim: undefined }), null);
});

test('dois aparelhos que lançam compras, usos e pulos offline ficam com tudo depois da fusão da conta', () => {
  const { mergeValues } = loadComponent('src/lib/backup/account-merge.ts');
  const dia = '2026-12-05', quando = '2026-12-05T10:00:00.000Z';
  const item = { id: 'i1', nome: 'Creatina', forma: 'po', categoria: 'suplemento', horarios: [{ id: 'h1', hora: '08:00', dose: 5 }], necessario: false };
  const lanc = (id, quantidade) => ({ id, itemId: 'i1', tipo: 'compra', quantidade, dateKey: dia, recordedAt: quando });
  const uso = id => ({ id, itemId: 'i1', dose: 1, dateKey: dia, recordedAt: quando });
  const perfil = botica => ({ user: { id: 'u', name: 'M', botica } });
  const base = perfil({ itens: [item], lancamentos: [lanc('c0', 30)], usos: [], pulos: [] });
  const celular = perfil({ itens: [item], lancamentos: [lanc('c0', 30), lanc('c1', 10)], usos: [uso('u1')], pulos: [] });
  const tablet = perfil({ itens: [item], lancamentos: [lanc('c0', 30), lanc('c2', 5)], usos: [uso('u2')], pulos: [{ id: 'p1', itemId: 'i1', doseId: 'h1', dateKey: dia, recordedAt: quando }] });
  const unido = mergeValues(base, celular, tablet).user.botica;
  assert.deepEqual(unido.lancamentos.map(l => l.id).sort(), ['c0', 'c1', 'c2']);
  assert.deepEqual(unido.usos.map(u => u.id).sort(), ['u1', 'u2']);
  assert.equal(unido.pulos.length, 1);
  assert.equal(unido.itens.length, 1);
  // Um desfaz o uso que o outro não mexeu: sai, sem derrubar o que o outro lançou.
  const desfeito = perfil({ itens: [item], lancamentos: [lanc('c0', 30), lanc('c1', 10)], usos: [], pulos: [] });
  const depois = mergeValues(celular, desfeito, perfil({ itens: [item], lancamentos: [lanc('c0', 30), lanc('c1', 10), lanc('c3', 7)], usos: [uso('u1')], pulos: [] })).user.botica;
  assert.deepEqual(depois.usos, []);
  assert.deepEqual(depois.lancamentos.map(l => l.id).sort(), ['c0', 'c1', 'c3']);
});

test('unidade no singular até 1 e no plural acima (comprimido, gota, g)', () => {
  assert.equal(lib.unidadeDe('comprimido', 1), 'comprimido');
  assert.equal(lib.unidadeDe('comprimido', 0.5), 'comprimido');
  assert.equal(lib.unidadeDe('comprimido', 1.5), 'comprimidos');
  assert.equal(lib.unidadeDe('comprimido', 20), 'comprimidos');
  assert.equal(lib.unidadeDe('gotas', 1), 'gota');
  assert.equal(lib.unidadeDe('gotas', 10), 'gotas');
  assert.equal(lib.unidadeDe('po', 5), 'g');
  assert.equal(lib.unidadeDe('creme', 2), 'aplicações');
});

test('a subárea "Medicamentos e tratamentos" vem do catálogo do app e chega a qualquer conta, mesmo uma sem subáreas salvas', () => {
  const { AREAS_WITH_SUBAREAS } = loadComponent('src/constants/areas-with-subareas.ts');
  const { subareasDaArea } = loadComponent('src/lib/areas/subareas.ts');
  const { glifoDaArea } = loadComponent('src/components/elemental/glifos-area.ts');
  const fisica = AREAS_WITH_SUBAREAS.find(area => area.id === 'area-saude-fisica');
  const daConta = subareasDaArea(fisica, AREAS_WITH_SUBAREAS, {});
  assert.ok(daConta.some(sub => sub.id === 'sub-saude-fisica-medicamentos' && sub.name === 'Medicamentos e tratamentos'));
  assert.equal(new Set(AREAS_WITH_SUBAREAS.flatMap(area => area.subareas.map(sub => sub.id))).size, AREAS_WITH_SUBAREAS.flatMap(area => area.subareas).length, 'ids de subárea únicos');
  assert.ok(glifoDaArea('sub-saude-fisica-medicamentos'), 'o glifo vem da área-mãe');
  for (const { areaId, subareaId } of Object.values(lib.AREA_PADRAO)) {
    const area = AREAS_WITH_SUBAREAS.find(item => item.id === areaId);
    assert.ok(area?.subareas.some(sub => sub.id === subareaId), `${subareaId} existe em ${areaId}`);
  }
});

test('visão por dia: dose sem registro vira esquecida depois do dia, pendente hoje; só lê', () => {
  const { store } = fixture();
  const item = store.getState().saveBoticaItem({ nome: 'Vitamina D', forma: 'capsula', categoria: 'suplemento', necessario: false,
    horarios: [{ hora: '08:00', dose: 1 }, { hora: '20:00', dose: 1 }], recurrenceType: 'DAILY', recurrenceConfig: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] },
    inicio: chave(new Date(Date.now() - 10 * 86400000)), avisoDias: 7 });
  const estado = () => store.getState();
  const cfg = () => lib.readBoticaSettings(estado().user.botica);
  const mapa = () => new Map(cfg().itens.map(i => [i.id, (estado().habits.find(h => h.sourceRefId === i.id)?.dailyEntries ?? [])]));
  const hojeData = new Date();
  const ontem = new Date(hojeData.getFullYear(), hojeData.getMonth(), hojeData.getDate() - 1, 12);
  const h0 = item.horarios[0];
  estado().takeBoticaDose(item.id, h0.id, ontem);
  estado().skipBoticaDose(item.id, item.horarios[1].id, ontem);
  const antes = JSON.stringify(estado().user.botica);
  const dias = lib.adesaoDosDias(cfg(), mapa(), hojeData, 7);
  assert.equal(dias.length, 7);
  assert.equal(dias[0].ehHoje, true);
  assert.deepEqual(dias[0].doses.map(d => d.estado), ['pendente', 'pendente']);
  assert.deepEqual(dias[1].doses.map(d => d.estado), ['tomada', 'pulada']);
  assert.deepEqual(dias[2].doses.map(d => d.estado), ['esquecida', 'esquecida']);
  const r = lib.resumoDeAdesao(dias);
  assert.deepEqual([r.tomadas, r.puladas, r.esquecidas, r.vencidas], [1, 1, 10, 12]);
  assert.equal(Math.round(r.taxa * 100), 8);
  assert.equal(JSON.stringify(estado().user.botica), antes, 'apenas leitura');
  assert.equal(lib.resumoDeAdesao(lib.adesaoDosDias(lib.boticaVazia(), new Map(), hojeData, 7)).taxa, null);
});

test('visão por dia: item arquivado mantém o histórico dos dias em que valia e some depois', () => {
  const { store } = fixture();
  const item = store.getState().saveBoticaItem({ nome: 'Antibiótico', forma: 'comprimido', categoria: 'remedio', necessario: false,
    horarios: [{ hora: '08:00', dose: 1 }], recurrenceType: 'DAILY', recurrenceConfig: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] },
    inicio: chave(new Date(Date.now() - 5 * 86400000)), avisoDias: 7 });
  store.getState().setBoticaItemArchived(item.id, true);
  const cfg = lib.readBoticaSettings(store.getState().user.botica);
  const dias = lib.adesaoDosDias(cfg, new Map(), new Date(), 7);
  assert.equal(dias[0].doses.length, 0, 'hoje já não conta');
  assert.ok(dias.slice(1, 6).every(d => d.doses.length === 1 && d.doses[0].estado === 'esquecida'), 'os dias anteriores seguem no histórico');
  assert.equal(dias[6].doses.length, 0, 'antes do início não há dose');
});

test('o início vale como dia local: item que começa amanhã não aparece hoje', () => {
  const { store } = fixture();
  const amanha = new Date(); amanha.setDate(amanha.getDate() + 1);
  store.getState().saveBoticaItem(entrada({ inicio: chave(amanha) }));
  const cfg = lib.readBoticaSettings(store.getState().user.botica);
  assert.equal(lib.dosesDoDia(cfg, new Map(), hoje(), chave()).length, 0);
  assert.equal(lib.dosesDoDia(cfg, new Map(), amanha, chave(amanha)).length, 1);
});

test('validade da embalagem: dias restantes, aviso em 30 dias e vencida; data inválida é recusada', () => {
  const dia = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return chave(d); };
  assert.equal(lib.situacaoDaValidade({}, hoje()), null);
  assert.deepEqual(lib.situacaoDaValidade({ validade: dia(45) }, hoje()), { dias: 45, vencida: false, avisar: false });
  assert.deepEqual(lib.situacaoDaValidade({ validade: dia(10) }, hoje()), { dias: 10, vencida: false, avisar: true });
  assert.deepEqual(lib.situacaoDaValidade({ validade: dia(0) }, hoje()), { dias: 0, vencida: false, avisar: true });
  assert.deepEqual(lib.situacaoDaValidade({ validade: dia(-3) }, hoje()), { dias: -3, vencida: true, avisar: true });
  assert.throws(() => lib.validarItem(entrada({ validade: '31/12/2026' }), () => 'id'));
  assert.equal(lib.validarItem(entrada({ validade: dia(5) }), () => 'id').validade, dia(5));
});

test('pausa: tira as doses da rotina e do histórico, o ciclo para, retomar volta; tomar pausado é recusado', () => {
  const { store } = fixture();
  const s = () => store.getState();
  const item = s().saveBoticaItem(entrada({ inicio: chave(new Date(Date.now() - 3 * 86400000)) }));
  const cfg = () => lib.readBoticaSettings(s().user.botica);
  const mapa = () => new Map([[item.id, ciclo(store, item.id).dailyEntries ?? []]]);
  assert.equal(lib.dosesDoDia(cfg(), mapa(), hoje(), chave()).length, 1);
  s().setBoticaItemPaused(item.id, true);
  assert.equal(lib.pausadoAgora(cfg().itens[0]), true);
  assert.equal(lib.dosesDoDia(cfg(), mapa(), hoje(), chave()).length, 0, 'hoje sem dose');
  assert.ok(ciclo(store, item.id).recurrenceConfig.until, 'o ciclo também para');
  assert.throws(() => s().takeBoticaDose(item.id, item.horarios[0].id, hoje()));
  assert.throws(() => s().setBoticaItemPaused(item.id, true), /já está pausado/);
  assert.equal(lib.adesaoDosDias(cfg(), mapa(), hoje(), 7)[0].doses.length, 0);
  // pausa aberta e desfeita no mesmo dia não deixa rastro
  s().setBoticaItemPaused(item.id, false);
  assert.equal(cfg().itens[0].pausas, undefined);
  assert.equal(ciclo(store, item.id).recurrenceConfig.until, undefined);
  assert.equal(lib.dosesDoDia(cfg(), mapa(), hoje(), chave()).length, 1);
  // pausa de dias passados: fica registrada e os dias dentro dela não viram "esquecidos"
  const velho = { ...cfg().itens[0], pausas: [{ de: chave(new Date(Date.now() - 2 * 86400000)), ate: chave(new Date(Date.now() - 1 * 86400000)) }] };
  const dias = lib.adesaoDosDias({ ...cfg(), itens: [velho] }, mapa(), hoje(), 4);
  assert.deepEqual(dias.map(d => d.doses.length), [1, 0, 0, 1]);
  // editar o item preserva as pausas
  s().setBoticaItemPaused(item.id, true);
  s().saveBoticaItem(entrada({ nome: 'Creatina Mono' }), item.id);
  assert.equal(lib.pausadoAgora(cfg().itens[0]), true);
});

test('editar um item arquivado preserva a data do arquivamento', () => {
  const { store } = fixture();
  const item = store.getState().saveBoticaItem(entrada());
  store.getState().setBoticaItemArchived(item.id, true);
  const antes = lib.readBoticaSettings(store.getState().user.botica).itens[0].arquivadoEm;
  assert.equal(antes, chave());
  store.getState().saveBoticaItem(entrada({ nome: 'Outro nome' }), item.id);
  assert.equal(lib.readBoticaSettings(store.getState().user.botica).itens[0].arquivadoEm, antes);
});

test('frasco de item não contável: a duração real dos que acabaram prevê o atual', () => {
  const dia = n => { const d = new Date(); d.setDate(d.getDate() + n); return chave(d); };
  const f = (id, abertoEm, acabouEm) => ({ id, itemId: 'i', abertoEm, ...(acabouEm ? { acabouEm } : {}), recordedAt: '2026-12-01T10:00:00.000Z' });
  const item = { id: 'i', avisoDias: 7 };
  const sem = lib.previsaoDoFrasco(item, { frascos: [] }, chave());
  assert.deepEqual([sem.aberto, sem.duracaoMedia, sem.diasRestantes, sem.avisar], [false, null, null, false]);
  const soAberto = lib.previsaoDoFrasco(item, { frascos: [f('a', dia(-10))] }, chave());
  assert.deepEqual([soAberto.aberto, soAberto.abertoHa, soAberto.duracaoMedia, soAberto.acabaEm], [true, 10, null, null]);
  // dois frascos: 40 e 50 dias -> média 45; o atual está aberto há 40 -> faltam 5 (< 7, avisa)
  const frascos = [f('a', dia(-140), dia(-100)), f('b', dia(-100), dia(-50)), f('c', dia(-40))];
  const p = lib.previsaoDoFrasco(item, { frascos }, chave());
  assert.deepEqual([p.duracaoMedia, p.frascosMedidos, p.abertoHa, p.diasRestantes, p.avisar, p.passouDaMedia], [45, 2, 40, 5, true, false]);
  assert.equal(p.acabaEm, dia(5));
  const passou = lib.previsaoDoFrasco(item, { frascos: [f('a', dia(-90), dia(-50)), f('c', dia(-60))] }, chave());
  assert.deepEqual([passou.diasRestantes, passou.passouDaMedia, passou.avisar], [-20, true, false]);
  assert.equal(lib.previsaoDoFrasco(item, { frascos: [f('z', dia(0), dia(0))] }, chave()).duracaoMedia, 1, 'abriu e acabou no mesmo dia conta 1');
});

test('abrir, acabar e desfazer frasco; item contável é recusado; a leitura descarta frasco inválido', () => {
  const { store } = fixture();
  const s = () => store.getState();
  const cfg = () => lib.readBoticaSettings(s().user.botica);
  const creme = s().saveBoticaItem(entrada({ nome: 'Shampoo', forma: 'shampoo', horarios: [{ hora: '08:00', dose: 1 }] }));
  const po = s().saveBoticaItem(entrada({ nome: 'Creatina' }));
  assert.throws(() => s().openBoticaBottle(po.id), /estoque contado/);
  assert.throws(() => s().finishBoticaBottle(creme.id), /Não há frasco aberto/);
  s().openBoticaBottle(creme.id);
  assert.equal(cfg().frascos.length, 1);
  s().openBoticaBottle(creme.id); // novo frasco fecha o anterior
  const [a, b] = cfg().frascos;
  assert.equal(a.acabouEm, chave()); assert.equal(a.fechadoPor, b.id); assert.equal(b.acabouEm, undefined);
  s().undoBoticaBottle(creme.id); // apaga o novo e reabre o anterior
  assert.equal(cfg().frascos.length, 1); assert.equal(cfg().frascos[0].acabouEm, undefined); assert.equal(cfg().frascos[0].fechadoPor, undefined);
  s().finishBoticaBottle(creme.id);
  assert.equal(lib.frascoAberto(creme, cfg()), undefined);
  s().undoBoticaBottle(creme.id); // reabre o último que acabou
  assert.ok(lib.frascoAberto(creme, cfg()));
  assert.deepEqual(lib.readBoticaSettings({ frascos: [{ id: 'x', itemId: 'i', abertoEm: '2026-12-05', acabouEm: '2026-12-01', recordedAt: 'r' }, { id: 'y', itemId: 'i', abertoEm: 'ontem', recordedAt: 'r' }] }).frascos, []);
});

test('dois aparelhos que abrem frascos diferentes offline ficam com os dois depois da fusão', () => {
  const { mergeValues } = loadComponent('src/lib/backup/account-merge.ts');
  const item = { id: 'i1', nome: 'Shampoo', forma: 'shampoo', categoria: 'cuidado', horarios: [{ id: 'h1', hora: '08:00', dose: 1 }], necessario: false };
  const fr = (id, abertoEm, extra = {}) => ({ id, itemId: 'i1', abertoEm, recordedAt: '2026-12-05T10:00:00.000Z', ...extra });
  const perfil = frascos => ({ user: { id: 'u', name: 'M', botica: { itens: [item], lancamentos: [], usos: [], pulos: [], frascos } } });
  const base = perfil([fr('f0', '2026-11-01')]);
  const celular = perfil([fr('f0', '2026-11-01', { acabouEm: '2026-12-01' }), fr('f1', '2026-12-01')]);
  const tablet = perfil([fr('f0', '2026-11-01'), fr('f2', '2026-12-02')]);
  const unido = mergeValues(base, celular, tablet).user.botica.frascos;
  assert.deepEqual(unido.map(f => f.id).sort(), ['f0', 'f1', 'f2']);
  assert.equal(unido.find(f => f.id === 'f0').acabouEm, '2026-12-01');
});

test('lista para o médico: só ativos, por categoria, sem estoque, com doses, período e adesão', () => {
  const { listaParaMedico } = loadComponent('src/lib/botica/lista.ts');
  const agenda = () => 'Todos os dias';
  const base = { forma: 'comprimido', recurrenceType: 'DAILY', recurrenceConfig: {}, inicio: '2026-12-01', avisoDias: 7, areaId: 'a', subareaId: 's' };
  const itens = [
    { ...base, id: '1', nome: 'Losartana', concentracao: '50 mg', principioAtivo: 'losartana potássica', categoria: 'remedio', necessario: false, horarios: [{ id: 'h', hora: '08:00', dose: 1 }, { id: 'h2', hora: '20:00', dose: 0.5 }], fim: '2026-12-31', instrucoes: 'Após o café' },
    { ...base, id: '2', nome: 'Creatina', forma: 'po', categoria: 'suplemento', necessario: false, horarios: [{ id: 'h', hora: '09:00', dose: 5 }], pausas: [{ de: '2026-12-03' }] },
    { ...base, id: '3', nome: 'Dipirona', categoria: 'remedio', necessario: true, horarios: [] },
    { ...base, id: '4', nome: 'Antigo', categoria: 'remedio', necessario: false, horarios: [{ id: 'h', hora: '08:00', dose: 1 }], arquivado: true, arquivadoEm: '2026-12-02' },
  ];
  const texto = listaParaMedico(itens, '2026-12-06', agenda, { dias: 30, tomadas: 18, vencidas: 21 });
  assert.match(texto, /^Lista de remédios, suplementos e cuidados — 06\/12\/2026/);
  assert.ok(texto.indexOf('REMÉDIOS') < texto.indexOf('SUPLEMENTOS'));
  assert.match(texto, /- Losartana: losartana potássica 50 mg, comprimido\n  1 comprimido às 08:00; 0,5 comprimido às 20:00\. Todos os dias\.\n  Desde 01\/12\/2026 até 31\/12\/2026\.\n  Instruções: Após o café/);
  assert.match(texto, /- Dipirona: comprimido\n  Uso: quando necessário\./);
  assert.match(texto, /Pausado no momento/);
  assert.doesNotMatch(texto, /Antigo/);
  assert.doesNotMatch(texto, /estoque|compra/i);
  assert.match(texto, /Doses tomadas nos últimos 30 dias: 18 de 21 \(86%\)\./);
  assert.match(listaParaMedico([], '2026-12-06', agenda), /Nenhum item cadastrado\./);
  assert.doesNotMatch(listaParaMedico(itens, '2026-12-06', agenda, { dias: 30, tomadas: 0, vencidas: 0 }), /Doses tomadas nos últimos/);
});

test('vários compostos: validados, espelhados no princípio ativo antigo, achados na busca e lidos em itens antigos', () => {
  const nid = () => 'id';
  const v = lib.validarItem(entrada({ nome: 'Tylenol', forma: 'comprimido', compostos: [{ nome: 'Paracetamol', concentracao: '500 mg' }, { nome: 'Cafeína', concentracao: '65 mg' }, { nome: '', concentracao: '' }] }), nid);
  assert.deepEqual(v.compostos, [{ nome: 'Paracetamol', concentracao: '500 mg' }, { nome: 'Cafeína', concentracao: '65 mg' }], 'linha vazia é descartada');
  assert.equal(v.principioAtivo, 'Paracetamol + Cafeína');
  assert.equal(v.concentracao, '500 mg');
  assert.equal(lib.descreverCompostos(v), 'Paracetamol 500 mg + Cafeína 65 mg');
  assert.equal(lib.buscarItens([{ ...v, id: 'x' }], 'cafeina').length, 1);
  assert.throws(() => lib.validarItem(entrada({ compostos: Array.from({ length: 7 }, (_, i) => ({ nome: `C${i}` })) }), nid), /No máximo 6/);
  assert.equal(lib.validarItem(entrada(), nid).compostos, undefined, 'sem composto não grava lista');
  // item antigo: só princípio ativo e concentração
  const antigo = { principioAtivo: 'Metamizol', concentracao: '1 g' };
  assert.deepEqual(lib.compostosDe(antigo), [{ nome: 'Metamizol', concentracao: '1 g' }]);
  assert.equal(lib.descreverCompostos(antigo), 'Metamizol 1 g');
  // quem ainda manda os campos antigos continua valendo
  const legado = lib.validarItem(entrada({ principioAtivo: 'Dipirona', concentracao: '500 mg' }), nid);
  assert.deepEqual(legado.compostos, [{ nome: 'Dipirona', concentracao: '500 mg' }]);
  // dado malformado não quebra
  assert.deepEqual(lib.compostosDe({ compostos: 'x', principioAtivo: undefined }), []);
});

test('dia passado: tomar, pular e desfazer valem retroativamente e o histórico mostra a hora marcada', () => {
  const { store } = fixture();
  const s = () => store.getState();
  const cfg = () => lib.readBoticaSettings(s().user.botica);
  const item = s().saveBoticaItem(entrada({ inicio: chave(new Date(Date.now() - 5 * 86400000)), horarios: [{ hora: '08:00', dose: 5 }, { hora: '20:00', dose: 5 }] }));
  const h = item.horarios;
  const ontem = new Date(); ontem.setDate(ontem.getDate() - 1); ontem.setHours(12, 0, 0, 0);
  const as8 = new Date(ontem); as8.setHours(8, 0, 0, 0);
  const mapa = () => new Map([[item.id, ciclo(store, item.id).dailyEntries ?? []]]);
  const dia = () => lib.adesaoDosDias(cfg(), mapa(), hoje(), 3)[1];
  assert.deepEqual(dia().doses.map(d => d.estado), ['esquecida', 'esquecida']);
  s().takeBoticaDose(item.id, h[0].id, ontem, as8);
  assert.deepEqual(dia().doses.map(d => d.estado), ['tomada', 'esquecida']);
  assert.equal(new Date(dia().doses[0].registradaEm).getHours(), 8, 'a hora marcada fica no dia de ontem');
  assert.equal(new Date(dia().doses[0].registradaEm).getDate(), as8.getDate());
  s().skipBoticaDose(item.id, h[1].id, ontem);
  assert.deepEqual(dia().doses.map(d => d.estado), ['tomada', 'pulada']);
  assert.ok(dia().doses[1].registradaEm);
  // tomar a que foi pulada troca o estado; desfazer volta a "esquecida"
  s().takeBoticaDose(item.id, h[1].id, ontem, new Date(ontem));
  assert.deepEqual(dia().doses.map(d => d.estado), ['tomada', 'tomada']);
  assert.ok(ciclo(store, item.id).completions.some(c => String(c.dateKey ?? c.completionDate).slice(0, 10) === chave(ontem)), 'o dia de ontem concluiu pelas regras comuns');
  s().undoBoticaDose(item.id, h[0].id, ontem);
  assert.deepEqual(dia().doses.map(d => d.estado), ['esquecida', 'tomada']);
  assert.ok(!ciclo(store, item.id).completions.some(c => String(c.dateKey ?? c.completionDate).slice(0, 10) === chave(ontem)), 'desfazer reabre o dia');
});

test('aparência: padrão por forma, escolha validada, dado ruim cai no padrão e todo ícone desenha', async () => {
  const ap = loadComponent('src/lib/botica/aparencia.ts');
  const { PilulaIcone } = loadComponent('src/components/botica/PilulaIcone.tsx');
  const { renderToStaticMarkup } = (await import('node:module')).createRequire(import.meta.url)('react-dom/server');
  const React = (await import('node:module')).createRequire(import.meta.url)('react');
  assert.deepEqual(ap.aparenciaDe('comprimido'), { cor: 'branco', cor2: 'cinza', formato: 'redondo' });
  assert.equal(ap.aparenciaDe('creme').formato, undefined, 'só comprimido tem formato');
  assert.deepEqual(ap.aparenciaDe('capsula', { cor: 'vermelho', cor2: 'amarelo' }), { cor: 'vermelho', cor2: 'amarelo' });
  assert.deepEqual(ap.aparenciaDe('comprimido', { cor: 'xxx', formato: 'estrela' }), { cor: 'branco', cor2: 'cinza', formato: 'redondo' }, 'dado ruim volta ao padrão');
  assert.deepEqual(ap.aparenciaDe('gotas', 'lixo'), ap.aparenciaDe('gotas'));
  assert.equal(ap.validarAparencia('comprimido', undefined), undefined);
  assert.deepEqual(ap.validarAparencia('comprimido', { formato: 'oval', cor: 'rosa' }), { cor: 'rosa', cor2: 'cinza', formato: 'oval' });
  assert.throws(() => ap.validarAparencia('comprimido', { cor: 'xxx' }), /cor da lista/);
  assert.throws(() => ap.validarAparencia('comprimido', { formato: 'estrela' }), /formato/);
  assert.equal(new Set(ap.CORES.map(c => c.id)).size, ap.CORES.length);
  assert.ok(ap.CORES.some(c => c.id === 'preto'), 'há preto entre as cores com nome');
  assert.deepEqual(ap.aparenciaDe('capsula', { cor: '#A1B2C3', cor2: 'preto' }), { cor: '#a1b2c3', cor2: 'preto' }, 'cor livre vale e vem em minúsculas');
  assert.deepEqual(ap.validarAparencia('capsula', { cor: '#112233' }), { cor: '#112233', cor2: 'branco' });
  assert.throws(() => ap.validarAparencia('capsula', { cor: '#12345' }), /cor da lista/, 'hex incompleto não vale');
  assert.deepEqual(ap.aparenciaDe('capsula', { cor: 'red' }), ap.aparenciaDe('capsula'), 'nome de cor do CSS não vale');
  // o item guarda a aparência escolhida
  const v = lib.validarItem(entrada({ forma: 'comprimido', aparencia: { formato: 'alongado', cor: 'azul', cor2: 'branco' } }), () => 'id');
  assert.deepEqual(v.aparencia, { cor: 'azul', cor2: 'branco', formato: 'alongado' });
  assert.equal(lib.validarItem(entrada(), () => 'id').aparencia, undefined);
  assert.equal(lib.validarItem(entrada({ aparencia: null }), () => 'id').aparencia, undefined, 'voltar ao padrão apaga a escolha');
  // cada forma desenha algo e o ícone só é lido por leitor de tela quando recebe rótulo
  for (const forma of lib.FORMAS.map(f => f.valor)) {
    const html = renderToStaticMarkup(React.createElement(PilulaIcone, { forma }));
    assert.match(html, /<svg[^>]*aria-hidden="true"/, forma);
    assert.match(html, /<(path|rect|circle|ellipse)/, `${forma} desenha`);
  }
  assert.match(renderToStaticMarkup(React.createElement(PilulaIcone, { forma: 'po', rotulo: 'Prévia' })), /role="img"[^>]*aria-label="Prévia"/);
});

test('uma dose só é "ainda não chegou" a mais de 30 minutos do horário', () => {
  const { doseAindaNaoChegou, momentoDaDose } = loadComponent('src/lib/botica/itens.ts');
  const dia = new Date(2026, 11, 7, 12);
  assert.equal(momentoDaDose(dia, '20:15').getHours(), 20);
  assert.equal(doseAindaNaoChegou(dia, '20:00', new Date(2026, 11, 7, 8)), true);
  assert.equal(doseAindaNaoChegou(dia, '20:00', new Date(2026, 11, 7, 19, 30)), false);
  assert.equal(doseAindaNaoChegou(dia, '08:00', new Date(2026, 11, 7, 20)), false);
});

test('o ciclo do item vale 1 ponto por dose do dia; um ciclo antigo de 5 se ajusta sem recalcular o que já foi pago', () => {
  const { store } = fixture();
  const item = store.getState().saveBoticaItem(entrada({ horarios: [{ hora: '08:00', dose: 5 }, { hora: '20:00', dose: 5 }] }));
  const ciclo = () => store.getState().habits.find(habit => habit.sourceRefId === item.id);
  assert.deepEqual([ciclo().plannedPoints, ciclo().baseValue], [2, 2]);
  store.getState().updateHabit(ciclo().id, { plannedPoints: 5, baseValue: 5 });
  item.horarios.forEach(horario => store.getState().takeBoticaDose(item.id, horario.id, hoje()));
  assert.equal(ciclo().plannedPoints, 2);
  assert.equal(ciclo().completions.length, 1);
  assert.equal(ciclo().completions[0].scoreEarned, 2);
  assert.equal(ciclo().completions[0].fireSpark, 0.2);
});
