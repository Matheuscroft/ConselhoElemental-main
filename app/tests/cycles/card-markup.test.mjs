import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../../src/pages/Ciclos.tsx', import.meta.url), 'utf8');
const habitCard = source.slice(source.indexOf('const habit = card.habit;'), source.indexOf('Nenhum ciclo corresponde aos filtros'));

test('the routine card carries the element variables and the state attributes', () => {
  for (const attr of ['data-element=', 'data-selando=', 'data-em-andamento=', 'data-drag-over=']) {
    assert.ok(habitCard.includes(attr), `habit card lacks ${attr}`);
    assert.ok(source.split(attr).length > 2, `sequence card lacks ${attr}`);
  }
  assert.match(habitCard, /'--cyc-acento': ACENTO\[element\.id\]/);
  assert.match(habitCard, /'--cycle-accent': 'var\(--cyc-acento\)'/);
  assert.match(habitCard, /DURATION|marcarSelando/);
  assert.match(source, /DURATION\.settle/);
  assert.ok(!source.includes('animationend'), 'the seal flag is cleared by timer, not animationend');
});

// Mudança de propósito (lote I2, "a roda dos dias"): o checkbox de cada cartão virou o selo de SEGURAR PARA SELAR da
// Carta de Ritual, e os concluídos deixaram o grupo "Selados" para ficar acesos no cordão do seu elemento.
test('the card title is no longer struck through and the seal keeps the completion contract', () => {
  assert.ok(!habitCard.includes('line-through'));
  assert.match(habitCard, /<FitaDaConta element=\{element\.id\} titulo=\{habit\.title\} concluido=\{completed\}/);
  // the hold calls the very same handlers the old checkbox called; sealing only happens when marking done
  assert.match(habitCard, /const concluirPeloSelo = \(\) => \{ handleQuickCompleteHabit\(habit\); marcarSelando\(habit\.id\); \}/);
  assert.match(habitCard, /onDesfazer=\{\(\) => handleQuickUncompleteHabit\(habit\)\}/);
  // the accessible alternative to holding is instant and uses the same handler
  assert.match(habitCard, /className="cyc-concluir-agora" onClick=\{concluirPeloSelo\}/);
  assert.ok(habitCard.includes('Ações de ${habit.title}'), 'the actions menu is kept');
  assert.ok(habitCard.includes('<CycleDailyCounter'), 'the counter is kept');
});

test('cycles are grouped in one cord per element, one open at a time, and the toolbar keeps the seal trail', () => {
  assert.ok(source.includes('agruparPorElemento(orderedVisibleCards, cardElementId)'));
  assert.ok(source.includes('CabecalhoDoCordao'));
  assert.ok(!source.includes('cycle-sealed-group') && !source.includes('selosAbertos'), 'the "Selados" fold is gone');
  assert.match(source, /const \[contaAberta, setContaAberta\] = useState<string \| null>\(null\)/);
  assert.ok(source.includes('selos={'));
  assert.match(source, /groupSealed = cycleFilters\.status === 'all'/);
});

test('guide moved to the footer and the empty states use the sigil diamond', () => {
  assert.ok(source.indexOf('cycle-guide') > source.indexOf('className="cycles-insights"'));
  assert.ok(source.includes('cycle-empty-diamond'));
  assert.ok(source.includes('data-compact="true"'));
  assert.ok(!source.includes('Ciclos concluídos nesta data</span>'));
});
