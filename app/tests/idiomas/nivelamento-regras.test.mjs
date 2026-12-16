import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// Idiomas (ADR-012): as regras do nivelamento, sem tela. Começa no A1, passa com 4 acertos, para com 3 erros.
const out = await build({ stdin: { contents: `export * from './src/lib/idiomas/nivelamento'; export * from './src/lib/idiomas/nivelamento-ingles'; export { MAPA_INGLES } from './src/lib/idiomas/mapa-ingles'; export * from './src/lib/idiomas/nivelamento-japones'; export { MAPA_JAPONES } from './src/lib/idiomas/mapa-japones'; export { ESCALAS } from './src/lib/idiomas/mapa'; export { mergeValues } from './src/lib/backup/account-merge';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', out.outputFiles[0].text)(mod, mod.exports);
const { PERGUNTAS_DE_NIVEL_INGLES: banco, PERGUNTAS_DE_NIVEL_JAPONES: bancoJa, MAPA_JAPONES, ESCALAS, rotuloDoNivel, niveisDoBanco, MAPA_INGLES, mergeValues, lerEmCurso, lerNivelamentos, temNivelamento, sortear, novoNivelamento, avaliar, responder, concluir, guardarNivelamento, topicosParaMarcar, NAO_SEI, MAXIMO_DE_NIVELAMENTOS } = mod.exports;

/** Um sorteio que se repete: a mesma semente dá o mesmo teste. */
const semente = (valor) => () => { valor |= 0; valor = valor + 0x6D2B79F5 | 0; let t = Math.imul(valor ^ valor >>> 15, 1 | valor); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const porId = new Map(banco.map(item => [item.id, item]));
const NIVEIS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
const novo = (n = 1) => novoNivelamento(banco, `n${n}`, '2026-12-15', semente(n));

/** Responde até o fim, decidindo cada resposta pelo nível da pergunta: acerta nos níveis até `acertaAte` e erra nos outros. */
function jogar(curso, acertaAte, errada = pergunta => (pergunta.certa + 1) % 4) {
  const limite = NIVEIS.indexOf(acertaAte);
  for (let guarda = 0; guarda < 60; guarda++) {
    const { proxima } = avaliar(banco, curso);
    if (!proxima) return curso;
    curso = responder(banco, curso, proxima.id, NIVEIS.indexOf(proxima.nivel) <= limite ? proxima.certa : errada(proxima));
  }
  throw new Error('o teste não terminou');
}

test('o sorteio traz 6 perguntas de cada nível, em ordem, sem repetir, e a mesma semente repete o teste', () => {
  const ids = sortear(banco, semente(7));
  assert.equal(ids.length, 36);
  assert.equal(new Set(ids).size, 36);
  assert.deepEqual(ids.map(id => porId.get(id).nivel), NIVEIS.flatMap(nivel => Array(6).fill(nivel)));
  assert.deepEqual(sortear(banco, semente(7)), ids);
  assert.notDeepEqual(sortear(banco, semente(8)), ids, 'outra semente traz outro teste');
  assert.throws(() => sortear([...banco.filter(item => item.nivel !== 'B2'), ...banco.filter(item => item.nivel === 'B2').slice(0, 5)]), /B2/);
});

test('quem acerta tudo passa em quatro respostas por nível e termina no C2', () => {
  const fim = jogar(novo(), 'C2');
  const a = avaliar(banco, fim);
  assert.equal(a.terminou, true);
  assert.equal(a.nivel, 'C2');
  assert.equal(a.respondidas, 24, '4 acertos encerram cada bloco, sem responder o resto');
  assert.deepEqual(a.blocos.map(item => [item.nivel, item.acertos, item.respondidas, item.passou]), NIVEIS.map(nivel => [nivel, 4, 4, true]));
  assert.deepEqual(a.erradas, []);
  assert.equal(a.proxima, null);
});

test('três erros no A1 encerram o teste sem nível', () => {
  let curso = novo(3);
  for (let i = 0; i < 3; i++) { const { proxima } = avaliar(banco, curso); curso = responder(banco, curso, proxima.id, (proxima.certa + 1) % 4); }
  const a = avaliar(banco, curso);
  assert.equal(a.terminou, true);
  assert.equal(a.nivel, null);
  assert.equal(a.respondidas, 3);
  assert.deepEqual(a.blocos, [{ nivel: 'A1', acertos: 0, respondidas: 3, passou: false }]);
  assert.equal(a.erradas.length, 3);
  const feito = concluir(banco, curso, '2026-12-15');
  assert.equal(feito.nivel, null);
  assert.deepEqual(feito.blocos, { A1: { acertos: 0, respondidas: 3, passou: false } });
});

test('passar até o B1 e errar no B2 dá B1, e os tópicos errados vão para a lista', () => {
  const curso = jogar(novo(4), 'B1');
  const a = avaliar(banco, curso);
  assert.equal(a.nivel, 'B1');
  assert.deepEqual(a.blocos.map(item => [item.nivel, item.passou]), [['A1', true], ['A2', true], ['B1', true], ['B2', false]]);
  assert.equal(a.blocos[3].acertos, 0);
  assert.equal(a.blocos[3].respondidas, 3);
  assert.equal(a.respondidas, 4 * 3 + 3);
  const feito = concluir(banco, curso, '2026-12-15');
  assert.deepEqual([feito.id, feito.dia, feito.nivel], ['n4', '2026-12-15', 'B1']);
  assert.equal(feito.erradas.length, 3);
  assert.ok(feito.erradas.every(id => MAPA_INGLES.topicos.find(item => item.id === id)?.nivel === 'B2'));
  assert.ok(!('respostas' in feito) && !('sorteio' in feito), 'só o resumo fica');
});

test('um bloco com três acertos e três erros não passa, e "não sei" conta como erro', () => {
  let curso = novo(5);
  for (let i = 0; i < 6; i++) {
    const { proxima } = avaliar(banco, curso);
    curso = responder(banco, curso, proxima.id, i % 2 ? NAO_SEI : proxima.certa);
    if (avaliar(banco, curso).terminou) break;
  }
  const a = avaliar(banco, curso);
  assert.equal(a.terminou, true);
  assert.equal(a.nivel, null);
  assert.deepEqual(a.blocos, [{ nivel: 'A1', acertos: 3, respondidas: 6, passou: false }]);
});

test('só se responde a pergunta da vez, com uma alternativa válida, e só até o fim', () => {
  const curso = novo(6);
  const [primeira, segunda] = curso.sorteio.split(',');
  assert.throws(() => responder(banco, curso, segunda, 0), /pergunta da vez/);
  assert.throws(() => responder(banco, curso, 'nao-existe', 0), /pergunta da vez/);
  for (const ruim of [4, -2, 1.5, NaN]) assert.throws(() => responder(banco, curso, primeira, ruim), /alternativas/);
  assert.throws(() => concluir(banco, curso, '2026-12-15'), /ainda não terminou/);
  const avancado = responder(banco, curso, primeira, porId.get(primeira).certa);
  assert.deepEqual(curso.respostas, {}, 'o teste anterior não é alterado');
  assert.equal(avaliar(banco, avancado).proxima.id, segunda);
  assert.throws(() => responder(banco, jogar(novo(7), 'C2'), segunda, 0), /já terminou/);
});

test('o histórico guarda o mais recente primeiro, sem repetir o mesmo teste, até o limite', () => {
  const feito = (n, nivel = 'A2') => ({ id: `n${n}`, dia: '2026-12-15', nivel, blocos: [], erradas: [] });
  let historico = undefined;
  for (let n = 1; n <= MAXIMO_DE_NIVELAMENTOS + 5; n++) historico = guardarNivelamento(historico, feito(n));
  assert.equal(historico.length, MAXIMO_DE_NIVELAMENTOS);
  assert.equal(historico[0].id, `n${MAXIMO_DE_NIVELAMENTOS + 5}`);
  assert.deepEqual(guardarNivelamento([feito(1)], feito(1, 'B1')).map(item => [item.id, item.nivel]), [['n1', 'B1']], 'guardar de novo o mesmo teste troca o resumo');
});

test('os tópicos oferecidos para marcar são os de gramática e vocabulário dos níveis abaixo, sem os errados', () => {
  const topicos = MAPA_INGLES.topicos;
  assert.deepEqual(topicosParaMarcar(topicos, null, []), []);
  assert.deepEqual(topicosParaMarcar(topicos, 'A1', []), [], 'não há nível abaixo do A1');
  const ids = topicosParaMarcar(topicos, 'B1', ['en-past-simple']);
  assert.ok(ids.length > 40);
  assert.ok(!ids.includes('en-past-simple'), 'o tópico que errou fica de fora');
  for (const id of ids) {
    const topico = topicos.find(item => item.id === id);
    assert.ok(['A1', 'A2'].includes(topico.nivel), `${id} é do ${topico.nivel}`);
    assert.ok(['gramatica', 'vocabulario'].includes(topico.trilha), `${id}: pronúncia, escrita e situações o teste não mede`);
  }
  assert.ok(topicosParaMarcar(topicos, 'C2', []).length > ids.length);
});

test('o que vem guardado é lido com cuidado: teste estragado some, resposta fora do sorteio ou da faixa é descartada', () => {
  const curso = novo(8);
  assert.deepEqual(lerEmCurso(JSON.parse(JSON.stringify(curso))), curso);
  assert.equal(lerEmCurso(null), null);
  assert.equal(lerEmCurso({ ...curso, sorteio: curso.sorteio.split(',').slice(1).join(',') }), null, 'faltam perguntas');
  assert.equal(lerEmCurso({ ...curso, sorteio: `${curso.sorteio.split(',').slice(1).join(',')},${curso.sorteio.split(',')[1]}` }), null, 'pergunta repetida');
  assert.equal(lerEmCurso({ ...curso, comecouEm: 'ontem' }), null);
  const [primeira] = curso.sorteio.split(',');
  const lido = lerEmCurso({ ...curso, respostas: { [primeira]: 2, 'de-outro-teste': 1, [curso.sorteio.split(',')[1]]: 9 } });
  assert.deepEqual(lido.respostas, { [primeira]: 2 });

  const feito = concluir(banco, jogar(novo(9), 'B1'), '2026-12-10');
  const lidos = lerNivelamentos([feito, feito, { id: 'x' }, null, { ...feito, id: 'velho', dia: '2026-11-01', nivel: 'Z9' }, { ...feito, id: 'novo', dia: '2026-12-14', blocos: { A1: { acertos: 99, respondidas: 4 }, Q7: { acertos: 1, respondidas: 1 }, A2: { acertos: 4, respondidas: 4, passou: true } } }]);
  assert.deepEqual(lidos.map(item => item.id), ['novo', feito.id, 'velho'], 'sem repetir, do mais recente ao mais antigo');
  assert.equal(lidos[2].nivel, null, 'nível fora da escala vira nenhum');
  assert.deepEqual(lidos[0].blocos, { A2: { acertos: 4, respondidas: 4, passou: true } }, 'bloco com número impossível ou nível inventado cai');
  assert.deepEqual(lerNivelamentos('lixo'), []);
  assert.equal(temNivelamento('en'), true);
  assert.equal(temNivelamento('es'), true);
  assert.equal(temNivelamento('ja'), true);
  assert.equal(temNivelamento('zh'), true);
  assert.equal(temNivelamento('ko'), true);
  assert.equal(temNivelamento('pt'), false);
  assert.equal(temNivelamento(null), false);
});

test('dois aparelhos: as respostas de cada um se somam, o sorteio continua inteiro e os testes feitos se juntam pelo id', () => {
  const base = { id: 'i', nivelamentos: [] };
  const curso = novo(10);
  const ids = curso.sorteio.split(',');
  const noCelular = { ...base, nivelamentoEmCurso: { ...curso, respostas: { [ids[0]]: porId.get(ids[0]).certa } } };
  const noNotebook = { ...base, nivelamentoEmCurso: { ...curso, respostas: { [ids[1]]: 0 } } };
  const junto = mergeValues(base, noCelular, noNotebook);
  assert.equal(junto.nivelamentoEmCurso.sorteio, curso.sorteio, 'o sorteio não se embaralha');
  assert.deepEqual(Object.keys(junto.nivelamentoEmCurso.respostas).sort(), [ids[0], ids[1]].sort());
  assert.deepEqual(lerEmCurso(junto.nivelamentoEmCurso).sorteio.split(','), ids);

  const a = concluir(banco, jogar(novo(11), 'A2'), '2026-12-10'), b = concluir(banco, jogar(novo(12), 'B1'), '2026-12-12');
  const feitos = mergeValues(base, { ...base, nivelamentos: [a] }, { ...base, nivelamentos: [b] }).nivelamentos;
  assert.deepEqual(lerNivelamentos(feitos).map(item => [item.id, item.nivel]), [[b.id, 'B1'], [a.id, 'A2']]);
  assert.deepEqual(lerNivelamentos(feitos).find(item => item.id === a.id).blocos, a.blocos);
});

test('escala do japonês: cinco níveis, de N5 a N1, o nível estimado sai no nome da escala e escrita também entra nas ofertas', () => {
  assert.deepEqual(niveisDoBanco(bancoJa), [...ESCALAS.jlpt]);
  const ids = sortear(bancoJa, semente(3));
  assert.equal(ids.length, 30);
  let curso = novoNivelamento(bancoJa, 'j1', '2026-12-15', semente(3));
  for (let guarda = 0; guarda < 40; guarda++) {
    const { proxima } = avaliar(bancoJa, curso);
    if (!proxima) break;
    curso = responder(bancoJa, curso, proxima.id, proxima.certa);
  }
  const todo = avaliar(bancoJa, curso);
  assert.equal(todo.nivel, 'N1');
  assert.equal(todo.respondidas, 20, 'quatro acertos por nível, cinco níveis');
  assert.equal(concluir(bancoJa, curso, '2026-12-15').nivel, 'N1');
  // Quem erra tudo não passa do N5.
  let ruim = novoNivelamento(bancoJa, 'j2', '2026-12-15', semente(4));
  for (let guarda = 0; guarda < 40; guarda++) {
    const { proxima } = avaliar(bancoJa, ruim);
    if (!proxima) break;
    ruim = responder(bancoJa, ruim, proxima.id, NAO_SEI);
  }
  assert.equal(avaliar(bancoJa, ruim).nivel, null);
  assert.equal(rotuloDoNivel('jlpt', 'N3'), 'N3');
  assert.equal(rotuloDoNivel('topik', '4'), 'TOPIK 4');
  assert.equal(rotuloDoNivel('hsk', '7-9'), 'HSK 7-9');
  // O que veio guardado é lido na escala certa; um sorteio de seis níveis não vale para o japonês.
  assert.ok(lerEmCurso(curso, ESCALAS.jlpt));
  assert.equal(lerEmCurso(curso), null, 'o padrão é o CEFR, de seis níveis');
  const feito = concluir(bancoJa, curso, '2026-12-15');
  assert.equal(lerNivelamentos([feito], ESCALAS.jlpt)[0].nivel, 'N1');
  assert.equal(lerNivelamentos([feito])[0].nivel, null, 'N1 não existe no CEFR');
  // Ofertas: gramática, vocabulário e escrita dos níveis abaixo.
  const ofertas = topicosParaMarcar(MAPA_JAPONES.topicos, 'N3', [], ESCALAS.jlpt);
  assert.ok(ofertas.length > 0);
  const trilhas = new Set(ofertas.map(id => MAPA_JAPONES.topicos.find(item => item.id === id).trilha));
  assert.deepEqual([...trilhas].sort(), ['escrita', 'gramatica', 'vocabulario']);
  assert.ok(ofertas.every(id => ['N5', 'N4'].includes(MAPA_JAPONES.topicos.find(item => item.id === id).nivel)));
});
