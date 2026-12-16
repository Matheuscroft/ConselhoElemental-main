import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// Chakras (ADR-017), fase 1: a tabela de estados, o foco, as frases, a comparação, o que se lê do guardado e o rascunho.
const out = await build({ stdin: { contents: ['chakras', 'frases', 'leitura', 'rascunho'].map(m => `export * from './src/lib/chakras/${m}';`).join('\n'), resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const c = mod.exports;

const todas = (valor = 0) => Object.fromEntries(c.FRASES.map(frase => [frase.id, valor]));
const com = (mudancas, base = 0) => ({ ...todas(base), ...mudancas });
const trio = (chakra, falta, equilibrio, excesso) => ({ [`${chakra}-falta`]: falta, [`${chakra}-equilibrio`]: equilibrio, [`${chakra}-excesso`]: excesso });
const concluir = (respostas, nota, id = 'l1', feitaEm = '2026-12-16T12:00:00.000Z') => c.concluirLeitura({ respostas, nota }, { id, dia: feitaEm.slice(0, 10), feitaEm });

test('a tabela de estados, na ordem, com os limites 2 e 3, o branco e as duas pontas altas', () => {
  const casos = [
    [null, 4, 4, 'sem-sinal'], [4, null, 4, 'sem-sinal'], [4, 4, null, 'sem-sinal'],
    [3, 0, 3, 'oscilando'], [4, 4, 4, 'oscilando'],
    [3, 4, 2, 'recolhido'], [4, 0, 0, 'recolhido'],
    [2, 4, 3, 'intenso'], [0, 0, 4, 'intenso'],
    [2, 2, 2, 'em-fluxo'], [0, 4, 0, 'em-fluxo'],
    [2, 1, 2, 'sem-sinal'], [0, 0, 0, 'sem-sinal'],
  ];
  for (const [f, e, x, estado] of casos) assert.equal(c.estadoDe(f, e, x), estado, `${f},${e},${x}`);
});

test('o foco é o maior max(F, X) − E; no empate, o mais perto da raiz; sem candidato, nenhum', () => {
  assert.equal(c.sugerirFoco(com({ ...trio('raiz', 3, 2, 0), ...trio('frontal', 4, 0, 0) })), 'frontal');
  assert.equal(c.sugerirFoco(com({ ...trio('laringeo', 0, 1, 4), ...trio('sacral', 4, 1, 0) })), 'sacral');
  assert.equal(c.sugerirFoco(com({ ...trio('coronario', 3, 0, 3), ...trio('raiz', 3, 3, 0) })), 'coronario');
  assert.equal(c.sugerirFoco(todas(0)), null);
  assert.equal(c.sugerirFoco(com(trio('plexo', 2, 4, 2))), null, 'em fluxo não é candidato');
  assert.equal(c.sugerirFoco(com(trio('plexo', 4, null, 0))), null, 'sem resposta não é candidato');
  assert.deepEqual([c.gestosDoEstado('recolhido'), c.gestosDoEstado('intenso'), c.gestosDoEstado('oscilando'), c.gestosDoEstado('em-fluxo'), c.gestosDoEstado('sem-sinal')],
    [['recolhido'], ['intenso'], ['recolhido', 'intenso'], ['recolhido', 'intenso'], ['recolhido', 'intenso']]);
});

test('21 frases com IDs únicos, três por chakra, e cada passo com uma de cada chakra e tipos misturados', () => {
  assert.equal(c.FRASES.length, 21);
  assert.equal(new Set(c.FRASES.map(f => f.id)).size, 21);
  assert.equal(new Set(c.FRASES.map(f => f.texto)).size, 21);
  for (const id of c.IDS_DOS_CHAKRAS) assert.deepEqual(c.FRASES.filter(f => f.chakra === id).map(f => f.tipo).sort(), ['equilibrio', 'excesso', 'falta']);
  assert.equal(c.PASSOS.length, 3);
  for (const passo of c.PASSOS) {
    assert.deepEqual(passo.map(f => f.chakra).sort(), [...c.IDS_DOS_CHAKRAS].sort());
    assert.equal(new Set(passo.map(f => f.tipo)).size, 3);
    assert.notDeepEqual(passo.map(f => f.chakra), c.IDS_DOS_CHAKRAS, 'a ordem não entrega o chakra');
  }
  assert.deepEqual(c.CHAKRAS.map(x => x.id), c.IDS_DOS_CHAKRAS);
  assert.deepEqual(c.CHAKRAS.map(x => x.elemento), ['Terra', 'Água', 'Fogo', 'Ar', 'Éter', 'Mente', 'Além dos elementos']);
});

test('nenhum texto do módulo fala em bloqueio, cura ou diagnóstico', () => {
  const textos = JSON.stringify([c.CHAKRAS, c.FRASES, c.GESTOS, c.ESTADOS]).toLowerCase();
  assert.doesNotMatch(textos, /bloque|\bcura|diagn|doença|sintoma/);
});

test('concluir exige as 21 escolhas, guarda a cópia dos estados e o foco sugerido, e apara a nota', () => {
  const incompleta = todas(1); delete incompleta['raiz-falta'];
  assert.throws(() => concluir(incompleta), /sem resposta/);
  assert.throws(() => concluir(com({ 'raiz-falta': 5 })), /inválida/);
  assert.throws(() => concluir(todas(1), 'x'.repeat(c.LIMITE_DA_NOTA + 1)), /2000/);
  const leitura = concluir(com({ ...trio('plexo', 4, 0, 0), 'raiz-falta': null }), '  calma  ');
  assert.deepEqual([leitura.estados.plexo, leitura.estados.raiz, leitura.foco, leitura.nota, leitura.versao], ['recolhido', 'sem-sinal', 'plexo', 'calma', c.VERSAO_DAS_FRASES]);
  assert.equal(leitura.respostas['raiz-falta'], null);
  const semNada = concluir(todas(0), '   ');
  assert.deepEqual(['foco' in semNada, 'nota' in semNada], [false, false]);
});

test('a leitura antiga continua igual mesmo com outra versão das frases e outra regra', () => {
  const antiga = { ...concluir(todas(0)), versao: '0', estados: Object.fromEntries(c.IDS_DOS_CHAKRAS.map(id => [id, 'intenso'])) };
  antiga.respostas = { 'frase-que-saiu': 4 };
  assert.deepEqual(c.lerLeiturasDosChakras([antiga]), [antiga]);
});

test('o que não é uma leitura inteira não aparece; a ordem é da mais nova à mais antiga', () => {
  const velha = concluir(todas(0), '', 'a', '2026-11-01T12:00:00.000Z'), nova = concluir(todas(4), '', 'b', '2026-12-01T12:00:00.000Z');
  const ruins = [null, 'x', {}, { ...velha, tipo: 'pratica' }, { ...velha, estados: {} }, { ...velha, foco: 'terceiro-olho' }, { ...velha, dia: 'ontem' }, { ...velha, respostas: { a: 9 } }];
  assert.deepEqual(c.lerLeiturasDosChakras([velha, ...ruins, nova]).map(l => l.id), ['b', 'a']);
  assert.deepEqual(c.lerLeiturasDosChakras(undefined), []);
});

test('a comparação é chakra por chakra, sem juízo', () => {
  const antes = concluir(com(trio('raiz', 4, 0, 0))), agora = concluir(com(trio('raiz', 0, 4, 0)));
  const lado = c.comparar(agora, antes);
  assert.deepEqual(lado[0], { chakra: 'raiz', antes: 'recolhido', agora: 'em-fluxo' });
  assert.equal(lado.length, 7);
});

test('o rascunho fica no aparelho, por dono, e some se as frases mudarem', () => {
  const memoria = new Map(), onde = { getItem: k => memoria.get(k) ?? null, setItem: (k, v) => memoria.set(k, v), removeItem: k => memoria.delete(k) };
  const rascunho = { ...c.rascunhoNovo(), passo: 1, respostas: { 'raiz-falta': null }, nota: 'meio' };
  c.guardarRascunho('p1', rascunho, onde);
  assert.deepEqual(c.lerRascunho('p1', onde), rascunho);
  assert.equal(c.lerRascunho('p2', onde), null);
  memoria.set('chakras:rascunho:p1', JSON.stringify({ ...rascunho, versao: '0' }));
  assert.equal(c.lerRascunho('p1', onde), null);
  memoria.set('chakras:rascunho:p1', '{quebrado');
  assert.equal(c.lerRascunho('p1', onde), null);
  c.apagarRascunho('p1', onde);
  assert.equal(memoria.size, 0);
});
