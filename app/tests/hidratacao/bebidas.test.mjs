import test from 'node:test';
import assert from 'node:assert/strict';
import { fixture } from '../cycles/load-store.mjs';
import { loadComponent } from '../elemental/load-component.mjs';

const { BEBIDAS, bebidaDe, hidratacaoDe, rotuloDoModo } = loadComponent('src/lib/hidratacao/bebidas.ts');
const ciclo = store => store.getState().habits.find(habit => habit.sourceModule === 'modulo_hidratacao');

test('bebidas: água conta inteira, as outras pela sua parte, e o modo concorda com o nome', () => {
  assert.equal(bebidaDe(undefined).id, 'agua');
  assert.equal(bebidaDe('inexistente').id, 'agua');
  assert.equal(hidratacaoDe(bebidaDe('agua'), 350), 350);
  assert.equal(hidratacaoDe(bebidaDe('suco'), 220), 194);
  assert.equal(rotuloDoModo('frio', bebidaDe('agua')), 'Gelada');
  assert.equal(rotuloDoModo('frio', bebidaDe('cafe')), 'Gelado');
  for (const bebida of BEBIDAS) {
    assert.ok(bebida.modos.includes(bebida.modoPadrao), bebida.id);
    assert.ok(bebida.fator > 0 && bebida.fator <= 1, bebida.id);
  }
});

test('registro de bebida: soma o que hidrata e guarda bebida, volume e modo; o Prana não muda', () => {
  const { store } = fixture();
  const prana = store.getState().user.pranaLevel;
  store.getState().drinkBeverage({ drinkId: 'suco', volumeMl: 220, mode: 'frio' });
  store.getState().drinkBeverage({ drinkId: 'agua', volumeMl: 200, mode: 'frio', vesselId: 'recipiente-copo' });
  store.getState().drinkBeverage({ drinkId: 'agua', volumeMl: 150, mode: 'ambiente', vesselId: 'recipiente-copo' });
  const [suco, gelada, parcial] = ciclo(store).dailyEntries;
  assert.deepEqual([suco.quantity, suco.drinkId, suco.drinkVolumeMl, suco.drinkMode], [194, 'suco', 220, undefined]);
  assert.deepEqual([gelada.quantity, gelada.vesselId, gelada.drinkMode, gelada.drinkId], [200, 'recipiente-copo', 'frio', undefined]);
  assert.equal('vesselId' in parcial, false, 'volume diferente do recipiente é um valor livre');
  assert.equal(store.getState().user.pranaLevel, prana);
  assert.throws(() => store.getState().drinkBeverage({ drinkId: 'vinho', volumeMl: 150, mode: 'frio' }), /bebida disponível/);
  assert.throws(() => store.getState().drinkBeverage({ drinkId: 'suco', volumeMl: 150, mode: 'quente' }), /bebida disponível/);
  assert.throws(() => store.getState().drinkBeverage({ drinkId: 'cafe', volumeMl: 5000, mode: 'quente' }));
});
