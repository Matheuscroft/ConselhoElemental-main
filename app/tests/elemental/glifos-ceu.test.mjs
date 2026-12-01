import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadComponent } from './load-component.mjs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const { SIGILOS } = loadComponent('src/components/elemental/sigilos.ts');
const ceu = loadComponent('src/components/elemental/glifos-ceu.ts');
const { GLIFOS_LUA, GLIFOS_SIGNO, FASES_LUA, SIGNOS_CEU, faseDaLua, signoDoCeu } = ceu;
const { GlifoCeu } = loadComponent('src/components/elemental/GlifoCeu.tsx');
const { getMoonPhase, getZodiacSign, ZODIAC_SIGNS } = loadComponent('src/constants/index.ts');

/** Mesma leitura de sigilos.test.mjs: M m L l H h V v A a Z z, devolvendo cada ponto final. */
function pontos(d) {
  const out = []; let x = 0; let y = 0; let sx = 0; let sy = 0;
  for (const [, cmd, args] of d.matchAll(/([MmLlHhVvAaZz])([^MmLlHhVvAaZz]*)/g)) {
    const n = (args.match(/-?\d*\.?\d+/g) || []).map(Number);
    const rel = cmd === cmd.toLowerCase();
    const upper = cmd.toUpperCase();
    if (upper === 'Z') { x = sx; y = sy; continue; }
    const size = { M: 2, L: 2, H: 1, V: 1, A: 7 }[upper];
    assert.ok(size, `comando nao suportado ${cmd}`);
    assert.equal(n.length % size, 0, `argumentos incompletos em ${cmd}: ${d}`);
    for (let i = 0; i < n.length; i += size) {
      const a = n.slice(i, i + size);
      if (upper === 'H') x = rel ? x + a[0] : a[0];
      else if (upper === 'V') y = rel ? y + a[0] : a[0];
      else { const [dx, dy] = upper === 'A' ? [a[5], a[6]] : [a[0], a[1]]; x = rel ? x + dx : dx; y = rel ? y + dy : dy; }
      if (upper === 'M' && i === 0) { sx = x; sy = y; }
      out.push([x, y]);
    }
  }
  return out;
}

const html = (props) => renderToStaticMarkup(React.createElement(GlifoCeu, props));

test('8 fases e 12 signos presentes, sem sobras', () => {
  assert.equal(FASES_LUA.length, 8);
  assert.equal(SIGNOS_CEU.length, 12);
  assert.deepEqual(Object.keys(GLIFOS_LUA).sort(), [...FASES_LUA].sort());
  assert.deepEqual(Object.keys(GLIFOS_SIGNO).sort(), [...SIGNOS_CEU].sort());
});

test('todo path cabe em 0..24 e usa so M L H V A Z', () => {
  const todos = [
    ...Object.entries(GLIFOS_LUA).flatMap(([k, g]) => [[k, g.traco], ...(g.luz ? [[k, g.luz]] : [])]),
    ...Object.entries(GLIFOS_SIGNO).map(([k, g]) => [k, g.traco]),
  ];
  for (const [nome, d] of todos) {
    assert.match(d, /^[MLHVAZmlhvaz0-9 .\-]+$/, `${nome}: so M L H V A Z`);
    for (const [x, y] of pontos(d)) assert.ok(x >= 0 && x <= 24 && y >= 0 && y <= 24, `${nome}: ${x},${y}`);
  }
});

test('nenhum traco de signo ou lua repete um traco de SIGILOS, nem entre si', () => {
  const sigilos = new Set(Object.values(SIGILOS).map((s) => s.traco));
  const vistos = new Set();
  for (const [k, g] of Object.entries(GLIFOS_SIGNO)) {
    assert.ok(!sigilos.has(g.traco), `${k} repete um sigilo`);
    assert.ok(!vistos.has(g.traco), `${k} repete outro signo`);
    vistos.add(g.traco);
  }
  for (const [k, g] of Object.entries(GLIFOS_LUA)) {
    if (g.luz) assert.ok(!vistos.has(g.luz), `luz de ${k} repetida`);
    if (g.luz) vistos.add(g.luz);
  }
});

test('fases: nova sem luz, cheia com disco inteiro, as demais com luz propria', () => {
  assert.equal(GLIFOS_LUA.nova.luz, null);
  assert.equal(GLIFOS_LUA.cheia.luz, GLIFOS_LUA.cheia.traco);
  for (const f of FASES_LUA) assert.equal(GLIFOS_LUA[f].traco, GLIFOS_LUA.nova.traco, `${f}: circulo r8`);
  for (const f of FASES_LUA.filter((x) => x !== 'nova' && x !== 'cheia')) assert.ok(GLIFOS_LUA[f].luz, f);
  assert.equal(new Set(FASES_LUA.map((f) => GLIFOS_LUA[f].luz)).size, 8);
  // crescentes ocupam o lado direito (x >= 12), minguantes o esquerdo
  for (const f of ['crescente', 'quarto-crescente']) assert.ok(pontos(GLIFOS_LUA[f].luz).every(([x]) => x >= 11.99), f);
  for (const f of ['minguante', 'quarto-minguante']) assert.ok(pontos(GLIFOS_LUA[f].luz).every(([x]) => x <= 12.01), f);
});

test('GlifoCeu: traco 1.5 acima de 16 e 2 ate 16, luz preenchida .9, sem gradiente nem cor fixa', () => {
  assert.match(html({ fase: 'cheia', size: 24 }), /stroke-width="1.5"/);
  assert.match(html({ fase: 'cheia', size: 16 }), /stroke-width="2"/);
  assert.match(html({ signo: 'aries', size: 14 }), /stroke-width="2"/);
  const lua = html({ fase: 'gibosa', size: 20 });
  assert.match(lua, /fill="currentColor" stroke="none" opacity="0.9"/);
  assert.match(lua, /aria-hidden="true"/);
  for (const saida of [lua, html({ signo: 'peixes' }), html({ fase: 'nova' })]) {
    assert.doesNotMatch(saida, /gradient|#[0-9a-f]{3,8}\b|rgb\(|hsl\(|url\(|backdrop/i);
    assert.match(saida, /stroke="currentColor"/);
  }
  assert.equal(html({ fase: 'nova' }).match(/<path/g).length, 1);
  assert.equal(html({ fase: 'cheia' }).match(/<path/g).length, 2);
  assert.equal(html({ signo: 'libra' }).match(/<path/g).length, 1);
  assert.equal(html({ fase: 'inexistente' }), '');
  const fonte = readFileSync(`${root}src/components/elemental/GlifoCeu.tsx`, 'utf8');
  assert.doesNotMatch(fonte, /Gradient|backdrop|#[0-9a-fA-F]{3,8}['"`]/);
});

test('Hemisferio Sul gira a lua 180 graus, como o MoonDisc; o Norte e o signo nao giram', () => {
  assert.match(html({ fase: 'crescente', sul: true }), /transform="rotate\(180 12 12\)"/);
  assert.doesNotMatch(html({ fase: 'crescente' }), /rotate/);
  assert.doesNotMatch(html({ signo: 'leao', sul: true }), /rotate/);
  assert.match(readFileSync(`${root}src/components/temporal/celestial/MoonDisc.tsx`, 'utf8'), /rotate\(\$\{south \? 180 : 0\} 50 50\)/);
});

test('o mapa cobre toda fase e todo signo que o app produz, e o emoji de constants segue la', () => {
  for (let dia = 0; dia < 60; dia += 1) {
    const fase = getMoonPhase(new Date(Date.UTC(2026, 0, 1 + dia, 12)));
    assert.ok(faseDaLua(fase.name), fase.name);
    assert.equal(faseDaLua(fase.icon), faseDaLua(fase.name), `${fase.name}: emoji e nome dao a mesma fase`);
  }
  const nomes = new Set();
  for (let dia = 0; dia < 366; dia += 1) nomes.add(getZodiacSign(new Date(2026, 0, 1 + dia)).name);
  assert.equal(nomes.size, 12);
  for (const n of nomes) assert.ok(signoDoCeu(n), n);
  assert.equal(ZODIAC_SIGNS.length, 12);
  const vistos = new Set();
  for (const s of ZODIAC_SIGNS) { assert.ok(signoDoCeu(s.icon), s.name); assert.equal(signoDoCeu(s.icon), signoDoCeu(s.name)); vistos.add(signoDoCeu(s.icon)); }
  assert.equal(vistos.size, 12);
  assert.ok(ZODIAC_SIGNS[0].icon.length > 0 && getMoonPhase().icon.length > 0);
});

test('o ceu so troca emoji no calendario, na barra do topo e nos ingressos; a roda e o despertar ficam como estao', () => {
  const le = (p) => readFileSync(`${root}${p}`, 'utf8');
  assert.match(le('src/components/temporal/CalendarioDosDias.tsx'), /GlifoCeu fase=/);
  assert.match(le('src/components/temporal/CalendarioDosDias.tsx'), /ArcaneIcon name="meteoro"/);
  assert.match(le('src/components/layout/TopBar.tsx'), /GlifoCeu signo=/);
  assert.match(le('src/pages/temporal/TemporalCalendarPage.tsx'), /GlifoCeu signo=/);
  for (const p of ['src/components/astrolabio/RodaAstrolabio.tsx', 'src/components/entry/PesquisaInicial.tsx']) assert.doesNotMatch(le(p), /GlifoCeu/);
  assert.equal(Object.keys(SIGILOS).length, 65);
});
