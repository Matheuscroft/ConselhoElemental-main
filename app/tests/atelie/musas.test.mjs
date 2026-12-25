import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { loadComponent } from '../elemental/load-component.mjs';
import { ROSTOS, rosto } from '../../scripts/desenhos/musas-rostos.mjs';
import { vaso } from '../../scripts/desenhos/musas-vasos.mjs';

const { MUSAS } = loadComponent('src/lib/atelie/tipos.ts');
const ler = nome => readFileSync(new URL(`../../public/atelie/musas/${nome}.svg`, import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('toda musa do Ateliê tem o rosto e a figura inteira, iguais ao que o programa desenha', () => {
  assert.deepEqual(Object.keys(ROSTOS).sort(), MUSAS.map(musa => musa.id).sort());
  for (const { id } of MUSAS) {
    assert.equal(ler(id), `${rosto(id)}\n`, `${id}: rode scripts/desenhos/desenhar-musas.mjs`);
    assert.equal(ler(`${id}-inteira`), `${vaso(id)}\n`, `${id}-inteira: rode scripts/desenhos/desenhar-musas.mjs`);
  }
});

test('os desenhos não têm número quebrado, programa nem endereço de fora', () => {
  for (const { id } of MUSAS) for (const svg of [ler(id), ler(`${id}-inteira`)]) assert.doesNotMatch(svg, /NaN|undefined|<script|href|<image/);
});
