import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';

// O fundo do ritual em tela cheia (ADR-031, seção 2): só cenário, sem mexer em elemento nem em pontos.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/cena'; export { MODELOS } from './src/lib/altar/modelos'; export { TIPOS_DE_PASSO } from './src/lib/altar/tipos';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', tsconfig: 'tsconfig.app.json', logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { cenaDoPasso, luzesDoRitual, voltaDaLua, escritosNaNota, lembraAFrase, lembraODesenho, pedeDesenho, MODELOS, TIPOS_DE_PASSO } = mod.exports;
const CENAS = ['vela', 'agua', 'terra', 'ar', 'lua', 'estrelas', 'fecho'], cena = (texto, tipo = 'gesto', elemento) => cenaDoPasso({ tipo, texto, elemento });

test('o elemento do passo manda; depois, o que ele diz; por fim, o tipo', () => {
  assert.deepEqual(cena('Olhe a Lua', 'gesto', 'fogo'), { id: 'vela' });
  assert.equal(cena('Procure a Lua, da janela ou de fora.').id, 'lua');
  assert.equal(cena('Prepare a água e espere ficar morna.').id, 'agua');
  assert.equal(cena('Abra as janelas.').id, 'ar');
  assert.equal(cena('Faça uma pausa.', 'silencio').id, 'estrelas');
  // Palavra inteira: "lugar" não é "ar", nem "marcar" é "mar".
  assert.equal(cena('Pare num lugar e volte a marcar.', 'escrita').id, 'vela');
});

test('apagar a vela deixa só a fumaça; acender, não', () => {
  assert.deepEqual(cena('Apague a vela e descanse os olhos.', 'silencio'), { id: 'vela', apagada: true });
  assert.deepEqual(cena('Acenda a vela num lugar firme.'), { id: 'vela' });
});

test('todo passo de todo modelo e todo tipo têm cena, e o fecho junta as que passaram, sem repetir', () => {
  for (const { id } of TIPOS_DE_PASSO) assert.ok(CENAS.includes(cena('', id).id), id);
  for (const modelo of MODELOS) { const luzes = luzesDoRitual(modelo.passos); assert.ok(luzes.length && luzes.every(luz => CENAS.includes(luz) && luz !== 'fecho'), modelo.id); assert.equal(new Set(luzes).size, luzes.length); }
  assert.deepEqual(luzesDoRitual(MODELOS.find(modelo => modelo.id === 'quatro-elementos').passos), ['terra', 'agua', 'ar', 'vela', 'estrelas']);
});

test('o que se escreveu vai para a nota na ordem dos passos, e o que ficou vazio não entra', () => {
  const passos = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  assert.equal(escritosNaNota(passos, { c: ' depois ', a: 'antes', b: '  ' }), 'antes\n\ndepois');
  assert.equal(escritosNaNota(passos, {}), '');
});

test('os passos que falam da frase e do símbolo são reconhecidos', () => {
  const sigilo = MODELOS.find(modelo => modelo.id === 'sigilo').passos;
  assert.deepEqual(sigilo.map(passo => pedeDesenho(passo.texto)), [false, true, true, false]);
  assert.ok(lembraODesenho(sigilo[2].texto) && lembraAFrase(sigilo[3].texto) && lembraAFrase('Leia a frase em voz baixa.'));
});

test('a Lua do fundo acompanha a do céu', () => {
  const perto = (a, b) => Math.min(Math.abs(a - b), 1 - Math.abs(a - b)) < .04;
  assert.ok(perto(voltaDaLua(Date.UTC(2024, 0, 11, 11, 57)), 0)); assert.ok(perto(voltaDaLua(Date.UTC(2024, 0, 25, 17, 54)), .5)); assert.ok(voltaDaLua(Date.UTC(1990, 0, 1)) >= 0);
});

test('nada do que se escreve no ritual é gravado antes de anotar', () => {
  const tela = readFileSync('src/components/altar/FazerRitual.tsx', 'utf8') + readFileSync('src/components/altar/EscritaNoRitual.tsx', 'utf8');
  assert.deepEqual([...tela.matchAll(/localStorage\.setItem\((\w+)/g)].map(achado => achado[1]), ['CHAVE_DO_SINO']);
  assert.ok(tela.indexOf('registrarRitual(ritual.id') < tela.indexOf('guardarSigilo('));
});
