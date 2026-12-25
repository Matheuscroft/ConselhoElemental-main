import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const ler = (caminho) => readFileSync(new URL(`../../${caminho}`, import.meta.url), 'utf8');
const css = ler('src/components/cycles/conta-do-fio.css');
const tsx = ler('src/components/cycles/ContaDoFio.tsx');

function carregar(caminho) {
  const js = ts.transpileModule(ler(caminho), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const modulo = { exports: {} };
  new Function('module', 'exports', js)(modulo, modulo.exports);
  return modulo.exports;
}
const { agruparPorElemento, semanaDoCiclo, ORDEM_DOS_CORDOES } = carregar('src/components/cycles/conta-do-fio.ts');

test('os ciclos se agrupam por elemento, na ordem dos cordões, sem reordenar dentro do cordão', () => {
  const ciclos = [
    { id: 'a', el: 'ar' }, { id: 'b', el: 'fogo' }, { id: 'c', el: 'ar' }, { id: 'd', el: 'terra' }, { id: 'e', el: 'fogo' },
  ];
  const cordoes = agruparPorElemento(ciclos, (c) => c.el);
  assert.deepEqual(cordoes.map((c) => c.element), ['fogo', 'terra', 'ar']);
  assert.deepEqual(cordoes[0].itens.map((c) => c.id), ['b', 'e']);
  assert.deepEqual(cordoes[2].itens.map((c) => c.id), ['a', 'c']);
  assert.equal(cordoes.reduce((n, c) => n + c.itens.length, 0), ciclos.length, 'nenhum ciclo some');
  assert.deepEqual(agruparPorElemento([], () => 'fogo'), []);
  assert.deepEqual([...ORDEM_DOS_CORDOES], ['fogo', 'terra', 'agua', 'ar']);
});

test('a semana tem sete pontos: feito, hoje e falta, lidos das conclusões que o ciclo já tem', () => {
  const hoje = new Date(2026, 10, 28, 15);
  const dia = (n) => new Date(2026, 10, 28 - n, 9);
  assert.deepEqual(semanaDoCiclo([dia(1), dia(2), dia(4)].map((completionDate) => ({ completionDate })), hoje),
    ['falta', 'falta', 'feito', 'falta', 'feito', 'feito', 'hoje']);
  assert.equal(semanaDoCiclo([{ completionDate: hoje }], hoje)[6], 'feito');
});

test('a conta conclui por segurar o selo da Carta de Ritual e ignora o clique da soltura', () => {
  assert.match(tsx, /import \{ SeloDeConclusao \} from '@\/components\/rituals\/CartaDeRitual'/);
  assert.match(tsx, /onDesfazer=\{\(\) => \{ if \(comecouFeito\.current\) onDesfazer\(\); \}\}/);
  assert.match(tsx, /aria-expanded=\{aberta\}/);
});

test('"Novo ciclo" é a Fita do Conselho e o único primário do topo', () => {
  const pagina = ler('src/pages/Ciclos.tsx');
  assert.match(pagina, /className="ds-botao cyc-novo" data-tipo="primario" data-forma="fita"/);
  assert.ok(!/className="cycle-primary"[^>]*>[^<]*<Plus[^>]*\/>Novo ciclo/.test(pagina));
  assert.ok(!css.includes('.cyc-conta') || !/\.cyc-(conta|fita|cordao)[^{]*\{[^}]*background:\s*rgb\(var\(--el-gold\)\)\s*;/.test(css), 'conta e cordão não têm fundo dourado cheio');
  assert.match(pagina, /className="cyc-vazio-acao ds-botao" data-tipo="secundario"/, 'o botão do estado vazio é o secundário do sistema');
});

test('a conta respeita o sistema: sem backdrop-filter, font-size literal, duração literal nem loop', () => {
  assert.ok(!/backdrop-filter/.test(css));
  for (const [, valor] of css.matchAll(/font-size:\s*([^;}]+)/g)) assert.ok(valor.trim().startsWith('var(--ds-'), `font-size literal: ${valor}`);
  assert.ok(!/\d(ms|s)\b/.test(css.replace(/\/\*[\s\S]*?\*\//g, '')), 'duração literal');
  assert.ok(!/infinite/.test(css));
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.ok(!/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/u.test(css + tsx), 'sem emoji');
});
