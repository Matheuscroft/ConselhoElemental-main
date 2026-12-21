import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// Recados do Santuário (ADR-023), fase 2, leva B: Treinos, Ofício, Liceu, Idiomas, Biblioteca e Ateliê. Cada regra: quando
// aparece, quando não aparece e o que a chave "Nomes nos recados" tira do texto.
const out = await build({ stdin: { contents: `export * from './src/lib/recados/tipos'; export * from './src/lib/recados/fontes';
  export { recadosDosTreinos } from './src/lib/recados/fontes/treino'; export { recadosDoOficio } from './src/lib/recados/fontes/oficio';
  export { recadosDoLiceu } from './src/lib/recados/fontes/liceu'; export { recadosDosIdiomas } from './src/lib/recados/fontes/idiomas';
  export { recadosDaLeitura } from './src/lib/recados/fontes/leitura'; export { recadosDoAtelie } from './src/lib/recados/fontes/atelie';
  export { somarDias } from './src/lib/recados/fontes/comum'; export { validarOficio } from './src/lib/oficio/jornada'; export { idDaAula } from './src/lib/liceu/grade';
  export { GLOBAL_CATALOG } from './src/lib/workout/exercise-catalog';`,
  resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;

const em = (dia, hora = 12, minuto = 0) => { const [a, m, d] = dia.split('-').map(Number); return new Date(a, m - 1, d, hora, minuto); };
const HOJE = '2026-12-20'; // um domingo
const vazio = () => ({ tasks: [], habits: [], user: {}, metasDoCeu: [], mares: [], cofreItens: [], cofreLancamentos: [], lacosItens: [], lacosMomentos: [] });
const opcoes = (extra = {}) => ({ nomes: true, hemisferio: 'south', comecoDaSemana: 1, ...extra });
const antes = (n, dia = HOJE) => lib.somarDias(dia, -n);
const ids = lista => lista.map(r => r.id);
const achar = (lista, prefixo) => lista.find(r => r.id.startsWith(prefixo));

test('leva B: os seis módulos entram na lista de ajustes e na lista de fontes', () => {
  const modulos = lib.MODULOS_DE_RECADO.map(item => item.id);
  for (const id of ['treino', 'oficio', 'liceu', 'idiomas', 'leitura', 'atelie']) assert.ok(modulos.includes(id), id);
  assert.ok(lib.FONTES.length >= 15);
  assert.deepEqual(lib.recadosDe(vazio(), em(HOJE), opcoes()).filter(r => !['astrolabio', 'datas'].includes(r.modulo)), [], 'sem dados, nenhum recado (o céu vale para todos)');
});

// ---------- Treinos ----------
let n = 0;
const serie = extra => ({ id: `s${n++}`, setNumber: 1, completed: true, measureMode: 'reps', reps: 8, ...extra });
const sessao = (id, dia, exercicios, extra = {}) => ({ id, nameSnapshot: 'Treino', status: 'completed', startedAt: `${dia}T09:00:00`, completedAt: `${dia}T10:00:00`,
  durationSeconds: 3600, exerciseResults: exercicios, ...extra });
const supino = series => ({ exerciseId: 'sup', exerciseNameSnapshot: 'Supino', order: 0, sets: series });
const treinos = (extra = {}) => ({ sessoes: [], templates: [], medidas: [], catalogo: [], ...extra });
const habitoDeTreino = (ref, dias) => ({ id: `h-${ref}`, sourceModule: 'modulo_treino', sourceRefId: ref, recurrenceType: 'WEEKLY',
  recurrenceConfig: { daysOfWeek: dias }, createdAt: new Date('2026-01-01T00:00:00'), completions: [] });

test('treinos: o treino do plano para hoje e, feito, a festa da semana do plano', () => {
  const templates = [{ id: 'tA', name: 'Peito', modality: 'strength' }];
  const estado = { ...vazio(), habits: [habitoDeTreino('tA', [0])], treinos: treinos({ templates }) };
  const hoje = achar(lib.recadosDosTreinos(estado, em(HOJE, 9), opcoes()), 'treino:hoje');
  assert.equal(hoje.titulo, 'Treino de hoje: Peito');
  assert.deepEqual(hoje.janela, { de: 6, ate: 22 });

  const feito = { ...estado, treinos: treinos({ templates, sessoes: [sessao('x', HOJE, [supino([serie()])], { templateId: 'tA' })] }) };
  const lista = lib.recadosDosTreinos(feito, em(HOJE, 12), opcoes());
  assert.ok(!achar(lista, 'treino:hoje'));
  const semana = achar(lista, 'treino:semana');
  assert.equal(semana.tipo, 'festa');
  assert.equal(semana.apoio, '1 de 1 treinos');
});

test('treinos: dias sem treinar a partir de 6; o recorde de hoje; a carga só com o esforço anotado', () => {
  const parado = { ...vazio(), treinos: treinos({ sessoes: [sessao('a', antes(8), [supino([serie({ loadKg: 60 })])])] }) };
  assert.equal(achar(lib.recadosDosTreinos(parado, em(HOJE), opcoes()), 'treino:pausa').titulo, 'Faz 8 dias sem treinar');
  const recente = { ...vazio(), treinos: treinos({ sessoes: [sessao('a', antes(5), [supino([serie({ loadKg: 60 })])])] }) };
  assert.ok(!achar(lib.recadosDosTreinos(recente, em(HOJE), opcoes()), 'treino:pausa'));

  const sessoes = [sessao('a', antes(4), [supino([serie({ loadKg: 60 })])]), sessao('b', HOJE, [supino([serie({ loadKg: 70, perceivedExertion: 7 })])])];
  const lista = lib.recadosDosTreinos({ ...vazio(), treinos: treinos({ sessoes }) }, em(HOJE, 18), opcoes());
  const recorde = achar(lista, 'treino:recorde');
  assert.equal(recorde.titulo, 'Novo recorde: Supino');
  assert.equal(recorde.tipo, 'festa');
  assert.equal(achar(lista, 'treino:carga').titulo, 'Dá para subir a carga: Supino');

  const semEsforco = [sessao('a', antes(4), [supino([serie({ loadKg: 60 })])]), sessao('b', HOJE, [supino([serie({ loadKg: 70 })])])];
  assert.ok(!achar(lib.recadosDosTreinos({ ...vazio(), treinos: treinos({ sessoes: semEsforco }) }, em(HOJE, 18), opcoes()), 'treino:carga'),
    'sem o esforço anotado a sugestão é palpite');
});

test('treinos: músculo parado há duas semanas enquanto se treina força; o peso de um mês', () => {
  const remada = lib.GLOBAL_CATALOG.find(item => item.legacyId === 'strength-seated-cable-row');
  const peito = lib.GLOBAL_CATALOG.find(item => item.primaryMuscles?.includes('chest') && item.modality === 'strength');
  const de = ex => ({ exerciseId: ex.id, exerciseNameSnapshot: ex.name, modality: ex.modality, order: 0, sets: [serie({ loadKg: 40, perceivedExertion: 9 })] });
  const sessoes = [sessao('r', antes(20), [de(remada)]), sessao('p', antes(2), [de(peito)])];
  const lista = lib.recadosDosTreinos({ ...vazio(), treinos: treinos({ sessoes, catalogo: lib.GLOBAL_CATALOG }) }, em(HOJE), opcoes());
  const musculos = achar(lista, 'treino:musculos');
  assert.ok(musculos, 'a remada parou');
  assert.match(musculos.titulo, /sem treino há 2 semanas/);
  const so = lib.recadosDosTreinos({ ...vazio(), treinos: treinos({ sessoes: [sessao('r', antes(20), [de(remada)])], catalogo: lib.GLOBAL_CATALOG }) }, em(HOJE), opcoes());
  assert.ok(!achar(so, 'treino:musculos'), 'quem não treinou força na semana não recebe a lista');

  const medidas = [{ id: 'm', measuredAt: `${antes(40)}T08:00:00`, weightKg: 80 }];
  assert.equal(achar(lib.recadosDosTreinos({ ...vazio(), treinos: treinos({ medidas, sessoes: [sessao('a', antes(1), [supino([serie()])])] }) }, em(HOJE), opcoes()), 'treino:peso').titulo,
    'Seu peso não é atualizado há um mês');
  assert.ok(!achar(lib.recadosDosTreinos({ ...vazio(), treinos: treinos({ medidas: [{ ...medidas[0], measuredAt: `${antes(3)}T08:00:00` }], sessoes: [sessao('a', antes(1), [supino([serie()])])] }) }, em(HOJE), opcoes()), 'treino:peso'));
});

// ---------- Ofício ----------
const dia = (inicio, fim) => ({ inicio, fim });
const oficio = (extra = {}) => lib.validarOficio({ vinculo: 'clt', profissao: { texto: 'Programador(a)' }, modalidade: 'remoto', diasPresenciais: [], naturezas: ['mental'],
  entrada: '2020-03-01', encerramento: null, semana: Array.from({ length: 7 }, () => [dia('09:00', '12:00'), dia('13:00', '18:00')]), esforco: 3, ...extra },
'o1', '2026-11-01', '2026-11-01T12:00:00.000Z');
const turno = (id, diaDoTurno, extra = {}) => ({ id, oficioId: 'o1', dia: diaDoTurno, entrada: em(diaDoTurno, 9).toISOString(), saida: em(diaDoTurno, 18).toISOString(), pausas: [], origem: 'ponto', ...extra });

test('ofício: o ponto aberto, ontem sem registro e o banco negativo, só para quem bate ponto', () => {
  const aberto = turno('t-aberto', antes(1), { saida: null });
  const estado = { ...vazio(), workJobs: [oficio()], workExceptions: [], workShifts: [turno('t1', antes(2)), aberto] };
  const lista = lib.recadosDoOficio(estado, em(HOJE, 8), opcoes());
  const ponto = achar(lista, 'oficio:aberto');
  assert.equal(ponto.titulo, 'O ponto ficou aberto desde ontem');
  assert.equal(ponto.tipo, 'atencao');
  assert.ok(!achar(lista, 'oficio:ontem'), 'ontem tem turno, mesmo aberto');
  assert.ok(achar(lista, 'oficio:banco'), 'semanas inteiras sem registro deixam o banco negativo');

  const semOntem = lib.recadosDoOficio({ ...estado, workShifts: [turno('t1', antes(2))] }, em(HOJE, 8), opcoes());
  assert.equal(achar(semOntem, 'oficio:ontem').id, `oficio:ontem:o1:${antes(1)}`);

  const semPonto = lib.recadosDoOficio({ ...estado, workShifts: [] }, em(HOJE, 8), opcoes());
  assert.deepEqual(ids(semPonto).filter(id => /oficio:(ontem|banco)/.test(id)), [], 'sem ponto, nem banco nem cobrança');
  assert.deepEqual(lib.recadosDoOficio({ ...estado, workJobs: [{ ...oficio(), encerramento: antes(10) }] }, em(HOJE, 8), opcoes()), [], 'ofício encerrado não fala');
});

test('ofício: o feriado nos próximos dias e as férias da próxima semana', () => {
  const estado = { ...vazio(), workJobs: [oficio()], workExceptions: [], workShifts: [] };
  const feriado = achar(lib.recadosDoOficio(estado, em('2026-12-23'), opcoes()), 'oficio:feriado');
  assert.equal(feriado.id, 'oficio:feriado:o1:2026-12-25');
  assert.match(feriado.titulo, /^Feriado na sexta/);
  assert.match(achar(lib.recadosDoOficio(estado, em('2026-12-24'), opcoes()), 'oficio:feriado').titulo, /^Amanhã é feriado/);

  const ferias = { id: 'f1', oficioId: 'o1', tipo: 'ferias', de: '2027-01-04', ate: '2027-01-18' };
  const lista = lib.recadosDoOficio({ ...estado, workExceptions: [ferias] }, em('2026-12-30'), opcoes());
  assert.equal(achar(lista, 'oficio:ferias').titulo, 'Férias começam em 5 dias');
  assert.ok(!achar(lib.recadosDoOficio({ ...estado, workExceptions: [ferias] }, em(HOJE), opcoes()), 'oficio:ferias'), 'mais de uma semana antes, ainda não');
});

// ---------- Liceu ----------
const liceu = () => [
  { id: 'c', kind: 'curso', nome: 'Direito', tipo: 'graduacao', modalidade: 'presencial', situacao: 'cursando', esforco: 1 },
  { id: 'p', kind: 'periodo', paiId: 'c', nome: '2º semestre', ordem: 2, inicio: '2026-08-01', fim: '2026-12-31' },
  { id: 'd', kind: 'disciplina', paiId: 'p', cursoId: 'c', nome: 'Civil', areaTema: 'direito', situacao: 'cursando', limiteDeFaltas: 4 },
  { id: 'h', kind: 'horario', paiId: 'd', diaDaSemana: 0, inicio: '08:00', fim: '10:00' },
  { id: 'k', kind: 'conteudo', paiId: 'd', titulo: 'Contratos', ordem: 1, estado: 'domino', caixa: 1, proxima: HOJE },
];
const falta = (n, diaDaFalta) => ({ id: `a${n}`, kind: 'aula', paiId: 'd', cursoId: 'c', horarioId: 'h', dia: diaDaFalta, marca: 'faltei', minutos: 0, areaTema: 'direito', subarea: 'x', esforco: 1 });
const avaliacao = (id, diaDela, liceuDela, extra = {}) => ({ id, title: `P${id}`, sourceModule: 'modulo_liceu', sourceRefId: 'd', dueDate: diaDela, isCompleted: false, liceu: { areaTema: 'direito', subarea: 'x', ...liceuDela }, ...extra });

test('liceu: a prova em três dias, a feita sem nota, as faltas perto do limite e a média abaixo', () => {
  const tasks = [avaliacao('1', lib.somarDias(HOJE, 2), { tipo: 'prova' }), avaliacao('2', antes(5), { tipo: 'prova' }), avaliacao('3', antes(30), { tipo: 'prova', nota: 3, peso: 1 })];
  const registros = [falta(1, antes(7)), falta(2, antes(14)), falta(3, antes(21))];
  const estado = { ...vazio(), tasks, liceuItens: liceu(), liceuRegistros: registros };
  const lista = lib.recadosDoLiceu(estado, em(HOJE, 7), opcoes());
  assert.equal(achar(lista, 'liceu:avaliacao').titulo, 'P1 em 2 dias');
  assert.equal(achar(lista, 'liceu:sem-nota').titulo, 'P2: nota ainda não lançada');
  assert.equal(achar(lista, 'liceu:faltas').titulo, 'Civil: 1 falta de folga');
  assert.equal(achar(lista, 'liceu:media').titulo, 'Civil: média parcial abaixo da aprovação', 'ainda há avaliações sem nota');
  const fechada = lib.recadosDoLiceu({ ...estado, tasks: [tasks[2]] }, em(HOJE, 7), opcoes());
  assert.match(achar(fechada, 'liceu:media').titulo, /^Civil: média abaixo da aprovação$/);
  const boa = lib.recadosDoLiceu({ ...estado, tasks: [{ ...tasks[2], liceu: { ...tasks[2].liceu, nota: 9 } }] }, em(HOJE, 7), opcoes());
  assert.ok(!achar(boa, 'liceu:media'));
  assert.ok(lista.every(r => !/\b3\b|nota 3/.test(r.titulo)), 'a nota nunca vai para o texto');

  const anonimo = lib.recadosDoLiceu(estado, em(HOJE, 7), opcoes({ nomes: false }));
  assert.equal(achar(anonimo, 'liceu:avaliacao').titulo, 'Uma prova em 2 dias');
  assert.equal(achar(anonimo, 'liceu:faltas').titulo, 'Faltas perto do limite em uma disciplina');
  assert.ok(anonimo.every(r => !/Civil|Direito|P1|P2/.test(`${r.titulo} ${r.apoio ?? ''}`)));
});

test('liceu: a aula de hoje sem marcar depois do fim, a revisão e o período que acaba', () => {
  const estado = { ...vazio(), liceuItens: liceu(), liceuRegistros: [] };
  assert.ok(!achar(lib.recadosDoLiceu(estado, em(HOJE, 10, 15), opcoes()), 'liceu:aulas'), 'meia hora depois do fim');
  const lista = lib.recadosDoLiceu(estado, em(HOJE, 11), opcoes());
  assert.equal(achar(lista, 'liceu:aulas').titulo, 'Civil: aula de hoje sem marcar');
  assert.equal(achar(lista, 'liceu:revisar').titulo, 'Um tópico para revisar hoje');
  assert.equal(achar(lista, 'liceu:periodo').titulo, '2º semestre acaba em 11 dias');

  const marcada = { ...estado, liceuRegistros: [{ ...falta(9, HOJE), id: lib.idDaAula('h', HOJE), marca: 'fui' }] };
  assert.ok(!achar(lib.recadosDoLiceu(marcada, em(HOJE, 11), opcoes()), 'liceu:aulas'), 'marcada, sai');
  const comProximo = { ...estado, liceuItens: [...liceu(), { id: 'p3', kind: 'periodo', paiId: 'c', nome: '3º semestre', ordem: 3 }] };
  assert.ok(!achar(lib.recadosDoLiceu(comProximo, em(HOJE, 11), opcoes()), 'liceu:periodo'));
  assert.deepEqual(lib.recadosDoLiceu({ ...estado, liceuItens: liceu().map(item => item.kind === 'curso' ? { ...item, situacao: 'trancado' } : item) }, em(HOJE, 11), opcoes()), [],
    'curso trancado não fala');
});

// ---------- Idiomas ----------
const idioma = (extra = {}) => ({ id: 'en', codigo: 'en', nome: 'Inglês', escala: 'cefr', motivo: '', nivelDesejado: null, criadoEm: '2026-01-01', marcas: {}, proprios: [], ocultos: [], ...extra });
const estudo = (...feitos) => ({ id: 'est', sourceModule: 'modulo_idiomas', parentId: null, completions: feitos.map(([idiomaId, diaDele]) => ({ id: diaDele, dateKey: diaDele, completionDate: `${diaDele}T12:00:00.000Z`, estudo: { idiomaId } })) });

test('idiomas: revisões esperando, dias sem praticar e o nivelamento antigo', () => {
  const palavras = [{ id: 'p1', termo: 'a', traducao: 'b', caixa: 1, proxima: HOJE }, { id: 'p2', termo: 'c', traducao: 'd', caixa: 2, proxima: antes(1) }, { id: 'p3', termo: 'e', traducao: 'f', caixa: 2, proxima: lib.somarDias(HOJE, 3) }];
  const estado = { ...vazio(), idiomas: [idioma({ palavras, nivelamentos: [{ id: 'n1', dia: '2026-05-01', nivel: 'A2' }] })], habits: [estudo(['en', antes(6)])] };
  const lista = lib.recadosDosIdiomas(estado, em(HOJE), opcoes());
  assert.equal(achar(lista, 'idiomas:revisar').titulo, '2 revisões esperando');
  assert.equal(achar(lista, 'idiomas:pausa').titulo, 'Faz 6 dias sem praticar inglês');
  assert.equal(achar(lista, 'idiomas:nivelamento').titulo, 'O nivelamento de inglês tem 7 meses');

  const emDia = lib.recadosDosIdiomas({ ...estado, habits: [estudo(['en', antes(2)])] }, em(HOJE), opcoes());
  assert.ok(!achar(emDia, 'idiomas:pausa'));
  const nunca = lib.recadosDosIdiomas({ ...estado, habits: [] }, em(HOJE), opcoes());
  assert.ok(!achar(nunca, 'idiomas:pausa'), 'quem nunca estudou não recebe "faz N dias"');
});

test('idiomas: a festa do andar completo, só logo depois do último tópico dominado', () => {
  const proprios = [{ id: 't1', trilha: 'gramatica', nivel: 'A1', nome: 'Verbo to be' }, { id: 't2', trilha: 'vocabulario', nivel: 'A1', nome: 'Cores' },
    { id: 't3', trilha: 'gramatica', nivel: 'A2', nome: 'Passado' }];
  const marcas = { t1: { estado: 'domino', desde: antes(20) }, t2: { estado: 'domino', desde: antes(1) }, t3: { estado: 'estudando', desde: antes(1) } };
  const lista = lib.recadosDosIdiomas({ ...vazio(), idiomas: [idioma({ codigo: null, proprios, marcas })] }, em(HOJE), opcoes());
  const andar = achar(lista, 'idiomas:andar');
  assert.equal(andar.titulo, 'Subiu um andar: A1');
  assert.equal(andar.tipo, 'festa');
  const antigo = { ...marcas, t2: { estado: 'domino', desde: antes(10) } };
  assert.ok(!achar(lib.recadosDosIdiomas({ ...vazio(), idiomas: [idioma({ codigo: null, proprios, marcas: antigo })] }, em(HOJE), opcoes()), 'idiomas:andar'));
});

// ---------- Biblioteca ----------
const livro = (extra = {}) => ({ id: 'l1', titulo: 'Duna', autores: [], isbn: null, editora: null, ano: null, paginas: 400, formato: 'fisico', genero: 'ficcao', areaSecundariaId: null,
  subareaSecundariaId: null, capa: null, estado: 'lendo', paginaInicial: 0, paginaAtual: 100, criadoEm: '2026-11-01', volta: 0, ...extra });
const leitura = (...dias) => ({ id: 'lei', sourceModule: 'modulo_leitura', sourceRefId: 'l1', parentId: null, recurrenceType: 'DAILY', recurrenceConfig: {}, createdAt: new Date('2026-11-01T00:00:00'),
  completions: dias.map(diaDela => ({ id: diaDela, dateKey: diaDela, completionDate: `${diaDela}T12:00:00.000Z`, leitura: { bookId: 'l1' } })) });

test('biblioteca: o livro da vez parado, as páginas por dia para a data e a festa do marco', () => {
  const marcos = [{ id: 'l1:0:25', volta: 0, percentual: 25, pagina: 100, pontos: 0, data: HOJE, dia: HOJE }];
  const estado = { ...vazio(), books: [livro({ meta: { ate: '2027-01-19' }, marcos })], habits: [leitura(antes(8))] };
  const lista = lib.recadosDaLeitura(estado, em(HOJE), opcoes());
  assert.equal(achar(lista, 'leitura:parado').titulo, '“Duna” está parado há 8 dias');
  assert.match(achar(lista, 'leitura:meta').titulo, /^Para terminar até 19\/01, são \d+ páginas por dia$/);
  assert.equal(achar(lista, 'leitura:marco').titulo, '25% de “Duna”');

  const anonimo = lib.recadosDaLeitura(estado, em(HOJE), opcoes({ nomes: false }));
  assert.ok(anonimo.every(r => !r.titulo.includes('Duna')));
  assert.equal(achar(anonimo, 'leitura:parado').titulo, 'O livro da vez está parado há 8 dias');
  assert.ok(!achar(lib.recadosDaLeitura({ ...estado, habits: [leitura(antes(2))] }, em(HOJE), opcoes()), 'leitura:parado'));
});

test('biblioteca: livro terminado sem outro da vez pede o próximo', () => {
  const estado = { ...vazio(), books: [livro({ estado: 'lido', paginaAtual: 400, concluidoEm: [{ volta: 0, dia: antes(1) }] })], habits: [] };
  assert.equal(achar(lib.recadosDaLeitura(estado, em(HOJE), opcoes()), 'leitura:proximo').titulo, '“Duna” terminado: escolher o próximo?');
  assert.ok(!achar(lib.recadosDaLeitura({ ...estado, books: [livro({ concluidoEm: [{ volta: 0, dia: antes(10) }] })] }, em(HOJE), opcoes()), 'leitura:proximo'));
});

// ---------- Ateliê ----------
const arte = (id, nome, extra = {}) => ({ id, kind: 'arte', nome, tipo: 'violao', subarea: 'x', situacao: 'praticando', esforco: 2, ...extra });
const sessaoDeArte = (paiId, diaDela) => ({ id: `${paiId}-${diaDela}`, kind: 'sessao', paiId, dia: diaDela, tipo: 'pratica', minutos: 30, subarea: 'x', pratica: 'x' });

test('ateliê: tópicos para revisar, a arte parada, as ideias e a festa das 10 sessões', () => {
  const itens = [arte('a1', 'Violão'), arte('a2', 'Aquarela'), { id: 't', kind: 'topico', paiId: 'a1', titulo: 'Pestana', nivel: 'base', ordem: 1, estado: 'domino', proxima: HOJE },
    ...[1, 2, 3].map(i => ({ id: `i${i}`, kind: 'ideia', paiId: 'a1', texto: `ideia ${i}`, dia: antes(i) }))];
  const registros = [...Array.from({ length: 10 }, (_, i) => sessaoDeArte('a1', antes(i))), sessaoDeArte('a2', '2026-12-01')];
  const estado = { ...vazio(), atelieItens: itens, atelieRegistros: registros };
  const lista = lib.recadosDoAtelie(estado, em(HOJE), opcoes());
  assert.equal(achar(lista, 'atelie:revisar').titulo, 'Um tópico do plano para revisar hoje');
  assert.equal(achar(lista, 'atelie:parada').titulo, 'Aquarela: sem sessão há 19 dias');
  assert.equal(achar(lista, 'atelie:ideias').titulo, '3 ideias guardadas esperando');
  const festa = achar(lista, 'atelie:mes');
  assert.equal(festa.tipo, 'festa');
  assert.equal(festa.titulo, '11 sessões de arte no mês');

  assert.equal(achar(lib.recadosDoAtelie(estado, em(HOJE), opcoes({ nomes: false })), 'atelie:parada').titulo, 'Uma arte sem sessão há 19 dias');
  const pausada = { ...estado, atelieItens: itens.map(item => item.id === 'a2' ? { ...item, situacao: 'pausada' } : item) };
  assert.ok(!achar(lib.recadosDoAtelie(pausada, em(HOJE), opcoes()), 'atelie:parada'), 'a arte pausada não cobra');
});
