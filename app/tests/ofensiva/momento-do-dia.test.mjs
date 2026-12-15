import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// The day's moments, static render (server snapshot = reduced motion: the final frame of each scene).
const out = await build({
  stdin: {
    contents: `import { createElement } from 'react'; import { renderToStaticMarkup } from 'react-dom/server'; import { MomentoDoDia } from './src/components/ofensiva/MomentoDoDia'; export const html = (props) => renderToStaticMarkup(createElement(MomentoDoDia, props));`,
    resolveDir: process.cwd(), loader: 'ts',
  },
  bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent',
  alias: { '@': `${process.cwd()}/src` }, loader: { '.css': 'empty', '.png': 'empty', '.webp': 'empty', '.svg': 'empty' },
  jsx: 'automatic',
  external: ['react', 'react/jsx-runtime', 'react-dom', 'react-dom/server', 'three'],
});
const mod = { exports: {} };
const { createRequire } = await import('node:module');
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, createRequire(`${process.cwd()}/package.json`));
const { html } = mod.exports;

const semana = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'].map((rotulo, i) => ({ chave: `2026-12-${13 + i}`, rotulo, feito: i < 2, hoje: i === 1, futuro: i > 1 }));
const resumo = { xp: 42, conclusoes: 5, minutos: 0, previstos: 5, feitos: 5 };

test('closed day opens on the summary dialog with the three cards and the announcement slot', () => {
  const m = html({ momento: { tipo: 'fechado', resumo, ofensiva: 12, acendeu: false }, semana, nome: 'Ana', onFechar() {} });
  assert.match(m, /role="dialog"/);
  assert.match(m, /aria-modal="true"/);
  assert.match(m, /aria-labelledby="mdd-titulo-resumo"/);
  assert.match(m, /Dia fechado!/);
  assert.match(m, /XP do dia/);
  assert.match(m, /Conclusões/, 'no minutes: conclusions take the time card');
  assert.match(m, /Continuar/);
});

test('lit ofensiva shows the number, the singular label and the first-flame text', () => {
  const m = html({ momento: { tipo: 'acesa', de: 0, para: 1 }, semana, nome: 'Ana', onFechar() {} });
  assert.match(m, /aria-labelledby="mdd-titulo-ofensiva"/);
  assert.match(m, /dia de ofensiva</);
  assert.match(m, /primeira chama/);
  assert.match(m, /Vai, Ana!/);
});

test('plural, week text and the empty name', () => {
  const sete = html({ momento: { tipo: 'acesa', de: 6, para: 7 }, semana, nome: '', onFechar() {} });
  assert.match(sete, /dias de ofensiva/);
  assert.match(sete, /semana inteira/);
  assert.match(sete, />Continuar</);
});

test('closed day is one-line title, arch frame and talent cards; ofensiva has seven medallions and a closed chest', () => {
  const r = html({ momento: { tipo: 'fechado', resumo, ofensiva: 12, acendeu: false }, semana, nome: 'Ana', onFechar() {} });
  assert.match(r, /<h2 id="mdd-titulo-resumo" class="mdd-titulo">Dia fechado!<\/h2>/);
  assert.match(r, /mdd-arco/);
  assert.equal((r.match(/class="mdd-cartao /g) ?? []).length, 3);
  const o = html({ momento: { tipo: 'acesa', de: 0, para: 1 }, semana, nome: 'Ana', onFechar() {} });
  assert.equal((o.match(/class="mdd-medalhao"|class="mdd-medalhao /g) ?? []).length, 7);
  assert.match(o, /mdd-bau/);
  assert.match(o, /mdd-braseiro/);
});
