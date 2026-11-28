import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const ler = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const tsx = ['src/components/elemental/SanctuaryRituals.tsx', 'src/components/quests/QuestNextSteps.tsx', 'src/components/sanctuary/FioDaConstancia.tsx'].map(ler);
const css = ler('src/components/sanctuary/altar.css');
const pagina = ler('src/pages/ElementalPreview.tsx');

test('o altar do dia: uma superfície .ds-pane, sem vidro, sem font-size nem duração literal, sem emoji', () => {
  assert.match(pagina, /ep-next ds-pane ep-painel alt-mesa/);
  assert.match(pagina, /alt-pe ds-pane ep-painel/);
  for (const fonte of [...tsx, css]) {
    assert.ok(!/backdrop-filter/.test(fonte));
    assert.ok(!/\p{Extended_Pictographic}/u.test(fonte));
    assert.ok(!/SIGILOS/.test(fonte));
  }
  assert.ok(!/font-size\s*:\s*[\d.]+(px|rem|em)/.test(css));
  assert.ok(!/(transition|animation)[^;]*\d\s*m?s\b/.test(css.replace(/var\([^)]*\)/g, '')));
  assert.ok(!/infinite/.test(css));
  assert.match(css, /--ds-text-/);
  assert.match(css, /--ds-duration-/);
  assert.match(css, /prefers-reduced-motion/);
});

test('o altar do dia: um só primário (o primeiro ritual pendente) e "Criar ritual" recuado quando há o que fazer', () => {
  const rituais = tsx[0];
  assert.equal((rituais.match(/data-tipo="primario"/g) ?? []).length, 1, 'só "Abrir cronômetro" é primário fixo');
  assert.match(rituais, /task\.id === primeiroPendente\?\.id && !timer\.entityId \? 'primario' : 'fantasma'/);
  assert.equal((tsx[1].match(/data-tipo="primario"/g) ?? []).length, 0);
  assert.equal((tsx[2].match(/data-tipo="primario"/g) ?? []).length, 0);
  assert.match(pagina, /temPendentes \|\| comCartao \? 'secundario' : 'primario'/);
});

test('o altar do dia: quatro nichos por elemento, o cartão do primeiro ritual continua no mesmo bloco', () => {
  assert.match(tsx[0], /ELEMENT_ORDER\.map/);
  assert.match(tsx[0], /aria-pressed=\{id === ativo\}/);
  assert.match(pagina, /comCartao \? <PrimeiroRitualCartao/);
  assert.match(css, /border-radius: 50% 50% 12px 12px/);
  assert.ok(!/ep-vidro|ep-altar-luz/.test(pagina + ler('src/pages/elemental-preview.css')), 'o vidro do altar antigo saiu');
});
