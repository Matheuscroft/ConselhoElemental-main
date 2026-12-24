import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// Recados do Santuário (ADR-023), fase 1: ordem, limite, janela, dispensas por ocorrência, a volta, sem nomes, dois aparelhos e nenhum ponto.
const out = await build({ stdin: { contents: `export * from './src/lib/recados/tipos'; export * from './src/lib/recados/dispensas';
  export * from './src/lib/recados/juntar'; export * from './src/lib/recados/fontes';
  export { recadosDoNucleo } from './src/lib/recados/fontes/nucleo'; export { recadosDasMetas } from './src/lib/recados/fontes/metas';
  export { recadosDaMare } from './src/lib/recados/fontes/mare'; export { recadosDaHidratacao } from './src/lib/recados/fontes/hidratacao';
  export { recadosDaBotica } from './src/lib/recados/fontes/botica'; export { recadosDoCofre } from './src/lib/recados/fontes/cofre';
  export { recadosDoLacos } from './src/lib/recados/fontes/lacos';
  export { validarItem } from './src/lib/botica/itens'; export { periodoEm } from './src/lib/metas-do-ceu/periodos';
  export { mergeValues } from './src/lib/backup/account-merge';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;

const NOITE = new Date(2026, 11, 20, 20, 0); // 20/12/2026, 20h, hora local
// O perfil da Hidratação com peso: sem ele, a meta padrão vira um recado de novidade (leva C), testado à parte.
const vazio = () => ({ tasks: [], habits: [], user: { hydration: { recipientes: [], perfil: { pesoKg: 70, clima: 'ameno' } } }, metasDoCeu: [], mares: [], cofreItens: [], cofreLancamentos: [], lacosItens: [], lacosMomentos: [] });
const opcoes = (extra = {}) => ({ nomes: true, hemisferio: 'south', ...extra });
const gravado = (extra = {}) => ({ ...lib.recadosPadrao(), ...extra });
const recado = (id, extra = {}) => ({ id, modulo: 'nucleo', tipo: 'convite', peso: 0, titulo: id, acao: { rotulo: 'Abrir', rota: '/' }, dispensar: { dias: 1 }, maisTarde: { horas: 1 }, ...extra });
const congelar = valor => { if (valor && typeof valor === 'object') { Object.values(valor).forEach(congelar); Object.freeze(valor); } return valor; };

test('juntar: ordem pelo tipo e pelo peso, limite de 5, sem repetir id, sem módulo desligado', () => {
  const lista = [recado('festa', { tipo: 'festa', peso: 99 }), recado('convite-a', { peso: 1 }), recado('atencao', { tipo: 'atencao' }),
    recado('convite-b', { peso: 5 }), recado('novidade', { tipo: 'novidade' }), recado('cuidado', { tipo: 'cuidado' }), recado('atencao'),
    recado('cofre', { modulo: 'cofre', tipo: 'atencao', peso: 100 })];
  assert.equal(lib.LIMITE_POR_DIA, 5);
  assert.deepEqual(lib.juntarRecados(lista, gravado(), NOITE).map(r => r.id), ['cofre', 'atencao', 'cuidado', 'convite-b', 'convite-a']);
  assert.deepEqual(lib.juntarRecados(lista, gravado({ desligados: ['cofre'] }), NOITE, 10).map(r => r.id), ['atencao', 'cuidado', 'convite-b', 'convite-a', 'festa', 'novidade']);
});

test('juntar: a janela do dia e a dispensa até a volta', () => {
  const dia = recado('dia', { janela: { de: 8, ate: 22 } }), noite = recado('noite', { janela: { de: 19, ate: 24 } });
  assert.deepEqual(lib.juntarRecados([dia, noite], gravado(), new Date(2026, 11, 20, 10)).map(r => r.id), ['dia']);
  assert.deepEqual(lib.juntarRecados([dia, noite], gravado(), new Date(2026, 11, 20, 23)).map(r => r.id), ['noite']);

  const tarde = lib.guardarDispensa(gravado(), dia, 'maisTarde', NOITE);
  assert.equal(lib.juntarRecados([dia], tarde, new Date(2026, 11, 20, 20, 59)).length, 0, 'mais tarde: some por 1 hora');
  assert.equal(lib.juntarRecados([dia], tarde, new Date(2026, 11, 20, 21, 1)).length, 1, 'e volta depois');
  const fora = lib.guardarDispensa(gravado(), dia, 'dispensar', NOITE);
  assert.equal(lib.juntarRecados([dia], fora, new Date(2026, 11, 20, 21, 30)).length, 0, 'dispensar: some até amanhã');
  assert.equal(lib.juntarRecados([dia], fora, new Date(2026, 11, 21, 9)).length, 1);
});

test('volta: horas, começo de um dia e uma data; nunca antes de agora nem depois de um ano', () => {
  assert.equal(lib.instanteDaVolta({ horas: 2 }, NOITE).getTime(), NOITE.getTime() + 2 * 3_600_000);
  assert.equal(lib.instanteDaVolta({ dias: 3 }, NOITE).getTime(), new Date(2026, 11, 23).getTime());
  assert.equal(lib.instanteDaVolta({ ate: '2026-12-25' }, NOITE).getTime(), new Date(2026, 11, 25).getTime());
  assert.equal(lib.instanteDaVolta({ ate: '2020-01-01' }, NOITE).getTime(), NOITE.getTime());
  assert.ok(lib.instanteDaVolta({ dias: 9999 }, NOITE).getTime() <= NOITE.getTime() + 366 * 86_400_000);
});

test('lerRecados: o que veio da conta não é confiado; nomes ligados por padrão', () => {
  assert.deepEqual(lib.lerRecados(undefined), { dispensados: {}, desligados: [], nomes: true });
  assert.deepEqual(lib.lerRecados({ dispensados: { a: '2026-12-21T03:00:00.000Z', b: 'ontem', c: 5 }, desligados: ['cofre', 'x', 'cofre'], nomes: false }),
    { dispensados: { a: '2026-12-21T03:00:00.000Z' }, desligados: ['cofre'], nomes: false });
  const limpo = lib.limpar({ dispensados: { velho: '2026-12-01T00:00:00.000Z', novo: '2027-01-01T00:00:00.000Z' }, desligados: [], nomes: true }, NOITE);
  assert.deepEqual(Object.keys(limpo.dispensados), ['novo']);
  assert.deepEqual(lib.mudarModulo(gravado(), 'lacos', false).desligados, ['lacos']);
  assert.deepEqual(lib.mudarModulo(gravado({ desligados: ['lacos'] }), 'lacos', true).desligados, []);
});

test('dois aparelhos dispensando recados diferentes: os dois ficam', () => {
  const base = { name: 'Mago', recados: { dispensados: { antigo: '2027-01-01T00:00:00.000Z' }, desligados: [], nomes: true } };
  const local = { ...base, recados: lib.guardarDispensa(base.recados, recado('metas:x'), 'dispensar', NOITE) };
  const remoto = { ...base, recados: lib.guardarDispensa(base.recados, recado('cofre:y'), 'maisTarde', NOITE) };
  const junto = lib.lerRecados(lib.mergeValues(base, local, remoto).recados);
  assert.deepEqual(Object.keys(junto.dispensados).sort(), ['antigo', 'cofre:y', 'metas:x']);
});

test('núcleo: atrasados num cartão só, hoje e amanhã à noite, ofensiva que apaga', () => {
  const task = (id, dueDate, extra = {}) => ({ id, title: `Encargo ${id}`, dueDate, isCompleted: false, ...extra });
  const estado = { ...vazio(), tasks: [task('a', '2026-12-18'), task('b', '2026-12-15'), task('c', '2026-12-20'), task('d', '2026-12-21'), task('e', '2026-12-10', { isCompleted: true }), task('f', '2026-12-31', { dueScope: 'month' })] };
  const lista = lib.recadosDoNucleo(estado, NOITE, opcoes());
  const atrasados = lista.find(r => r.id === 'nucleo:atrasados');
  assert.equal(atrasados.titulo, '2 encargos atrasados');
  assert.equal(atrasados.apoio, 'O mais antigo era para 15/12');
  assert.equal(lista.find(r => r.id.startsWith('nucleo:hoje')).titulo, 'Para hoje: Encargo c');
  assert.equal(lib.recadosDoNucleo(estado, NOITE, opcoes({ nomes: false })).find(r => r.id.startsWith('nucleo:amanha')).titulo, 'Um encargo vence amanhã');

  const conclusao = dia => ({ id: dia, dateKey: dia, completionDate: `${dia}T12:00:00.000Z`, timestamp: `${dia}T12:00:00.000Z` });
  const habito = { id: 'h', completions: [conclusao('2026-12-17'), conclusao('2026-12-18'), conclusao('2026-12-19')] };
  const ofensiva = lib.recadosDoNucleo({ ...vazio(), habits: [habito] }, NOITE, opcoes());
  assert.equal(ofensiva[0]?.titulo, 'Sua ofensiva de 3 dias apaga à meia-noite');
  const feito = lib.recadosDoNucleo({ ...vazio(), habits: [{ ...habito, completions: [...habito.completions, conclusao('2026-12-20')] }] }, NOITE, opcoes());
  assert.equal(feito.length, 0, 'com algo feito hoje, a ofensiva não aparece');
});

test('metas: só para quem usa; o ano em dezembro, as que esperam fechar; nenhum texto de meta', () => {
  assert.equal(lib.recadosDasMetas(vazio(), NOITE, opcoes()).length, 0);
  const meta = (tipo, dia, extra = {}) => { const p = lib.periodoEm(tipo, dia); return { id: p.id, tipo, texto: 'Texto pessoal', inicio: p.inicio, fim: p.fim, criadaEm: NOITE.toISOString(), ...extra }; };
  const estado = { ...vazio(), metasDoCeu: [meta('moon', '2026-12-20'), meta('sign', '2026-12-10')] };
  const lista = lib.recadosDasMetas(estado, NOITE, opcoes());
  assert.equal(lista.find(r => r.id === 'metas:sem-meta:year:2027').titulo, '2027 começa em 12 dias e ainda não tem meta');
  assert.ok(lista.every(r => !r.titulo.includes('Texto pessoal') && !(r.apoio ?? '').includes('Texto pessoal')));
  const comAno = { ...estado, metasDoCeu: [...estado.metasDoCeu, meta('year', '2027-01-01')] };
  assert.equal(lib.recadosDasMetas(comAno, NOITE, opcoes()).some(r => r.id.includes('year')), false, 'com a meta definida, o recado some');
});

test('metas: cada recado leva à página onde a meta mora', () => {
  const meta = (tipo, dia) => { const p = lib.periodoEm(tipo, dia); return { id: p.id, tipo, texto: 'Texto pessoal', inicio: p.inicio, fim: p.fim, criadaEm: NOITE.toISOString() }; };
  const rota = (metas, agora, id) => lib.recadosDasMetas({ ...vazio(), metasDoCeu: metas }, agora, opcoes()).find(r => r.id.startsWith(id))?.acao.rota;
  // A Lua Nova foi em 08/12/2026: a intenção do ciclo se escreve na página da Lua.
  assert.equal(rota([meta('sign', '2026-12-10')], new Date(2026, 11, 9, 20), 'metas:sem-meta:moon'), '/lua');
  assert.equal(rota([meta('sign', '2026-12-10')], new Date(2026, 11, 22, 20), 'metas:sem-meta:season'), '/estacoes');
  // Só a intenção espera para fechar: abre a Lua. Com uma etapa junto, abre as Estações.
  assert.equal(rota([meta('moon', '2026-11-20')], NOITE, 'metas:fechar'), '/lua');
  assert.equal(rota([meta('moon', '2026-11-20'), meta('sign', '2026-11-10')], NOITE, 'metas:fechar'), '/estacoes');
});

test('maré: a pausa some quando a pessoa registra; id pela ocorrência', () => {
  const registro = dia => ({ id: dia, dia, registradoEm: `${dia}T12:00:00.000Z`, tipo: 'agora', valor: 0, energia: null, emocoes: [], motivos: [] });
  const [pausa] = lib.recadosDaMare({ ...vazio(), mares: [registro('2026-12-10'), registro('2026-12-14')] }, NOITE, opcoes());
  assert.equal(pausa.titulo, 'Faz 6 dias sem registrar a maré');
  assert.equal(pausa.id, 'mare:pausa:2026-12-14');
  assert.equal(lib.recadosDaMare({ ...vazio(), mares: [registro('2026-12-19')] }, NOITE, opcoes()).length, 0);
});

test('hidratação: faz horas sem beber, só enquanto falta para a meta', () => {
  const entrada = (hora, quantity = 250) => ({ id: `e${hora}`, dateKey: '2026-12-20', quantity, unit: 'ml', recordedAt: new Date(2026, 11, 20, hora).toISOString() });
  const habito = entradas => ({ id: 'agua', sourceModule: 'modulo_hidratacao', parentId: null, dailyTracking: { target: 2000, unit: 'ml' }, dailyEntries: entradas });
  const tarde = new Date(2026, 11, 20, 16);
  const [seca] = lib.recadosDaHidratacao({ ...vazio(), habits: [habito([entrada(9), entrada(12)])] }, tarde, opcoes());
  assert.equal(seca.titulo, 'Faz 4 h sem beber água');
  assert.equal(seca.apoio, '500 de 2.000 ml hoje');
  assert.equal(lib.recadosDaHidratacao({ ...vazio(), habits: [habito([entrada(9, 2000)])] }, tarde, opcoes()).length, 0, 'meta alcançada');
  assert.equal(lib.recadosDaHidratacao(vazio(), tarde, opcoes()).length, 0, 'sem o módulo, nada');
});

test('botica: acabando e validade agrupados; sem nomes com a chave desligada', () => {
  let n = 0;
  const nid = () => `id${++n}`;
  const item = (nome, extra = {}) => ({ id: nome, ...lib.validarItem({ nome, forma: 'comprimido', categoria: 'suplemento', necessario: false, inicio: '2026-12-01',
    horarios: [{ hora: '08:00', dose: 1 }], recurrenceType: 'DAILY', recurrenceConfig: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] }, ...extra }, nid) });
  const compra = (itemId, quantidade) => ({ id: `c-${itemId}`, itemId, tipo: 'compra', quantidade, dateKey: '2026-12-20', recordedAt: NOITE.toISOString() });
  const botica = { itens: [item('Vitamina D', { validade: '2027-01-05' }), item('Magnésio')], lancamentos: [compra('Vitamina D', 3), compra('Magnésio', 100)], usos: [], pulos: [], frascos: [] };
  const estado = { ...vazio(), user: { botica } };
  const comNomes = lib.recadosDaBotica(estado, NOITE, opcoes());
  assert.equal(comNomes.find(r => r.id.startsWith('botica:acabando')).titulo, 'Vitamina D acaba em 3 dias');
  assert.equal(comNomes.find(r => r.id.startsWith('botica:validade')).titulo, 'Vitamina D vence em 16 dias');
  const semNomes = lib.recadosDaBotica(estado, NOITE, opcoes({ nomes: false }));
  assert.ok(semNomes.every(r => !r.titulo.includes('Vitamina') && !(r.apoio ?? '').includes('Vitamina')));
});

test('cofre: sem valores; dispensar a conta de dezembro não esconde a de janeiro', () => {
  const conta = { id: 'luz', kind: 'bill', nome: 'Conta de luz', criadoEm: '2026-11-01T00:00:00.000Z', valor: 25000, repeticao: 'mensal', primeira: '2026-12-21' };
  const estado = { ...vazio(), cofreItens: [conta] };
  const [dezembro] = lib.recadosDoCofre(estado, NOITE, opcoes());
  assert.equal(dezembro.titulo, 'Conta de luz vence amanhã');
  assert.ok(!/R\$|250/.test(`${dezembro.titulo} ${dezembro.apoio ?? ''}`), 'nunca o valor');
  assert.equal(lib.recadosDoCofre(estado, NOITE, opcoes({ nomes: false }))[0].titulo, 'Uma conta vence amanhã');
  const dispensado = lib.guardarDispensa(gravado(), dezembro, 'dispensar', NOITE);
  const janeiro = new Date(2027, 0, 20, 20), emJaneiro = lib.recadosDoCofre(estado, janeiro, opcoes());
  // Em janeiro, a de dezembro ficou para trás (vencida sem baixa) e a de janeiro chega: ids diferentes, nada escondido.
  assert.ok(emJaneiro.length >= 1);
  assert.equal(lib.juntarRecados(emJaneiro, dispensado, janeiro).length, emJaneiro.length);
});

test('laços: aniversário, Faz tempo e o Rolou?; sem nomes com a chave desligada', () => {
  const pessoa = (id, extra = {}) => ({ id, kind: 'pessoa', apelido: id, circulo: 'amigos', datas: [], lembrar: [], ritmo: { dias: 30, tipo: 'ver' }, guardada: false, ...extra });
  const momento = (id, pessoas, extra = {}) => ({ id, kind: 'momento', tipo: 'role', situacao: 'aconteceu', dia: '2026-09-01', pessoas, ...extra });
  const estado = { ...vazio(), lacosItens: [pessoa('Ana', { aniversario: { dia: 21, mes: 12 } }), pessoa('Bia')],
    lacosMomentos: [momento('1', ['Ana', 'Bia']), momento('2', ['Ana'], { situacao: 'combinado', dia: '2026-12-18' })] };
  const lista = lib.recadosDoLacos(estado, NOITE, opcoes());
  assert.equal(lista.find(r => r.id.startsWith('lacos:aniversario')).titulo, 'Ana faz aniversário amanhã');
  assert.match(lista.find(r => r.id.startsWith('lacos:faz-tempo')).titulo, /Bia/);
  assert.equal(lista.find(r => r.id.startsWith('lacos:rolou')).titulo, 'O encontro com Ana rolou?');
  const semNomes = lib.recadosDoLacos(estado, NOITE, opcoes({ nomes: false }));
  assert.ok(semNomes.every(r => !/Ana|Bia/.test(`${r.titulo} ${r.apoio ?? ''}`)));
});

test('as fontes só leem: o estado congelado passa sem mudança, e uma fonte que falha não derruba as outras', () => {
  const estado = congelar({ ...vazio(), tasks: [{ id: 'a', title: 'A', dueDate: '2026-12-01', isCompleted: false }], user: { totalXP: 10, pranaLevel: 80 } });
  const antes = JSON.stringify(estado);
  const quebrada = () => { throw new Error('quebrou'); };
  const lista = lib.recadosDe(estado, NOITE, opcoes(), [quebrada, lib.recadosDoNucleo]);
  assert.equal(lista[0].id, 'nucleo:atrasados');
  assert.equal(JSON.stringify(estado), antes, 'XP, Prana e o resto do estado sem mudança');
  // O céu do Astrolábio e as datas valem para todos (leva C); o resto só fala com o que foi cadastrado.
  assert.ok(lib.recadosDe(vazio(), NOITE, opcoes()).filter(r => !['astrolabio', 'datas'].includes(r.modulo)).length === 0, 'sem nada cadastrado, nenhum recado');
});
