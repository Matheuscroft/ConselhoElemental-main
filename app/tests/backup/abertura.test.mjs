import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const html = readFileSync('index.html', 'utf8');
const css = readFileSync('public/splash/abertura.css', 'utf8');
const source = ts.transpileModule(readFileSync('src/lib/backup/startup-screen.ts', 'utf8'), { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS } }).outputText;
const mod = { exports: {} };
new Function('module', 'exports', source)(mod, mod.exports);
const { showProgressStartup } = mod.exports;

test('the opening scene is in the page itself, so it paints before any script', () => {
  const root = html.slice(html.indexOf('<body>'), html.indexOf('<script type="module"'));
  assert.match(root, /id="abertura"/);
  assert.ok(root.indexOf('id="abertura"') < root.indexOf('<div id="root">'), 'the scene sits above the app root, not inside it');
  assert.ok(root.indexOf('window.__abertura') > root.indexOf('<div id="root">'), 'the progress script runs after the root exists');
  assert.match(root, /role="status"/);
  assert.equal((root.match(/class="chama"/g) ?? []).length, 16);
  assert.match(root, /\/splash\/santuario\.webp/);
  assert.match(html, /href="\/splash\/abertura\.css"/);
});

test('the scene costs almost nothing: no filters, no blur, only transforms and opacity', () => {
  assert.doesNotMatch(css, /filter\s*:|backdrop|blur\(/);
  assert.match(css, /prefers-reduced-motion: reduce/);
});

test('loading keeps the scene on screen; a block or failure replaces it', () => {
  let replaced = 0;
  const root = { replaceChildren: () => { replaced += 1; }, ownerDocument: { getElementById: (id) => (id === 'abertura' ? {} : null), createElement: () => ({ append() {}, setAttribute() {}, addEventListener() {}, focus() {} }) } };
  showProgressStartup(root);
  assert.equal(replaced, 0);
  showProgressStartup(root, 'busy');
  assert.equal(replaced, 1);
});

test('the percentage follows the real stages and ends at 100 only when the app has painted', () => {
  const stages = [['src/main.tsx', 14], ['src/main.tsx', 22], ['src/mount-account-resume.ts', 32], ['src/mount-account-resume.ts', 62], ['src/mount-account-app.ts', 76], ['src/mount-account-app.ts', 92]];
  for (const [file, n] of stages) assert.match(readFileSync(file, 'utf8'), new RegExp(`etapa\\(${n}\\)`), `${file} reports ${n}`);
  assert.match(html, /MutationObserver/);
  assert.match(html, /subtree:true/);
  assert.match(css, /\[data-saindo\]/);
});

test('after sign-in the same scene comes back instead of a plainer screen, and a block still replaces it', () => {
  let reopened = 0, cleared = 0, panels = 0;
  const doc = { getElementById: () => null, defaultView: { __reabrirAbertura: () => { reopened += 1; return true; } }, createElement: () => ({ append() {}, setAttribute() {}, addEventListener() {}, focus() {} }) };
  const root = { ownerDocument: doc, replaceChildren: (...nodes) => { if (nodes.length) panels += 1; else cleared += 1; } };
  showProgressStartup(root);
  assert.deepEqual([reopened, cleared, panels], [1, 1, 0]);
  showProgressStartup(root, 'busy');
  assert.deepEqual([reopened, panels], [1, 1]);
  // Without the scene script (or if it fails) the plain panel is still drawn.
  const bare = { ownerDocument: { ...doc, defaultView: {} }, replaceChildren: (...nodes) => { if (nodes.length) panels += 1; } };
  showProgressStartup(bare);
  assert.equal(panels, 2);
});

test('the scene waits for real content: every route loading fallback is marked, and it can never stay forever', () => {
  const app = readFileSync('src/App.tsx', 'utf8');
  const fallbacks = app.match(/fallback=\{<p [^>]*>Preparando/g) ?? [];
  assert.ok(fallbacks.length >= 5, "Santuário, elemento em Pilares, Hidratação, Laboratório e Despertar");
  for (const fallback of fallbacks) assert.match(fallback, /data-abertura-espera/);
  assert.match(html, /window\.__reabrirAbertura=function/);
  assert.match(html, /setTimeout\(terminar,30000\)/);
});

/** Runs the page's opening script with a root whose content the test chooses, and a clock it moves. */
function openingScene() {
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((found) => found[1]).find((text) => text.includes('__reabrirAbertura'));
  let now = 0, seq = 0, notify = () => {};
  const timers = new Map(), has = new Set(), marks = new Set();
  const root = { get firstElementChild() { return has.size ? {} : null; }, querySelector: (selector) => (selector.split(',').some((part) => has.has(part)) ? {} : null) };
  const scene = { cloneNode: () => scene, setAttribute: (name) => marks.add(name), querySelector: () => ({ textContent: '', setAttribute() {} }), querySelectorAll: () => [], style: { setProperty() {} }, parentNode: null };
  const window = {}, document = { getElementById: (id) => (id === 'root' ? root : scene) };
  const add = (run, wait, every) => { timers.set(++seq, { run, at: now + wait, every }); return seq; };
  const pass = (ms) => { for (const end = now + ms; now < end;) { now += 20; for (const [id, timer] of [...timers]) if (timers.has(id) && timer.at <= now) { if (timer.every) timer.at = now + timer.every; else timers.delete(id); timer.run(); } } };
  class Observer { constructor(callback) { notify = callback; } observe() {} disconnect() { notify = () => {}; } }
  new Function('window', 'document', 'MutationObserver', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', script)(
    window, document, Observer, (run, wait) => add(run, wait), (id) => timers.delete(id), (run, wait) => add(run, wait, wait), (id) => timers.delete(id));
  return { show: (...parts) => { has.clear(); for (const part of parts) has.add(part); notify(); }, pass, get leaving() { return marks.has('data-saindo'); } };
}

test('the scene stays while the app only has its notices or a route is still waiting for its code', () => {
  const scene = openingScene();
  scene.show('section'); scene.pass(1200);
  assert.equal(scene.leaving, false, 'the place of the notices is not a screen');
  scene.show('section', '[data-abertura-espera]'); scene.pass(6000);
  assert.equal(scene.leaving, false, 'the route is still waiting for its code');
  scene.show('section', 'main', 'h1'); scene.pass(700);
  assert.equal(scene.leaving, true, 'a real screen lifts it at once');
});

test('a screen without a main part or a title still opens, and nothing keeps the scene for more than 30 seconds', () => {
  const plain = openingScene();
  plain.show('div'); plain.pass(2400);
  assert.equal(plain.leaving, true);
  const stuck = openingScene();
  stuck.show('[data-abertura-espera]'); stuck.pass(29000);
  assert.equal(stuck.leaving, false);
  stuck.pass(2400);
  assert.equal(stuck.leaving, true);
});
