import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// Idiomas (ADR-012): a autoavaliação guiada de ouvir, ler, conversar, falar e escrever. Aqui se confere a forma e a regra
// da sugestão; se as frases estão no nível certo, quem ensina idiomas é que diz.
const out = await build({ stdin: { contents: `export * from './src/lib/idiomas/autoavaliacao'; export { HABILIDADES } from './src/lib/idiomas/idiomas';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', out.outputFiles[0].text)(mod, mod.exports);
const { frasesDaEscala, FRASES, NIVEIS_DA_AUTOAVALIACAO: NIVEIS, FRASES_POR_NIVEL, MARCAS_PARA_VALER, GRADE_OFICIAL, HABILIDADES, idDaFrase, marcadasNoNivel, sugerirNivel } = mod.exports;

test('há três frases para cada nível de cada habilidade, sem vazia nem repetida', () => {
  assert.deepEqual(Object.keys(FRASES).sort(), HABILIDADES.map(item => item.id).sort());
  const todas = [];
  for (const [habilidade, niveis] of Object.entries(FRASES)) {
    assert.equal(niveis.length, NIVEIS.length, habilidade);
    niveis.forEach((frases, i) => {
      assert.equal(frases.length, FRASES_POR_NIVEL, `${habilidade} ${NIVEIS[i]}`);
      for (const frase of frases) { assert.ok(frase.trim() === frase && frase.length > 25, `${habilidade} ${NIVEIS[i]}: frase vazia ou curta`); todas.push(frase); }
    });
  }
  assert.equal(todas.length, 5 * 6 * 3);
  assert.equal(new Set(todas).size, todas.length, 'frase repetida');
});

test('a grade oficial só aparece como link, e o texto das frases não a cita', () => {
  assert.match(GRADE_OFICIAL, /^https:\/\/www\.coe\.int\//);
  assert.ok(Object.values(FRASES).flat(2).every(frase => !/Conselho da Europa|CEFR|QECR/i.test(frase)));
});

const marcar = (habilidade, porNivel) => new Set(Object.entries(porNivel).flatMap(([nivel, quantas]) => Array.from({ length: quantas }, (_, i) => idDaFrase(habilidade, nivel, i))));

test('a sugestão é o último nível, sem pular nenhum, com duas das três frases marcadas', () => {
  assert.equal(MARCAS_PARA_VALER, 2);
  assert.equal(sugerirNivel('ouvir', new Set()), null, 'sem marcas, abaixo do A1');
  assert.equal(sugerirNivel('ouvir', marcar('ouvir', { A1: 1 })), null, 'uma frase só não vale');
  assert.equal(sugerirNivel('ouvir', marcar('ouvir', { A1: 2 })), 'A1');
  assert.equal(sugerirNivel('ouvir', marcar('ouvir', { A1: 3, A2: 3, B1: 2 })), 'B1');
  assert.equal(sugerirNivel('ouvir', marcar('ouvir', { A1: 3, A2: 3, B1: 3, B2: 3, C1: 3, C2: 3 })), 'C2');
  // Faltou o A2: o B2 marcado não conta.
  assert.equal(sugerirNivel('falar', marcar('falar', { A1: 3, A2: 1, B1: 3, B2: 3 })), 'A1');
  // Marcas de outra habilidade não contam.
  assert.equal(sugerirNivel('ler', marcar('ouvir', { A1: 3, A2: 3 })), null);
  assert.equal(marcadasNoNivel('escrever', 'B1', marcar('escrever', { B1: 2 })), 2);
});

test('japonês, coreano e chinês têm três frases por nível da escala deles, sem vazia nem repetida', () => {
  for (const [escala, quantos] of [['jlpt', 5], ['topik', 6], ['hsk', 7]]) {
    const { niveis, frases } = frasesDaEscala(escala);
    assert.equal(niveis.length, quantos, escala);
    assert.deepEqual(Object.keys(frases).sort(), HABILIDADES.map(item => item.id).sort(), escala);
    for (const [habilidade, grupos] of Object.entries(frases)) {
      assert.equal(grupos.length, quantos, `${escala} ${habilidade}`);
      for (const grupo of grupos) assert.equal(grupo.length, FRASES_POR_NIVEL, `${escala} ${habilidade}`);
    }
    const todas = Object.values(frases).flat(2);
    assert.ok(todas.every(frase => frase.trim() === frase && frase.length > 25), escala);
    assert.equal(new Set(todas).size, todas.length, `${escala}: frase repetida`);
  }
});

test('a sugestão segue a escala do idioma', () => {
  const { niveis } = frasesDaEscala('jlpt');
  assert.equal(sugerirNivel('ler', marcar('ler', { N5: 2, N4: 3 }), niveis), 'N4');
  assert.equal(sugerirNivel('ler', marcar('ler', { N4: 3 }), niveis), null, 'sem o N5, nada conta');
  assert.equal(sugerirNivel('ouvir', marcar('ouvir', { 1: 2, 2: 2, 3: 2 }), frasesDaEscala('topik').niveis), '3');
  assert.equal(frasesDaEscala('cefr').frases, FRASES);
});

