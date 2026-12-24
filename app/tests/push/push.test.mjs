import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { fixture } from '../cycles/load-store.mjs';
import { loadComponent } from '../elemental/load-component.mjs';

const avisos = loadComponent('src/lib/push/avisos.ts');
const chave = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const base = (extra = {}) => ({
  nome: 'Segredo Caro', forma: 'comprimido', categoria: 'remedio', necessario: false, inicio: chave(new Date(Date.now() - 5 * 86400000)),
  horarios: [{ hora: '08:00', dose: 1 }, { hora: '20:00', dose: 1 }], recurrenceType: 'DAILY', recurrenceConfig: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] }, ...extra,
});
const cfgDe = store => loadComponent('src/lib/botica/itens.ts').readBoticaSettings(store.getState().user.botica);
const mapaDe = (store, cfg) => new Map(cfg.itens.map(i => [i.id, store.getState().habits.find(h => h.sourceRefId === i.id)?.dailyEntries ?? []]));

test('agenda de avisos: só instantes futuros dentro do horizonte, sem repetir, sem dose já tomada, e sem nada além de datas', () => {
  const { store } = fixture();
  const item = store.getState().saveBoticaItem(base());
  const agora = new Date(); agora.setHours(7, 0, 0, 0);
  const cfg = cfgDe(store);
  const lista = avisos.avisosDeDoses(cfg, mapaDe(store, cfg), agora);
  // 72 h a partir das 07:00: hoje 08 e 20, amanhã 08 e 20, depois 08 e 20, e o 08:00 do quarto dia (73 h depois fica fora)
  assert.equal(lista.length, 6);
  assert.ok(lista.every(a => Object.keys(a).join() === 'disparaEm' && /^\d{4}-\d{2}-\d{2}T/.test(a.disparaEm)), 'só o instante, nenhum nome');
  assert.deepEqual(lista.map(a => a.disparaEm), [...lista.map(a => a.disparaEm)].sort());
  assert.ok(!JSON.stringify(lista).includes('Segredo'), 'o nome do item não aparece');
  assert.ok(lista.every(a => new Date(a.disparaEm) > agora && new Date(a.disparaEm) <= new Date(agora.getTime() + 72 * 3600000)));
  // dose das 08:00 de hoje tomada: some da agenda
  store.getState().takeBoticaDose(item.id, item.horarios[0].id, agora, new Date(agora));
  const cfg2 = cfgDe(store);
  assert.equal(avisos.avisosDeDoses(cfg2, mapaDe(store, cfg2), agora).length, 5);
  // pausado: sem aviso nenhum
  store.getState().setBoticaItemPaused(item.id, true);
  const cfg3 = cfgDe(store);
  assert.equal(avisos.avisosDeDoses(cfg3, mapaDe(store, cfg3), agora).length, 0);
});

test('agenda de avisos: duas doses no mesmo minuto viram um aviso; a margem de 1 minuto e o teto valem', () => {
  const { store } = fixture();
  store.getState().saveBoticaItem(base({ nome: 'A', horarios: [{ hora: '09:00', dose: 1 }] }));
  store.getState().saveBoticaItem(base({ nome: 'B', horarios: [{ hora: '09:00', dose: 1 }] }));
  const agora = new Date(); agora.setHours(8, 59, 30, 0);
  const cfg = cfgDe(store);
  const lista = avisos.avisosDeDoses(cfg, mapaDe(store, cfg), agora);
  assert.equal(lista.length, 2, 'o das 09:00 de hoje cai dentro da margem de 1 minuto e fica de fora; amanhã e depois entram, sem repetir');
  assert.equal(new Set(lista.map(a => a.disparaEm)).size, lista.length);
  store.getState().saveBoticaItem(base({ nome: 'C', horarios: Array.from({ length: 8 }, (_, i) => ({ hora: `${String(i * 2 + 1).padStart(2, '0')}:00`, dose: 1 })) }));
  const cfg2 = cfgDe(store);
  assert.ok(avisos.avisosDeDoses(cfg2, mapaDe(store, cfg2), agora).length <= avisos.MAX_AVISOS);
  assert.equal(avisos.assinaturaDosAvisos([{ disparaEm: 'a' }, { disparaEm: 'b' }]), 'a|b');
});

// --- service worker: o aviso é genérico e o clique abre o app ---
const bundled = await build({ stdin: { contents: `export * from './src/lib/offline/service-worker-source';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false });
const mod = { exports: {} };
new Function('require', 'module', 'exports', bundled.outputFiles[0].text)(createRequire(import.meta.url), mod, mod.exports);

function trabalhador() {
  const handlers = new Map(), mostradas = [], janelas = [], abertas = [];
  const self = {
    location: { origin: 'https://app.test' }, addEventListener: (tipo, fn) => handlers.set(tipo, fn), skipWaiting: async () => {},
    registration: { showNotification: async (titulo, opcoes) => { mostradas.push({ titulo, ...opcoes }); } },
    clients: { claim: async () => {}, matchAll: async () => janelas, openWindow: async url => { abertas.push(url); } },
  };
  const contexto = vm.createContext({ self, URL, Map, Set, Promise, setTimeout, clearTimeout, caches: {}, fetch: async () => ({}), Request: class {} });
  vm.runInContext(mod.exports.serviceWorkerSource('v1', ['assets/a.js']), contexto);
  return { handlers, mostradas, janelas, abertas };
}
const evento = (extra = {}) => { const esperas = []; return { ...extra, waitUntil: p => esperas.push(p), esperas }; };

test('service worker: push mostra texto genérico, aceita carga vazia ou quebrada e ignora destino de fora', async () => {
  const w = trabalhador();
  assert.ok(w.handlers.get('push') && w.handlers.get('notificationclick'));
  const vazio = evento({ data: null });
  w.handlers.get('push')(vazio); await Promise.all(vazio.esperas);
  assert.deepEqual([w.mostradas[0].titulo, w.mostradas[0].body, w.mostradas[0].data.destino], ['Conselho Elemental', 'Você tem um lembrete agora.', '/']);
  const quebrado = evento({ data: { json: () => { throw new Error('x'); } } });
  w.handlers.get('push')(quebrado); await Promise.all(quebrado.esperas);
  assert.equal(w.mostradas[1].titulo, 'Conselho Elemental');
  const com = evento({ data: { json: () => ({ t: 'Oi', b: 'Corpo', u: '/botica' }) } });
  w.handlers.get('push')(com); await Promise.all(com.esperas);
  assert.deepEqual([w.mostradas[2].titulo, w.mostradas[2].body, w.mostradas[2].data.destino, w.mostradas[2].tag], ['Oi', 'Corpo', '/botica', 'conselho-lembrete']);
  const fora = evento({ data: { json: () => ({ u: 'https://mal.example/x' }) } });
  w.handlers.get('push')(fora); await Promise.all(fora.esperas);
  assert.equal(w.mostradas[3].data.destino, '/', 'destino que não é caminho do app volta para a raiz');
  const relativo = evento({ data: { json: () => ({ u: '//evil' }) } });
  w.handlers.get('push')(relativo); await Promise.all(relativo.esperas);
  assert.equal(w.mostradas[4].data.destino, '/', 'protocolo relativo também é recusado');
});

test('service worker: clicar na notificação foca a janela aberta ou abre o app no destino', async () => {
  const w = trabalhador();
  const sem = evento({ notification: { close() {}, data: { destino: '/botica' } } });
  w.handlers.get('notificationclick')(sem); await Promise.all(sem.esperas);
  assert.deepEqual(w.abertas, ['/botica']);
  let focada = false, navegou = null;
  w.janelas.push({ focus: async () => { focada = true; }, navigate: async url => { navegou = url; } });
  const com = evento({ notification: { close() {}, data: { destino: '/botica' } } });
  w.handlers.get('notificationclick')(com); await Promise.all(com.esperas);
  assert.equal(focada, true); assert.equal(navegou, '/botica'); assert.deepEqual(w.abertas, ['/botica'], 'não abriu outra janela');
});

test('servidor: a migração protege as tabelas por linha e não carrega segredo nem nome de remédio; a função exige o segredo', () => {
  const sql = readFileSync(new URL('../../supabase/migrations/20261206120000_push_avisos_botica.sql', import.meta.url), 'utf8');
  for (const tabela of ['push_assinaturas', 'push_avisos']) {
    assert.match(sql, new RegExp(`alter table public\\.${tabela} enable row level security`), `${tabela} tem RLS`);
  }
  assert.equal((sql.match(/auth\.uid\(\) = user_id/g) ?? []).length, 4, 'cada tabela confere o dono no using e no with check');
  const executavel = sql.split('\n').filter(linha => !linha.trim().startsWith('--')).join('\n');
  assert.doesNotMatch(executavel, /remedio|medicamento|nome|dose|vapid|secret/i, 'o SQL executável não tem dado de saúde nem segredo');
  assert.match(sql, /APLICADA em 06\/12\/2026/);
  const funcao = readFileSync(new URL('../../supabase/functions/send-push/index.ts', import.meta.url), 'utf8');
  assert.match(funcao, /x-cron-secret/);
  assert.match(funcao, /if \(confere !== true\) return jsonResponse\(401/);
  assert.ok(funcao.indexOf('jsonResponse(401') < funcao.indexOf("from('push_avisos')"), 'confere o segredo antes de ler qualquer coisa');
  assert.match(funcao, /404 \|\| status === 410/);
  assert.doesNotMatch(funcao.replace(/\/\*[\s\S]*?\*\//, ''), /remedio|medicamento/i, 'a função não conhece o conteúdo dos avisos');
});

test('o app fala com o servidor pelo cliente da conta, e pede a permissão antes de qualquer espera', async () => {
  const saida = await build({ stdin: { contents: `export * from './src/lib/push/push-client';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false,
    define: { 'import.meta.env.VITE_VAPID_PUBLIC_KEY': JSON.stringify('B' + 'a'.repeat(86)) }, logLevel: 'silent' });
  const modulo = { exports: {} };
  const ordem = [], feitos = [], enviado = [];
  const inscricao = { endpoint: 'https://push.exemplo/1', getKey: () => new Uint8Array([1, 2]).buffer, unsubscribe: async () => true };
  const reg = { pushManager: { getSubscription: async () => inscricao, subscribe: async () => inscricao } };
  const navigator = { serviceWorker: { getRegistration: async () => reg, ready: Promise.resolve(reg) } };
  const Notification = { permission: 'granted', requestPermission: async () => { ordem.push('permissao'); return 'granted'; } };
  new Function('module', 'exports', 'require', 'navigator', 'window', 'Notification', saida.outputFiles[0].text)(
    modulo, modulo.exports, () => ({}), navigator, { PushManager: 1, Notification }, Notification);
  const { ligarPush, desligarPush } = modulo.exports;
  const filtro = tabela => ({ eq() { return this; }, is() { return this; }, then: ok => ok({ error: null }), tabela });
  const client = { from: tabela => ({
    upsert: async linha => { feitos.push([tabela, 'upsert', (linha[0] ?? linha).user_id]); enviado.push(linha); return { error: null }; },
    delete: () => { feitos.push([tabela, 'delete']); return filtro(tabela); },
  }) };
  const conta = async () => { ordem.push('conta'); return { client, userId: 'u1' }; };
  await ligarPush(conta, () => ({ avisos: [{ disparaEm: '2026-12-09T08:00:00.000Z' }], rotas: { '2026-12-09T08:00:00.000Z': '/mare' } }));
  assert.equal(ordem[0], 'permissao');
  assert.deepEqual(feitos, [['push_assinaturas', 'upsert', 'u1'], ['push_avisos', 'delete'], ['push_avisos', 'upsert', 'u1']]);
  assert.doesNotMatch(JSON.stringify(enviado), /mare/, 'a tela do aviso não vai ao servidor');
  await desligarPush(conta);
  assert.deepEqual(feitos.at(-1), ['push_assinaturas', 'delete']);
  await assert.rejects(ligarPush(null, () => ({ avisos: [], rotas: {} })), /Entre na sua conta/);
});
