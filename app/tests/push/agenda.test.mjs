import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { build } from 'esbuild';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';
import { loadComponent } from '../elemental/load-component.mjs';

const { montarAgenda } = loadComponent('src/lib/push/agenda.ts');
const { avisosDeAgua, lerLembreteDeAgua } = loadComponent('src/lib/push/agua.ts');
const { avisosDoSantuario } = loadComponent('src/lib/push/santuario.ts');
const { recadosPadrao } = loadComponent('src/lib/recados/dispensas.ts');
const { serviceWorkerSource } = loadComponent('src/lib/offline/service-worker-source.ts');
const locais = lista => lista.map(a => { const d = new Date(a.disparaEm); return `${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; });

test('a agenda junta os módulos em ordem, sem repetir o instante, e guarda a tela de cada um', () => {
  const a = { disparaEm: '2026-12-25T08:00:00.000Z' }, b = { disparaEm: '2026-12-25T09:00:00.000Z' };
  const agenda = montarAgenda([{ rota: '/mare', avisos: [b] }, { rota: '/botica', avisos: [a, b] }]);
  assert.deepEqual(agenda.avisos, [a, b]);
  assert.deepEqual(agenda.rotas, { [a.disparaEm]: '/botica', [b.disparaEm]: '/santuario' }, 'dois módulos no mesmo minuto abrem o Santuário');
  assert.deepEqual(montarAgenda([{ rota: '/mare', avisos: [b, a] }], 1), { avisos: [a], rotas: { [a.disparaEm]: '/mare' } });
});

test('água: conta do último gole, para quando a meta foi batida e volta no dia seguinte', () => {
  const lembrete = { de: '08:00', ate: '12:00', cada: 90 }, agora = new Date(2026, 11, 24, 9, 0), gole = new Date(2026, 11, 24, 8, 40, 30).getTime();
  assert.deepEqual(locais(avisosDeAgua(lembrete, agora, { ultimo: null, bateu: false }, 24)), ['24 09:30', '24 11:00', '25 08:00']);
  assert.deepEqual(locais(avisosDeAgua(lembrete, agora, { ultimo: gole, bateu: false }, 24)), ['24 10:10', '24 11:40', '25 08:00']);
  assert.deepEqual(locais(avisosDeAgua(lembrete, agora, { ultimo: gole, bateu: true }, 24)), ['25 08:00']);
  assert.deepEqual(avisosDeAgua(null, agora, { ultimo: null, bateu: false }), []);
  assert.equal(lerLembreteDeAgua(), null, 'desligado por padrão');
});

test('água: um período que passa da meia-noite segue até o fim dele', () => {
  const noite = { de: '22:00', ate: '02:00', cada: 120 };
  assert.deepEqual(locais(avisosDeAgua(noite, new Date(2026, 11, 24, 23, 0), { ultimo: null, bateu: false }, 24)), ['25 00:00', '25 02:00', '25 22:00']);
});

test('Santuário: avisa só no dia em que algo pede atenção, e respeita módulo desligado', () => {
  const agora = new Date(2026, 11, 24, 10, 0), opcoes = { nomes: false, hemisferio: 'south' };
  const base = { tasks: [], habits: [], user: {}, metasDoCeu: [], mares: [], cofreItens: [], cofreLancamentos: [], lacosItens: [], lacosMomentos: [] };
  const dias = (estado, gravado = recadosPadrao()) => locais(avisosDoSantuario('09:00', agora, { ...base, ...estado }, opcoes, gravado));
  const vazio = dias({});
  const tasks = [{ id: 't', title: 'Segredo', isCompleted: false, dueDate: '2026-12-26', scheduledDate: '2026-12-26' }];
  const com = dias({ tasks });
  assert.ok(com.length > vazio.length && com.includes('26 09:00') && !vazio.includes('26 09:00'), JSON.stringify({ com, vazio }));
  assert.deepEqual(dias({ tasks }, { ...recadosPadrao(), desligados: ['nucleo'] }), vazio);
});

const aoAvisar = async rotas => {
  const handlers = new Map(), mostradas = [];
  const self = { location: { origin: 'https://app.test' }, addEventListener: (tipo, fn) => handlers.set(tipo, fn), registration: { showNotification: async (_, opcoes) => { mostradas.push(opcoes.data.destino); } }, clients: {} };
  const caches = { open: async () => ({ match: async () => rotas && { json: async () => rotas } }) };
  vm.runInContext(serviceWorkerSource('v1', []), vm.createContext({ self, caches, URL, Date, setTimeout, clearTimeout, fetch: async () => ({}), Request: class {} }));
  let espera; handlers.get('push')({ data: { json: () => ({}) }, waitUntil: p => { espera = p; } }); await espera;
  return mostradas[0];
};
test('o toque abre a tela do aviso que acabou de vencer, e nunca um endereço de fora', async () => {
  const em = minutos => new Date(Date.now() + minutos * 60000).toISOString();
  assert.equal(await aoAvisar({ [em(-20)]: '/botica', [em(-1)]: '/mare', [em(60)]: '/repouso' }), '/mare');
  assert.equal(await aoAvisar({ [em(-120)]: '/botica' }), '/', 'um aviso antigo não escolhe a tela');
  assert.equal(await aoAvisar({ [em(-1)]: '//mal.example' }), '/');
  assert.equal(await aoAvisar(null), '/');
});

test('o servidor só envia para os serviços dos navegadores', async () => {
  const { outputFiles } = await build({ entryPoints: ['supabase/functions/send-push/destinos.ts'], bundle: true, write: false, format: 'esm' });
  const { destinoConhecido } = await import(`data:text/javascript,${encodeURIComponent(outputFiles[0].text)}`);
  for (const bom of ['https://fcm.googleapis.com/fcm/send/x', 'https://web.push.apple.com/x', 'https://updates.push.services.mozilla.com/wpush/v2/x', 'https://wns2-by3p.notify.windows.com/w/?token=x']) assert.ok(destinoConhecido(bom), bom);
  for (const mau of ['http://fcm.googleapis.com/x', 'https://fcm.googleapis.com.mal.example/x', 'https://malpush.apple.com/x', 'https://127.0.0.1/x', 'https://fcm.googleapis.com:8080/x', 'x']) assert.ok(!destinoConhecido(mau), mau);
});

test('banco: cada pessoa só vê os próprios avisos, a agenda inteira de três aparelhos cabe, e há um teto', async () => {
  const db = await createAccountDatabase();
  try {
    const ana = '11111111-1111-4111-8111-111111111111', bia = '22222222-2222-4222-8222-222222222222';
    await db.query('insert into auth.users(id) values ($1),($2)', [ana, bia]);
    await db.exec('grant select,insert,update,delete on public.push_assinaturas, public.push_avisos to authenticated');
    const assinar = (quem, n) => userQuery(db, quem, "insert into public.push_assinaturas(user_id,endpoint,p256dh,auth) values ($1,$2,'k','a')", [quem, `https://fcm.googleapis.com/${n}`]);
    const encher = (quem, n, quantos) => userQuery(db, quem, "insert into public.push_avisos(user_id,endpoint,dispara_em) select $1,$2,now()+make_interval(mins=>g) from generate_series(1,$3::int) g on conflict (endpoint,dispara_em) do nothing", [quem, `https://fcm.googleapis.com/${n}`, quantos]);
    for (const n of [1, 2, 3]) { await assinar(ana, n); await encher(ana, n, 96); }
    assert.equal((await userQuery(db, ana, 'select count(*)::int n from public.push_avisos')).rows[0].n, 288);
    assert.equal((await userQuery(db, bia, 'select count(*)::int n from public.push_avisos')).rows[0].n, 0);
    await assert.rejects(encher(bia, 1, 1).then(() => assinar(bia, 1)), 'a assinatura de um aparelho tem um dono só');
    await assinar(ana, 4);
    await assert.rejects(encher(ana, 4, 300), /Muitos avisos pendentes/);
  } finally { await db.close(); }
});
