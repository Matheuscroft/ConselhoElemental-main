import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';

// Oráculo (ADR-014), fase 2: o ritual guiado, opcional, com cada passo podendo ser pulado.
const out = await build({ stdin: { contents: `export * from './src/lib/oraculo/leitura'; export * from './src/lib/oraculo/ritual';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { abrirLeitura, colocar, concluir, embaralhar, escolher, virar, lerLeituras, ETAPAS_DO_RITUAL, EMBARALHAR_NO_MEU_BARALHO, IDEIAS_DE_PERGUNTA, SOBRE_A_PERGUNTA, etapaNaMesa } = mod.exports;

const registro = () => ({ id: randomUUID(), dia: '2026-12-11', registradaEm: '2026-12-11T12:00:00.000Z' });

test('seis passos, na ordem do ADR', () => {
  assert.deepEqual(ETAPAS_DO_RITUAL.map(etapa => etapa.id), ['respirar', 'pergunta', 'embaralhar', 'abrir', 'interpretar', 'encerrar']);
});

test('os textos do ritual seguem o tom do Oráculo: sem previsão nem promessa', () => {
  const proibido = /\bvocê vai\b|vai acontecer|com certeza|\bsorte\b|\bazar\b|destino|doença|saúde|gravidez|dinheiro|riqueza|trai[çr]|mort[eo]/i;
  for (const texto of [...ETAPAS_DO_RITUAL.flatMap(etapa => [etapa.nome, etapa.texto]), EMBARALHAR_NO_MEU_BARALHO, SOBRE_A_PERGUNTA, ...IDEIAS_DE_PERGUNTA]) assert.doesNotMatch(texto, proibido, texto);
  assert.match(SOBRE_A_PERGUNTA, /o que preciso enxergar\?/i);
  assert.match(SOBRE_A_PERGUNTA, /sugestão/i, 'a ajuda com a pergunta é só sugestão');
});

test('só a leitura aberta com o ritual tem passo na mesa', () => {
  const sem = abrirLeitura({ modo: 'fisica', tiragem: 'uma-carta' }, registro());
  assert.equal(sem.ritual, undefined);
  assert.equal(etapaNaMesa(sem), null);
  const com = abrirLeitura({ modo: 'fisica', tiragem: 'uma-carta', ritual: true }, registro());
  assert.equal(com.ritual, true);
  assert.equal(etapaNaMesa(concluir(colocar(com, 'carta', 'maior-lua'))), null, 'guardada, o ritual sai da mesa');
});

test('virtual: embaralhar até a última carta ir à mesa, abrir enquanto houver carta fechada, depois interpretar', () => {
  let leitura = abrirLeitura({ modo: 'virtual', tiragem: 'tres-cartas', ritual: true }, registro());
  assert.equal(etapaNaMesa(leitura), 'embaralhar');
  leitura = embaralhar(leitura, false);
  for (let i = 0; i < 2; i++) leitura = escolher(leitura, 0);
  assert.equal(etapaNaMesa(leitura), 'embaralhar');
  leitura = escolher(leitura, 0);
  assert.equal(etapaNaMesa(leitura), 'abrir');
  for (const { posicao } of leitura.mesa) leitura = virar(leitura, posicao);
  assert.equal(etapaNaMesa(leitura), 'interpretar');
});

test('física: a carta registrada entra aberta e o passo vai direto a interpretar', () => {
  const leitura = colocar(abrirLeitura({ modo: 'fisica', tiragem: 'uma-carta', ritual: true }, registro()), 'carta', 'maior-sol');
  assert.equal(etapaNaMesa(leitura), 'interpretar');
});

test('a marca do ritual volta da conta como foi', () => {
  const leitura = abrirLeitura({ modo: 'fisica', tiragem: 'uma-carta', ritual: true }, registro());
  assert.equal(lerLeituras([JSON.parse(JSON.stringify(leitura))])[0].ritual, true);
});
