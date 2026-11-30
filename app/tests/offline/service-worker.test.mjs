import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { build } from 'esbuild';
import { createRequire } from 'node:module';

const bundled = await build({ stdin: { contents: `export * from './src/lib/offline/service-worker-source';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent' });
const mod = { exports: {} };
new Function('require', 'module', 'exports', bundled.outputFiles[0].text)(createRequire(import.meta.url), mod, mod.exports);
const { serviceWorkerSource } = mod.exports;
const ORIGIN = 'https://app.test';

function worker(files = ['assets/index-abc.js', 'assets/index-abc.css', 'splash/santuario.webp']) {
  const stores = new Map(), handlers = new Map(), network = { online: true, calls: [] };
  let skipped = false, claimed = false;
  const response = (url, body = url, status = 200) => ({ url, body, status, ok: status < 400, type: 'basic', clone() { return response(url, body, status); } });
  class Request { constructor(input, init = {}) { this.url = new URL(typeof input === 'string' ? input : input.url, ORIGIN).href; this.method = init.method ?? 'GET'; this.mode = init.mode ?? 'cors'; this.headers = new Map(Object.entries(init.headers ?? {})); } }
  const key = request => typeof request === 'string' ? new URL(request, ORIGIN).href : request.url;
  const open = name => { if (!stores.has(name)) stores.set(name, new Map()); const store = stores.get(name);
    return { async addAll(requests) { for (const request of requests) store.set(key(request), await context.fetch(request)); }, async put(request, value) { store.set(key(request), value); }, async match(request, options = {}) { return lookup(store, request, options); } }; };
  const lookup = (store, request, options) => { const hit = store.get(key(request)); if (!hit) return undefined;
    const origin = typeof request === 'string' ? undefined : request.headers.get('origin'); return origin && !options.ignoreVary ? undefined : hit; };
  const context = vm.createContext({
    URL, Map, Set, Promise, setTimeout, clearTimeout, Request,
    self: { location: { origin: ORIGIN }, addEventListener: (type, fn) => handlers.set(type, fn), skipWaiting: async () => { skipped = true; }, clients: { claim: async () => { claimed = true; } } },
    caches: {
      open: async name => open(name),
      keys: async () => [...stores.keys()],
      delete: async name => stores.delete(name),
      async match(request, options = {}) {
        for (const [name, store] of stores) if (!options.cacheName || options.cacheName === name) { const hit = lookup(store, request, options); if (hit) return hit; }
        return undefined;
      },
    },
    fetch: async request => { network.calls.push(key(request)); if (!network.online) throw new TypeError('Failed to fetch'); const path = new URL(key(request)).pathname; return path === network.missing ? response(key(request), 'not found', 404) : response(key(request), 'rede:' + path); },
  });
  vm.runInContext(serviceWorkerSource('0.1.146', files), context);
  const lifecycle = async type => { const pending = []; handlers.get(type)({ waitUntil: p => pending.push(p) }); await Promise.all(pending); };
  const request = async (path, init = {}) => {
    let answer = null; const pending = [];
    handlers.get('fetch')({ request: new Request(path, init), respondWith: p => { answer = p; }, waitUntil: p => pending.push(p) });
    const result = answer ? await answer : null; await Promise.all(pending); return result;
  };
  return { stores, network, lifecycle, request, get skipped() { return skipped; }, get claimed() { return claimed; } };
}

test('installing keeps the page and every file of the build, and takes over at once', async () => {
  const w = worker();
  await w.lifecycle('install');
  const app = w.stores.get('ce-app-0.1.146');
  assert.deepEqual([...app.keys()].map(url => new URL(url).pathname).sort(), ['/assets/index-abc.css', '/assets/index-abc.js', '/index.html', '/splash/santuario.webp']);
  assert.equal(w.skipped, true);
});

test('a file missing on the server does not cancel the offline copy of the rest', async () => {
  const w = worker(['assets/index-abc.js', 'assets/gone-css-only.js']);
  w.network.missing = '/assets/gone-css-only.js';
  await w.lifecycle('install');
  const kept = [...w.stores.get('ce-app-0.1.146').keys()].map(url => new URL(url).pathname).sort();
  assert.deepEqual(kept, ['/assets/index-abc.js', '/index.html']);
  assert.equal(w.skipped, true);
});

test('with no connection, reloading or reopening any route opens the stored app', async () => {
  const w = worker(); await w.lifecycle('install');
  assert.equal((await w.request('/santuario', { mode: 'navigate' })).body, 'rede:/santuario', 'online: the deployed page, as today');
  w.network.online = false;
  assert.equal((await w.request('/ciclos?x=1', { mode: 'navigate' })).body, 'rede:/index.html');
  assert.equal((await w.request('/assets/index-abc.js')).body, 'rede:/assets/index-abc.js');
  // Module scripts carry an Origin header; a 'Vary: Origin' answer must still match.
  assert.equal((await w.request('/assets/index-abc.js', { headers: { origin: 'https://app.test' } })).body, 'rede:/assets/index-abc.js');
  // The opening image was stored with the app, not in the files cache.
  assert.equal((await w.request('/splash/santuario.webp')).body, 'rede:/splash/santuario.webp');
});

test('images, 3D and sounds work offline once they were seen, and refresh in the background', async () => {
  const w = worker(); await w.lifecycle('install');
  await w.request('/capas/fogo.webp');
  w.network.online = false;
  assert.equal((await w.request('/capas/fogo.webp')).body, 'rede:/capas/fogo.webp');
  await assert.rejects(w.request('/capas/nunca-vista.webp'));
});

test('the account server, the release check, partial media requests and writes are never cached', async () => {
  const w = worker(); await w.lifecycle('install');
  assert.equal(await w.request('https://projeto.supabase.co/rest/v1/rpc/progress_account_read'), null);
  assert.equal(await w.request('/app-version.json'), null);
  assert.equal(await w.request('/sw.js'), null);
  assert.equal(await w.request('/intro/som/tema.mp3', { headers: { range: 'bytes=0-' } }), null);
  assert.equal(await w.request('/qualquer', { method: 'POST' }), null);
});

test('a new version replaces only the previous app copy and keeps files already cached', async () => {
  const w = worker(); w.stores.set('ce-app-0.1.145', new Map()); w.stores.set('ce-files-v1', new Map([['x', {}]]));
  await w.lifecycle('install'); await w.lifecycle('activate');
  assert.deepEqual([...w.stores.keys()].sort(), ['ce-app-0.1.146', 'ce-files-v1']);
  assert.equal(w.claimed, true);
});

test('the generator refuses an unsafe version string', () => {
  assert.throws(() => serviceWorkerSource('1"; alert(1); "', []));
});
