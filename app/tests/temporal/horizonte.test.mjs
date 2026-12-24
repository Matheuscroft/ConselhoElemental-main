import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const raiz = fileURLToPath(new URL('../../', import.meta.url));
const { outputFiles } = await build({
  stdin: { contents: `export * from './src/lib/temporal/horizonte'; export { solAPino } from './src/lib/temporal/ciclo-do-ano'; export { luzDaHora } from './src/components/cycles/ceu/estacao-no-dia'; export * from './src/lib/temporal/lugares-da-lua'; export { vistaDaLua } from './src/lib/temporal/lua-no-tempo'; export { proximaFase } from './src/lib/temporal/ciclo-lunar';`, resolveDir: raiz, loader: 'ts' },
  bundle: true, format: 'esm', platform: 'neutral', mainFields: ['module', 'main'], alias: { '@': `${raiz}src` }, write: false,
});
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].text).toString('base64')}`);
const RECIFE = { id: 'recife', name: 'Recife', latitude: -8.0476, longitude: -34.877, elevation: 7, timeZone: 'America/Recife' }, MINUTO = 60_000, DIA = 864e5;
const perto = (a, b, minutos, dito) => assert.ok(Math.abs(a - b) < minutos * MINUTO, `${dito}: ${new Date(a).toISOString()} x ${new Date(b).toISOString()}`);

test('o Sol da véspera de Natal nasce e se põe em Recife na hora certa', () => {
  const { nasce, poe } = m.passagemNoCeu('sol', m.meioDiaNaCidade(Date.parse('2026-12-24T09:00:00-03:00'), RECIFE), RECIFE);
  perto(nasce, Date.parse('2026-12-24T05:01:00-03:00'), 2, 'nasce'); perto(poe, Date.parse('2026-12-24T17:36:00-03:00'), 2, 'se põe');
  assert.equal(m.horaNaCidade(nasce, RECIFE), '05:01');
});

test('a duração do dia bate com a conta pela declinação do Sol', () => {
  const RAD = Math.PI / 180;
  for (const latitude of [-23.55, -8.05, 0, 51.5]) for (let mes = 0; mes < 12; mes++) {
    const meioDia = Date.UTC(2027, mes, 21, 12), lugar = { latitude, longitude: 0, elevation: 0 }, { nasce, poe } = m.passagemNoCeu('sol', meioDia, lugar), alto = m.solAPino(meioDia) * RAD, phi = latitude * RAD;
    const horas = Math.acos((Math.sin(-.833 * RAD) - Math.sin(phi) * Math.sin(alto)) / (Math.cos(phi) * Math.cos(alto))) / RAD / 7.5;
    assert.ok(Math.abs((poe - nasce) / 36e5 - horas) < .05, `${latitude} mês ${mes + 1}`);
  }
});

test('a passagem contém o instante quando o astro está no céu; senão, é a próxima', () => {
  for (const astro of ['sol', 'lua']) for (let hora = 0; hora < 60 * 24; hora += 17.3) {
    const quando = Date.parse('2026-12-01T00:00:00Z') + hora * 36e5, { nasce, poe } = m.passagemNoCeu(astro, quando, RECIFE), altura = m.alturaNoCeu(astro, quando, RECIFE);
    assert.ok(nasce < poe && poe > quando && poe - nasce > 10 * 36e5 && poe - nasce < 14 * 36e5, `${astro} ${hora}`);
    if (Math.abs(altura) > 2) assert.equal(altura > 0, nasce <= quando, `${astro} ${hora}: ${altura.toFixed(1)}°`);
    assert.ok(nasce - quando < 1.1 * DIA, `${astro} ${hora}`);
  }
});

test('perto do polo, onde o Sol não se põe no verão, não há passagem', () => {
  assert.equal(m.passagemNoCeu('sol', Date.parse('2026-06-21T12:00:00Z'), { latitude: 80, longitude: 0, elevation: 0 }), null);
});

test('o meio-dia é o do relógio da cidade, no mesmo dia dela', () => {
  for (const timeZone of ['America/Recife', 'Asia/Tokyo', 'UTC']) for (let hora = 0; hora < 24; hora += 1.7) {
    const quando = Date.parse('2027-03-10T00:20:00Z') + hora * 36e5, meio = m.meioDiaNaCidade(quando, { timeZone }), dia = x => new Date(x).toLocaleDateString('en-CA', { timeZone });
    assert.equal(m.horaNaCidade(meio, { timeZone }), '12:00'); assert.equal(dia(meio), dia(quando));
  }
});

test('a luz da ilha acompanha a hora de Recife', () => {
  const luz = hora => m.luzDaHora(Date.parse(`2026-12-24T${hora}:00-03:00`), RECIFE);
  const meioDia = luz('11:30'), poente = luz('17:33'), noite = luz('23:40'), madrugada = luz('03:00');
  assert.ok(meioDia.dia === 1 && meioDia.poente < .01); assert.ok(poente.poente > .85 && poente.dia > .4 && poente.dia < .9);
  for (const escuro of [noite, madrugada]) assert.ok(escuro.dia === 0 && escuro.poente < .01);
  assert.equal(noite.lua, true); assert.equal(meioDia.lua, false); // é noite de Lua Cheia
});

test('os lugares da Lua caem no disco e trocam de lado com o hemisfério', () => {
  const crescente = m.proximaFase(Date.parse('2026-12-10T00:00:00Z'), 1), cheia = m.proximaFase(crescente, 2), nova = m.proximaFase(cheia, 0), lugar = id => m.LUGARES_DA_LUA.find(item => item.id === id);
  assert.equal(new Set(m.LUGARES_DA_LUA.map(item => item.id)).size, m.LUGARES_DA_LUA.length);
  for (const item of m.LUGARES_DA_LUA) {
    assert.ok(item.fato.length <= 110 && !item.fato.includes('—'), item.id);
    for (let dia = 0; dia < 30; dia++) {
      const vista = m.vistaDaLua(new Date(crescente + dia * DIA)), norte = m.noDisco(item, vista, false), sul = m.noDisco(item, vista, true);
      assert.ok(Math.hypot(norte.x, norte.y) < .97, item.id);
      assert.ok(Math.abs(norte.x + sul.x) + Math.abs(norte.y + sul.y) < 1e-9 && norte.luz === sul.luz, item.id);
    }
    assert.ok(m.noDisco(item, m.vistaDaLua(new Date(cheia)), true).luz > .3, `${item.id} aceso na Cheia`);
    assert.ok(m.noDisco(item, m.vistaDaLua(new Date(nova)), true).luz < -.3, `${item.id} apagado na Nova`);
  }
  const quarto = m.vistaDaLua(new Date(crescente)), crises = m.noDisco(lugar('crises'), quarto, false), tormentas = m.noDisco(lugar('tormentas'), quarto, false);
  assert.ok(crises.x > .6 && crises.y > .1 && crises.luz > .5); assert.ok(tormentas.x < -.6 && tormentas.luz < -.5);
});
