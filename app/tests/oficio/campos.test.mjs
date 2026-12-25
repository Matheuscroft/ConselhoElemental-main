import test from 'node:test';
import assert from 'node:assert/strict';
import { loadComponent } from '../elemental/load-component.mjs';

// Campos do dia por família de profissão (ADR-008, 24/12/2026): as contas puras. A loja é conferida em oficio.test.mjs.
const C = loadComponent('src/lib/oficio/campos.ts'), { CATALOGO } = loadComponent('src/lib/oficio/catalogo.ts'), { paraCsv, paraJson } = loadComponent('src/lib/oficio/padroes.ts');

const semana = Array.from({ length: 7 }, (_, dia) => dia >= 1 && dia <= 5 ? [{ inicio: '09:00', fim: '17:00' }] : []);
const oficio = (catalogoId, campos) => ({ id: 'o', profissao: { catalogoId, texto: catalogoId ?? 'Livre' }, cadastro: '2026-01-01', entrada: null, encerramento: null, naturezas: [], diasPresenciais: [], vinculo: 'clt', modalidade: 'presencial',
  versoes: [{ valeDesde: '2026-01-01', esforco: 3, regime: 'semanal', semana }], ...(campos ? { campos } : {}) });
const turno = (dia, inicio, horas, detalhes) => { const entrada = new Date(`${dia}T${inicio}:00`); return { id: `${dia}-${inicio}`, oficioId: 'o', dia, entrada: entrada.toISOString(), saida: new Date(entrada.getTime() + horas * 3600000).toISOString(), pausas: [], origem: 'ponto', ...(detalhes ? { detalhes } : {}) }; };
const quadros = (qual, turnos, mes = '2026-03') => Object.fromEntries(C.resumoDoMes(qual, turnos, mes).map(item => [item.id, [item.valor, item.detalhe]]));

test('as famílias só citam profissões do catálogo, cada uma numa família só, com poucos campos', () => {
  const ids = C.FAMILIAS.flatMap(item => item.profissoes);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(ids.filter(id => !CATALOGO.some(item => item.id === id)), []);
  for (const familia of C.FAMILIAS) assert.ok(familia.campos.length >= 3 && familia.campos.length <= 5, familia.id);
});

test('os campos do dia: da profissão, da família escolhida, desligados e próprios', () => {
  const nomes = item => C.camposDo(item).map(campo => campo.id);
  assert.deepEqual(nomes(oficio('enfermeiro')), ['plantao', 'setor', 'atendimentos', 'troca']);
  assert.deepEqual(nomes(oficio('pedreiro')), []);
  assert.deepEqual(nomes(oficio(undefined, { familia: 'educacao', desligados: ['turmas'] })), ['aulas', 'planejamento', 'correcao']);
  assert.deepEqual(nomes(oficio('enfermeiro', { familia: 'nenhuma', proprios: [{ id: 'meu-1', nome: 'Café', tipo: 'numero' }] })), ['meu-1']);
});

test('um campo próprio precisa de nome novo, e a escolha, de duas opções', () => {
  const existentes = [{ id: 'a', nome: 'Setor', tipo: 'texto' }];
  assert.deepEqual(C.validarCampo({ nome: ' Obra ', tipo: 'texto' }, 'x', existentes), { id: 'x', nome: 'Obra', tipo: 'texto' });
  assert.throws(() => C.validarCampo({ nome: ' ', tipo: 'texto' }, 'x', []), /nome/);
  assert.throws(() => C.validarCampo({ nome: 'setor', tipo: 'texto' }, 'x', existentes), /Já existe/);
  assert.throws(() => C.validarCampo({ nome: 'Clima', tipo: 'escolha', opcoes: ['sol', ' sol '] }, 'x', []), /duas opções/);
  assert.deepEqual(C.validarCampo({ nome: 'Clima', tipo: 'escolha', opcoes: ['sol', 'chuva', ''] }, 'x', []).opcoes, ['sol', 'chuva']);
});

test('o valor é conferido pelo tipo, e o vazio tira a anotação', () => {
  const valor = (tipo, entrada, opcoes) => C.valorValido({ id: 'c', nome: 'c', tipo, opcoes }, entrada);
  assert.equal(valor('numero', '12'), 12);
  for (const vazio of ['', 0, -3, 'x', null]) assert.equal(valor('numero', vazio), null);
  assert.equal(valor('minutos', 5000), 1440);
  assert.equal(valor('sim-nao', false), null);
  assert.equal(valor('sim-nao', true), true);
  assert.equal(valor('escolha', 'fora', ['dentro']), null);
  assert.equal(valor('texto', '  UTI  '), 'UTI');
});

test('saúde: plantões, noites e a maior sequência, pelo que se marcou ou pela hora', () => {
  const turnos = [turno('2026-03-02', '07:00', 12, { atendimentos: 10 }), turno('2026-03-05', '19:00', 12, { atendimentos: 14 }), turno('2026-03-06', '19:00', 12), turno('2026-03-07', '07:00', 12, { plantao: 'Noturno' }), turno('2026-02-28', '19:00', 12)];
  assert.deepEqual(quadros(oficio('enfermeiro'), turnos), { plantoes: ['4', '3 à noite'], noites: ['3', 'a maior sequência'], atendimentos: ['24', 'média de 12 por dia'] });
});

test('consulta, educação e escritório: a conta que quase ninguém faz', () => {
  assert.deepEqual(quadros(oficio('psicologo'), [turno('2026-03-02', '09:00', 8, { atendimentos: 6, faltaram: 2, registros: 40 })]), { faltaram: ['25%', '2 de 8 marcados'], atendimentos: ['6', 'média de 6 por dia'], registros: ['40 min', 'em 1 dia'] });
  assert.deepEqual(quadros(oficio('professor'), [turno('2026-03-02', '07:00', 5, { aulas: 4, planejamento: 60 }), turno('2026-03-03', '07:00', 5, { aulas: 2, correcao: 90, turmas: '7º A' })]),
    { 'fora-da-sala': ['2h30', '25 min por aula dada'], aulas: ['6', 'média de 3 por dia'], turmas: ['7º A', '1 dia'] });
  const semAnotar = turno('2026-03-04', '09:00', 8);
  assert.deepEqual(quadros(oficio('programador'), [turno('2026-03-02', '09:00', 8, { reunioes: 120, projeto: 'App' }), turno('2026-03-03', '09:00', 8, { reunioes: 120, projeto: 'Site' }), turno('2026-03-05', '09:00', 8, { projeto: 'App' }), semAnotar]),
    { reunioes: ['25%', '4h em 2 dias'], projeto: ['App', '2 dias; Site, 1'] }, 'a parte é só dos dias anotados');
});

test('um campo desligado some do mês, e um mês sem turno não mostra nada', () => {
  const dia = [turno('2026-03-02', '07:00', 5, { aulas: 4, planejamento: 60, correcao: 30 })];
  assert.deepEqual(quadros(oficio('professor', { desligados: ['correcao', 'aulas'] }), dia), { 'fora-da-sala': ['1h', 'planejamento e correções'] });
  assert.deepEqual(C.resumoDoMes(oficio('professor'), dia, '2026-04'), []);
});

test('o próximo turno pula fim de semana, férias e o que já começou', () => {
  const ver = (quando, excecoes = []) => { const achado = C.proximoTurno(oficio('medico'), excecoes, new Date(quando)); return achado && [achado.quando.getDate(), achado.quando.getHours(), achado.minutosAte]; };
  assert.deepEqual(ver('2026-03-11T08:00:00'), [11, 9, 60]);
  assert.deepEqual(ver('2026-03-13T10:00:00'), [16, 9, 71 * 60]);
  assert.equal(ver('2026-03-11T08:00:00', [{ id: 'f', oficioId: 'o', tipo: 'ferias', de: '2026-03-01', ate: '2026-05-01' }]), null);
});

test('os textos usados antes voltam sem repetir, do mais novo ao mais antigo', () => {
  assert.deepEqual(C.usadosAntes([turno('2026-03-02', '07:00', 5, { setor: 'UTI' }), turno('2026-03-04', '07:00', 5, { setor: 'UTI' }), turno('2026-03-03', '07:00', 5, { setor: 'Pronto-socorro' })], 'o', 'setor'), ['UTI', 'Pronto-socorro']);
});

test('a exportação só leva os campos do dia se a pessoa marcar', () => {
  const turnos = [turno('2026-03-02', '07:00', 5, { setor: 'UTI', troca: true, atendimentos: 8 })], sem = { incluirNota: false, incluirCategoria: false }, com = { ...sem, incluirCampos: true };
  assert.ok(!paraCsv(oficio('enfermeiro'), turnos, [], [], sem).includes('UTI'));
  assert.ok(!paraJson(oficio('enfermeiro'), turnos, [], [], sem).includes('UTI'));
  const [cabecalho, linha] = paraCsv(oficio('enfermeiro'), turnos, [], [], com).split('\r\n');
  assert.match(cabecalho, /Tipo de plantão,Setor,Atendimentos,Foi troca de plantão$/);
  assert.match(linha, /,UTI,8,sim$/);
  assert.ok(paraJson(oficio('enfermeiro'), turnos, [], [], com).includes('UTI'));
});
