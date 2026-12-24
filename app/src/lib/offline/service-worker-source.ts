/**
 * Source of `/sw.js`, generated at build time with the exact list of files of
 * that build. It keeps a copy of the app on the device so it opens with no
 * connection; progress itself lives in the browser storage and is synced by
 * the live account sync, never by this worker.
 *
 * - Install: stores the page and every JS/CSS file of this build (each on its own:
 *   one missing file does not cancel the rest), then takes over.
 * - Navigation: network first (a deploy shows up as it does today); with no answer
 *   in a few seconds, the stored page of this build.
 * - `/assets/*` (hashed, immutable): cache first.
 * - Other same-origin files (images, 3D, sounds): served from any cache when there
 *   (ignoring Vary) and refreshed in the background; partial (Range) requests go straight to the network.
 * - Google Fonts: kept once loaded.
 * - Anything else (the account server, `/app-version.json`, this file): untouched.
 * - Push: shows a generic notification and opens the right screen on click. The screen comes from a list the app left on
 *   this device ('ce-avisos-v1', instant → route); the server never learns it. No app data is touched.
 */
export function serviceWorkerSource(version: string, files: readonly string[]): string {
  if (!/^[\w.-]+$/.test(version)) throw new Error('Versão inválida para o service worker.');
  const shell = ['/index.html', ...new Set(files.map(file => '/' + file.replace(/^\/+/, '')))];
  return `/* Conselho Elemental ${version}: generated at build time, do not edit. */
const VERSION = ${JSON.stringify(version)};
const SHELL = ${JSON.stringify(shell)};
const APP_CACHE = 'ce-app-' + VERSION;
const FILES_CACHE = 'ce-files-v1';
const FONTS_CACHE = 'ce-fonts-v1';
const NAVIGATION_WAIT_MS = 4000;
const BYPASS = new Set(['/app-version.json', '/sw.js']);

// Each file is kept on its own: one missing file must not leave the app without
// an offline copy. Only the page itself is required.
async function keepApp() {
  const cache = await caches.open(APP_CACHE);
  const results = await Promise.allSettled(SHELL.map(async url => {
    const response = await fetch(new Request(url, { cache: 'reload' }));
    if (!response.ok) throw new Error(url + ' ' + response.status);
    await cache.put(url, response);
  }));
  if (results[0].status === 'rejected') throw results[0].reason;
}

self.addEventListener('install', event => {
  event.waitUntil(keepApp().then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(key => key.startsWith('ce-app-') && key !== APP_CACHE).map(key => caches.delete(key))))
    .then(() => self.clients.claim()));
});

function withTimeout(promise, ms) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(value => { clearTimeout(timer); resolve(value); }, error => { clearTimeout(timer); reject(error); });
  });
}

async function navigation(request) {
  try {
    return await withTimeout(fetch(request), NAVIGATION_WAIT_MS);
  } catch (error) {
    const page = await caches.match('/index.html', { cacheName: APP_CACHE, ignoreVary: true }) || await caches.match('/index.html', { ignoreVary: true });
    if (page) return page;
    throw error;
  }
}

async function immutable(request) {
  // Servers may answer with 'Vary: Origin' while module scripts send an Origin header.
  const hit = await caches.match(request, { ignoreVary: true });
  if (hit) return hit;
  const response = await fetch(request);
  if (response.ok) { const copy = response.clone(); caches.open(FILES_CACHE).then(cache => cache.put(request, copy)); }
  return response;
}

async function refreshing(request, cacheName, event) {
  const cache = await caches.open(cacheName);
  // The opening image and styles were stored with the app; anything else lands in its own cache.
  const hit = await caches.match(request, { ignoreVary: true });
  const update = fetch(request).then(response => {
    if (response.ok || response.type === 'opaque') cache.put(request, response.clone());
    return response;
  });
  if (hit) { event.waitUntil(update.catch(() => {})); return hit; }
  return update;
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range')) return;
  const url = new URL(request.url);
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(refreshing(request, FONTS_CACHE, event));
    return;
  }
  if (url.origin !== self.location.origin || BYPASS.has(url.pathname)) return;
  if (request.mode === 'navigate') { event.respondWith(navigation(request)); return; }
  if (url.pathname.startsWith('/assets/')) { event.respondWith(immutable(request)); return; }
  event.respondWith(refreshing(request, FILES_CACHE, event));
});

// Web Push (avisos com o app fechado). O texto é sempre genérico: o servidor guarda só o instante do aviso,
// nunca o nome de um remédio, e o que chega aqui pode vir vazio. Nada do app é lido nem gravado por este código.
const AVISOS = 'ce-avisos-v1';
const ROTA = /^\\/(?!\\/)[\\w\\-\\/]*$/;
// A tela do aviso que acabou de vencer: o mais recente da última meia hora.
async function rotaDoAviso() {
  try {
    const guardado = await (await caches.open(AVISOS)).match('/__avisos');
    const rotas = guardado ? await guardado.json() : {};
    const agora = Date.now();
    const vencidos = Object.keys(rotas).filter(em => Date.parse(em) <= agora + 60000 && Date.parse(em) >= agora - 35 * 60000).sort();
    const rota = rotas[vencidos[vencidos.length - 1]];
    return typeof rota === 'string' && ROTA.test(rota) ? rota : null;
  } catch (error) { return null; }
}

self.addEventListener('push', event => {
  let dados = {};
  try { dados = event.data ? event.data.json() : {}; } catch (error) { dados = {}; }
  const titulo = typeof dados.t === 'string' && dados.t ? dados.t.slice(0, 80) : 'Conselho Elemental';
  const corpo = typeof dados.b === 'string' && dados.b ? dados.b.slice(0, 160) : 'Você tem um lembrete agora.';
  const pedido = typeof dados.u === 'string' && ROTA.test(dados.u) ? dados.u : null;
  event.waitUntil((async () => {
    const destino = pedido || await rotaDoAviso() || '/';
    await self.registration.showNotification(titulo, { body: corpo, tag: 'conselho-lembrete', renotify: true, data: { destino } });
  })());
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  const destino = event.notification.data && typeof event.notification.data.destino === 'string' ? event.notification.data.destino : '/';
  event.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(janelas => {
    for (const janela of janelas) {
      if ('focus' in janela) {
        if ('navigate' in janela) janela.navigate(destino).catch(() => {});
        return janela.focus();
      }
    }
    return self.clients.openWindow(destino);
  }));
});
`;
}
