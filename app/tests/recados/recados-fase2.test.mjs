import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// Recados do Santuário (ADR-023), fase 2, leva A: o resto dos módulos da fase 1, Repouso e Caldeirão, os recados de cuidado
// (texto genérico) e as festas. Cada regra: quando aparece, quando não aparece e o que nunca vai para o texto.
const out = await build({ stdin: { contents: `export * from './src/lib/recados/tipos'; export * from './src/lib/recados/fontes';
  export { recadosDoNucleo } from './src/lib/recados/fontes/nucleo'; export { recadosDasMetas } from './src/lib/recados/fontes/metas';
  export { recadosDaMare } from './src/lib/recados/fontes/mare'; export { recadosDoRepouso } from './src/lib/recados/fontes/repouso';
  export { recadosDaHidratacao } from './src/lib/recados/fontes/hidratacao'; export { recadosDoCaldeirao } from './src/lib/recados/fontes/caldeirao';
  export { recadosDaBotica } from './src/lib/recados/fontes/botica'; export { recadosDoCofre } from './src/lib/recados/fontes/cofre';
  export { recadosDoLacos } from './src/lib/recados/fontes/lacos';
  export { validarItem } from './src/lib/botica/itens'; export { periodoEm, periodoSeguinte, signosDaEstacao, somarDias } from './src/lib/metas-do-ceu/periodos';`,
  resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;

const em = (dia, hora = 12, minuto = 0) => { const [a, m, d] = dia.split('-').map(Number); return new Date(a, m - 1, d, hora, minuto); };
const HOJE = '2026-12-20'; // um domingo
// O perfil da Hidratação com peso: sem ele, a meta padrão vira um recado de novidade (leva C), testado à parte.
const vazio = () => ({ tasks: [], habits: [], user: { hydration: { recipientes: [], perfil: { pesoKg: 70, clima: 'ameno' } } }, metasDoCeu: [], mares: [], cofreItens: [], cofreLancamentos: [], lacosItens: [], lacosMomentos: [] });
const opcoes = (extra = {}) => ({ nomes: true, hemisferio: 'south', ...extra });
const antes = (n, dia = HOJE) => lib.somarDias(dia, -n);
const ids = lista => lista.map(r => r.id);
const texto = r => `${r.titulo} ${r.apoio ?? ''}`;
const congelar = valor => { if (valor && typeof valor === 'object') { Object.values(valor).forEach(congelar); Object.freeze(valor); } return valor; };

// ---------- Núcleo ----------
const conclusao = dia => ({ id: dia, dateKey: dia, completionDate: `${dia}T12:00:00.000Z`, timeSpentMinutes: 0 });
const ciclo = (id, completions = [], extra = {}) => ({ id, title: `Ciclo ${id}`, recurrenceType: 'DAILY', recurrenceConfig: {}, createdAt: '2026-11-01',
  elementId: 'fogo', areaId: 'area-carreira', parentId: null, completions, childHabits: [], ...extra });

test('núcleo: o que falta para fechar o dia à noite, e a festa do dia fechado', () => {
  const estado = { ...vazio(), habits: [ciclo('a', [conclusao(HOJE)]), ciclo('b')] };
  const fechar = lib.recadosDoNucleo(estado, em(HOJE, 20), opcoes()).find(r => r.id === `nucleo:fechar:${HOJE}`);
  assert.equal(fechar.titulo, 'Falta 1 para fechar o dia');
  assert.equal(fechar.apoio, '1 de 2 feitos hoje');
  assert.deepEqual(fechar.janela, { de: 19, ate: 24 });

  const fechado = lib.recadosDoNucleo({ ...vazio(), habits: [ciclo('a', [conclusao(HOJE)]), ciclo('b', [conclusao(HOJE)])] }, em(HOJE, 20), opcoes());
  assert.equal(fechado.find(r => r.id === `nucleo:dia-fechado:${HOJE}`)?.tipo, 'festa');
  assert.ok(!ids(fechado).some(id => id.startsWith('nucleo:fechar')));
});

test('núcleo: o baú de amanhã e o de hoje; a ofensiva fala à noite', () => {
  const seis = Array.from({ length: 6 }, (_, n) => conclusao(antes(n)));
  const amanha = lib.recadosDoNucleo({ ...vazio(), habits: [{ id: 'h', completions: seis }] }, em(HOJE, 10), opcoes());
  assert.equal(amanha.find(r => r.id.startsWith('nucleo:bau')).titulo, 'Amanhã é o 7º dia seguido: um baú espera');

  const ateOntem = Array.from({ length: 6 }, (_, n) => conclusao(antes(n + 1)));
  const hoje = lib.recadosDoNucleo({ ...vazio(), habits: [{ id: 'h', completions: ateOntem }] }, em(HOJE, 10), opcoes());
  const bau = hoje.find(r => r.id === `nucleo:bau:${HOJE}`);
  assert.equal(bau.titulo, 'Conclua algo hoje e o baú abre');
  assert.deepEqual(bau.janela, { de: 6, ate: 19 }, 'à noite quem fala é a ofensiva');
});

test('núcleo: ciclos parados na semana, sem os de módulo nem os novos; sem nome com a chave desligada', () => {
  const estado = { ...vazio(), habits: [
    ciclo('parado'), ciclo('em-dia', Array.from({ length: 7 }, (_, n) => conclusao(antes(n + 1)))),
    ciclo('agua', [], { sourceModule: 'modulo_hidratacao' }), ciclo('novo', [], { createdAt: antes(2) }),
  ] };
  const parados = lib.recadosDoNucleo(estado, em(HOJE, 10), opcoes()).filter(r => r.id.startsWith('nucleo:parados'));
  assert.equal(parados.length, 1);
  assert.equal(parados[0].titulo, '“Ciclo parado” ficou parado esta semana');
  assert.match(parados[0].id, /parados:2026-12-14:parado$/);
  const semNomes = lib.recadosDoNucleo(estado, em(HOJE, 10), opcoes({ nomes: false })).find(r => r.id.startsWith('nucleo:parados'));
  assert.equal(semNomes.titulo, 'Um ciclo ficou parado esta semana');
});

test('núcleo: planejar de manhã e olhar a semana no domingo, só para quem usa encargos', () => {
  const recente = { id: 't', title: 'Feito', isCompleted: true, dueDate: antes(3), updatedAt: em(antes(2)).toISOString() };
  const manha = lib.recadosDoNucleo({ ...vazio(), tasks: [recente] }, em(HOJE, 9), opcoes());
  assert.equal(manha.find(r => r.id === `nucleo:planejar:${HOJE}`)?.titulo, 'Nada previsto para hoje');
  const domingo = lib.recadosDoNucleo({ ...vazio(), tasks: [recente] }, em(HOJE, 18), opcoes()).find(r => r.id === `nucleo:domingo:${HOJE}`);
  assert.equal(domingo.acao.rota, '/temporal/semana');
  assert.equal(lib.recadosDoNucleo({ ...vazio(), tasks: [{ ...recente, updatedAt: '2026-10-01T00:00:00.000Z' }] }, em(HOJE, 18), opcoes()).length, 0,
    'quem não mexe em encargos não recebe convite para planejar');
});

// ---------- Metas ----------
const meta = (tipo, dia, extra = {}) => { const p = lib.periodoEm(tipo, dia); return { id: p.id, tipo, texto: 'Texto pessoal', inicio: p.inicio, fim: p.fim, criadaEm: '2026-01-01T00:00:00.000Z', ...extra }; };

test('metas: a próxima etapa, a estação que acaba e a festa das etapas cumpridas; nunca o texto de uma meta', () => {
  const signo = lib.periodoEm('sign', '2026-11-10'), proxima = lib.periodoSeguinte(signo);
  const doisAntes = lib.somarDias(proxima.inicio, -2);
  const comUma = { ...vazio(), metasDoCeu: [meta('sign', '2026-11-10')] };
  const etapa = lib.recadosDasMetas(comUma, em(doisAntes), opcoes()).find(r => r.id === `metas:proxima:${proxima.id}`);
  assert.match(etapa.titulo, /^Faltam 2 dias para a etapa de /);
  assert.equal(lib.recadosDasMetas({ ...vazio(), metasDoCeu: [...comUma.metasDoCeu, meta('sign', proxima.inicio)] }, em(doisAntes), opcoes())
    .some(r => r.id.startsWith('metas:proxima')), false, 'com a meta pronta, nada');

  const estacao = lib.periodoEm('season', '2026-11-01');
  const tresAntes = lib.somarDias(estacao.fim, -3);
  const fim = lib.recadosDasMetas({ ...vazio(), metasDoCeu: [meta('season', '2026-11-01')] }, em(tresAntes), opcoes()).find(r => r.id === `metas:fim:${estacao.id}`);
  assert.match(fim.titulo, / acaba em 3 dias: como foi\?$/);

  const seguinte = lib.periodoSeguinte(estacao), etapas = lib.signosDaEstacao(estacao);
  const fechadas = etapas.map((p, n) => meta('sign', p.inicio, { fechamento: { como: n === 0 ? 'soltei' : 'cumpri', em: p.fim } }));
  const festa = lib.recadosDasMetas({ ...vazio(), metasDoCeu: fechadas }, em(lib.somarDias(seguinte.inicio, 2)), opcoes()).find(r => r.id === `metas:etapas:${estacao.id}`);
  assert.equal(festa.tipo, 'festa');
  assert.match(festa.titulo, /^Você cumpriu 2 de 3 etapas d[ao] /);
  const todas = [fim, festa, etapa];
  assert.ok(todas.every(r => !texto(r).includes('Texto pessoal')));
});

// ---------- Maré ----------
const registro = (dia, valor = 0, energia = null) => ({ id: dia, dia, registradoEm: `${dia}T12:00:00.000Z`, tipo: 'agora', valor, energia, emocoes: ['triste'], motivos: ['trabalho'] });

test('maré, cuidado: os dias que pesaram e a energia baixa, sempre com texto genérico; id pelo começo da sequência', () => {
  const dificeis = Array.from({ length: 5 }, (_, n) => registro(antes(n + 1), -2));
  const lista = lib.recadosDaMare({ ...vazio(), mares: dificeis }, em(HOJE, 10), opcoes());
  const pesaram = lista.find(r => r.tipo === 'cuidado');
  assert.equal(pesaram.titulo, 'Os últimos dias pesaram');
  assert.equal(pesaram.id, `mare:pesaram:${antes(5)}`);
  assert.ok(lista.every(r => !/triste|trabalho|-2|−2/.test(texto(r))), 'sem humor, emoção ou motivo');
  const umAMais = lib.recadosDaMare({ ...vazio(), mares: [...dificeis, registro(HOJE, -3)] }, em(HOJE, 20), opcoes()).find(r => r.tipo === 'cuidado');
  assert.equal(umAMais.id, pesaram.id, 'a sequência que continua tem o mesmo id: dispensar vale');
  assert.equal(lib.recadosDaMare({ ...vazio(), mares: dificeis.slice(0, 4) }, em(HOJE, 10), opcoes()).some(r => r.tipo === 'cuidado'), false);

  const cansada = Array.from({ length: 5 }, (_, n) => registro(antes(n), 1, -2));
  assert.equal(lib.recadosDaMare({ ...vazio(), mares: cansada }, em(HOJE, 10), opcoes()).find(r => r.id === 'mare:energia')?.titulo, 'A energia andou baixa esta semana');
});

test('maré: ainda sem registro hoje à noite, para quem registra quase todo dia; a festa de uma semana', () => {
  const semana = Array.from({ length: 6 }, (_, n) => registro(antes(n + 1)));
  const noite = lib.recadosDaMare({ ...vazio(), mares: semana }, em(HOJE, 21), opcoes()).find(r => r.id === `mare:hoje:${HOJE}`);
  assert.deepEqual(noite.janela, { de: 20, ate: 24 });
  const festa = lib.recadosDaMare({ ...vazio(), mares: [...semana, registro(HOJE)] }, em(HOJE, 21), opcoes());
  assert.equal(festa.find(r => r.tipo === 'festa')?.titulo, 'Uma semana registrando todo dia');
  assert.ok(!ids(festa).includes(`mare:hoje:${HOJE}`));
  assert.equal(lib.recadosDaMare({ ...vazio(), mares: semana.slice(0, 3) }, em(HOJE, 21), opcoes()).some(r => r.id.startsWith('mare:hoje')), false);
});

// ---------- Repouso ----------
const noite = (dia, minutos, metaMinutos = 480) => ({ id: dia, tipo: 'noite', dia, inicio: `${dia}T00:00`, fim: `${dia}T08:00`, minutos, metaMinutos, origem: 'manual', idExterno: null, qualidade: null });

test('repouso: a noite sem registro de manhã, as noites curtas seguidas e a festa das noites na meta', () => {
  const cinco = Array.from({ length: 5 }, (_, n) => noite(antes(n + 1), 500));
  const manha = lib.recadosDoRepouso({ ...vazio(), sleepEntries: cinco }, em(HOJE, 8), opcoes()).find(r => r.id === `repouso:sem-noite:${HOJE}`);
  assert.deepEqual(manha.janela, { de: 6, ate: 13 });

  const curtas = [noite(antes(3), 500), noite(antes(2), 360), noite(antes(1), 300), noite(HOJE, 400)];
  const aviso = lib.recadosDoRepouso({ ...vazio(), sleepEntries: curtas }, em(HOJE, 9), opcoes()).find(r => r.id.startsWith('repouso:curtas'));
  assert.equal(aviso.titulo, '3 noites seguidas abaixo da sua meta');
  assert.equal(aviso.id, `repouso:curtas:${antes(2)}`);

  const naMeta = Array.from({ length: 5 }, (_, n) => noite(antes(n), 490));
  assert.equal(lib.recadosDoRepouso({ ...vazio(), sleepEntries: naMeta }, em(HOJE, 9), opcoes()).find(r => r.tipo === 'festa')?.titulo, '5 noites seguidas na meta');
  assert.equal(lib.recadosDoRepouso(vazio(), em(HOJE, 9), opcoes()).length, 0, 'sem noites, nada');
});

// ---------- Hidratação ----------
const agua = (dia, hora, quantity = 250) => ({ id: `${dia}-${hora}`, dateKey: dia, quantity, unit: 'ml', recordedAt: em(dia, hora).toISOString() });
const habitoDaAgua = entradas => ({ id: 'agua', sourceModule: 'modulo_hidratacao', parentId: null, dailyTracking: { target: 2000, unit: 'ml' }, dailyEntries: entradas });

test('hidratação: o ritmo abaixo do esperado, o pouco que falta e a meta batida 7 dias seguidos', () => {
  const ritmo = lib.recadosDaHidratacao({ ...vazio(), habits: [habitoDaAgua([agua(HOJE, 14, 200)])] }, em(HOJE, 15), opcoes());
  assert.deepEqual(ids(ritmo), [`hidratacao:ritmo:${HOJE}`], 'um aviso de cada vez: a seca ainda não, o ritmo sim');

  const quase = lib.recadosDaHidratacao({ ...vazio(), habits: [habitoDaAgua([agua(HOJE, 15, 1700)])] }, em(HOJE, 17), opcoes());
  assert.equal(quase[0].titulo, 'Faltam 300 ml para a meta');
  assert.equal(quase[0].tipo, 'convite');

  const semana = Array.from({ length: 7 }, (_, n) => agua(antes(n), 10, 2000));
  const festa = lib.recadosDaHidratacao({ ...vazio(), habits: [habitoDaAgua(semana)] }, em(HOJE, 17), opcoes());
  assert.equal(festa[0]?.titulo, 'Meta de água batida 7 dias seguidos');
  assert.equal(lib.recadosDaHidratacao({ ...vazio(), habits: [habitoDaAgua(semana.slice(0, 6))] }, em(HOJE, 17), opcoes()).length, 0);
});

// ---------- Caldeirão ----------
const REFEICOES = [{ id: 'almoco', nome: 'Almoço', principal: true }, { id: 'jantar', nome: 'Jantar', principal: true }];
const comida = (dia, refeicaoId, proteina = 30, kcal = 600, extra = {}) => ({ id: `${dia}-${refeicaoId}`, dia, refeicaoId, origem: 'taco', alimentoId: 'x', nome: 'Arroz secreto',
  quantidade: 100, unidade: 'g', gramas: 100, kcal, proteina, carbo: 50, gordura: 10, fibra: 1, sodio: 1, acucares: 1, meta: null, criadoEm: `${dia}T12:00:00.000Z`, ...extra });
const caldeirao = (meta = { kcal: 2000, proteina: 120, carbo: 200, gordura: 60 }, basal = null) => ({ refeicoes: REFEICOES, meta, basal });

test('caldeirão: nada hoje, ontem em aberto e a proteína da semana; sem alimento nem caloria no texto', () => {
  const dias = Array.from({ length: 6 }, (_, n) => antes(n + 2)).flatMap(dia => [comida(dia, 'almoco'), comida(dia, 'jantar')]);
  const estado = { ...vazio(), foodEntries: [...dias, comida(antes(1), 'almoco')], caldeirao: caldeirao() };
  const lista = lib.recadosDoCaldeirao(estado, em(HOJE, 14), opcoes());
  assert.ok(ids(lista).includes(`caldeirao:vazio:${HOJE}`));
  assert.equal(lista.find(r => r.id === `caldeirao:ontem:${antes(1)}`).acao.rota, `/caldeirao?dia=${antes(1)}`);
  assert.equal(lista.find(r => r.id.startsWith('caldeirao:proteina')).titulo, 'A proteína ficou abaixo da meta nesta semana');
  assert.ok(lista.every(r => r.modulo === 'alimentacao' && !/Arroz|kcal|600/.test(texto(r))));
  assert.equal(lib.recadosDoCaldeirao({ ...estado, foodEntries: [comida('2026-11-01', 'almoco')] }, em(HOJE, 14), opcoes()).length, 0, 'quem parou de usar não recebe');
});

test('caldeirão, cuidado: a regra do apoio do módulo, com texto genérico', () => {
  const dias = Array.from({ length: 7 }, (_, n) => antes(n + 1)).flatMap(dia => [comida(dia, 'almoco', 30, 300), comida(dia, 'jantar', 30, 300)]);
  const estado = { ...vazio(), foodEntries: dias, caldeirao: caldeirao(undefined, 1500) };
  const apoio = lib.recadosDoCaldeirao(estado, em(HOJE, 10), opcoes()).find(r => r.tipo === 'cuidado');
  assert.equal(apoio.titulo, 'Alguns dias ficaram bem abaixo do que o corpo gasta');
  assert.ok(!/\d/.test(texto(apoio)), 'sem números');
  assert.equal(lib.recadosDoCaldeirao({ ...estado, caldeirao: caldeirao(undefined, null) }, em(HOJE, 10), opcoes()).some(r => r.tipo === 'cuidado'), false);
});

// ---------- Botica ----------
test('botica: dose de ontem sem resposta, tratamento que termina e que terminou, pausa que acaba e a semana completa', () => {
  let n = 0;
  const nid = () => `id${++n}`;
  const item = (nome, extra = {}) => ({ id: nome, ...lib.validarItem({ nome, forma: 'comprimido', categoria: 'suplemento', necessario: false, inicio: '2026-12-01',
    horarios: [{ hora: '08:00', dose: 1 }], recurrenceType: 'DAILY', recurrenceConfig: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] }, ...extra }, nid) });
  const vitamina = item('Vitamina D'), antibiotico = item('Antibiótico', { fim: lib.somarDias(HOJE, 2) });
  const pausado = { ...item('Ferro'), pausas: [{ de: antes(3), ate: lib.somarDias(HOJE, 1) }] };
  const entradas = (alvo, dias) => dias.map(dia => ({ id: `${alvo.id}-${dia}`, dateKey: dia, doseId: alvo.horarios[0].id, quantity: 1, unit: 'dose', recordedAt: em(dia, 8).toISOString() }));
  const habito = (alvo, dias) => ({ id: `h-${alvo.id}`, sourceModule: 'modulo_botica', sourceRefId: alvo.id, parentId: null, dailyEntries: entradas(alvo, dias) });
  const botica = { itens: [vitamina, antibiotico, pausado], lancamentos: [], usos: [], pulos: [], frascos: [] };
  const semanaToda = Array.from({ length: 8 }, (_, k) => antes(k));
  const estado = { ...vazio(), user: { botica }, habits: [habito(vitamina, semanaToda), habito(antibiotico, semanaToda.slice(2))] };
  const lista = lib.recadosDaBotica(estado, em(HOJE, 9), opcoes());
  assert.equal(lista.find(r => r.id === `botica:ontem:${antes(1)}`).titulo, 'Antibiótico: a dose de ontem ficou sem resposta');
  assert.equal(lista.find(r => r.id.startsWith('botica:fim')).titulo, 'O tratamento com Antibiótico termina em 2 dias');
  assert.equal(lista.find(r => r.id.startsWith('botica:pausa')).titulo, 'A pausa de Ferro termina amanhã');

  const semNomes = lib.recadosDaBotica(estado, em(HOJE, 9), opcoes({ nomes: false }));
  assert.ok(semNomes.every(r => !/Vitamina|Antibiótico|Ferro/.test(texto(r))));

  const concluido = { ...estado, user: { botica: { ...botica, itens: [vitamina, { ...antibiotico, fim: antes(1) }] } } };
  assert.equal(lib.recadosDaBotica(concluido, em(HOJE, 9), opcoes()).find(r => r.id.startsWith('botica:concluido'))?.tipo, 'festa');

  const so = { ...vazio(), user: { botica: { ...botica, itens: [vitamina] } }, habits: [habito(vitamina, semanaToda)] };
  assert.equal(lib.recadosDaBotica(so, em(HOJE, 9), opcoes()).find(r => r.id.startsWith('botica:adesao'))?.titulo, 'Todas as doses dos últimos 7 dias tomadas');
});

// ---------- Cofre ----------
test('cofre: meta parada, meta alcançada e a última parcela; nunca valores', () => {
  const meta = (id, extra = {}) => ({ id, kind: 'goal', nome: `Meta ${id}`, criadoEm: '2026-06-01T00:00:00.000Z', valor: 100000, repeticao: 'mensal', primeira: '2026-06-01', ...extra });
  const aporte = (itemId, dia, valor) => ({ id: `${itemId}-${dia}`, kind: 'out', valor, dia, registradoEm: `${dia}T12:00:00.000Z`, itemId });
  const divida = { id: 'carro', kind: 'debt', tipo: 'parcelada', nome: 'Carro', criadoEm: '2026-01-01T00:00:00.000Z', valor: 50000, repeticao: 'mensal', primeira: '2026-08-05', restantes: 6 };
  const pagas = Array.from({ length: 5 }, (_, k) => ({ id: `p${k}`, kind: 'out', valor: 50000, dia: `2026-${String(8 + k).padStart(2, '0')}-05`, registradoEm: '2026-08-05T12:00:00.000Z', itemId: 'carro', periodo: `2026-${String(8 + k).padStart(2, '0')}` }));
  const estado = { ...vazio(), cofreItens: [meta('viagem'), meta('reserva', { reserva: true }), divida],
    cofreLancamentos: [aporte('viagem', '2026-08-01', 20000), aporte('reserva', antes(2), 100000), ...pagas] };
  const lista = lib.recadosDoCofre(estado, em(HOJE, 10), opcoes());
  assert.equal(lista.find(r => r.id.startsWith('cofre:meta-parada:viagem')).titulo, 'Meta viagem está parada há 4 meses');
  assert.equal(lista.find(r => r.id === 'cofre:meta-ok:reserva').titulo, 'Reserva de emergência completa');
  assert.equal(lista.find(r => r.id === 'cofre:ultima:carro').titulo, 'Carro: falta só a última parcela');
  assert.ok(lista.every(r => !/R\$|1000|500|200/.test(texto(r))), 'nunca o valor');
  assert.ok(lib.recadosDoCofre(estado, em(HOJE, 10), opcoes({ nomes: false })).every(r => !/viagem|Carro/.test(texto(r))));
});

// ---------- Laços ----------
test('laços: o encontro combinado para hoje', () => {
  const pessoa = { id: 'Ana', kind: 'pessoa', apelido: 'Ana', circulo: 'amigos', datas: [], lembrar: [], ritmo: { dias: 30, tipo: 'ver' }, guardada: false };
  const estado = { ...vazio(), lacosItens: [pessoa], lacosMomentos: [{ id: 'm', kind: 'momento', tipo: 'role', situacao: 'combinado', dia: HOJE, pessoas: ['Ana'] }] };
  assert.equal(lib.recadosDoLacos(estado, em(HOJE, 10), opcoes()).find(r => r.id === 'lacos:hoje:m').titulo, 'Encontro com Ana hoje');
  assert.equal(lib.recadosDoLacos(estado, em(HOJE, 10), opcoes({ nomes: false })).find(r => r.id === 'lacos:hoje:m').titulo, 'Um encontro combinado para hoje');
});

// ---------- Juntos ----------
test('todas as fontes: só leem, cada recado tem um módulo que existe, e os ajustes listam Repouso e Caldeirão', () => {
  const estado = congelar({ ...vazio(), user: { totalXP: 10, pranaLevel: 80 }, habits: [ciclo('a')], mares: [registro(antes(1), -2)],
    sleepEntries: [noite(antes(1), 300)], foodEntries: [comida(antes(1), 'almoco')], caldeirao: caldeirao() });
  const antesDe = JSON.stringify(estado);
  const lista = lib.recadosDe(estado, em(HOJE, 20), opcoes());
  assert.equal(JSON.stringify(estado), antesDe, 'XP, Prana e o resto do estado sem mudança');
  const modulos = new Set(lib.MODULOS_DE_RECADO.map(m => m.id));
  assert.ok(lista.length > 0 && lista.every(r => modulos.has(r.modulo) && lib.TIPOS_DE_RECADO.includes(r.tipo)));
  assert.ok(modulos.has('repouso') && modulos.has('alimentacao'));
  assert.equal(new Set(ids(lista)).size, lista.length, 'ids sem repetir');
});
