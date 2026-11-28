import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadComponent } from './load-component.mjs';

const { SIGILOS } = loadComponent('src/components/elemental/sigilos.ts');
const { GLIFOS_AREA, glifoDaArea, tamanhoMinimoGlifo } = loadComponent('src/components/elemental/glifos-area.ts');
const { GlifoArea } = loadComponent('src/components/elemental/GlifoArea.tsx');
const { AREAS_WITH_SUBAREAS } = loadComponent('src/constants/areas-with-subareas.ts');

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

test('todo id de AREAS_WITH_SUBAREAS tem glifo, e nada sobra', () => {
  assert.equal(AREAS_WITH_SUBAREAS.length, 30);
  for (const area of AREAS_WITH_SUBAREAS) assert.ok(GLIFOS_AREA[area.id]?.traco, area.id);
  assert.equal(Object.keys(GLIFOS_AREA).length, 30);
});

test('glifos: so MLHVAZ, dentro de 0..24, sem tracos repetidos nem iguais aos SIGILOS', () => {
  const sigilos = new Set(Object.values(SIGILOS).map((s) => s.traco));
  const vistos = new Set();
  for (const [id, { traco, nucleo, ornamento }] of Object.entries(GLIFOS_AREA)) {
    assert.ok(!sigilos.has(traco), `${id} repete um sigilo`);
    assert.ok(!vistos.has(traco), `${id} repete outra area`);
    vistos.add(traco);
    for (const d of [traco, nucleo, ornamento].filter(Boolean)) {
      assert.doesNotMatch(d, /[CcQqSsTt]/, `${id}: comando proibido`);
      for (const [x, y] of pontos(d)) assert.ok(x >= 0 && x <= 24 && y >= 0 && y <= 24, `${id}: ${x},${y}`);
    }
    if (ornamento) assert.ok((ornamento.match(/M/gi) || []).length <= 4, `${id}: ornamento com mais de 4 marcas`);
  }
});

test('lookup: subarea usa a mae; personalizada e desconhecida devolvem null', () => {
  const mae = AREAS_WITH_SUBAREAS.find((a) => a.subareas.length);
  assert.equal(glifoDaArea(mae.id, mae.elementId), GLIFOS_AREA[mae.id]);
  for (const sub of AREAS_WITH_SUBAREAS.flatMap((a) => a.subareas)) assert.equal(glifoDaArea(sub.id, sub.elementId), GLIFOS_AREA[sub.parentId], sub.id);
  assert.equal(glifoDaArea('area-custom-123', 'fogo'), null);
  assert.equal(glifoDaArea(null, 'fogo'), null);
  assert.equal(glifoDaArea(undefined), null);
});

test('GlifoArea: tamanhos minimos, traco 1.5/2, ornamento, nucleo e cor herdada', () => {
  const html = (props) => renderToStaticMarkup(React.createElement(GlifoArea, props));
  assert.equal(tamanhoMinimoGlifo('area-familia'), 20);
  assert.equal(tamanhoMinimoGlifo('sub-saude-yoga'), 16);
  assert.equal(html({ areaId: 'area-familia', size: 16 }), '');
  assert.match(html({ areaId: 'area-familia', size: 20 }), /<svg/);
  assert.equal(html({ areaId: 'area-custom-1', size: 24 }), '');
  assert.match(html({ areaId: 'area-sono', size: 16 }), /stroke-width="2"/);
  assert.match(html({ areaId: 'area-sono', size: 20 }), /stroke-width="1.5"/);
  const paths = (p) => (html(p).match(/<path/g) || []).length;
  assert.equal(paths({ areaId: 'area-saude', size: 16 }), 1);
  assert.equal(paths({ areaId: 'area-saude', size: 20 }), 2);
  assert.equal(paths({ areaId: 'area-saude', size: 20, ativo: true }), 3);
  const grande = html({ areaId: 'area-saude', size: 24, ativo: true });
  assert.match(grande, /stroke="currentColor"/);
  assert.doesNotMatch(grande, /gradient|#[0-9a-f]{3,8}|rgb\(|url\(|backdrop/i);
  assert.match(grande, /aria-hidden="true"/);
});
