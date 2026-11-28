import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { derivarDiario, CAPITULO_IDS, PROVA_IDS, PROVAS, CARTAS, diarioVazio, normalizarDiario, lerDiario, gravarDiario, chaveDoDiario } from '../../src/lib/diario/index.ts';

const AGORA = new Date(2026, 10, 28, 12, 0, 0);
const ONTEM = new Date(2026, 10, 27, 10, 0, 0);
const base = { entrou: false, areasEscolhidas: 0, areasConhecidas: ['area-casa', 'area-estudos'], habitos: [], acoes: [], trilhas: [], rascunhos: 0, compromissos: 0, visitas: {} };
const ritual = (data, elementId = 'fogo') => ({ isCompleted: true, completedAt: data, elementId, completionXp: { amount: 2, elementId } });
const estados = (d) => d.capitulos.map((c) => c.estado);

test('as 14 provas e os 5 capítulos existem, com ids únicos e na ordem', () => {
  assert.deepEqual(CAPITULO_IDS, ['despertar', 'ritual', 'ciclo', 'trilha', 'grimorio']);
  assert.equal(PROVA_IDS.length, 14);
  assert.deepEqual(PROVAS.map((p) => p.id), [...PROVA_IDS]);
  assert.equal(new Set(PROVA_IDS).size, 14);
  assert.equal(CARTAS.length, 5);
});

test('conta nova vazia: o primeiro capítulo aberto e o resto adormecido', () => {
  const d = derivarDiario(base, diarioVazio(), AGORA);
  assert.equal(d.contaAntiga, false);
  assert.deepEqual(estados(d), ['aberto', 'adormecido', 'adormecido', 'adormecido', 'adormecido']);
  assert.equal(d.atual, 'despertar');
  assert.equal(d.numeroAtual, 1);
  assert.equal(d.feitas, 0);
  assert.equal(d.total, 14);
  assert.ok(d.cartas.every((c) => !c.recebida));
});

test('conta nova que entrou e escolheu áreas sela o capítulo 1 e abre o 2', () => {
  const d = derivarDiario({ ...base, entrou: true, areasEscolhidas: 2 }, diarioVazio(), AGORA);
  assert.deepEqual(estados(d).slice(0, 2), ['selado', 'aberto']);
  assert.equal(d.atual, 'ritual');
  assert.equal(d.cartas[0].recebida, true);
  assert.equal(d.cartas[1].recebida, false);
});

test('conta com 1 ritual concluído hoje: a prova do primeiro selo cumpre, o capítulo 2 segue aberto', () => {
  const estado = { ...base, entrou: true, areasEscolhidas: 1, acoes: [ritual(AGORA)] };
  const d = derivarDiario(estado, diarioVazio(), AGORA);
  assert.equal(d.contaAntiga, false);
  const c2 = d.capitulos[1];
  assert.equal(c2.estado, 'aberto');
  assert.deepEqual(c2.provas.map((p) => p.feita), [true, false, false]);
  assert.equal(c2.feitas, 1);
  assert.equal(d.atual, 'ritual');
});

test('um ritual de treino não conta, nem um ritual sem XP', () => {
  const treino = { ...ritual(AGORA), sourceModule: 'modulo_treino' };
  const semXp = { isCompleted: true, completedAt: AGORA, elementId: 'fogo', completionXp: { amount: 0, elementId: 'fogo' } };
  const d = derivarDiario({ ...base, entrou: true, areasEscolhidas: 1, acoes: [treino, semXp] }, diarioVazio(), AGORA);
  assert.equal(d.capitulos[1].provas[0].feita, false);
});

test('provas de capítulo futuro ficam guardadas e selam quando o capítulo abre', () => {
  const ciclo = { areaId: 'area-casa', elementId: 'terra', longestStreak: 1, completions: [{ completionDate: AGORA }] };
  const antes = derivarDiario({ ...base, entrou: true, areasEscolhidas: 1, habitos: [ciclo] }, diarioVazio(), AGORA);
  assert.equal(antes.capitulos[1].estado, 'aberto');
  const c3 = antes.capitulos[2];
  assert.equal(c3.estado, 'adormecido');
  assert.deepEqual(c3.provas.map((p) => p.guardada), [true, true, false, false]);
  assert.ok(c3.provas.every((p) => !p.feita));
  assert.equal(antes.capitulos[1].provas[2].feita, true, 'precedência: o Equilíbrio de visita sela em silêncio');
});

test('conta antiga cheia: tudo selado em silêncio, sem cartas novas e sem celebração', () => {
  const estado = {
    ...base, entrou: true, areasEscolhidas: 3, rascunhos: 6, compromissos: 2,
    acoes: [ritual(ONTEM, 'fogo'), ritual(ONTEM, 'agua')],
    habitos: [{ areaId: 'area-casa', elementId: 'terra', longestStreak: 9, completions: [{ completionDate: ONTEM }] }],
    trilhas: [{ archived: false, total: 5, done: 2 }],
  };
  const d = derivarDiario(estado, diarioVazio(), AGORA);
  assert.equal(d.contaAntiga, true);
  assert.deepEqual(estados(d), ['selado', 'selado', 'selado', 'selado', 'selado']);
  assert.equal(d.atual, null);
  assert.equal(d.numeroAtual, 5);
  assert.equal(d.feitas, d.total);
  assert.ok(d.cartas.every((c) => c.recebida));
  assert.ok(Object.values(d.local.provas).every((p) => p.celebrada === true), 'nada fica para celebrar');
  assert.equal(d.local.antiga, true);
});

test('conta antiga com pouco uso também vê tudo selado, pela decisão do produto', () => {
  const d = derivarDiario({ ...base, acoes: [ritual(ONTEM)] }, diarioVazio(), AGORA);
  assert.equal(d.contaAntiga, true);
  assert.deepEqual(estados(d), Array(5).fill('selado'));
});

test('a conta antiga continua antiga depois da primeira carga, e a conta nova não vira antiga', () => {
  const antiga = derivarDiario({ ...base, acoes: [ritual(ONTEM)] }, diarioVazio(), AGORA);
  assert.equal(derivarDiario(base, antiga.local, AGORA).contaAntiga, true);
  const nova = derivarDiario(base, diarioVazio(), AGORA);
  assert.ok(nova.local.primeiraCarga);
  const depois = derivarDiario({ ...base, acoes: [ritual(ONTEM)] }, nova.local, new Date(2026, 10, 30));
  assert.equal(depois.contaAntiga, false, 'quem já abriu o Diário uma vez não é retroativo');
  assert.equal(depois.capitulos[0].estado, 'aberto');
});

test('o selo é permanente: a condição voltar a ser falsa não desfaz a prova', () => {
  const com = derivarDiario({ ...base, entrou: true, areasEscolhidas: 1, acoes: [ritual(AGORA)] }, diarioVazio(), AGORA);
  assert.ok(com.local.provas['ritual.primeiro-selo']?.selada);
  const sem = derivarDiario({ ...base, entrou: true, areasEscolhidas: 1 }, com.local, AGORA);
  assert.equal(sem.capitulos[1].provas[0].feita, true);
});

test('a ordem é linear: um capítulo só sela se os anteriores selaram', () => {
  const estado = { ...base, entrou: false, rascunhos: 1, trilhas: [{ archived: false, total: 3, done: 1 }], acoes: [ritual(AGORA)] };
  const d = derivarDiario(estado, diarioVazio(), AGORA);
  assert.equal(d.capitulos.filter((c) => c.estado === 'aberto').length, 1);
  const primeiroNaoSelado = d.capitulos.findIndex((c) => c.estado !== 'selado');
  assert.ok(d.capitulos.slice(primeiroNaoSelado + 1).every((c) => c.estado === 'adormecido'));
  assert.equal(d.capitulos[0].estado, 'aberto');
});

test('três dias seguidos mostra o andamento sem cobrar', () => {
  const d = derivarDiario({ ...base, entrou: true, areasEscolhidas: 1, acoes: [ritual(AGORA, 'fogo'), ritual(AGORA, 'agua')], visitas: { pilares: 'x' }, habitos: [{ areaId: 'area-casa', longestStreak: 2, completions: [{ completionDate: AGORA }] }] }, diarioVazio(), AGORA);
  assert.equal(d.capitulos[1].estado, 'selado');
  assert.equal(d.capitulos[2].estado, 'aberto');
  const tres = d.capitulos[2].provas.find((p) => p.id === 'ciclo.tres-dias');
  assert.deepEqual(tres.andamento, { atual: 2, total: 3 });
});

test('um ritual de treino não conta como ciclo; ciclo filho também não', () => {
  const d = derivarDiario({ ...base, entrou: true, areasEscolhidas: 1, acoes: [ritual(AGORA, 'fogo'), ritual(AGORA, 'agua')], visitas: { pilares: 'x' }, habitos: [{ areaId: 'area-casa', parentId: 'p', completions: [] }, { areaId: 'area-casa', sourceModule: 'modulo_treino', completions: [{ completionDate: AGORA }] }] }, diarioVazio(), AGORA);
  assert.equal(d.capitulos[2].provas[0].feita, false);
  assert.equal(d.capitulos[2].provas[1].feita, false);
});

test('não escreve no estado recebido', () => {
  const estado = Object.freeze({ ...base, acoes: Object.freeze([ritual(AGORA)]) });
  assert.doesNotThrow(() => derivarDiario(estado, diarioVazio(), AGORA));
});

test('as cartas têm o texto aprovado, sem emoji e com no máximo um ponto de exclamação', () => {
  const tudo = CARTAS.flatMap((c) => [...c.linhas, c.assinatura]).join('\n');
  assert.ok(!/\p{Extended_Pictographic}/u.test(tudo));
  assert.ok((tudo.match(/!/g) ?? []).length <= 1);
  assert.equal(CARTAS[0].linhas[0], 'Você chegou, e isso já conta.');
});

const comArmazenamento = (run, { bloqueado = false } = {}) => {
  const guardado = new Map();
  const anterior = globalThis.window;
  globalThis.window = { localStorage: {
    getItem: (k) => { if (bloqueado) throw new Error('negado'); return guardado.has(k) ? guardado.get(k) : null; },
    setItem: (k, v) => { if (bloqueado) throw new Error('negado'); guardado.set(k, v); },
  } };
  try { run(guardado); } finally { globalThis.window = anterior; }
};

test('armazenamento: uma chave por conta, ida e volta, e lixo vira vazio', () => {
  assert.equal(chaveDoDiario('abc'), 'ce:diario:v1:abc');
  assert.equal(chaveDoDiario(null), 'ce:diario:v1:local');
  comArmazenamento((guardado) => {
    const d = derivarDiario({ ...base, entrou: true, areasEscolhidas: 1 }, diarioVazio(), AGORA);
    gravarDiario('abc', d.local);
    assert.deepEqual(lerDiario('abc'), d.local);
    assert.deepEqual(lerDiario('outra'), diarioVazio());
    guardado.set('ce:diario:v1:ruim', '{nao e json');
    assert.deepEqual(lerDiario('ruim'), diarioVazio());
  });
  assert.deepEqual(normalizarDiario({ versao: 2 }), diarioVazio());
  assert.deepEqual(normalizarDiario({ versao: 1, provas: { x: { selada: 5 } }, capitulos: [] }).provas, {});
});

test('armazenamento bloqueado nunca quebra', () => {
  comArmazenamento(() => {
    assert.deepEqual(lerDiario('abc'), diarioVazio());
    assert.doesNotThrow(() => gravarDiario('abc', diarioVazio()));
  }, { bloqueado: true });
});

test('a primeira carga é marcada na primeira vista do Santuário com conta, não ao abrir o Grimório', () => {
  const lerFonte = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
  const santuario = lerFonte('../../src/pages/ElementalPreview.tsx');
  const cartao = lerFonte('../../src/components/diario/PrimeiroRitual.tsx');
  assert.match(santuario, /usePrimeiroRitual\(\)/);
  assert.match(cartao, /useDiario\(\)/, 'o Santuário lê o Diário, e a leitura grava a primeira carga');
  // Um testador novo que só abre o Diário no 3º dia não é conta antiga.
  const noSantuario = derivarDiario({ ...base, entrou: true, areasEscolhidas: 1 }, diarioVazio(), AGORA);
  assert.ok(noSantuario.local.primeiraCarga);
  const diaTres = derivarDiario({ ...base, entrou: true, areasEscolhidas: 1, acoes: [ritual(ONTEM)] }, noSantuario.local, new Date(2026, 10, 30));
  assert.equal(diaTres.contaAntiga, false);
  // Sem a marca do Santuário, o histórico de ontem faria dessa mesma conta uma conta antiga.
  assert.equal(derivarDiario({ ...base, entrou: true, areasEscolhidas: 1, acoes: [ritual(ONTEM)] }, diarioVazio(), new Date(2026, 10, 30)).contaAntiga, true);
});
