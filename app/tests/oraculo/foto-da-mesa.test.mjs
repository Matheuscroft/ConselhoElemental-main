import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';

// Oráculo (ADR-014), fase 4: a foto da mesa fica só no aparelho (Matheus, 14/12/2026).
const out = await build({ stdin: { contents: "export * from './src/lib/oraculo/foto-da-mesa';", resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { recusarFoto, fotosDisponiveis, MENSAGEM_DA_FOTO, LADO_DA_FOTO } = mod.exports;
const ler = caminho => readFileSync(caminho, 'utf8');

test('aceita as fotos do celular e recusa o resto antes de abrir', () => {
  for (const type of ['image/jpeg', 'image/png', 'image/webp', 'image/heic', '']) assert.equal(recusarFoto({ type, size: 3_000_000 }), null, type);
  assert.equal(recusarFoto({ type: 'application/pdf', size: 10 }), 'tipo');
  assert.equal(recusarFoto({ type: 'image/jpeg', size: 26 * 1024 * 1024 }), 'tamanho');
  for (const motivo of ['tipo', 'tamanho', 'indisponivel', 'espaco', 'falha']) assert.ok(MENSAGEM_DA_FOTO[motivo]);
  assert.equal(LADO_DA_FOTO, 1600);
});

test('sem IndexedDB, não oferece a foto', () => assert.equal(fotosDisponiveis(), false));

test('a foto nunca vai para o servidor nem para a cópia', () => {
  const lib = ler('src/lib/oraculo/foto-da-mesa.ts');
  assert.doesNotMatch(lib, /supabase|storage\.from|fetch\(/i);
  for (const arquivo of ['src/lib/sync/records.ts', 'src/lib/backup/progress-backup.ts', 'src/stores/app/oraculo.ts']) assert.doesNotMatch(ler(arquivo), /foto-da-mesa|fotoDaMesa/, arquivo);
});

test('apagar a leitura ou o diário apaga a foto; só a leitura física oferece', () => {
  const oraculo = ler('src/components/oraculo/Oraculo.tsx');
  assert.match(oraculo, /acervo\.apagar\(atual\.id\); void apagarFoto\(atual\.id\)/);
  assert.match(oraculo, /acervo\.apagarTodas\(\); void apagarTodasAsFotos\(\)/);
  assert.match(ler('src/components/oraculo/LeituraNaMesa.tsx'), /\{!virtual && <FotoDaMesa leitura=\{leitura\.id\} \/>\}/);
  assert.match(ler('src/components/oraculo/FotoDaMesa.tsx'), /só neste aparelho/);
});
