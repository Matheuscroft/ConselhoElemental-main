import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Arcádia (ADR-025), fase 2: o equilíbrio com o Ofício, o teto que só avisa, a festa das semanas seguidas e o cronômetro.
const out = await build({ stdin: { contents: `export * from './src/lib/arcadia/equilibrio'; export * from './src/lib/arcadia/teto'; export * from './src/lib/arcadia/cronometro';
  export { filaDe, tetosDe } from './src/lib/arcadia/tipos'; export { recadosDaArcadia } from './src/lib/recados/fontes/arcadia';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));

// A semana de 14 a 20/12/2026 não tem feriado nacional; 21/12 é a segunda seguinte.
const SEMANA = ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18'];
const OITO = [{ inicio: '09:00', fim: '17:00' }];
const oficio = (extra = {}) => ({ id: 'o1', cadastro: '2026-06-01', profissao: { texto: 'Dev' }, versoes: [{ valeDesde: '2026-06-01', esforco: 3, regime: 'semanal', semana: [[], OITO, OITO, OITO, OITO, OITO, []] }], ...extra });
const turno = (dia, horas, oficioId = 'o1') => { const de = new Date(`${dia}T08:00:00`); return { id: `${oficioId}-${dia}`, oficioId, dia, entrada: de.toISOString(), saida: new Date(de.getTime() + horas * 3600000).toISOString(), pausas: [], origem: 'ponto' }; };
const semanaDe = (horas, dias = SEMANA) => dias.map(dia => turno(dia, horas));
const lazer = (id, dia, extra = {}) => ({ id, kind: 'momento', dia, subarea: 'sub-lazer-jogos', ...extra });
const role = dia => ({ id: `r-${dia}`, kind: 'momento', tipo: 'role', situacao: 'aconteceu', dia, pessoas: ['Bia'] });
const fila = { id: 'f', kind: 'fila', titulo: 'Segredo', tipo: 'jogo', situacao: 'quero', cadastro: '2026-12-10' };
const teto = (extra = {}) => ({ id: 'teto-sub-lazer-jogos', kind: 'teto', subarea: 'sub-lazer-jogos', por: 'minutos', limite: 120, cadastro: '2026-12-10', ...extra });
const em = (dia, hora = 20) => new Date(`${dia}T${String(hora).padStart(2, '0')}:00:00`);
const recados = (extra, dia) => lib.recadosDaArcadia({ tasks: [], habits: [], lacosMomentos: [], arcadiaItens: [fila], arcadiaRegistros: [], workJobs: [oficio()], workExceptions: [], workShifts: [], ...extra }, em(dia), { nomes: true });
const ids = lista => lista.map(item => item.id);

test('semana puxada: aparece com o banco em +5 h e nenhum lazer em 7 dias, já na semana aberta', () => {
  const [r] = recados({ workShifts: semanaDe(10) }, '2026-12-18');
  assert.deepEqual([r.id, r.titulo, r.apoio, r.tipo], ['arcadia:puxada:2026-12-14', 'Semana puxada e nenhum lazer', '50 h de trabalho. Que tal um tempo só seu?', 'convite']);
  assert.deepEqual(ids(recados({ workShifts: semanaDe(9) }, '2026-12-18')), ['arcadia:puxada:2026-12-14'], 'exatos +5 h contam');
  assert.deepEqual(recados({ workShifts: semanaDe(8.9) }, '2026-12-18'), []);
  assert.deepEqual(recados({ workShifts: semanaDe(10), arcadiaRegistros: [lazer('1', '2026-12-13')] }, '2026-12-18'), []);
  assert.deepEqual(recados({ workShifts: semanaDe(10), lacosMomentos: [role('2026-12-16')] }, '2026-12-18'), [], 'rolê do Laços é lazer');
});

test('semana puxada que fechou: de segunda a quarta, com o mesmo id, e dispensada até quinta', () => {
  const [r] = recados({ workShifts: semanaDe(10) }, '2026-12-21');
  assert.deepEqual([r.id, r.titulo, r.dispensar], ['arcadia:puxada:2026-12-14', 'Semana passada puxada, sem lazer', { ate: '2026-12-24' }]);
  assert.equal(recados({ workShifts: semanaDe(10) }, '2026-12-23').length, 1);
  assert.ok(!ids(recados({ workShifts: semanaDe(10) }, '2026-12-24')).some(id => id.includes('puxada')));
});

test('mais lazer que trabalho: só com a semana fechada, com horas dos dois lados e o banco em −5 h', () => {
  const pouco = semanaDe(2, SEMANA.slice(0, 3)), muito = [lazer('1', '2026-12-15', { minutos: 300 }), lazer('2', '2026-12-19', { minutos: 120 })];
  const [r] = recados({ workShifts: pouco, arcadiaRegistros: muito }, '2026-12-21');
  assert.deepEqual([r.id, r.titulo], ['arcadia:mais-lazer:2026-12-14', 'Semana com mais lazer que trabalho']);
  assert.match(r.apoio, /ficou em −34h/);
  assert.deepEqual(recados({ workShifts: pouco, arcadiaRegistros: muito }, '2026-12-18'), [], 'a semana aberta não diz isso');
  assert.deepEqual(recados({ workShifts: pouco, arcadiaRegistros: muito }, '2026-12-24'), [], 'na quinta o assunto passou');
  assert.deepEqual(recados({ workShifts: pouco, arcadiaRegistros: [lazer('1', '2026-12-15')] }, '2026-12-21'), [], 'sem duração não há o que comparar');
  assert.deepEqual(recados({ workShifts: semanaDe(8), arcadiaRegistros: [lazer('1', '2026-12-19', { minutos: 1440 }), lazer('2', '2026-12-20', { minutos: 1440 })] }, '2026-12-21'), [], 'jornada cumprida nunca vira recado');
  assert.deepEqual(recados({ workShifts: [], arcadiaRegistros: muito }, '2026-12-21'), [], 'sem nenhum turno anotado, a semana não diz nada');
  assert.deepEqual(recados({ workJobs: [], workShifts: [], arcadiaRegistros: muito }, '2026-12-21'), [], 'sem Ofício não há equilíbrio');
});

test('férias, folga, afastamento e feriado em dia de jornada tiram a semana da conta; feriado em dia livre, não', () => {
  const excecao = (tipo, dia) => ({ id: tipo, oficioId: 'o1', tipo, de: dia, ate: dia });
  for (const tipo of ['ferias', 'folga', 'afastamento', 'feriado']) {
    assert.equal(lib.balancoDaSemana({ oficios: [oficio()], excecoes: [excecao(tipo, '2026-12-16')], turnos: semanaDe(10) }, '2026-12-14', '2026-12-21'), null, tipo);
  }
  assert.equal(lib.balancoDaSemana({ oficios: [oficio()], excecoes: [excecao('feriado', '2026-12-19')], turnos: semanaDe(10) }, '2026-12-14', '2026-12-21').saldo, 600);
  // O Natal de 2026 cai numa sexta.
  assert.equal(lib.balancoDaSemana({ oficios: [oficio()], excecoes: [], turnos: semanaDe(12, ['2026-12-21', '2026-12-22']) }, '2026-12-21', '2026-12-28'), null);
});

test('dois ofícios somam; o encerrado antes da semana fica de fora; o de cadastro no meio conta só dali', () => {
  const outro = oficio({ id: 'o2' }), balanco = (oficios, turnos) => lib.balancoDaSemana({ oficios, excecoes: [], turnos }, '2026-12-14', '2026-12-21');
  assert.deepEqual(balanco([oficio(), outro], [...semanaDe(8), ...SEMANA.map(dia => turno(dia, 10, 'o2'))]), { trabalho: 90 * 60, saldo: 600 });
  assert.deepEqual(balanco([oficio(), { ...outro, encerramento: '2026-12-10' }], semanaDe(8)), { trabalho: 40 * 60, saldo: 0 });
  assert.deepEqual(balanco([oficio({ cadastro: '2026-12-17', versoes: [{ ...oficio().versoes[0], valeDesde: '2026-12-17' }] })], semanaDe(8, SEMANA.slice(3))), { trabalho: 16 * 60, saldo: 0 });
});

test('teto: avisa só quando passa, uma vez por dia, por tempo ou por registros, e nunca mexe em pontos', () => {
  const hoje = '2026-12-18', com = (itens, registros) => recados({ workJobs: [], arcadiaItens: itens, arcadiaRegistros: registros }, hoje);
  assert.deepEqual(com([teto()], [lazer('1', hoje, { minutos: 120 })]), [], 'no limite ainda não passou');
  const [r] = com([teto()], [lazer('1', hoje, { minutos: 90 }), lazer('2', hoje, { minutos: 31 }), lazer('3', hoje)]);
  assert.deepEqual([r.id, r.titulo, r.apoio, r.dispensar], ['arcadia:teto:sub-lazer-jogos:2026-12-18', 'Jogos: passou do limite', 'Você se deu 2 h por dia. Nada muda nos seus pontos', { ate: '2026-12-19' }]);
  assert.deepEqual(com([teto()], [lazer('1', '2026-12-17', { minutos: 600 })]), [], 'ontem não conta');
  assert.deepEqual(com([teto()], [lazer('1', hoje, { minutos: 600, subarea: 'sub-lazer-telas' })]), [], 'outra subárea não conta');
  assert.deepEqual(com([fila], [lazer('1', hoje, { minutos: 600 })]), [], 'sem teto não há aviso');
  const series = teto({ id: 'teto-sub-lazer-telas', subarea: 'sub-lazer-telas', por: 'registros', limite: 3 });
  assert.match(com([series], [1, 2, 3, 4].map(n => lazer(`${n}`, hoje, { subarea: 'sub-lazer-telas' })))[0].apoio, /3 registros por dia/);
  assert.equal(lib.usoEmTexto(teto(), 80), '1 h 20 de 2 h hoje');

  const f = fixture(), s = () => f.core.getState();
  const resto = () => { const salvo = plain(f.core.persist.getOptions().partialize(s())); delete salvo.arcadiaItens; delete salvo.arcadiaRegistros; return salvo; };
  const antes = resto(), agora = new Date(), dia = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}-${String(agora.getDate()).padStart(2, '0')}`;
  s().guardarTeto({ subarea: 'sub-lazer-jogos', por: 'minutos', limite: 60 });
  s().guardarLazer({ dia, subarea: 'sub-lazer-jogos', minutos: 600 });
  assert.deepEqual(resto(), antes);
});

test('teto na loja: um por subárea, guardado junto da fila sem se misturar com ela', () => {
  const f = fixture(), s = () => f.core.getState();
  s().guardarNaFila({ titulo: 'Jogo', tipo: 'jogo' });
  s().guardarTeto({ subarea: 'sub-lazer-jogos', por: 'minutos', limite: 60 });
  s().guardarTeto({ subarea: 'sub-lazer-jogos', por: 'registros', limite: 2 });
  assert.deepEqual([lib.filaDe(s().arcadiaItens).length, lib.tetosDe(s().arcadiaItens).map(item => [item.por, item.limite])], [1, [['registros', 2]]]);
  for (const ruim of [{ por: 'minutos', limite: 0 }, { por: 'minutos', limite: 1441 }, { por: 'registros', limite: 51 }, { por: 'minutos', limite: 1.5 }]) assert.throws(() => s().guardarTeto({ subarea: 'sub-lazer-jogos', ...ruim }));
  assert.throws(() => s().guardarTeto({ subarea: 'sub-outra', por: 'minutos', limite: 10 }));
  s().apagarTeto('teto-sub-lazer-jogos');
  assert.deepEqual(s().arcadiaItens.map(item => item.kind), ['fila']);
});

test('festa: quatro semanas seguidas com o ciclo, e não na quinta nem com um buraco', () => {
  const ciclo = dias => ({ id: 'c', sourceModule: 'modulo_arcadia', recurrenceConfig: { per: 'week' }, createdAt: em('2026-10-01'), completions: dias.map(dia => ({ completionDate: em(dia, 12), dateKey: dia })) });
  const quatro = ['2026-11-25', '2026-12-02', '2026-12-09', '2026-12-16'], hoje = '2026-12-18', com = dias => recados({ workJobs: [], habits: [ciclo(dias)], arcadiaRegistros: [lazer('1', '2026-12-16')] }, hoje);
  const [r] = com(quatro);
  assert.deepEqual([r.tipo, r.titulo], ['festa', '4 semanas seguidas de lazer']);
  assert.deepEqual(com(['2026-11-18', ...quatro]), []);
  assert.deepEqual(com(['2026-11-18', ...quatro.slice(1)]), []);
  assert.deepEqual(com(['2026-11-18', ...quatro.slice(0, 3)]), [], 'a semana de hoje ainda sem conclusão');
});

test('a semana puxada cala o "faz tempo", e nenhum recado leva título', () => {
  const lista = recados({ workShifts: semanaDe(10), arcadiaItens: [{ ...fila, cadastro: '2026-11-01' }], arcadiaRegistros: [lazer('1', '2026-11-20', { titulo: 'Segredo' })] }, '2026-12-18');
  assert.deepEqual(ids(lista), ['arcadia:puxada:2026-12-14']);
  assert.doesNotMatch(JSON.stringify(lista), /Segredo/);
});

test('cronômetro: pausa não conta, o tempo vira minutos de 1 a 24 h, e o que não faz sentido é ignorado', () => {
  const t0 = 1_800_000_000_000, min = 60_000, base = { subarea: 'sub-lazer-jogos', inicio: t0, dia: '2026-12-18' };
  const parado = lib.pausar(base, t0 + 10 * min);
  assert.equal(lib.segundosDe(parado, t0 + 60 * min), 600);
  assert.deepEqual(lib.pausar(parado, t0 + 20 * min), parado);
  const voltou = lib.continuar(parado, t0 + 60 * min);
  assert.deepEqual([lib.minutosDe(voltou, t0 + 65 * min), 'pausadoEm' in voltou], [15, false]);
  assert.deepEqual([lib.minutosDe(base, t0 + 5000), lib.minutosDe(base, t0 + 3000 * min)], [1, 1440]);
  assert.deepEqual(lib.lerCronometro(JSON.stringify({ ...parado, filaId: 'f', titulo: 'x' })), { ...parado, filaId: 'f' });
  for (const ruim of [null, '', '{', '[]', '3', JSON.stringify({ ...base, subarea: 'outra' }), JSON.stringify({ ...base, inicio: 'x' }), JSON.stringify({ ...base, dia: undefined })]) assert.equal(lib.lerCronometro(ruim), null);
});
