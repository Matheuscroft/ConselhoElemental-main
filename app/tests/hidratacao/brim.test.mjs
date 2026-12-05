import test from 'node:test';
import assert from 'node:assert/strict';
import { loadComponent } from '../elemental/load-component.mjs';
import { consultaNaColuna, trocarVw } from '../../scripts/postcss-so-mobile.mjs';

const { formaDe, alturaDoNivel, alturaCheia, raioEm, ajustarVolume, atalhosDe } = loadComponent('src/lib/hidratacao/brim.ts');

test('Brim: o nível sobe por volume real, então o gargalo enche mais depressa que o bojo', () => {
  const { perfil } = formaDe({ tipo: 'garrafa', volumeMl: 500 });
  assert.equal(alturaDoNivel(perfil, 0), 0);
  assert.equal(alturaDoNivel(perfil, 1), alturaCheia(perfil));
  const degrau = f => alturaDoNivel(perfil, f) - alturaDoNivel(perfil, f - .05);
  assert.ok(degrau(1) > degrau(.5) * 1.5);
  assert.ok(raioEm(perfil, 0) > raioEm(perfil, alturaCheia(perfil)));
});

test('Brim: volume arrastado anda de 10 em 10 e o recipiente cheio fica exato', () => {
  assert.equal(ajustarVolume(177, 350), 180);
  assert.equal(ajustarVolume(3, 350), 20);
  assert.equal(ajustarVolume(347, 350), 350);
  assert.equal(ajustarVolume(900, 350), 350);
  assert.deepEqual(atalhosDe(200), [100, 150, 200]);
});

test('Uma interface só: o build enxerga a coluna do celular, não a janela', () => {
  assert.equal(consultaNaColuna('(min-width: 768px)'), null);
  assert.equal(consultaNaColuna('(max-width: 767.98px)'), '');
  assert.equal(consultaNaColuna('(max-width: 380px)'), '(max-width: 380px)');
  assert.equal(consultaNaColuna('(max-width: 900px) and (pointer: coarse)'), '(pointer: coarse)');
  assert.equal(consultaNaColuna('(prefers-reduced-motion: reduce)'), '(prefers-reduced-motion: reduce)');
  assert.equal(trocarVw('clamp(16px, 4vw, 40px)'), 'clamp(16px, calc(4 * var(--app-vw, 1vw)), 40px)');
});
