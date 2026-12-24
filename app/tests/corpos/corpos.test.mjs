import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// Corpos (ADR-032): mostra o agora, em dias; sem registro é neutro; não paga e não avalia.
const out = await build({ stdin: { contents: `export * from './src/lib/corpos/corpos';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const diaDe = data => data.toISOString().slice(0, 10);
const dia = n => `2026-12-${String(n).padStart(2, '0')}`;
const vazio = { habits: [], tasks: [], treinos: [], altar: [] };
const ler = parte => Object.fromEntries(lib.lerCorpos({ ...vazio, ...parte }, dia(1), dia(28), diaDe).map(item => [item.corpo, item.dias]));

test('conta dias diferentes, de cada módulo no corpo dele, dentro da janela', () => {
  const habit = (sourceModule, ...dias) => ({ sourceModule, completions: dias.map(n => ({ dateKey: dia(n), completionDate: new Date() })) });
  assert.deepEqual(ler({ habits: [habit('modulo_sono', 1, 2, 2), habit('modulo_hidratacao', 2, 3), habit('modulo_mare', 5), habit('modulo_liceu', 28, 29), habit('modulo_oficio', 9), habit('modulo_cofre', 1)] }),
    { fisico: 3, emocional: 1, mental: 1, vontade: 1 });
});

test('treino, encargo e ritual contam sem ciclo; encargo aberto não', () => {
  assert.deepEqual(ler({ treinos: [dia(4), '2026-11-30'], altar: [dia(4), dia(5)], tasks: [{ isCompleted: true, completedAt: new Date(`${dia(5)}T12:00:00Z`) }, { isCompleted: false }] }), { fisico: 1, emocional: 0, mental: 0, vontade: 2 });
});

test('conclusão antiga, sem o dia, usa a data dela', () => {
  assert.equal(ler({ habits: [{ sourceModule: 'modulo_leitura', completions: [{ completionDate: `${dia(7)}T10:00:00Z` }] }] }).mental, 1);
});

test('sem registro é neutro, e a luz muda em um terço e dois terços da janela', () => {
  assert.deepEqual([0, 1, 9, 10, 18, 19, 28].map(lib.luzDe), ['neutro', 'leve', 'leve', 'presente', 'presente', 'vivo', 'vivo']);
  assert.ok(lib.lerCorpos(vazio, dia(1), dia(28), diaDe).every(item => item.luz === 'neutro'));
});

test('sistemas: 4, 3, 5 e 7 camadas; o que o app não lê fica sem luz, e o resto toma a mais acesa', () => {
  assert.deepEqual(plain(lib.SISTEMAS.map(item => item.camadas.length)), [4, 3, 5, 7]);
  const leituras = [{ corpo: 'emocional', dias: 2, luz: 'leve' }, { corpo: 'mental', dias: 20, luz: 'vivo' }];
  assert.equal(lib.luzDaCamada({ le: ['emocional', 'mental'] }, leituras), 'vivo');
  assert.equal(lib.luzDaCamada({ le: [] }, leituras), null);
  for (const sistema of lib.SISTEMAS) assert.deepEqual(plain([...new Set(sistema.camadas.flatMap(camada => camada.le))].sort()).length >= 3, true, sistema.nome);
});

test('nenhum texto trata o neutro como falta, doença ou culpa', () => {
  assert.doesNotMatch(JSON.stringify([lib.CORPOS, lib.SISTEMAS, lib.LUZES]), /doen|fraco|apagad|falh|manch|obsess/i);
});

test('o ciclo criado pela pessoa conta no corpo do elemento dele; o de um módulo sem corpo, não', () => {
  const comum = (elementId, ...dias) => ({ elementId, completions: dias.map(n => ({ dateKey: dia(n), completionDate: new Date() })) });
  assert.deepEqual(ler({ habits: [comum('terra', 1, 2), comum('agua', 3), comum('ar', 4), comum('fogo', 5), { ...comum('terra', 9), sourceModule: 'modulo_cofre' }] }), { fisico: 2, emocional: 1, mental: 1, vontade: 1 });
});
