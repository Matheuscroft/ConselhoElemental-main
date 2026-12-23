import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Os recados que a Boca pede à Enfermaria (ADR-023; ADR-027): o que está para marcar perto do prazo e a troca do alinhador. Sempre
// genéricos: nunca dizem dente, dentista, aparelho nem o título.
const out = await build({ stdin: { contents: `export { recadosDaEnfermaria } from './src/lib/recados/fontes/enfermaria';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const data = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + n); return d; };
const dias = n => { const d = data(n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const loja = () => { const f = fixture(); return () => f.core.getState(); };
const recados = (s, n = 0, nomes = true) => lib.recadosDaEnfermaria(s(), data(n), { nomes });
const volta = (id, extra = {}) => ({ id, kind: 'atendimento', tipo: 'consulta', situacao: 'a_marcar', titulo: 'Doutora Ana', especialidade: 'odontologia', problemas: [], prazo: dias(180), ...extra });
const PROIBIDO = /Ana|odonto|dent|alinhador|aparelho|escova/i;

test('para marcar: avisa de 14 dias antes do prazo em diante, muda ao passar e some quando ganha dia', () => {
  const s = loja();
  s().guardarAtendimento(volta('v1'));
  assert.deepEqual(recados(s, 165), [], 'longe do prazo não avisa');
  for (const nomes of [true, false]) {
    const [r, ...resto] = recados(s, 166, nomes);
    assert.deepEqual([resto.length, r.titulo, r.apoio, r.tipo, r.acao.rota], [0, 'Uma consulta para marcar', 'O prazo está chegando', 'atencao', '/enfermaria']);
    assert.doesNotMatch(JSON.stringify(r), PROIBIDO);
  }
  assert.equal(recados(s, 180)[0].apoio, 'O prazo está chegando', 'no dia do prazo ainda dá tempo');
  assert.equal(recados(s, 181)[0].apoio, 'O prazo já passou');
  assert.equal(recados(s, 166)[0].id, recados(s, 181)[0].id, 'dispensado, não volta só por passar do prazo');
  s().guardarAtendimento(volta('v1', { situacao: 'marcado', prazo: undefined, dia: dias(175) }));
  assert.deepEqual(recados(s, 166), []);
});

test('para marcar: sem prazo não avisa; cirurgia e vários ficam genéricos', () => {
  const s = loja();
  s().guardarAtendimento(volta('v1', { prazo: undefined }));
  assert.deepEqual(recados(s), []);
  s().guardarAtendimento(volta('v2', { tipo: 'cirurgia', prazo: dias(3) }));
  assert.equal(recados(s)[0].titulo, 'Um atendimento para marcar');
  s().guardarAtendimento(volta('v3', { prazo: dias(5) }));
  assert.deepEqual(recados(s).map(r => [r.titulo, r.apoio]), [['2 atendimentos para marcar', 'O prazo está chegando']]);
  assert.equal(recados(s, 4)[0].apoio, 'Um já passou do prazo');
  assert.equal(recados(s, 6)[0].apoio, 'O prazo já passou');
});

test('troca do alinhador: avisa só depois do dia, some ao trocar e ao desligar', () => {
  const s = loja();
  s().guardarAparelho({ id: 'aparelho:x', kind: 'parte', parte: 'boca-dentes', aparelho: 'alinhador', arcada: 'ambas' });
  s().ligarTrocaDoAlinhador(14, dias(2));
  assert.deepEqual([recados(s), recados(s, 2)], [[], []], 'antes e no dia, sem recado');
  const [r, ...resto] = recados(s, 3);
  assert.deepEqual([resto.length, r.titulo, r.apoio, r.tipo, r.acao.rota], [0, 'Um cuidado da sua rotina', 'Já passou do prazo', 'convite', '/enfermaria/boca']);
  assert.doesNotMatch(JSON.stringify(r), PROIBIDO);
  s().trocarAlinhador(true);
  assert.deepEqual(recados(s, 3), [], 'trocou, conta de novo da última vez');
  assert.equal(recados(s, 15).length, 1);
  s().desligarTrocaDoAlinhador();
  assert.deepEqual(recados(s, 15), []);
});

test('escova e alinhador atrasados juntos viram um recado só', () => {
  const s = loja();
  s().addManutencaoDoCatalogo('troca-da-escova', dias(-100));
  s().guardarAparelho({ id: 'aparelho:x', kind: 'parte', parte: 'boca-dentes', aparelho: 'alinhador', arcada: 'ambas' });
  s().ligarTrocaDoAlinhador(14, dias(2));
  assert.deepEqual(recados(s, 3).map(r => [r.titulo, r.apoio, r.acao.rotulo]), [['2 cuidados da sua rotina', 'Já passaram do prazo', 'Ver os cuidados']]);
});
