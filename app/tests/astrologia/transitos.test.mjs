import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { REFERENCIA } from './referencia.mjs';

// ADR-013, fase 2: trânsitos sobre um mapa fictício, com início, picos e fim.
const out = await build({
  stdin: { contents: ['astros', 'aspectos', 'mapa', 'transitos', 'zodiaco'].map(m => `export * from './src/lib/astrologia/${m}';`).join('\n'), resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent',
});
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { ASTROS, ASPECTOS, DIAS_ADIANTE, ORBE_DE_TRANSITO, calcularMapa, diferenca, longitudeDe, longitudeEm, pontosNatais, transitosDe, volta } = mod.exports;

const caso = REFERENCIA[0];
const mapa = calcularMapa(caso.nascimento, { hora: caso.hora, cidade: caso.cidade });
const agora = new Date('2027-01-15T12:00:00Z');
const lista = transitosDe(mapa, agora);
const DIA = 86_400_000;

const corpo = id => ASTROS.find(a => a.id === id).corpo;
/** Distância do aspecto num instante, direto das posições. */
const distancia = (t, quando) => {
  const ponto = pontosNatais(mapa).find(p => p.id === t.ponto).longitude;
  const separacao = Math.abs(diferenca(longitudeEm(t.astro, quando), ponto));
  return Math.abs(separacao - ASPECTOS[t.tipo].angulo);
};

test('nos picos o aspecto é exato; no começo e no fim está no limite da tolerância', () => {
  assert.ok(lista.length > 5);
  for (const t of lista) {
    assert.ok(t.picos.length >= 1, t.chave);
    for (const pico of t.picos) assert.ok(distancia(t, pico.quando) < (pico.exato ? 0.03 : ORBE_DE_TRANSITO), `${t.chave}: ${distancia(t, pico.quando)}`);
    for (const borda of [t.inicio, t.fim]) if (borda) assert.ok(Math.abs(distancia(t, borda) - ORBE_DE_TRANSITO) < 0.05, `${t.chave}: ${distancia(t, borda)}`);
  }
});

test('só entra o que está em curso ou começa nos próximos dias, e a Lua não transita', () => {
  for (const t of lista) {
    assert.notEqual(t.astro, 'lua');
    assert.ok(!t.fim || t.fim >= agora, t.chave);
    if (t.situacao === 'adiante') {
      assert.ok(t.inicio > agora && t.inicio - agora <= DIAS_ADIANTE * DIA, t.chave);
      assert.equal(t.orbe, null);
    } else if (t.orbe !== null) assert.ok(Math.abs(distancia(t, agora) - t.orbe) < 1e-6);
  }
  assert.equal(new Set(lista.map(t => `${t.chave}-${t.inicio?.getTime()}`)).size, lista.length);
});

test('nenhum aspecto dentro da tolerância hoje fica de fora', () => {
  for (const { id } of ASTROS.filter(a => a.id !== 'lua')) {
    for (const ponto of pontosNatais(mapa)) {
      for (const [tipo, { angulo }] of Object.entries(ASPECTOS)) {
        if (Math.abs(Math.abs(diferenca(longitudeDe(corpo(id), agora), ponto.longitude)) - angulo) > ORBE_DE_TRANSITO - 0.02) continue;
        assert.ok(lista.some(t => t.astro === id && t.ponto === ponto.id && t.tipo === tipo), `${id} ${tipo} ${ponto.id}`);
      }
    }
  }
});

test('um astro que vai e volta dá um trânsito só, com três picos', () => {
  // O ponto fictício fica no meio do trecho que Saturno percorre três vezes.
  const saturno = corpo('saturno');
  let anterior = longitudeDe(saturno, agora);
  const viradas = [];
  let recuando = null;
  for (let dia = 1; dia < 800 && viradas.length < 2; dia += 1) {
    const atual = longitudeDe(saturno, new Date(agora.getTime() + dia * DIA));
    const agoraRecua = diferenca(atual, anterior) < 0;
    if (recuando !== null && agoraRecua !== recuando) viradas.push({ dia, longitude: anterior });
    recuando = agoraRecua;
    anterior = atual;
  }
  assert.equal(viradas.length, 2);
  const meio = volta(viradas[0].longitude + diferenca(viradas[1].longitude, viradas[0].longitude) / 2);
  const ficticio = { ...mapa, angulos: null, astros: mapa.astros.map(a => a.id === 'sol' ? { ...a, longitude: meio } : a) };
  const quando = new Date(agora.getTime() + ((viradas[0].dia + viradas[1].dia) / 2) * DIA);
  const achados = transitosDe(ficticio, quando).filter(t => t.astro === 'saturno' && t.ponto === 'sol' && t.tipo === 'conjuncao');
  assert.equal(achados.length, 1);
  assert.equal(achados[0].picos.filter(p => p.exato).length, 3);
});

test('sem a hora, a Lua, o Ascendente e o Meio do Céu ficam de fora', () => {
  const semHora = calcularMapa(caso.nascimento, { semHora: true });
  const pontos = pontosNatais(semHora).map(p => p.id);
  assert.equal(pontos.length, 11);
  assert.ok(['quiron', 'lilith'].every(id => pontos.includes(id)));
  const transitando = new Set(transitosDe(calcularMapa(REFERENCIA[0].nascimento, REFERENCIA[0]), new Date(Date.UTC(2026, 11, 14))).map(t => t.astro));
  assert.ok(transitando.has('quiron') && transitando.has('lilith'), 'Quíron e Lilith também transitam');
  for (const t of transitosDe(semHora, agora)) assert.ok(!['lua', 'ascendente', 'meioDoCeu'].includes(t.ponto));
});
