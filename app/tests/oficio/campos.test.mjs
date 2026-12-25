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
  assert.deepEqual(nomes(oficio('empresario')), []);
  assert.deepEqual(C.camposDo(oficio('advogado')).map(campo => campo.nome), ['Processo', 'Tempo em foco', 'Reuniões'], 'o mesmo campo com o nome da profissão');
  assert.deepEqual(C.camposDo(oficio('engenheiro'))[0].nome, 'Projeto');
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

test('transporte: quanto por hora de turno, e o dia mais cheio só quando há costume', () => {
  const dia = (d, corridas, km) => turno(d, '08:00', 8, { corridas, ...(km ? { km } : {}) });
  assert.deepEqual(quadros(oficio('motoboy'), [dia('2026-03-02', 16, 80), turno('2026-03-03', '08:00', 8, { parado: 45 })]), { corridas: ['16', '2 por hora de turno'], km: ['80', '10 km por hora de turno'], parado: ['45 min', 'em 1 dia'] });
  const segundas = [dia('2026-03-02', 10), dia('2026-03-09', 12)], sextas = [dia('2026-03-06', 20), dia('2026-03-13', 22)];
  assert.deepEqual(quadros(oficio('motoboy'), [...segundas, ...sextas])['dia-mais-cheio'], ['Sexta', 'média de 21 corridas ou entregas']);
  assert.equal(quadros(oficio('motoboy'), [...segundas, sextas[0]])['dia-mais-cheio'], undefined, 'uma sexta só não basta');
});

test('vendas: de quantos atendimentos sai uma venda, sem contar venda de dia sem atendimentos', () => {
  const v = (dia, detalhes) => turno(dia, '09:00', 8, detalhes);
  assert.deepEqual(quadros(oficio('vendedor'), [v('2026-03-02', { atendimentos: 20, vendas: 4 }), v('2026-03-03', { atendimentos: 10 }), v('2026-03-04', { vendas: 3, retornos: 2 })]),
    { 'viraram-venda': ['13%', '1 a cada 7,5 atendimentos'], atendimentos: ['30', 'média de 15 por dia'], vendas: ['7', 'média de 3,5 por dia'], retornos: ['2', 'média de 2 por dia'] });
  assert.equal(quadros(oficio('vendedor'), [v('2026-03-02', { atendimentos: 2, vendas: 5 })])['viraram-venda'], undefined, 'mais vendas do que atendimentos não vira porcentagem');
  const cheio = quadros(oficio('vendedor'), [v('2026-03-02', { atendimentos: 9, vendas: 6 }), v('2026-03-09', { atendimentos: 9 }), v('2026-03-16', { atendimentos: 9 }), v('2026-03-03', { atendimentos: 9, vendas: 3 }), v('2026-03-10', { atendimentos: 9, vendas: 3 })]);
  assert.deepEqual(cheio['dia-mais-cheio'], ['Terça', 'média de 3 vendas fechadas'], 'dia sem venda conta como zero');
  assert.equal(quadros(oficio('recepcionista', { desligados: ['vendas'] }), [v('2026-03-02', { atendimentos: 9, vendas: 1 })])['viraram-venda'], undefined);
});

test('beleza: quem faltou e o serviço que mais saiu', () => {
  assert.deepEqual(quadros(oficio('esteticista'), [turno('2026-03-02', '09:00', 8, { atendimentos: 9, faltaram: 1, servico: 'Unhas em gel' })]),
    { faltaram: ['10%', '1 de 10 marcados'], atendimentos: ['9', 'média de 9 por dia'], servico: ['Unhas em gel', '1 dia'] });
});

test('obra e criação: o tempo em cada obra e o que foi refazer', () => {
  assert.deepEqual(quadros(oficio('pedreiro'), [turno('2026-03-02', '08:00', 8, { obra: 'Muro' }), turno('2026-03-03', '08:00', 3, { obra: 'Casa' }), turno('2026-03-04', '08:00', 3, { obra: 'Casa', etapa: 'Reboco', servicos: 2 })]),
    { obra: ['Muro', '8h; Casa, 6h'], etapa: ['Reboco', '1 dia'], servicos: ['2', 'média de 2 por dia'] }, 'vale o tempo, e não o número de dias');
  assert.deepEqual(quadros(oficio('designer'), [turno('2026-03-02', '09:00', 8, { projeto: 'Marca', pecas: 3, refazendo: 120 }), turno('2026-03-03', '09:00', 8), turno('2026-03-04', '09:00', 8, { projeto: 'Site' })]),
    { projeto: ['Marca', '8h; Site, 8h'], refazendo: ['13%', '2h em 1 dia'], pecas: ['3', 'média de 3 por dia'] }, 'o dia anotado sem refação entra na conta; o dia sem anotação, não');
});

test('cozinha: casa cheia, o dia mais cheio e as noites seguidas', () => {
  const d = (dia, movimento, t) => turno(dia, '10:00', 6, { movimento, ...(t ? { turno: t } : {}) });
  const turnos = [d('2026-03-02', 'Calmo'), d('2026-03-09', 'Cheio'), d('2026-03-06', 'Cheio', 'Jantar'), d('2026-03-07', 'Normal', 'Jantar'), d('2026-03-13', 'Cheio', 'Almoço')];
  const ver = quadros(oficio('garcom'), turnos);
  assert.deepEqual([ver.noites, ver['casa-cheia'], ver['dia-mais-cheio'], ver.plantoes], [['2', 'a maior sequência'], ['60%', '3 de 5 dias'], ['Sexta', 'casa cheia em 100% das vezes'], undefined]);
});

test('segurança: plantões e noites como na saúde, com as ocorrências em número', () => {
  assert.deepEqual(quadros(oficio('vigilante'), [turno('2026-03-02', '19:00', 12, { posto: 'Portão', ocorrencias: 1 }), turno('2026-03-03', '19:00', 12)]),
    { plantoes: ['2', '2 à noite'], noites: ['2', 'a maior sequência'], posto: ['Portão', '1 dia'], ocorrencias: ['1', 'em 1 de 2 plantões'] });
});

test('campo, limpeza, produção e viagem', () => {
  assert.deepEqual(quadros(oficio('agricultor'), [turno('2026-03-02', '06:00', 8, { cultura: 'Milho', colheita: 12 }), turno('2026-03-03', '06:00', 5, { cultura: 'Horta', tarefa: 'Rega' })]),
    { cultura: ['Milho', '8h; Horta, 5h'], tarefa: ['Rega', '1 dia'], colheita: ['12', 'média de 12 por dia'] });
  assert.deepEqual(quadros(oficio('faxineiro'), [turno('2026-03-02', '08:00', 8, { locais: 3 }), turno('2026-03-03', '08:00', 4, { locais: 1 })]).locais, ['4', '3h de turno em cada um']);
  assert.deepEqual(quadros(oficio('baba'), [turno('2026-03-02', '08:00', 8, { locais: 2 })]).locais, ['2', 'média de 2 por dia']);
  assert.deepEqual(C.camposDo(oficio('baba')).map(campo => campo.nome).slice(0, 2), ['Crianças', 'Atividade do dia']);
  assert.deepEqual(quadros(oficio('operador-producao'), [turno('2026-03-02', '08:00', 8, { pecas: 160, parado: 96 }), turno('2026-03-03', '08:00', 8, { pecas: 240 })]),
    { parado: ['10%', '1h36 em 1 dia'], pecas: ['400', '25 por hora de turno'] });
  assert.deepEqual(quadros(oficio('piloto-comissario'), [turno('2026-03-02', '08:00', 8, { voos: 3, cidade: 'Recife', fora: true }), turno('2026-03-03', '08:00', 8, { voos: 2, cidade: 'Natal' })]),
    { fora: ['1', 'em 2 dias de trabalho'], cidade: ['2', 'Natal, Recife'], voos: ['5', 'média de 2,5 por dia'] });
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
