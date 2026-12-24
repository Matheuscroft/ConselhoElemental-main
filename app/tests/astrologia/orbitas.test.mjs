import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// ADR-013: as órbitas mostram o mesmo céu do Céu de hoje.
const out = await build({
  stdin: {
    contents: [
      "export * from './src/lib/astrologia/astros';", "export * from './src/lib/astrologia/zodiaco';", "export * from './src/lib/astrologia/ceu';",
      "export * from './src/lib/astrologia/orbitas';", "export * from './src/components/astrologia/orbitas-geometria';",
      "export { getZodiacIngresses } from './src/constants';", "export { nextLunarQuarters } from './src/components/temporal/celestial/lunar-presentation';",
    ].join('\n'), resolveDir: process.cwd(), loader: 'ts',
  },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent',
});
const carregar = () => {
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
  return mod.exports;
};
const m = carregar();

const DIA = 86_400_000;
const utc = (...a) => Date.UTC(...a);
/** A data no relógio de Brasília. */
const emBrasilia = ms => new Date(ms - 3 * 3_600_000).toISOString().slice(0, 10);

test('posição, signo e retrógrado são os do Céu de hoje', () => {
  for (const ms of [utc(1850, 4, 3), utc(2026, 11, 16, 12, 30), utc(2027, 0, 20), utc(2150, 7, 9)]) {
    for (const posicao of m.ceuEm(new Date(ms)).posicoes) {
      assert.equal(m.vistoDaTerra(posicao.id, ms).longitude, posicao.longitude, posicao.id);
      assert.equal(m.estaRetrogradoEm(posicao.id, ms), posicao.retrogrado && m.temRetrogrado(posicao.id), posicao.id);
      if (m.temRetrogrado(posicao.id)) assert.equal(m.trechoDe(posicao.id, ms).retrogrado, posicao.retrogrado, posicao.id);
    }
  }
});

test('o "agora" das órbitas é o instante do Céu de hoje', () => {
  const agora = new Date(utc(2026, 11, 16, 18, 4));
  assert.equal(m.instanteDoCeu(agora).getTime(), utc(2026, 11, 16, 18, 30));
});

test('Júpiter fica retrógrado de dezembro de 2026 a abril de 2027, de 27° a 17° de Leão', () => {
  const r = m.retrogradoDaVez('jupiter', utc(2026, 11, 1));
  assert.ok(['2026-12-12', '2026-12-13'].includes(emBrasilia(r.de)), emBrasilia(r.de));
  assert.ok(['2027-04-12', '2027-04-13'].includes(emBrasilia(r.ate)), emBrasilia(r.ate));
  const de = m.grauNoSigno(m.vistoDaTerra('jupiter', r.de).longitude);
  const ate = m.grauNoSigno(m.vistoDaTerra('jupiter', r.ate).longitude);
  assert.deepEqual([de.nome, Math.round(de.grau + de.minuto / 60), ate.nome, Math.round(ate.grau + ate.minuto / 60)], ['Leão', 27, 'Leão', 17]);
  // Durante ele, o retrógrado da vez é ele mesmo.
  assert.equal(m.retrogradoDaVez('jupiter', utc(2027, 1, 1)).de, r.de);
});

test('Marte fica retrógrado de 10 de janeiro a 1 de abril de 2027', () => {
  const r = m.retrogradoDaVez('marte', utc(2026, 11, 16));
  assert.equal(emBrasilia(r.de), '2027-01-10');
  assert.equal(emBrasilia(r.ate), '2027-04-01');
  assert.equal(m.retrogradosEntre('marte', utc(2026, 0, 1), utc(2028, 0, 1)).length, 1);
});

test('o Sol e a Lua não têm retrógrado', () => {
  for (const id of ['sol', 'lua']) {
    assert.equal(m.retrogradoDaVez(id, utc(2027, 0, 1)), null);
    assert.deepEqual(m.retrogradosEntre(id, utc(2027, 0, 1), utc(2029, 0, 1)), []);
  }
});

test('Plutão entra em Peixes em março de 2043', () => {
  const mudanca = m.proximaMudancaDeSigno('plutao', utc(2026, 11, 16));
  assert.equal(m.SIGNOS[mudanca.signo], 'Peixes');
  assert.equal(emBrasilia(mudanca.quando).slice(0, 7), '2043-03');
});

test('as mudanças de signo batem com as da lista do Céu de hoje', () => {
  const agora = new Date(utc(2026, 11, 16));
  const nomes = { Sol: 'sol', Lua: 'lua', 'Mercúrio': 'mercurio', 'Vênus': 'venus', Marte: 'marte' };
  const vistos = new Set();
  for (const item of m.getZodiacIngresses(agora, new Date(agora.getTime() + 30 * DIA))) {
    const [, nome] = item.name.match(/^Entrada de (.+) em /);
    const id = nomes[nome];
    if (!id || vistos.has(id)) continue;
    vistos.add(id);
    assert.ok(Math.abs(m.proximaMudancaDeSigno(id, agora.getTime()).quando - item.date.getTime()) < 5 * 60_000, item.name);
  }
  assert.ok(vistos.size >= 3, 'há mudanças a comparar');
});

test('a hora em que a Lua muda de signo não depende da hora em que se pergunta', () => {
  // Cada pergunta usa um módulo novo: a função guarda a última resposta.
  const minuto = hora => Math.floor(carregar().proximaMudancaDeSigno('lua', utc(2026, 11, 24) + hora * 3_600_000).quando / 60_000);
  assert.deepEqual([...new Set([3, 9.7, 17.2, 25.1, 38.9].map(minuto))], [utc(2026, 11, 25, 21, 12) / 60_000]);
});

test('a Lua cheia de 23 de dezembro de 2026 é às 22h28 de Brasília', () => {
  const cheia = m.nextLunarQuarters(new Date(utc(2026, 11, 16))).find(f => f.quarter === 2);
  assert.ok(Math.abs(cheia.at.getTime() - utc(2026, 11, 24, 1, 28)) < 60_000, cheia.at.toISOString());
  assert.equal(m.ondeALua(m.elongacaoDaLua(cheia.at.getTime())), 'Atrás da Terra, do lado oposto ao Sol');
});

test('a distância e as apsides da Lua ficam na faixa dela', () => {
  const agora = utc(2026, 11, 16);
  const km = m.vistoDaTerra('lua', agora).distancia * m.KM_PER_AU;
  assert.ok(km > 356_000 && km < 407_000);
  const apsides = m.apsidesDaLua(agora);
  assert.notEqual(apsides[0].maisLonge, apsides[1].maisLonge);
  assert.ok(apsides.every(a => a.quando > agora && a.km > 356_000 && a.km < 407_000));
});

test('em volta do Sol: cada órbita fecha, e a Terra fica do lado oposto ao Sol visto daqui', () => {
  for (const id of ['terra', 'mercurio', 'venus', 'marte', 'jupiter', 'saturno', 'urano', 'netuno', 'plutao']) {
    const { pontos } = m.orbitaDe(id);
    const [a, b] = [pontos[0], pontos.at(-1)];
    assert.ok(Math.hypot(a.x - b.x, a.y - b.y) / a.distancia < .03, `${id} fecha`);
  }
  const terra = m.emVoltaDoSol('terra', utc(2026, 11, 16));
  const daTerra = Math.atan2(-terra.y, -terra.x) * 180 / Math.PI;
  assert.ok(Math.abs(m.diferenca(daTerra, m.vistoDaTerra('sol', utc(2026, 11, 16)).longitude)) < .05);
});

test('Áries à esquerda e o zodíaco no sentido anti-horário', () => {
  assert.deepEqual(m.polar([100, 100], 0, 50).map(Math.round), [50, 100]);
  assert.deepEqual(m.polar([100, 100], 90, 50).map(Math.round), [100, 150]);
});

test('nomes não se sobrepõem nem saem do mapa, mesmo com os astros apertados no celular', () => {
  const nomes = ['Sol', 'Lua', 'Mercúrio', 'Vênus', 'Marte', 'Júpiter', 'Saturno', 'Urano', 'Netuno', 'Plutão'];
  const marcas = nomes.map((nome, i) => ({ id: nome, nome, x: 160 + 14 * (i % 4), y: 160 + 12 * Math.floor(i / 4), r: 6 }));
  const rotulos = m.posicionarNomes(marcas, 360, 360, new Map());
  assert.ok(rotulos.length >= 5, `${rotulos.length} nomes`);
  for (const [i, a] of rotulos.entries()) {
    assert.ok(a.caixa[0] >= 0 && a.caixa[2] <= 360 && a.caixa[1] >= 0 && a.caixa[3] <= 360, a.nome);
    for (const b of rotulos.slice(i + 1)) {
      assert.ok(a.caixa[0] >= b.caixa[2] || a.caixa[2] <= b.caixa[0] || a.caixa[1] >= b.caixa[3] || a.caixa[3] <= b.caixa[1], `${a.nome} × ${b.nome}`);
    }
  }
});

test('nada das órbitas toca pontos, XP ou Prana', async () => {
  const { readFile } = await import('node:fs/promises');
  for (const arquivo of ['src/lib/astrologia/orbitas.ts', 'src/pages/Orbitas.tsx', 'src/components/astrologia/OrbitasMapa.tsx', 'src/components/astrologia/OrbitasLeitura.tsx']) {
    const fonte = await readFile(arquivo, 'utf8');
    assert.doesNotMatch(fonte, /useAppStore|task-rewards|domain\/ledger|grantXp|addXp/, arquivo);
  }
});
