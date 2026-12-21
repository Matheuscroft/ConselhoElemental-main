import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// Recados do Santuário (ADR-023), fase 2, leva C: Enfermaria, Astrolábio, Oráculo, Chakras, as datas (o mês, o ano e o
// aniversário) e as novidades. Cada regra: quando aparece, quando não aparece e o que nunca vai para o texto.
const out = await build({ stdin: { contents: `export * from './src/lib/recados/tipos'; export * from './src/lib/recados/fontes';
  export { recadosDaEnfermaria } from './src/lib/recados/fontes/enfermaria'; export { recadosDoAstrolabio } from './src/lib/recados/fontes/astrolabio';
  export { recadosDoOraculo } from './src/lib/recados/fontes/oraculo'; export { recadosDosChakras } from './src/lib/recados/fontes/chakras';
  export { recadosDasDatas } from './src/lib/recados/fontes/datas'; export { recadosDaHidratacao } from './src/lib/recados/fontes/hidratacao';
  export { somarDias, chaveDoDia } from './src/lib/recados/fontes/comum'; export { retrogradoDaVez } from './src/lib/astrologia/orbitas'; export { diaDaUltimaPratica } from './src/lib/chakras/santuario';
  export { SearchMoonPhase } from 'astronomy-engine';`,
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
const depois = (n, dia = HOJE) => lib.somarDias(dia, n);
const achar = (lista, prefixo) => lista.find(r => r.id.startsWith(prefixo));
const texto = r => `${r.titulo} ${r.apoio ?? ''} ${r.acao.rotulo}`;

test('leva C: os cinco módulos novos entram nos ajustes e nas fontes', () => {
  const modulos = lib.MODULOS_DE_RECADO.map(item => item.id);
  for (const id of ['enfermaria', 'astrolabio', 'oraculo', 'chakras', 'datas']) assert.ok(modulos.includes(id), id);
  assert.equal(lib.FONTES.length, 20);
});

// ---------- Enfermaria ----------
const atendimento = (id, extra) => ({ id, kind: 'atendimento', tipo: 'consulta', situacao: 'marcado', problemas: ['pr1'], titulo: 'Doutora Ana', especialidade: 'cardiologia',
  local: 'Clínica do Centro', ...extra });

test('enfermaria: o atendimento de amanhã e o "você foi?", sempre sem título, local, especialidade ou problema', () => {
  const registros = [atendimento('a1', { dia: depois(1), hora: '14:30' }), atendimento('a2', { tipo: 'exame', dia: antes(1) })];
  const estado = { ...vazio(), saudeItens: [{ id: 'pr1', kind: 'problema', nome: 'Arritmia' }], saudeRegistros: registros };
  for (const nomes of [true, false]) {
    const lista = lib.recadosDaEnfermaria(estado, em(HOJE), opcoes({ nomes }));
    assert.equal(achar(lista, 'enfermaria:vindo').titulo, 'Você tem uma consulta amanhã às 14:30');
    assert.equal(achar(lista, 'enfermaria:vindo').tipo, 'atencao');
    assert.equal(achar(lista, 'enfermaria:foi').titulo, 'Um exame passou: você foi?');
    assert.ok(lista.every(r => !/Ana|Clínica|cardio|Arritmia/i.test(texto(r))), 'nada do atendimento vai para o texto');
  }
  const procedimento = lib.recadosDaEnfermaria({ ...estado, saudeRegistros: [atendimento('a3', { tipo: 'procedimento', dia: HOJE })] }, em(HOJE, 8), opcoes());
  assert.equal(achar(procedimento, 'enfermaria:vindo').titulo, 'Você tem um atendimento hoje', 'procedimento e cirurgia ficam genéricos');
  const respondido = lib.recadosDaEnfermaria({ ...estado, saudeRegistros: [atendimento('a2', { tipo: 'exame', dia: antes(1), situacao: 'aconteceu' })] }, em(HOJE), opcoes());
  assert.deepEqual(respondido, []);
});

// ---------- Astrolábio ----------
test('astrolábio: a Lua cheia no dia dela e o solstício pelo hemisfério', () => {
  const cheia = lib.SearchMoonPhase(180, em('2026-12-01'), 40).date;
  const dia = lib.chaveDoDia(cheia);
  assert.equal(achar(lib.recadosDoAstrolabio(vazio(), em(dia, 12), opcoes()), 'astrolabio:lua').titulo, 'Lua cheia hoje');
  assert.ok(!achar(lib.recadosDoAstrolabio(vazio(), em(depois(2, dia), 12), opcoes()), 'astrolabio:lua'));

  const sul = achar(lib.recadosDoAstrolabio(vazio(), em(HOJE), opcoes()), 'astrolabio:estacao');
  assert.equal(sul.titulo, 'Solstício de verão amanhã');
  assert.equal(achar(lib.recadosDoAstrolabio(vazio(), em(HOJE), opcoes({ hemisferio: 'north' })), 'astrolabio:estacao').titulo, 'Solstício de inverno amanhã');
  assert.ok(!achar(lib.recadosDoAstrolabio(vazio(), em('2026-12-10'), opcoes()), 'astrolabio:estacao'));
});

test('astrolábio: Mercúrio retrógrado avisado dois dias antes', () => {
  const trecho = lib.retrogradoDaVez('mercurio', em('2027-01-10').getTime());
  const inicio = new Date(trecho.de.valueOf ? trecho.de : trecho.de);
  const dois = new Date(inicio); dois.setDate(dois.getDate() - 2); dois.setHours(12, 0, 0, 0);
  const aviso = achar(lib.recadosDoAstrolabio(vazio(), dois, opcoes()), 'astrolabio:mercurio');
  assert.ok(aviso, 'avisa antes de começar');
  assert.match(aviso.titulo, /^Mercúrio retrógrado a partir de /);
  const longe = new Date(inicio); longe.setDate(longe.getDate() - 10);
  assert.ok(!achar(lib.recadosDoAstrolabio(vazio(), longe, opcoes()), 'astrolabio:mercurio'));
});

test('astrolábio: a revolução solar com o mapa pronto; a hora que falta vira novidade', () => {
  const mapa = { ...vazio(), astrologia: { dados: { nascimento: '1990-12-25', semHora: true }, nascimento: '1990-12-25' } };
  const lista = lib.recadosDoAstrolabio(mapa, em(HOJE), opcoes());
  const revolucao = achar(lista, 'astrolabio:revolucao');
  assert.equal(revolucao.titulo, 'Sua revolução solar chega em 5 dias');
  assert.equal(revolucao.apoio, 'O céu do seu novo ano, aproximado sem a hora');
  assert.ok(!achar(lista, 'astrolabio:hora'), 'quem marcou "não sei a hora" escolheu assim');

  const semHora = lib.recadosDoAstrolabio({ ...vazio(), astrologia: { dados: { nascimento: '1990-12-25' }, nascimento: '1990-12-25' } }, em(HOJE), opcoes());
  assert.equal(achar(semHora, 'astrolabio:hora').tipo, 'novidade');
  assert.ok(!achar(semHora, 'astrolabio:revolucao'));
});

// ---------- Oráculo ----------
const leitura = (id, dia, extra = {}) => ({ id, dia, estado: 'concluida', modo: 'virtual', pergunta: 'Devo mudar de emprego?', tiragem: { id: 'tres', versao: '1', nome: 'Três', posicoes: [] }, mesa: [], ...extra });

test('oráculo: a carta do dia para quem costuma tirar, sem a pergunta', () => {
  const cartas = [1, 2, 3].map(n => leitura(`c${n}`, antes(n), { cartaDoDia: true }));
  const lista = lib.recadosDoOraculo({ ...vazio(), leiturasDoOraculo: cartas }, em(HOJE, 10), opcoes());
  const carta = achar(lista, 'oraculo:carta');
  assert.equal(carta.titulo, 'Carta do dia ainda não tirada');
  assert.deepEqual(carta.janela, { de: 7, ate: 22 });
  assert.ok(lista.every(r => !texto(r).includes('emprego')));
  assert.ok(!achar(lib.recadosDoOraculo({ ...vazio(), leiturasDoOraculo: [...cartas, leitura('h', HOJE, { cartaDoDia: true })] }, em(HOJE, 10), opcoes()), 'oraculo:carta'));
  assert.ok(!achar(lib.recadosDoOraculo({ ...vazio(), leiturasDoOraculo: cartas.slice(0, 2) }, em(HOJE, 10), opcoes()), 'oraculo:carta'), 'duas na semana ainda não é costume');
});

test('oráculo: a tiragem da Lua nos dias dela e o baralho sem cuidado', () => {
  const cheia = lib.SearchMoonPhase(180, em('2026-12-01'), 40).date, dia = lib.chaveDoDia(cheia);
  const estado = { ...vazio(), leiturasDoOraculo: [leitura('x', antes(10, dia))] };
  const lua = achar(lib.recadosDoOraculo(estado, em(dia), opcoes()), 'oraculo:lua');
  assert.equal(lua.titulo, 'A tiragem da Lua cheia combina com estes dias');
  assert.equal(lua.id, `oraculo:lua:lua-cheia:${dia}`);
  assert.equal(achar(lib.recadosDoOraculo(estado, em(depois(1, dia)), opcoes()), 'oraculo:lua')?.id, lua.id, 'o mesmo recado nos dias da fase');
  const feita = { ...estado, leiturasDoOraculo: [leitura('l', antes(1, dia), { tiragem: { id: 'lua-cheia', versao: '1', nome: 'Lua cheia', posicoes: [] } })] };
  assert.ok(!achar(lib.recadosDoOraculo(feita, em(dia), opcoes()), 'oraculo:lua'));

  const cuidado = { ...vazio(), leiturasDoOraculo: [leitura('y', antes(3))], cuidadosDoBaralho: [{ id: 'k', tipo: 'limpeza', dia: '2026-09-15', nota: 'com sal' }] };
  const recado = achar(lib.recadosDoOraculo(cuidado, em(HOJE), opcoes()), 'oraculo:cuidado');
  assert.equal(recado.titulo, 'O baralho não recebe cuidado desde setembro');
  assert.ok(!achar(lib.recadosDoOraculo({ ...cuidado, cuidadosDoBaralho: [] }, em(HOJE), opcoes()), 'oraculo:cuidado'), 'quem nunca registrou cuidado não é cobrado');
});

// ---------- Chakras ----------
test('chakras: o convite neutro depois de uma semana sem prática', () => {
  const pratica = dia => ({ id: `p-${dia}`, tipo: 'pratica', dia, feitaEm: `${dia}T08:00:00.000Z`, chakra: 'cardiaco', pratica: 'respiracao', minutos: 3 });
  const ultima = (...praticas) => lib.diaDaUltimaPratica(praticas);
  assert.equal(ultima(pratica(antes(20)), pratica(antes(8))), antes(8));
  const lista = lib.recadosDosChakras({ ...vazio(), ultimaPraticaDosChakras: ultima(pratica(antes(8))) }, em(HOJE), opcoes());
  assert.equal(lista.length, 1);
  assert.equal(lista[0].tipo, 'cuidado');
  assert.equal(lista[0].titulo, 'Uma pausa para respirar?');
  assert.ok(!/card|respira[cç][aã]o|chakra/i.test(lista[0].apoio));
  assert.deepEqual(lib.recadosDosChakras({ ...vazio(), ultimaPraticaDosChakras: ultima(pratica(antes(3))) }, em(HOJE), opcoes()), []);
  assert.deepEqual(lib.recadosDosChakras({ ...vazio(), ultimaPraticaDosChakras: ultima() }, em(HOJE), opcoes()), []);
});

// ---------- Datas ----------
test('datas: o mês pronto num cartão só, nos três primeiros dias, só com os módulos que tiveram registro', () => {
  const estado = { ...vazio(), mares: [{ id: 'm', dia: '2026-11-10' }], cofreLancamentos: [{ id: 'l', kind: 'out', valor: 10, dia: '2026-11-03' }], foodEntries: [{ id: 'f', dia: '2026-10-30' }] };
  const mes = achar(lib.recadosDasDatas(estado, em('2026-12-02'), opcoes()), 'datas:mes');
  assert.equal(mes.titulo, 'Seu novembro está pronto');
  assert.equal(mes.apoio, 'Veja como foi: Maré e Cofre');
  assert.deepEqual(mes.acao, { rotulo: 'Abrir a Maré', rota: '/mare?aba=padroes' });
  assert.ok(!achar(lib.recadosDasDatas(estado, em('2026-12-04'), opcoes()), 'datas:mes'));
  assert.ok(!achar(lib.recadosDasDatas(vazio(), em('2026-12-02'), opcoes()), 'datas:mes'));
});

test('datas: a retrospectiva no fim do ano, o tema no começo e o aniversário sem o mapa pronto', () => {
  assert.equal(achar(lib.recadosDasDatas(vazio(), em('2026-12-31'), opcoes()), 'datas:retrospectiva').titulo, 'Último dia de 2026: como foi o ano?');
  assert.equal(achar(lib.recadosDasDatas(vazio(), em('2027-01-02'), opcoes()), 'datas:ano-novo').titulo, '2027 começou: um tema para o ano?');
  assert.deepEqual(lib.recadosDasDatas(vazio(), em(HOJE), opcoes()), []);

  const aniversario = { ...vazio(), astrologia: { dados: {}, nascimento: '1990-12-20' } };
  assert.equal(achar(lib.recadosDasDatas(aniversario, em(HOJE), opcoes()), 'datas:aniversario').titulo, 'Feliz aniversário!');
  const comMapa = { ...vazio(), astrologia: { dados: { semHora: true }, nascimento: '1990-12-20' } };
  assert.ok(!achar(lib.recadosDasDatas(comMapa, em(HOJE), opcoes()), 'datas:aniversario'), 'com o mapa, fala a revolução solar');
  const bissexto = { ...vazio(), astrologia: { dados: {}, nascimento: '1992-02-29' } };
  assert.ok(achar(lib.recadosDasDatas(bissexto, em('2027-02-28'), opcoes()), 'datas:aniversario'), '29/02 vira 28/02');
});

// ---------- Novidade da Hidratação ----------
test('hidratação: a meta padrão vira novidade, só quando nada a escolheu', () => {
  const habito = (extra = {}) => ({ id: 'agua', sourceModule: 'modulo_hidratacao', parentId: null, dailyEntries: [], completions: [], ...extra });
  const padrao = lib.recadosDaHidratacao({ ...vazio(), habits: [habito()] }, em(HOJE, 9), opcoes());
  assert.equal(achar(padrao, 'hidratacao:perfil').tipo, 'novidade');
  const comPeso = lib.recadosDaHidratacao({ ...vazio(), user: { hydration: { recipientes: [], perfil: { pesoKg: 70, clima: 'ameno' } } }, habits: [habito()] }, em(HOJE, 9), opcoes());
  assert.ok(!achar(comPeso, 'hidratacao:perfil'));
  const noCiclo = lib.recadosDaHidratacao({ ...vazio(), habits: [habito({ dailyTracking: { target: 3100 } })] }, em(HOJE, 9), opcoes());
  assert.ok(!achar(noCiclo, 'hidratacao:perfil'), 'meta escolhida no ciclo');
});
