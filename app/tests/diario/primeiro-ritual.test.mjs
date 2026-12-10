import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  TEXTO_DO_PRIMEIRO_RITUAL, areaDoPrimeiroRitual, derivarDiario, diarioVazio, elementoDoPrimeiroRitual, gravarDiario, lerDiario,
  marcarPrimeiroRitual, mostrarPrimeiroRitual, mostrarProximoCapitulo, normalizarDiario, premioDoPrimeiroRitual, primeiraConclusaoPaga,
} from '../../src/lib/diario/index.ts';
import { loadComponent } from '../elemental/load-component.mjs';

const { duracaoTotal, TETO_TOTAL } = loadComponent('src/lib/cerimonia/cerimonia.ts');

const AGORA = new Date(2026, 10, 28, 12, 0, 0);
const ONTEM = new Date(2026, 10, 27, 10, 0, 0);
const pago = (el = 'fogo', amount = 3, data = AGORA) => ({ isCompleted: true, completedAt: data, elementId: el, completionXp: { amount, elementId: el } });
const vazio = { acoes: [], habitos: [] };
const nova = diarioVazio();
const marcada = { ...diarioVazio(), primeiraCarga: AGORA.toISOString() };

test('o ritual sugerido segue o elemento com mais áreas, depois o signo, depois Terra', () => {
  assert.equal(elementoDoPrimeiroRitual({ terra: 1, fogo: 3, agua: 2, ar: 0 }, 'ar'), 'fogo');
  assert.equal(elementoDoPrimeiroRitual({ terra: 0, fogo: 0, agua: 0, ar: 0 }, 'agua'), 'agua');
  assert.equal(elementoDoPrimeiroRitual({}, null), 'terra');
  assert.equal(elementoDoPrimeiroRitual({ fogo: 2, ar: 2 }, 'agua'), 'fogo', 'empate: ordem Terra, Fogo, Água, Ar');
  assert.deepEqual(TEXTO_DO_PRIMEIRO_RITUAL, {
    terra: 'Beber um copo d\'água e alongar o corpo', fogo: 'Escrever a tarefa mais importante de hoje',
    agua: 'Mandar uma mensagem para alguém querido', ar: 'Ler uma página de algo que você quer aprender',
  });
  assert.equal(areaDoPrimeiroRitual(['b', 'a', 'c'], ['c', 'a']), 'a');
  assert.equal(areaDoPrimeiroRitual(['b'], ['c']), null);
});

test('o cartão aparece só para conta nova, no capítulo 2, sem ritual pago nem cerimônia', () => {
  const ok = { contaAntiga: false, capituloAtual: 'ritual', haRitualPago: false, local: nova };
  assert.equal(mostrarPrimeiroRitual(ok), true);
  assert.equal(mostrarPrimeiroRitual({ ...ok, contaAntiga: true }), false, 'conta antiga nunca vê o cartão');
  assert.equal(mostrarPrimeiroRitual({ ...ok, capituloAtual: 'despertar' }), false);
  assert.equal(mostrarPrimeiroRitual({ ...ok, capituloAtual: null }), false);
  assert.equal(mostrarPrimeiroRitual({ ...ok, haRitualPago: true }), false);
  assert.equal(mostrarPrimeiroRitual({ ...ok, local: { primeiroRitual: { celebrado: true } } }), false);
  assert.equal(mostrarPrimeiroRitual({ ...ok, agoraNao: true }), false);
  assert.equal(mostrarPrimeiroRitual({ ...ok, cronometroEmCurso: true }), false);
});

test('conta antiga derivada nunca mostra o cartão, nem o próximo capítulo', () => {
  const base = { entrou: true, areasEscolhidas: 1, areasConhecidas: [], habitos: [], acoes: [pago('fogo', 2, ONTEM)], trilhas: [], rascunhos: 0, compromissos: 0, visitas: {} };
  const d = derivarDiario(base, diarioVazio(), AGORA);
  assert.equal(d.contaAntiga, true);
  assert.equal(mostrarPrimeiroRitual({ contaAntiga: d.contaAntiga, capituloAtual: d.atual, haRitualPago: true, local: d.local }), false);
  assert.equal(mostrarProximoCapitulo({ contaAntiga: true, local: { primeiroRitual: { celebrado: true } }, haCiclo: false }), false);
});

test('a primeira conclusão paga celebra uma vez; depois, nunca mais', () => {
  const depois = { acoes: [pago('agua', 4)], habitos: [] };
  const c = primeiraConclusaoPaga(vazio, depois, marcada, AGORA);
  assert.deepEqual(c, { elemento: 'agua', ganho: 4 });
  assert.equal(primeiraConclusaoPaga(vazio, depois, { ...marcada, primeiroRitual: { celebrado: true } }, AGORA), null);
  assert.equal(primeiraConclusaoPaga(depois, { acoes: [pago('agua', 4), pago('ar', 2)], habitos: [] }, marcada, AGORA), null, 'só a primeira conclusão paga da conta');
  assert.equal(primeiraConclusaoPaga(vazio, { acoes: [{ isCompleted: true, completedAt: AGORA, elementId: 'ar' }], habitos: [] }, marcada, AGORA), null, 'sem XP não é conclusão paga');
  assert.equal(primeiraConclusaoPaga(vazio, { acoes: [{ ...pago('terra'), sourceModule: 'modulo_treino' }], habitos: [] }, marcada, AGORA), null, 'treino não conta');
});

test('conta antiga nunca ganha a cerimônia, com ou sem a marca local', () => {
  const depois = { acoes: [pago('fogo', 3)], habitos: [] };
  assert.equal(primeiraConclusaoPaga(vazio, depois, { ...marcada, antiga: true }, AGORA), null);
  const comHistorico = { acoes: [], habitos: [{ completions: [{ completionDate: ONTEM }] }] };
  assert.equal(primeiraConclusaoPaga(comHistorico, depois, diarioVazio(), AGORA), null, 'sem a marca, o histórico de ontem a faz antiga');
  assert.deepEqual(primeiraConclusaoPaga(vazio, depois, diarioVazio(), AGORA), { elemento: 'fogo', ganho: 3 });
});

test('o texto da cerimônia concorda em gênero e cabe no teto', () => {
  const agua = premioDoPrimeiroRitual({ elemento: 'agua', ganho: 3 }, 10, 13);
  assert.equal(agua.destrave.detalhe, 'Você ganhou 3 de Água. Isso faz a Água subir.');
  assert.equal(premioDoPrimeiroRitual({ elemento: 'fogo', ganho: 2 }, 0, 2).destrave.detalhe, 'Você ganhou 2 de Fogo. Isso faz o Fogo subir.');
  assert.equal(premioDoPrimeiroRitual({ elemento: 'terra', ganho: 2 }, 0, 2).destrave.detalhe, 'Você ganhou 2 de Terra. Isso faz a Terra subir.');
  assert.equal(premioDoPrimeiroRitual({ elemento: 'terra', ganho: 1 }, 0, 1).destrave.detalhe, 'Você ganhou 1 ponto de Terra. Isso faz a Terra subir.');
  assert.equal(premioDoPrimeiroRitual({ elemento: 'ar', ganho: 2 }, 0, 2).destrave.detalhe, 'Você ganhou 2 de Ar. Isso faz o Ar subir.');
  assert.deepEqual(agua.numero, { rotulo: 'pontos de Água', de: 10, para: 13 });
  assert.ok(duracaoTotal(agua) <= TETO_TOTAL);
  const texto = JSON.stringify(agua);
  assert.ok(!/\p{Extended_Pictographic}/u.test(texto));
  assert.ok((texto.match(/!/g) ?? []).length <= 1);
});

test('o próximo capítulo vem depois da cerimônia e some ao dispensar ou ao existir um ciclo', () => {
  const celebrado = { primeiroRitual: { celebrado: true } };
  assert.equal(mostrarProximoCapitulo({ contaAntiga: false, local: nova, haCiclo: false }), false);
  assert.equal(mostrarProximoCapitulo({ contaAntiga: false, local: celebrado, haCiclo: false }), true);
  assert.equal(mostrarProximoCapitulo({ contaAntiga: false, local: { primeiroRitual: { celebrado: true, proximoDispensado: true } }, haCiclo: false }), false);
  assert.equal(mostrarProximoCapitulo({ contaAntiga: false, local: celebrado, haCiclo: true }), false);
});

test('as marcas locais ficam na chave do Diário e uma leitura velha não as desfaz', () => {
  const guardado = new Map();
  const anterior = globalThis.window;
  globalThis.window = { localStorage: { getItem: (k) => guardado.get(k) ?? null, setItem: (k, v) => guardado.set(k, v) } };
  try {
    const velha = derivarDiario({ entrou: true, areasEscolhidas: 1, areasConhecidas: [], habitos: [], acoes: [], trilhas: [], rascunhos: 0, compromissos: 0, visitas: {} }, diarioVazio(), AGORA).local;
    gravarDiario(velha);
    marcarPrimeiroRitual({ tarefaId: 't1' });
    marcarPrimeiroRitual({ celebrado: true });
    gravarDiario(velha);
    assert.deepEqual(lerDiario().primeiroRitual, { tarefaId: 't1', celebrado: true });
  } finally { globalThis.window = anterior; }
  assert.deepEqual(normalizarDiario({ versao: 1, primeiroRitual: { celebrado: 'sim', tarefaId: 7, x: 1 } }).primeiroRitual, undefined);
});

test('o cartão: um só primário, sem backdrop-filter, sem font-size nem duração literal, sem emoji', () => {
  const lerFonte = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
  const tsx = lerFonte('../../src/components/diario/PrimeiroRitual.tsx');
  const css = lerFonte('../../src/components/diario/primeiro-ritual.css');
  const cartao = tsx.slice(tsx.indexOf('export function PrimeiroRitualCartao'), tsx.indexOf('export function ProximoCapitulo'));
  const proximo = tsx.slice(tsx.indexOf('export function ProximoCapitulo'));
  // Por modo, o cartão mostra um primário: a sugestão tem "Aceitar" e o estado 2 tem "Concluir".
  assert.equal((cartao.match(/data-tipo="primario"/g) ?? []).length, 2);
  assert.match(cartao, /modo === 'sugestao' \? <>[\s\S]*?Aceitar este encargo[\s\S]*?<\/> : <>[\s\S]*?Concluir/);
  assert.equal((proximo.match(/data-tipo="primario"/g) ?? []).length, 0, 'o próximo capítulo é secundário');
  assert.ok(!/backdrop-filter/.test(css) && !/backdrop-filter/.test(tsx));
  assert.ok(!/font-size\s*:\s*[\d.]+(px|rem|em)/.test(css));
  assert.ok(!/(transition|animation)[^;]*\d\s*m?s\b/.test(css.replace(/var\([^)]*\)/g, '')));
  assert.ok(!/infinite/.test(css));
  assert.ok(!/\p{Extended_Pictographic}/u.test(tsx + css));
  assert.match(css, /--ds-text-/);
  assert.ok(!/SIGILOS/.test(tsx));
  const santuario = lerFonte('../../src/pages/ElementalPreview.tsx');
  assert.match(santuario, /temPendentes \|\| comCartao \? 'secundario' : 'primario'/, '"Criar encargo" vira secundário enquanto o cartão existe');
});

test('sem área (10/12/2026): o primeiro encargo nasce numa área do elemento, e pontos guardados não fazem cerimônia nem prova', async () => {
  const { AREA_DO_PRIMEIRO_RITUAL, elementosConcluidos } = await import('../../src/lib/diario/index.ts');
  const { AREAS_WITH_SUBAREAS: AREAS } = loadComponent('src/constants/areas-with-subareas.ts');
  for (const [el, area] of Object.entries(AREA_DO_PRIMEIRO_RITUAL)) assert.equal(AREAS.find(a => a.id === area)?.elementId, el, `${area} é de ${el}`);
  const guardado = { ...pago('terra', 4), areaId: null, completionXp: { amount: 4, elementId: 'terra', guardado: true } };
  assert.equal(primeiraConclusaoPaga(vazio, { acoes: [guardado], habitos: [] }, marcada, AGORA), null, 'sem cerimônia de "+4 de Terra" que não subiu');
  const depois = primeiraConclusaoPaga({ acoes: [guardado], habitos: [] }, { acoes: [guardado, pago('ar', 2)], habitos: [] }, marcada, AGORA);
  assert.deepEqual(depois, { elemento: 'ar', ganho: 2 }, 'a primeira que sobe celebra');
  assert.deepEqual([...elementosConcluidos({ acoes: [guardado], habitos: [] })], []);
  assert.deepEqual([...elementosConcluidos({ acoes: [{ ...guardado, areaId: 'area-estudos', elementId: 'ar' }], habitos: [] })], ['ar'], 'com a área escolhida, conta o elemento dela');
  const ciclo = { areaId: 'sem-categoria', elementId: 'terra', completions: [{ completionDate: AGORA, xpElementId: 'terra', xpGuardado: true }] };
  assert.deepEqual([...elementosConcluidos({ acoes: [], habitos: [ciclo] })], []);
});

test('a sugestão do primeiro encargo usa a área do elemento', () => {
  const fonte = readFileSync(new URL('../../src/components/diario/PrimeiroRitual.tsx', import.meta.url), 'utf8');
  assert.match(fonte, /areaDoPrimeiroRitual\(\[AREA_DO_PRIMEIRO_RITUAL\[elemento\]\]/);
});
