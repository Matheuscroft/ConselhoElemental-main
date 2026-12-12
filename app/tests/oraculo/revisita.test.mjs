import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Oráculo (ADR-014), fase 2: revisitar a leitura em 7 ou 30 dias, com resposta livre e sem nota de acerto.
const out = await build({ stdin: { contents: `export * from './src/lib/oraculo/leitura'; export { canonicalJson } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { abrirLeitura, canonicalJson, colocar, concluir, lerLeituras, marcarRevisita, responderRevisita, revisitasPendentes, somarDias } = mod.exports;

const AGORA = new Date('2026-12-18T15:00:00.000Z');
const guardada = (dia = '2026-12-11') => concluir(colocar(abrirLeitura({ modo: 'fisica', tiragem: 'uma-carta' }, { id: randomUUID(), dia, registradaEm: `${dia}T12:00:00.000Z` }), 'carta', 'maior-lua'));

test('os dias contam no calendário, virando mês e ano', () => {
  assert.equal(somarDias('2026-12-11', 7), '2026-12-18');
  assert.equal(somarDias('2026-12-11', 30), '2027-01-10');
  assert.equal(somarDias('2027-02-25', 7), '2027-03-04');
  assert.throws(() => somarDias('11/12/2026', 7), /inválido/);
});

test('marcar conta a partir de hoje, aceita só 7 ou 30 dias e desmarca com nulo', () => {
  const leitura = guardada();
  assert.deepEqual(marcarRevisita(leitura, 7, '2026-12-11').revisita, { prazo: 7, dia: '2026-12-18' });
  assert.deepEqual(marcarRevisita(leitura, 30, '2026-12-11').revisita, { prazo: 30, dia: '2027-01-10' });
  assert.equal('revisita' in marcarRevisita(marcarRevisita(leitura, 7, '2026-12-11'), null, '2026-12-11'), false);
  assert.throws(() => marcarRevisita(leitura, 3, '2026-12-11'), /7 ou 30/);
  assert.equal(leitura.revisita, undefined, 'o gesto não altera a leitura recebida');
});

test('a resposta só vale a partir do dia; texto vazio volta a esperar; depois de respondida, a data não muda', () => {
  const marcada = marcarRevisita(guardada(), 7, '2026-12-11');
  assert.throws(() => responderRevisita(marcada, 'cedo', AGORA, '2026-12-17'), /Ainda não chegou/);
  assert.throws(() => responderRevisita(guardada(), 'sem marca', AGORA, '2026-12-18'), /não está marcada/);
  const respondida = responderRevisita(marcada, '  A mudança veio pelo lado que eu temia.  ', AGORA, '2026-12-18');
  assert.deepEqual(respondida.revisita, { prazo: 7, dia: '2026-12-18', resposta: 'A mudança veio pelo lado que eu temia.', respondidaEm: AGORA.toISOString() });
  assert.throws(() => marcarRevisita(respondida, 30, '2026-12-18'), /já foi revisitada/);
  assert.deepEqual(responderRevisita(respondida, '   ', AGORA, '2026-12-19').revisita, { prazo: 7, dia: '2026-12-18' });
  assert.equal(Object.keys(respondida).some(chave => /acerto|nota/i.test(chave)), false, 'sem nota de acerto');
});

test('para revisitar: só leitura encerrada, com o dia chegado e sem resposta, da mais antiga à mais nova', () => {
  const hoje = '2027-01-15';
  const antiga = marcarRevisita(guardada('2026-12-01'), 7, '2026-12-01');
  const recente = marcarRevisita(guardada('2027-01-01'), 7, '2027-01-01');
  const futura = marcarRevisita(guardada('2027-01-10'), 30, '2027-01-10');
  const respondida = responderRevisita(marcarRevisita(guardada('2026-12-05'), 7, '2026-12-05'), 'ok', AGORA, '2026-12-12');
  const aberta = marcarRevisita(colocar(abrirLeitura({ modo: 'fisica', tiragem: 'uma-carta' }, { id: randomUUID(), dia: '2026-12-01', registradaEm: '2026-12-01T12:00:00.000Z' }), 'carta', 'maior-sol'), 7, '2026-12-01');
  assert.deepEqual(revisitasPendentes([recente, futura, respondida, aberta, antiga, guardada()], hoje).map(l => l.id), [antiga.id, recente.id]);
});

test('o que vem da conta com uma revisita sem forma é descartado; a boa passa inteira', () => {
  const boa = marcarRevisita(guardada(), 7, '2026-12-11');
  assert.deepEqual(lerLeituras([boa, { ...boa, revisita: { prazo: 3, dia: '2026-12-18' } }, { ...boa, revisita: { prazo: 7, dia: 'amanhã' } }, { ...boa, revisita: { prazo: 7, dia: '2026-12-18', resposta: 5 } }]), [boa]);
});

test('marcar e responder pela store não dá pontos nem mexe nos ciclos', () => {
  const { core } = fixture(), s = () => core.getState();
  const antes = canonicalJson({ user: s().user, habits: s().habits, logs: s().executionLogs });
  const leitura = guardada();
  s().guardarLeitura(leitura);
  s().mudarLeitura(leitura.id, atual => marcarRevisita(atual, 7, '2026-12-11'));
  s().mudarLeitura(leitura.id, atual => responderRevisita(atual, 'fez sentido', AGORA, '2026-12-18'));
  assert.equal(s().leiturasDoOraculo[0].revisita.resposta, 'fez sentido');
  assert.equal(canonicalJson({ user: s().user, habits: s().habits, logs: s().executionLogs }), antes);
});
