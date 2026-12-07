import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = readFileSync(new URL('../../src/pages/Ciclos.tsx', import.meta.url), 'utf8');
const cartoes = readFileSync(new URL('../../src/components/cycles/CartaoDoCiclo.tsx', import.meta.url), 'utf8');
// O cartão da rotina é montado uma vez (modelo + peças) e desenhado pela densidade escolhida.
const habitCard = source.slice(source.indexOf('const desenharCartao = '), source.indexOf('Nenhum ciclo corresponde aos filtros'));
const conta = cartoes.slice(cartoes.indexOf('export function ContaDoCiclo'));

test('the routine card carries the element variables and the state attributes', () => {
  for (const attr of ['data-element=', 'data-selando=', 'data-em-andamento=', 'data-drag-over=']) {
    assert.ok(habitCard.includes(attr), `habit card lacks ${attr}`);
    assert.ok(source.split(attr).length > 2, `sequence card lacks ${attr}`);
  }
  assert.ok(habitCard.includes('style={estiloDoElemento(modelo.elemento)}'));
  assert.match(cartoes, /'--cyc-acento': ACENTO\[elemento\]/);
  assert.match(cartoes, /'--cycle-accent': 'var\(--cyc-acento\)'/);
  assert.match(habitCard, /DURATION|marcarSelando/);
  assert.match(source, /DURATION\.settle/);
  assert.ok(!source.includes('animationend'), 'the seal flag is cleared by timer, not animationend');
});

// Mudança de propósito (lote I2, "a roda dos dias"): o checkbox de cada cartão virou o selo de SEGURAR PARA SELAR da
// Carta de Ritual. Desde as densidades, a Conta é uma das três apresentações e mora em CartaoDoCiclo.tsx, sem mudança.
test('the card title is no longer struck through and the seal keeps the completion contract', () => {
  assert.ok(!habitCard.includes('line-through') && !cartoes.includes('line-through'));
  assert.match(conta, /<FitaDaConta element=\{m\.elemento\} titulo=\{m\.titulo\} concluido=\{completed\}/);
  // the hold calls the very same handlers the old checkbox called; sealing only happens when marking done
  assert.match(habitCard, /const concluirPeloSelo = \(\) => \{ handleQuickCompleteHabit\(habit\); marcarSelando\(habit\.id\); \}/);
  assert.match(habitCard, /onMarcar: concluirPeloSelo,/);
  assert.match(habitCard, /onDesmarcar: \(\) => handleQuickUncompleteHabit\(habit\)/);
  assert.match(conta, /onConcluir=\{acoes\.onMarcar\} onDesfazer=\{acoes\.onDesmarcar\}/);
  // the accessible alternative to holding is instant and uses the same handler
  assert.match(conta, /className="cyc-concluir-agora" onClick=\{acoes\.onMarcar\}/);
  assert.ok(source.includes('Ações de ${habit.title}'), 'the actions menu is kept');
  assert.ok(!source.includes('CycleDailyCounter'), 'ordinary cycles no longer offer a counter');
});

test('the three densities draw the same model, pieces and handlers', () => {
  assert.match(habitCard, /const modelo = modeloDoCartao\(/);
  for (const comp of ['ContaDoCiclo', 'CartaoLinha', 'CartaoDetalhado']) assert.match(habitCard, new RegExp(`<${comp} modelo=\{modelo\} pecas=\{pecas\} acoes=\{acoes\}`));
  // three-state checkbox, 44 px, and nested subitems use the child handlers of always
  assert.match(cartoes, /aria-checked=\{feito \? true : estado === 'parcial' \? 'mixed' : false\}/);
  assert.match(source, /onMarcar=\{\(\) => handleQuickCompleteChildHabit\(child\)\} onDesmarcar=\{\(\) => handleQuickUncompleteChildHabit\(child\)\}/);
  assert.match(source, /renderChildHabits\(filhos, 0, habit\.id, cycleDensity !== 'conta'\)/);
  // dragging is still only allowed in the flat, unfiltered view
  assert.match(habitCard, /draggable=\{canReorderVisibleCards && o\.podeArrastar\(completed\) && !sealedGroup && PONTEIRO_FINO\}/);
  assert.ok(!/addXp|awardXp|prana/i.test(cartoes), 'the presentations never touch XP or Prana');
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
