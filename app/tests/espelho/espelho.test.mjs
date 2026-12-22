import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';

// Espelho (ADR-024), fase 1: interruptores, catálogo, manutenções "da última vez" com o relógio, Lua, rotinas com passos, pontos
// (só regras que já existem), cópias e sincronização por registro.
const out = await build({ stdin: { contents: `export * from './src/lib/espelho/tipos'; export * from './src/lib/espelho/catalogo'; export * from './src/lib/espelho/relogio'; export * from './src/lib/espelho/lua'; export * from './src/lib/espelho/pontos';
  export * from './src/lib/temporal/ultima-vez'; export * from './src/lib/sync/record-sync'; export * from './src/lib/sync/sync-transport'; export { recordsFaithfully, SYNC_TABLES } from './src/lib/sync/records';
  export { encodeCore, decodeCore } from './src/lib/domain/format2'; export { AREAS_WITH_SUBAREAS } from './src/constants/areas-with-subareas'; export { GLIFOS_AREA } from './src/components/elemental/glifos-area';
  export { CARTOES } from './src/lib/santuario/painel';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const centavos = valor => Math.round(valor * 100);
const terra = s => s().user.xp_earth, agua = s => s().user.xp_water, ar = s => s().user.xp_air;
const total = s => terra(s) + agua(s) + s().user.xp_fire + ar(s);

const espelho = (f = fixture()) => ({ f, s: () => f.core.getState() });
const ligar = (s, ...ids) => s().salvarAjustesDoEspelho({ interruptores: Object.fromEntries(ids.map(id => [id, true])) });
const ciclo = (s, id) => s().habits.find(habit => habit.id === `espelho-manutencao-${id}`);
const cicloDaRotina = (s, id) => s().habits.find(habit => habit.id === `espelho-rotina-${id}`);
const manutencoes = s => s().espelhoItens.filter(item => item.kind === 'manutencao');
const doItem = (s, id) => s().espelhoItens.find(item => item.id === id);

// ---------- Primeira abertura ----------

test('a primeira abertura são oito interruptores, sem pergunta de gênero, todos desligados', () => {
  assert.deepEqual(plain(lib.INTERRUPTORES.map(item => item.nome)), ['Cabelo', 'Barba', 'Pele', 'Unhas', 'Sobrancelha e pelos', 'Maquiagem', 'Roupas', 'Perfume']);
  assert.ok(Object.values(lib.SEM_INTERRUPTORES).every(ligado => ligado === false));
  const texto = JSON.stringify(plain(lib.INTERRUPTORES)).toLowerCase();
  for (const proibido of ['gênero', 'genero', 'masculino', 'feminino', 'homem', 'mulher']) assert.ok(!texto.includes(proibido), proibido);
});

test('os ajustes: sem eles é a primeira abertura; salvar liga só o que foi pedido e a Lua nasce desligada', () => {
  const { s } = espelho();
  assert.equal(s().espelhoItens.length, 0);
  const ajustes = ligar(s, 'cabelo', 'pele');
  assert.deepEqual(plain(ajustes.interruptores), { ...lib.SEM_INTERRUPTORES, cabelo: true, pele: true });
  assert.equal(ajustes.lua, false);
  s().salvarAjustesDoEspelho({ interruptores: { barba: true }, lua: true });
  const depois = s().espelhoItens.filter(item => item.kind === 'ajustes');
  assert.equal(depois.length, 1, 'um registro de ajustes só');
  assert.deepEqual(plain(depois[0].interruptores), { ...lib.SEM_INTERRUPTORES, cabelo: true, pele: true, barba: true });
  assert.equal(depois[0].lua, true);
});

test('quem não liga um item nunca o vê: o catálogo e os modelos seguem os interruptores', () => {
  const nenhum = lib.catalogoVisivel(lib.SEM_INTERRUPTORES).map(item => item.id);
  assert.deepEqual(plain(nenhum), ['troca-da-escova'], 'só a higiene de todos');
  const cabelo = lib.catalogoVisivel({ ...lib.SEM_INTERRUPTORES, cabelo: true }).map(item => item.id);
  assert.ok(cabelo.includes('corte-de-cabelo') && !cabelo.some(id => id.includes('barba') || id === 'troca-da-lamina'));
  const pelos = lib.catalogoVisivel({ ...lib.SEM_INTERRUPTORES, pelos: true }).map(item => item.id);
  assert.ok(pelos.includes('troca-da-lamina') && pelos.includes('sobrancelha') && !pelos.includes('aparar-a-barba'), 'a lâmina serve à barba e aos pelos');
  assert.deepEqual(plain(lib.modelosVisiveis(lib.SEM_INTERRUPTORES).map(item => item.id)), ['banho']);
  assert.ok(!lib.modelosVisiveis({ ...lib.SEM_INTERRUPTORES, pele: true }).some(item => item.id === 'barba'));
  assert.ok(lib.modelosVisiveis({ ...lib.SEM_INTERRUPTORES, barba: true }).some(item => item.id === 'barba'));
});

// ---------- Área e catálogo ----------

test('Terra › Cuidado pessoal: área nova no catálogo universal, com as oito subáreas e um glifo provisório', () => {
  const area = lib.AREAS_WITH_SUBAREAS.find(item => item.id === 'area-cuidado-pessoal');
  assert.equal(area.elementId, 'terra');
  assert.deepEqual(plain(area.subareas.map(sub => sub.name)), ['Cabelo', 'Barba e pelos', 'Pele', 'Unhas', 'Higiene', 'Maquiagem', 'Roupas e estilo', 'Perfume']);
  assert.deepEqual(plain(area.subareas.map(sub => sub.id)), plain(lib.SUBAREAS_DO_ESPELHO.map(sub => sub.id)));
  assert.ok(area.subareas.every(sub => sub.parentId === area.id && sub.elementId === 'terra'));
  assert.ok(lib.GLIFOS_AREA['area-cuidado-pessoal'].traco, 'glifo provisório, o desenho final é do Fábio');
  assert.ok(lib.CARTOES.some(cartao => cartao.id === 'espelho'));
});

test('catálogo: os intervalos do ADR (corte 30, barba 7, lâmina 14, escova 90) e todos dentro do que o motor aceita', () => {
  const n = id => lib.itemDoCatalogo(id).cadaDias;
  assert.deepEqual([n('corte-de-cabelo'), n('aparar-a-barba'), n('troca-da-lamina'), n('troca-da-escova')], [30, 7, 14, 90]);
  assert.equal(lib.CATALOGO_DE_MANUTENCOES.length, 12, 'as doze manutenções do ADR');
  for (const item of lib.CATALOGO_DE_MANUTENCOES) {
    assert.ok(item.cadaDias >= lib.MIN_DIAS && item.cadaDias <= lib.MAX_DIAS, item.id);
    assert.ok(lib.SUBAREAS_DO_ESPELHO.some(sub => sub.id === item.subarea), item.id);
  }
});

test('princípios: o catálogo e os modelos não diagnosticam, não indicam produto nem dão nota', () => {
  const texto = JSON.stringify(plain([lib.CATALOGO_DE_MANUTENCOES, lib.MODELOS_DE_ROTINA, lib.INTERRUPTORES])).toLowerCase();
  for (const clinico of ['acne', 'dermatite', 'micose', 'queda de cabelo', 'minoxidil', 'isotretino', 'diagnóst', 'nota de beleza', 'bonito', 'feio']) assert.ok(!texto.includes(clinico), clinico);
});

// ---------- Manutenções: ciclo "da última vez" e pontos ----------

test('manutenção do catálogo: um ciclo INTERVAL da última vez, base 5, sem tempo previsto, em Terra › Cuidado pessoal', () => {
  const { s } = espelho();
  ligar(s, 'cabelo');
  const corte = s().addManutencaoDoCatalogo('corte-de-cabelo');
  assert.deepEqual(plain([corte.titulo, corte.cadaDias, corte.quem, corte.subarea]), ['Corte de cabelo', 30, 'profissional', 'sub-cuidado-cabelo']);
  const habit = ciclo(s, corte.id);
  assert.equal(habit.sourceModule, 'modulo_espelho');
  assert.equal(habit.sourceRefId, corte.id);
  assert.equal(habit.recurrenceType, 'INTERVAL');
  assert.equal(habit.recurrenceConfig.everyDays, 30);
  assert.equal(habit.recurrenceConfig.fromLast, true, 'fica fora da Harmonia, como todo ciclo da última vez (ADR-009)');
  assert.deepEqual(plain([habit.baseValue, habit.plannedPoints, habit.plannedTimeMinutes]), [5, 5, 0]);
  assert.deepEqual(plain([habit.areaId, habit.subareaId, habit.elementId]), ['area-cuidado-pessoal', 'sub-cuidado-cabelo', 'terra']);
});

test('"Fiz": base 5 pelo motor dos Ciclos, uma vez por dia, só em Terra (e a Faísca em Fogo), sem Prana', () => {
  const { s } = espelho();
  const barba = s().addManutencaoDoCatalogo('aparar-a-barba');
  const antes = { terra: terra(s), agua: agua(s), ar: ar(s), prana: s().user.pranaLevel, total: total(s) };
  assert.equal(s().fazerManutencao(barba.id, '2026-02-01'), 5);
  assert.equal(s().fazerManutencao(barba.id, '2026-02-01'), 0, 'no mesmo dia não paga duas vezes');
  assert.equal(s().fazerManutencao(barba.id, '2026-02-08'), 5);
  const habit = ciclo(s, barba.id);
  assert.equal(habit.completions.length, 2);
  assert.equal(habit.completions[0].xpRuleset, 'cycle-xp-v1', 'não há regra de pontos própria');
  assert.equal(centavos(terra(s) - antes.terra), centavos(10));
  assert.equal(agua(s) + ar(s), antes.agua + antes.ar, 'o Espelho só paga em Terra (e a Faísca em Fogo)');
  assert.equal(s().user.pranaLevel, antes.prana, 'sem Prana');
  assert.ok(!JSON.stringify(plain(habit.completions)).toLowerCase().includes('prana'), 'a conclusão não leva Prana');
  assert.ok(centavos(total(s)) > centavos(antes.total));
});

test('em casa ou com profissional paga igual; serviço e foto são da fase 2', () => {
  const { s } = espelho();
  const casa = s().addManutencao({ titulo: 'Aparar', cadaDias: 7, subarea: 'sub-cuidado-barba-pelos', quem: 'casa' });
  const salao = s().addManutencao({ titulo: 'Desenhar', cadaDias: 14, subarea: 'sub-cuidado-barba-pelos', quem: 'profissional' });
  assert.equal(s().fazerManutencao(casa.id, '2026-02-01'), 5);
  assert.equal(s().fazerManutencao(salao.id, '2026-02-01'), 5);
  assert.ok(!('profissional' in casa) && !('preco' in salao), 'a fase 1 não guarda profissional nem preço');
});

test('o relógio: último há N dias e próximo por volta do dia, pela peça compartilhada com a Morada', () => {
  const { s } = espelho();
  const corte = s().addManutencaoDoCatalogo('corte-de-cabelo');
  s().fazerManutencao(corte.id, '2026-03-01');
  const relogio = lib.relogioDaManutencao(doItem(s, corte.id), lib.diasDoCiclo(s().habits, corte.id), '2026-03-04');
  assert.deepEqual(plain([relogio.haDias, relogio.proximo, relogio.estado]), [3, '2026-03-31', 'em-dia']);
  assert.equal(relogio.texto, 'Último há 3 dias · próximo por volta do dia 31');
  const cadastrada = { ...corte, cadastro: '2026-03-04' };
  assert.equal(lib.relogioDaManutencao(cadastrada, [], '2026-03-04').estado, 'hoje', 'sem registro, a primeira vez conta do cadastro');
});

test('a "última vez" informada acerta o relógio e a primeira data sem pagar nada', () => {
  const { s } = espelho();
  const antes = total(s);
  const lamina = s().addManutencao({ titulo: 'Troca da lâmina', cadaDias: 14, subarea: 'sub-cuidado-higiene', quem: 'casa', ultimaVez: '2026-02-20' });
  const relogio = lib.relogioDaManutencao(lamina, [], '2026-03-04');
  assert.deepEqual(plain([relogio.ultimo, relogio.proximo, relogio.haDias]), ['2026-02-20', '2026-03-06', 12]);
  assert.equal(ciclo(s, lamina.id).recurrenceConfig.anchor, '2026-03-06');
  assert.equal(total(s), antes, 'informar a última vez não paga');
  assert.throws(() => s().addManutencao({ titulo: 'x', cadaDias: 14, subarea: 'sub-cuidado-higiene', quem: 'casa', ultimaVez: '2999-01-01' }), /futuro/);
});

test('com três registros ou mais mostra a média real e OFERECE o ajuste; nunca ajusta sozinho', () => {
  const { s } = espelho();
  const corte = s().addManutencaoDoCatalogo('corte-de-cabelo');
  for (const dia of ['2026-01-01', '2026-02-04', '2026-03-10']) s().fazerManutencao(corte.id, dia);
  const atual = doItem(s, corte.id);
  const relogio = lib.relogioDaManutencao(atual, lib.diasDoCiclo(s().habits, corte.id), '2026-03-12');
  assert.equal(relogio.mediaReal, 34);
  assert.equal(lib.ofertaDeAjuste(atual, relogio), 34);
  assert.equal(atual.cadaDias, 30, 'o N continua o da pessoa até ela aceitar');
  assert.equal(ciclo(s, corte.id).recurrenceConfig.everyDays, 30);
  assert.equal(lib.ofertaDeAjuste({ cadaDias: 34 }, relogio), null, 'sem oferta quando já é a média');
  assert.equal(lib.ofertaDeAjuste(atual, { mediaReal: null }), null, 'com menos de três registros não há oferta');
  assert.equal(lib.ofertaDeAjuste(atual, { mediaReal: 900 }), 365, 'a oferta respeita os limites do motor');
  s().updateManutencao(corte.id, { titulo: atual.titulo, cadaDias: 34, subarea: atual.subarea, quem: atual.quem });
  assert.equal(ciclo(s, corte.id).recurrenceConfig.everyDays, 34, 'aceitar acerta o ciclo junto');
});

test('desfazer um "fiz" tira o ciclo e os pontos; o relógio volta à vez anterior', () => {
  const { s } = espelho();
  const unha = s().addManutencaoDoCatalogo('unha-da-mao');
  const antes = total(s);
  s().fazerManutencao(unha.id, '2026-01-10');
  s().fazerManutencao(unha.id, '2026-03-01');
  assert.equal(lib.relogioDaManutencao(unha, lib.diasDoCiclo(s().habits, unha.id), '2026-03-04').haDias, 3);
  s().desfazerManutencao(unha.id, '2026-03-01');
  assert.equal(lib.relogioDaManutencao(unha, lib.diasDoCiclo(s().habits, unha.id), '2026-03-04').haDias, 53);
  s().desfazerManutencao(unha.id, '2026-01-10');
  assert.equal(centavos(total(s)), centavos(antes));
});

test('arquivar tira o cuidado dos Ciclos e guarda o histórico; tirar não devolve os pontos', () => {
  const { s } = espelho();
  const escova = s().addManutencaoDoCatalogo('troca-da-escova');
  s().fazerManutencao(escova.id, '2026-02-01');
  const pago = total(s);
  s().arquivarManutencao(escova.id, true);
  assert.ok(ciclo(s, escova.id).recurrenceConfig.until, 'sai dos Ciclos');
  assert.equal(ciclo(s, escova.id).completions.length, 1);
  s().arquivarManutencao(escova.id, false);
  assert.equal(ciclo(s, escova.id).recurrenceConfig.until, undefined, 'voltar a usar');
  s().removerManutencao(escova.id);
  assert.equal(manutencoes(s).length, 0);
  assert.equal(centavos(total(s)), centavos(pago));
});

test('editar acompanha o ciclo (nome, intervalo, subárea) e valida as entradas', () => {
  const { s } = espelho();
  const feita = s().addManutencaoDoCatalogo('sobrancelha');
  s().updateManutencao(feita.id, { titulo: 'Sobrancelha e buço', cadaDias: 15, subarea: 'sub-cuidado-barba-pelos', quem: 'casa' });
  const habit = ciclo(s, feita.id);
  assert.deepEqual(plain([habit.title, habit.recurrenceConfig.everyDays, habit.recurrenceConfig.fromLast]), ['Sobrancelha e buço', 15, true]);
  assert.throws(() => s().addManutencao({ titulo: '', cadaDias: 10, subarea: 'sub-cuidado-pele', quem: 'casa' }), /nome/);
  assert.throws(() => s().addManutencao({ titulo: 'x', cadaDias: 1, subarea: 'sub-cuidado-pele', quem: 'casa' }), /intervalo/);
  assert.throws(() => s().addManutencao({ titulo: 'x', cadaDias: 366, subarea: 'sub-cuidado-pele', quem: 'casa' }), /intervalo/);
  assert.throws(() => s().addManutencao({ titulo: 'x', cadaDias: 10, subarea: 'sub-casa-limpeza', quem: 'casa' }), /Escolha onde/);
  assert.throws(() => s().addManutencao({ titulo: 'x', cadaDias: 10, subarea: 'sub-cuidado-pele', quem: 'vizinho' }), /casa ou com profissional/);
  assert.throws(() => s().addManutencaoDoCatalogo('nao-existe'), /catálogo/);
  assert.throws(() => s().fazerManutencao(feita.id, '2999-01-01'), /futuro/);
});

test('a próxima manutenção: a que vence primeiro, entre as não arquivadas', () => {
  const { s } = espelho();
  s().addManutencao({ titulo: 'Revisão', cadaDias: 365, subarea: 'sub-cuidado-pele', quem: 'casa', ultimaVez: '2026-01-01' });
  s().addManutencao({ titulo: 'Barba', cadaDias: 7, subarea: 'sub-cuidado-barba-pelos', quem: 'casa', ultimaVez: '2026-03-01' });
  const velha = s().addManutencao({ titulo: 'Arquivada', cadaDias: 2, subarea: 'sub-cuidado-pele', quem: 'casa', ultimaVez: '2026-02-01' });
  s().arquivarManutencao(velha.id, true);
  const lista = manutencoes(s).map(m => ({ manutencao: doItem(s, m.id), relogio: lib.relogioDaManutencao(doItem(s, m.id), [], '2026-03-04') }));
  assert.equal(lib.proximaManutencao(lista).manutencao.titulo, 'Barba');
  assert.equal(lib.proximaManutencao([]), null);
});

// ---------- A Lua ----------

test('a Lua: desligada por padrão, só como tradição popular, e nunca muda o prazo nem os pontos', () => {
  const { s } = espelho();
  const ajustes = ligar(s, 'cabelo');
  assert.equal(ajustes.lua, false);
  const dia = new Date('2026-03-04T12:00:00Z');
  assert.equal(lib.linhaDaLua(ajustes.lua, dia), null, 'desligada não devolve nada');
  assert.match(lib.linhaDaLua(true, dia), /na tradição popular/);
  assert.ok(['nova', 'crescente', 'cheia', 'minguante'].includes(lib.quartoDaLua(dia)));
  assert.match(lib.AVISO_DA_LUA, /não muda o prazo/);
  // O relógio e o ciclo não recebem a Lua: ligar não muda nada.
  const corte = s().addManutencaoDoCatalogo('corte-de-cabelo');
  const antes = JSON.stringify(plain(lib.relogioDaManutencao(corte, [], '2026-03-04'))), cicloAntes = JSON.stringify(plain(ciclo(s, corte.id).recurrenceConfig));
  s().salvarAjustesDoEspelho({ interruptores: {}, lua: true });
  assert.equal(JSON.stringify(plain(lib.relogioDaManutencao(corte, [], '2026-03-04'))), antes);
  assert.equal(JSON.stringify(plain(ciclo(s, corte.id).recurrenceConfig)), cicloAntes);
});

test('a Lua usa as fases da Astrologia: uma fase conhecida cai no quarto certo', () => {
  assert.equal(lib.quartoDaLua(new Date('2000-01-06T18:14:00Z')), 'nova', 'a Lua nova de referência');
  assert.equal(lib.quartoDaLua(new Date('2000-01-21T04:40:00Z')), 'cheia', 'a Lua cheia de janeiro de 2000');
  assert.match(lib.linhaDaLua(true, new Date('2000-01-13T00:00:00Z')), /crescente/);
});

// ---------- Rotinas ----------

test('os modelos de rotina: pele manhã e noite, banho, cabelo e barba, cada um com passos e tempo', () => {
  assert.deepEqual(plain(lib.MODELOS_DE_ROTINA.map(modelo => modelo.id)), ['pele-manha', 'pele-noite', 'banho', 'cabelo', 'barba']);
  for (const modelo of lib.MODELOS_DE_ROTINA) { assert.ok(modelo.passos.length >= 3, modelo.id); assert.ok(lib.tempoDaRotina(modelo.passos) > 0, modelo.id); }
  assert.deepEqual(plain(lib.modeloDeRotina('pele-manha').passos.map(passo => passo.titulo)), ['Limpar o rosto', 'Hidratar', 'Passar o protetor solar']);
});

test('rotina de um modelo: um ciclo com passos, diário, na parte do dia, em Terra › Cuidado pessoal', () => {
  const { s } = espelho();
  const rotina = s().addRotinaDeModelo('pele-manha');
  const habit = cicloDaRotina(s, rotina.id);
  assert.equal(habit.sourceModule, 'modulo_espelho');
  assert.equal(habit.recurrenceType, 'DAILY');
  assert.equal(habit.recurrenceConfig.period, 'manha');
  assert.deepEqual(plain([habit.areaId, habit.elementId]), ['area-cuidado-pessoal', 'terra']);
  assert.ok(habit.childHabits.every(passo => passo.subareaId === 'sub-cuidado-pele' && passo.areaId === 'area-cuidado-pessoal'), 'a subárea mora nos passos');
  assert.deepEqual(plain(habit.childHabits.map(passo => passo.title)), ['Limpar o rosto', 'Hidratar', 'Passar o protetor solar']);
  assert.equal(habit.plannedTimeMinutes, 4, 'o tempo previsto da rotina é a soma dos passos');
  assert.equal(doItem(s, rotina.id).modelo, 'pele-manha');
  const semana = s().addRotinaDeModelo('cabelo');
  assert.deepEqual(plain([cicloDaRotina(s, semana.id).recurrenceType, cicloDaRotina(s, semana.id).recurrenceConfig.daysOfWeek]), ['WEEKLY', [0]]);
});

test('rotina paga pela régua dos Ciclos: igual a um ciclo comum com os mesmos passos, sem Prana', () => {
  const doEspelho = espelho(), comum = espelho();
  const rotina = doEspelho.s().addRotinaDeModelo('pele-manha');
  const feito = doEspelho.s().completeHabitChild(`espelho-rotina-${rotina.id}`, 4, new Date());
  // Um ciclo criado à mão, com os mesmos passos e o mesmo tempo, em outra conta de teste.
  const mao = comum.s().addHabit({ title: 'Pele, manhã', plannedTimeMinutes: 4, recurrenceType: 'DAILY', areaId: 'area-cuidado-pessoal', subareaId: 'sub-cuidado-pele', elementId: 'terra' });
  for (const passo of lib.modeloDeRotina('pele-manha').passos) comum.s().addHabitChild(mao.id, { title: passo.titulo, semanticType: 'VALUABLE', plannedPoints: 1, plannedTimeMinutes: passo.minutos, areaId: 'area-cuidado-pessoal', subareaId: 'sub-cuidado-pele' });
  const feitoComum = comum.s().completeHabitChild(mao.id, 4, new Date());
  assert.equal(feito, feitoComum, 'a mesma régua dos Ciclos');
  assert.ok(terra(doEspelho.s) > 0, 'a rotina paga, em Terra');
  assert.ok(!JSON.stringify(plain(cicloDaRotina(doEspelho.s, rotina.id).completions)).toLowerCase().includes('prana'), 'sem Prana');
  assert.equal(agua(doEspelho.s) + ar(doEspelho.s), 0);
  assert.equal(centavos(terra(doEspelho.s)), centavos(terra(comum.s)));
  assert.equal(cicloDaRotina(doEspelho.s, rotina.id).completions[0].xpRuleset, 'cycle-xp-v1');
});

test('rotina em branco, ajustes, arquivar e tirar; validações', () => {
  const { s } = espelho();
  const rotina = s().addRotina({ titulo: 'Cabelo, domingo', subarea: 'sub-cuidado-cabelo', agenda: { tipo: 'semana', dias: [0, 3] }, passos: [{ titulo: 'Lavar', minutos: 5 }, { titulo: 'Hidratar' }] });
  assert.deepEqual(plain(cicloDaRotina(s, rotina.id).recurrenceConfig.daysOfWeek), [0, 3]);
  s().updateRotina(rotina.id, { titulo: 'Cabelo da semana', subarea: 'sub-cuidado-cabelo', agenda: { tipo: 'diaria' }, periodo: 'noite' });
  const habit = cicloDaRotina(s, rotina.id);
  assert.deepEqual(plain([habit.title, habit.recurrenceType, habit.recurrenceConfig.period, habit.childHabits.length]), ['Cabelo da semana', 'DAILY', 'noite', 2]);
  s().arquivarRotina(rotina.id, true);
  assert.ok(cicloDaRotina(s, rotina.id).recurrenceConfig.until, 'sai dos Ciclos');
  s().arquivarRotina(rotina.id, false);
  assert.equal(cicloDaRotina(s, rotina.id).recurrenceConfig.until, undefined);
  s().removerRotina(rotina.id);
  assert.equal(s().espelhoItens.filter(item => item.kind === 'rotina').length, 0);
  assert.throws(() => s().addRotina({ titulo: 'x', subarea: 'sub-cuidado-pele', agenda: { tipo: 'diaria' }, passos: [] }), /ao menos um passo/);
  assert.throws(() => s().addRotina({ titulo: '', subarea: 'sub-cuidado-pele', agenda: { tipo: 'diaria' }, passos: [{ titulo: 'a' }] }), /nome/);
  assert.throws(() => s().addRotina({ titulo: 'x', subarea: 'sub-cuidado-pele', agenda: { tipo: 'semana', dias: [] }, passos: [{ titulo: 'a' }] }), /dias da semana/);
  assert.throws(() => s().addRotina({ titulo: 'x', subarea: 'sub-cuidado-pele', agenda: { tipo: 'diaria' }, passos: [{ titulo: 'a', minutos: 999 }] }), /minutos/);
  assert.throws(() => s().addRotinaDeModelo('nao-existe'), /Modelo/);
});

// ---------- Cópias e sincronização ----------

test('cópias e sync: o Espelho entra no que é salvo e nas linhas do servidor', () => {
  const { f, s } = espelho();
  ligar(s, 'cabelo', 'pele');
  s().addManutencaoDoCatalogo('corte-de-cabelo');
  s().addRotinaDeModelo('pele-noite');
  const salvo = plain(f.core.persist.getOptions().partialize(f.core.getState()));
  assert.ok(Array.isArray(salvo.espelhoItens) && salvo.espelhoItens.length === 3);
  const volta = lib.decodeCore(plain(lib.encodeCore(salvo)));
  assert.equal(volta.espelhoItens.length, 3);
  assert.ok(lib.SYNC_TABLES.includes('self_care_items'));
  const linhas = lib.recordsFaithfully({ core: lib.encodeCore(salvo), fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) });
  assert.ok(linhas, 'o progresso volta igual das linhas');
  assert.deepEqual(plain([...new Set(linhas.filter(linha => linha.table === 'self_care_items').map(linha => linha.kind))].sort()), ['ajustes', 'manutencao', 'rotina']);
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

test('dois aparelhos: ajustes, manutenções e rotinas viajam, e o "fiz" de um chega ao outro pelo ciclo', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const aparelho = () => {
    const f = fixture(), base = lib.memoryBase(), transport = lib.createSyncTransport(clientFor(userId), userId);
    const sync = lib.createRecordSync({ transport, base,
      readSaved: () => ({ core: lib.encodeCore(plain(f.core.persist.getOptions().partialize(f.core.getState()))), fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) }),
      writeSaved: next => { f.core.setState(lib.decodeCore(plain(next.core))); f.fitness.setState(next.fitness); } });
    return { f, s: () => f.core.getState(), sync: () => sync.sync() };
  };
  const celular = aparelho(), note = aparelho();
  ligar(celular.s, 'cabelo', 'pele');
  const corte = celular.s().addManutencaoDoCatalogo('corte-de-cabelo', '2026-02-01');
  celular.s().addRotinaDeModelo('pele-manha');
  celular.s().fazerManutencao(corte.id, '2026-03-01');
  await celular.sync(); await note.sync(); await celular.sync();
  assert.equal(note.s().espelhoItens.length, 3);
  assert.deepEqual(plain(note.s().espelhoItens.find(item => item.kind === 'ajustes').interruptores), { ...lib.SEM_INTERRUPTORES, cabelo: true, pele: true });
  const doNote = note.s().habits.find(habit => habit.id === `espelho-manutencao-${corte.id}`);
  assert.equal(doNote.completions.length, 1, 'a conclusão viaja com o ciclo');
  assert.equal(lib.relogioDaManutencao(doItem(note.s, corte.id), lib.diasDoCiclo(note.s().habits, corte.id), '2026-03-04').haDias, 3);
  assert.equal(centavos(total(celular.s)), centavos(total(note.s)), 'os dois chegam ao mesmo XP');
});

test('o servidor guarda a tabela do Espelho só para a própria conta e mantém as dos outros módulos', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const tabelas = (await db.query('select progress_sync.tables() as t')).rows[0].t;
  assert.ok(tabelas.includes('self_care_items'));
  assert.ok(tabelas.includes('home_items') && tabelas.includes('art_items') && tabelas.includes('health_records'), 'as tabelas dos outros módulos continuam na lista');
  const acesso = (await db.query(`select has_table_privilege('authenticated', 'progress_sync.self_care_items', 'select') as logado, has_table_privilege('anon', 'progress_sync.self_care_items', 'select') as anonimo`)).rows[0];
  assert.deepEqual([acesso.logado, acesso.anonimo], [false, false]);
  const tipos = (await db.query(`select pg_get_constraintdef(oid) as def from pg_constraint where conrelid = 'progress_sync.self_care_items'::regclass and contype = 'c' and pg_get_constraintdef(oid) like '%kind%'`)).rows[0].def;
  assert.match(tipos, /ajustes/); assert.match(tipos, /manutencao/); assert.match(tipos, /rotina/);
});

test('XP: o ciclo do Espelho não deixa o total divergir do livro-razão ao recalcular', () => {
  const { s } = espelho();
  const corte = s().addManutencaoDoCatalogo('corte-de-cabelo');
  s().fazerManutencao(corte.id, '2026-03-01');
  s().completeHabitChild(`espelho-rotina-${s().addRotinaDeModelo('pele-noite').id}`, 6, new Date());
  const antes = total(s);
  s().recomputeUserProgress();
  assert.equal(centavos(total(s)), centavos(antes), 'recalcular não muda nada');
  assert.ok(!JSON.stringify(plain(s().habits.flatMap(habit => habit.completions))).toLowerCase().includes('prana'), 'sem Prana');
});
