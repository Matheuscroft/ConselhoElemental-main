import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// Oráculo (ADR-014), fase 4: exportar pela regra da Maré. Perguntas e anotações só se a pessoa marcar.
const out = await build({ stdin: { contents: ['leitura', 'exportar', 'estudo'].map(m => `export * from './src/lib/oraculo/${m}';`).join('\n'), resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { abrirLeitura, colocar, anotar, marcarRevisita, paraCsv, paraJson, responder } = mod.exports;

const SEGREDO_PERGUNTA = 'Devo mudar de emprego?';
const SEGREDO_LEITURA = 'conjunto fala de coragem';
const SEGREDO_CARTA = 'lembrei do meu pai';
const SEGREDO_NOTA = 'esta carta me acompanha';
const SEGREDO_CUIDADO = 'sal grosso';

function oraculo() {
  let l = abrirLeitura({ modo: 'fisica', tiragem: 'tres-cartas', pergunta: SEGREDO_PERGUNTA }, { id: 'l1', dia: '2026-12-10', registradaEm: '2026-12-10T12:00:00.000Z' });
  l = colocar(l, l.tiragem.posicoes[0].id, 'maior-lua', true);
  l = colocar(l, l.tiragem.posicoes[1].id, 'paus-02');
  l = anotar(l, SEGREDO_CARTA, l.tiragem.posicoes[0].id);
  l = anotar(l, SEGREDO_LEITURA);
  l = marcarRevisita(l, 7, '2026-12-10');
  const vazia = abrirLeitura({ modo: 'virtual', tiragem: 'uma-carta', pergunta: '=HYPERLINK("x")' }, { id: 'l2', dia: '2026-12-01', registradaEm: '2026-12-01T09:00:00.000Z' });
  return {
    leituras: [l, vazia],
    notas: [{ id: 'nota-maior-lua', carta: 'maior-lua', texto: SEGREDO_NOTA, atualizadaEm: '2026-12-11T00:00:00.000Z' }],
    tiragens: [],
    cuidados: [{ id: 'cuidado-1', tipo: 'limpeza', dia: '2026-12-09', nota: SEGREDO_CUIDADO, registradoEm: '2026-12-09T10:00:00.000Z' }],
    estudo: [responder(undefined, 'maior-lua', true, '2026-12-14', new Date('2026-12-14T10:00:00Z'))],
  };
}
const NADA = { incluirPerguntas: false, incluirAnotacoes: false }, TUDO = { incluirPerguntas: true, incluirAnotacoes: true };
const segredos = [SEGREDO_PERGUNTA, SEGREDO_LEITURA, SEGREDO_CARTA, SEGREDO_NOTA, SEGREDO_CUIDADO];

test('sem marcar nada, nenhuma pergunta nem anotação sai, nem no CSV nem no JSON', () => {
  const o = oraculo();
  for (const texto of [paraCsv(o.leituras, NADA), paraJson(o, NADA)]) for (const segredo of segredos) assert.ok(!texto.includes(segredo), segredo);
  const json = JSON.parse(paraJson(o, NADA, new Date('2026-12-14T12:00:00Z')));
  assert.equal('anotacoesDasCartas' in json, false);
  assert.equal(json.incluiPerguntas, false);
});

test('marcando, cada uma entra no seu lugar', () => {
  const o = oraculo();
  const csv = paraCsv(o.leituras, TUDO), json = paraJson(o, TUDO);
  for (const segredo of segredos.filter(s => s !== SEGREDO_NOTA && s !== SEGREDO_CUIDADO)) assert.ok(csv.includes(segredo), segredo);
  for (const segredo of segredos) assert.ok(json.includes(segredo), segredo);
  const so = paraCsv(o.leituras, { incluirPerguntas: true, incluirAnotacoes: false });
  assert.ok(so.includes(SEGREDO_PERGUNTA)); assert.ok(!so.includes(SEGREDO_CARTA));
});

test('CSV: BOM, uma linha por carta virada, em ordem de dia, e a leitura sem carta numa linha só', () => {
  const linhas = paraCsv(oraculo().leituras, NADA).replace(/^﻿/, '').trim().split('\r\n');
  assert.equal(linhas[0], 'dia,registrada_em,modo,estado,tiragem,baralho,posicao,carta_id,carta,invertida,revisitar_em');
  assert.equal(linhas.length, 1 + 1 + 2);
  assert.match(linhas[1], /^2026-12-01,.*,virtual,em andamento,Uma carta,do app,,,,,$/);
  assert.match(linhas[2], /^2026-12-10,.*,física,em andamento,Três cartas,,Situação,maior-lua,A Lua,sim,2026-12-17$/);
  assert.ok(paraCsv(oraculo().leituras, TUDO).includes(`"'=HYPERLINK(""x"")"`), 'pergunta que parece fórmula vira texto');
});

test('JSON: ids e nomes, cuidados, estudo e a revisita sem a resposta', () => {
  const json = JSON.parse(paraJson(oraculo(), NADA, new Date('2026-12-14T12:00:00Z')));
  assert.equal(json.origem, 'Conselho Elemental · Oráculo');
  assert.equal(json.exportadoEm, '2026-12-14T12:00:00.000Z');
  assert.deepEqual(json.leituras.map(l => l.dia), ['2026-12-01', '2026-12-10']);
  assert.deepEqual(json.leituras[1].cartas[0], { posicao: { id: json.leituras[1].cartas[0].posicao.id, nome: 'Situação' }, carta: { id: 'maior-lua', nome: 'A Lua' }, invertida: true });
  assert.deepEqual(json.leituras[1].revisita, { prazo: 7, dia: '2026-12-17' });
  assert.deepEqual(json.cuidadosDoBaralho, [{ tipo: 'limpeza', dia: '2026-12-09' }]);
  assert.deepEqual(json.estudo, [{ carta: { id: 'maior-lua', nome: 'A Lua' }, caixa: 1, proxima: '2026-12-15', acertos: 1, erros: 0 }]);
  assert.equal('monte' in json.leituras[0], false, 'o monte sorteado não sai');
});
