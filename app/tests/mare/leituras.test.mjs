import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// O que a tela da Maré lê dos registros: grupos para escolher, a linha do período e as frases curtas. Só leitura.
const out = await build({ stdin: { contents: `export * from './src/lib/mare/leituras'; export * from './src/lib/mare/registros';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false,
  alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const m = mod.exports;

let n = 0;
const reg = (dia, valor, extra = {}) => ({ id: `r${n += 1}`, dia, registradoEm: `${dia}T15:00:0${n % 10}.000Z`, tipo: 'dia', valor, emocoes: [], motivos: [], energia: null, nota: '', ...extra });
const ids = grupos => grupos.flatMap(grupo => grupo.itens.map(item => item.id));

test('os grupos cobrem o lado da régua inteiro, sem repetir nem perder emoção', () => {
  for (const valor of [-3, -2, -1, 0, 1, 2, 3]) {
    const lado = ids(m.gruposDeEmocoes(valor));
    assert.equal(new Set(lado).size, lado.length);
    assert.deepEqual([...lado].sort(), m.emocoesDaRegua(valor).map(item => item.id).sort());
    const tudo = ids(m.gruposDeEmocoes(valor, { todas: true }));
    assert.deepEqual([...tudo].sort(), m.EMOCOES.map(item => item.id).sort());
  }
});

test('o costume da pessoa vem primeiro, só a partir de duas vezes e só do lado certo', () => {
  const registros = [reg('2026-12-01', 2, { emocoes: ['calmo', 'grato'] }), reg('2026-12-02', 2, { emocoes: ['calmo'] }), reg('2026-12-03', -2, { emocoes: ['triste'] }), reg('2026-12-04', -2, { emocoes: ['triste'] })];
  const [primeiro, ...resto] = m.gruposDeEmocoes(2, { registros });
  assert.equal(primeiro.id, 'costume');
  assert.deepEqual(primeiro.itens.map(item => item.id), ['calmo']);
  assert.ok(!ids(resto).includes('calmo'));
  assert.ok(m.gruposDeEmocoes(2).every(grupo => grupo.id !== 'costume'));
});

test('a energia informada traz a faixa dela para a frente', () => {
  assert.equal(m.gruposDeEmocoes(2, { energia: 3 })[0].id, 'alta');
  assert.equal(m.gruposDeEmocoes(2, { energia: -3 })[0].id, 'baixa');
});

test('os grupos de motivos são o catálogo inteiro, cada um uma vez', () => {
  assert.deepEqual(ids(m.GRUPOS_DE_MOTIVOS).sort(), m.MOTIVOS.map(item => item.id).sort());
});

test('a linha tem um ponto por dia, com o menor e o maior do dia', () => {
  const pontos = m.pontosDaMare([reg('2026-12-02', 3), reg('2026-12-01', -1), reg('2026-12-02', 1)]);
  assert.deepEqual(pontos, [{ dia: '2026-12-01', valor: -1, minimo: -1, maximo: -1, registros: 1 }, { dia: '2026-12-02', valor: 2, minimo: 1, maximo: 3, registros: 2 }]);
});

test('a maré mais comum desempata pela mais recente e é nula sem registros', () => {
  assert.equal(m.mareMaisComum([]), null);
  assert.equal(m.mareMaisComum(m.pontosDaMare([reg('2026-12-01', 1), reg('2026-12-02', -1)])), -1);
  assert.equal(m.mareMaisComum(m.pontosDaMare([reg('2026-12-01', 1), reg('2026-12-02', 1), reg('2026-12-03', -1)])), 1);
});

test('a variação só aparece com dias suficientes nos dois períodos', () => {
  const hoje = new Date(2026, 11, 16, 12);
  const agora = ['2026-12-14', '2026-12-15', '2026-12-16'].map(dia => reg(dia, 2)), antes = ['2026-12-04', '2026-12-05', '2026-12-06'].map(dia => reg(dia, -1));
  assert.equal(m.variacaoDoPeriodo(agora, hoje, 7), null);
  assert.equal(m.variacaoDoPeriodo([...agora, ...antes], hoje, 7), 3);
});

test('o dia da semana mais alto precisa de repetição e de comparação', () => {
  const sextas = ['2026-11-27', '2026-12-04', '2026-12-11'].map(dia => reg(dia, 2)), segundas = ['2026-11-30', '2026-12-07', '2026-12-14'].map(dia => reg(dia, -1));
  assert.equal(m.diaDaSemanaMaisAlto(m.pontosDaMare(sextas)), null);
  assert.deepEqual(m.diaDaSemanaMaisAlto(m.pontosDaMare([...sextas, ...segundas])), { dia: 5, media: 2 });
});

test('os motivos contam cada lado da régua e o calendário vai até o primeiro registro', () => {
  const registros = [reg('2026-09-10', 2, { motivos: ['familia'] }), reg('2026-12-02', -2, { motivos: ['familia', 'trabalho'] }), reg('2026-12-03', 0, { motivos: ['familia'] })];
  const [familia] = m.ladosDosMotivos(registros);
  assert.deepEqual([familia.id, familia.vezes, familia.agradavel, familia.neutra, familia.desagradavel], ['familia', 3, 1, 1, 1]);
  assert.deepEqual(m.mesesDaMare(registros, new Date(2026, 11, 16)).map(item => item.mes), [11, 10, 9, 8]);
  assert.equal(m.mesesDaMare([], new Date(2026, 0, 5)).length, 2);
});
