import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';

// Oráculo (ADR-014), fase 3: os paralelos dentro da leitura. Só curiosidades, no tom de reflexão.
const out = await build({ stdin: { contents: `export * from './src/lib/oraculo/leitura'; export * from './src/lib/oraculo/paralelos';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { abrirLeitura, colocar, embaralhar, escolher, padroesDaLeitura } = mod.exports;

/** Uma leitura física com as cartas dadas, na ordem das posições da tiragem. */
function mesa(tiragem, cartas) {
  let leitura = abrirLeitura({ modo: 'fisica', tiragem }, { id: randomUUID(), dia: '2026-12-14', registradaEm: '2026-12-14T12:00:00.000Z' });
  leitura.tiragem.posicoes.forEach((posicao, i) => {
    if (cartas[i]) { const [carta, invertida] = [].concat(cartas[i]); leitura = colocar(leitura, posicao.id, carta, !!invertida); }
  });
  return leitura;
}
const proibido = /\bvocê vai\b|vai acontecer|com certeza|\bsorte\b|\bazar\b|destino|doença|saúde|gravidez|dinheiro|riqueza|trai[çr]|mort[eo]|pontua|ponto elemental/i;

test('com menos de três cartas viradas, não há padrão', () => {
  assert.equal(padroesDaLeitura(mesa('uma-carta', ['maior-lua'])), null);
  const virtual = escolher(escolher(escolher(embaralhar(abrirLeitura({ modo: 'virtual', tiragem: 'tres-cartas' }, { id: randomUUID(), dia: '2026-12-14', registradaEm: 'x' }), false), 0), 0), 0);
  assert.equal(padroesDaLeitura(virtual), null, 'cartas fechadas não contam');
});

test('conta por naipe na ordem da rosa, com os maiores à parte', () => {
  const p = padroesDaLeitura(mesa('tres-cartas', ['paus-02', 'paus-07', 'maior-sol']));
  assert.deepEqual(p.elementos.map(e => [e.elemento, e.naipe, e.quantas]), [['fogo', 'Paus', 2], ['ar', 'Espadas', 0], ['agua', 'Copas', 0], ['terra', 'Ouros', 0]]);
  assert.equal(p.maiores, 1);
  assert.equal(p.dominante, 'fogo');
  assert.deepEqual(p.ausentes, [], 'com três cartas, a falta de um elemento não diz nada');
  assert.equal(p.observacoes[0], 'Fogo aparece mais: duas das três cartas são de Paus. A leitura pode estar puxando para vontade, impulso e criação.');
});

test('empate não tem dominante; a ausência aparece a partir de quatro cartas', () => {
  const p = padroesDaLeitura(mesa('quatro-elementos', ['paus-03', 'copas-03', 'paus-09', 'copas-01']));
  assert.equal(p.dominante, null);
  assert.deepEqual(p.ausentes, ['ar', 'terra']);
  assert.ok(p.observacoes.includes('Nenhuma carta de Espadas (Ar) nem Ouros (Terra). Pensamento, palavra e conflito; corpo, trabalho e sustento: o que disso pode estar fora do quadro?'));
  assert.ok(p.observacoes.includes('Dois Três: o mesmo número em naipes diferentes pode ser um tema só, visto por lados diferentes.'));
});

test('maiores, números, figuras e invertidas, na ordem', () => {
  const p = padroesDaLeitura(mesa('ferradura', ['maior-torre', 'maior-estrela', ['maior-lua', true], ['copas-12', true], 'espadas-13', ['ouros-07', true], 'paus-07']));
  assert.equal(p.total, 7);
  assert.deepEqual(p.repetidos, [{ numero: 7, quantas: 2 }]);
  assert.ok(!p.observacoes.some(f => f.startsWith('Três das sete')), 'três de sete é menos da metade');
  assert.ok(p.observacoes.includes('Dois Setes: o mesmo número em naipes diferentes pode ser um tema só, visto por lados diferentes.'));
  assert.ok(p.observacoes.includes('Duas figuras da corte: pessoas, ou jeitos de ser, podem ter um papel grande aqui.'));
  assert.ok(!p.observacoes.some(f => f.includes('invertidas')), 'três de sete invertidas é menos da metade');
  const grande = padroesDaLeitura(mesa('tres-cartas', ['maior-torre', ['maior-lua', true], ['espadas-03', true]]));
  assert.ok(grande.observacoes.includes('Duas das três cartas são arcanos maiores: a questão pode tocar em algo grande, de fase da vida.'));
  assert.ok(grande.observacoes.includes('Duas cartas invertidas: algo pode estar travado, voltado para dentro ou ainda se formando.'));
  const miuda = padroesDaLeitura(mesa('dois-caminhos', ['paus-01', 'copas-02', 'espadas-04', 'ouros-05', 'paus-06']));
  assert.ok(miuda.observacoes.includes('Nenhum arcano maior: a questão pode estar mais no dia a dia, ao alcance das suas mãos.'));
});

test('só de maiores: nada de ausência de elemento', () => {
  const p = padroesDaLeitura(mesa('quatro-elementos', ['maior-louco', 'maior-mago', 'maior-sol', 'maior-mundo']));
  assert.deepEqual(p.ausentes, []);
  assert.equal(p.dominante, null);
  assert.deepEqual(p.observacoes, ['Todas as quatro cartas são arcanos maiores: a questão pode tocar em algo grande, de fase da vida.']);
});

test('todas as frases possíveis ficam no tom do Oráculo e nunca falam dos pontos do app', () => {
  const ids = ['paus-01', 'paus-05', 'copas-05', 'espadas-05', 'ouros-05', 'paus-11', 'copas-12', 'espadas-13', 'ouros-14', 'maior-torre', 'maior-sol', 'maior-morte', 'maior-lua'];
  for (let n = 0; n < 200; n++) {
    const embaralhadas = [...ids].sort(() => Math.random() - .5).slice(0, 3 + (n % 10));
    const p = padroesDaLeitura(mesa('cruz-celta', embaralhadas.map((id, i) => [id, i % 3 === 0])));
    for (const frase of p?.observacoes ?? []) {
      assert.doesNotMatch(frase, proibido, frase);
      assert.match(frase, /pode|podem/, frase);
    }
  }
});
