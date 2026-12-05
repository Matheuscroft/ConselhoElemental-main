import test from 'node:test';
import assert from 'node:assert/strict';
import { loadComponent } from '../elemental/load-component.mjs';

const { recurrenceMatchesDate, validateRecurrence, defaultRecurrenceConfig } = loadComponent('src/lib/temporal/recurrence.ts');
const day = (y, m, d) => new Date(y, m - 1, d, 12);
const habit = (config, createdAt = day(2026, 12, 1)) => ({ createdAt, recurrenceType: 'INTERVAL', recurrenceConfig: config });

test('a cada N dias conta a partir da referência, sem deslocar com o início', () => {
  const h = habit({ everyDays: 3, anchor: '2026-12-01' });
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7].map(d => recurrenceMatchesDate(h, day(2026, 12, d))), [true, false, false, true, false, false, true]);
  const moved = { ...h, startDate: day(2026, 12, 2) };
  assert.equal(recurrenceMatchesDate(moved, day(2026, 12, 4)), true);
  assert.equal(recurrenceMatchesDate(moved, day(2026, 12, 2)), false);
});

test('a contagem atravessa mês, ano bissexto e horário de verão', () => {
  const h = habit({ everyDays: 7, anchor: '2028-02-24' }, day(2028, 2, 24));
  assert.equal(recurrenceMatchesDate(h, day(2028, 3, 2)), true);
  assert.equal(recurrenceMatchesDate(h, day(2028, 3, 1)), false);
  const dst = habit({ everyDays: 2, anchor: '2026-10-01' }, day(2026, 10, 1));
  assert.equal(recurrenceMatchesDate(dst, day(2026, 11, 1)), false);
  assert.equal(recurrenceMatchesDate(dst, day(2026, 10, 31)), true);
});

test('respeita data final, início e config incompleta (não quebra)', () => {
  const h = habit({ everyDays: 2, anchor: '2026-12-01', until: '2026-12-05' });
  assert.equal(recurrenceMatchesDate(h, day(2026, 12, 5)), true);
  assert.equal(recurrenceMatchesDate(h, day(2026, 12, 7)), false);
  assert.equal(recurrenceMatchesDate(h, day(2026, 11, 29)), false);
  assert.equal(recurrenceMatchesDate(habit({}), day(2026, 12, 1)), false);
  assert.equal(recurrenceMatchesDate(habit({ everyDays: 3 }), day(2026, 12, 4)), true);
});

test('validação aceita 2 a 365 e pede referência', () => {
  assert.doesNotThrow(() => validateRecurrence('INTERVAL', { everyDays: 365, anchor: '2026-12-01' }));
  assert.throws(() => validateRecurrence('INTERVAL', { everyDays: 1, anchor: '2026-12-01' }));
  assert.throws(() => validateRecurrence('INTERVAL', { everyDays: 366, anchor: '2026-12-01' }));
  assert.throws(() => validateRecurrence('INTERVAL', { everyDays: 3 }));
  assert.deepEqual(defaultRecurrenceConfig('INTERVAL', day(2026, 12, 5)), { everyDays: 2, anchor: '2026-12-05' });
});
