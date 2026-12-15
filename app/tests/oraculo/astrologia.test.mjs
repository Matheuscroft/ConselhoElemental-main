import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// Oráculo (ADR-014), fase 3: as correspondências da Golden Dawn, conferidas no Book T em 14/12/2026.
const out = await build({ stdin: { contents: `export * from './src/lib/oraculo/astrologia'; export * from './src/lib/oraculo/cartas'; export { calcularMapa } from './src/lib/astrologia/mapa';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { decanatoDe, trunfoDoSigno, astrologiaDaCarta, cartaPorId, CARTAS, calcularMapa, cartasDoMapa, decanatoDoSol } = mod.exports;

// A tabela dos decanatos do Book T, na ordem em que ele a dá (começa no primeiro decanato de Leão).
const BOOK_T = `5 Wands Saturn Leo|6 Wands Jupiter Leo|7 Wands Mars Leo|8 Pentacles Sun Virgo|9 Pentacles Venus Virgo|10 Pentacles Mercury Virgo|
2 Swords Moon Libra|3 Swords Saturn Libra|4 Swords Jupiter Libra|5 Cups Mars Scorpio|6 Cups Sun Scorpio|7 Cups Venus Scorpio|
8 Wands Mercury Sagittarius|9 Wands Moon Sagittarius|10 Wands Saturn Sagittarius|2 Pentacles Jupiter Capricorn|3 Pentacles Mars Capricorn|4 Pentacles Sun Capricorn|
5 Swords Venus Aquarius|6 Swords Mercury Aquarius|7 Swords Moon Aquarius|8 Cups Saturn Pisces|9 Cups Jupiter Pisces|10 Cups Mars Pisces|
2 Wands Mars Aries|3 Wands Sun Aries|4 Wands Venus Aries|5 Pentacles Mercury Taurus|6 Pentacles Moon Taurus|7 Pentacles Saturn Taurus|
8 Swords Jupiter Gemini|9 Swords Mars Gemini|10 Swords Sun Gemini|2 Cups Venus Cancer|3 Cups Mercury Cancer|4 Cups Moon Cancer`;
const NAIPE = { Wands: 'paus', Cups: 'copas', Swords: 'espadas', Pentacles: 'ouros' };
const PLANETA = { Saturn: 'Saturno', Jupiter: 'Júpiter', Mars: 'Marte', Sun: 'Sol', Venus: 'Vênus', Mercury: 'Mercúrio', Moon: 'Lua' };
const SIGNO = ['Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces'];

test('os 36 decanatos batem com a tabela do Book T, carta por carta', () => {
  const linhas = BOOK_T.split(/\|\s*/).filter(Boolean);
  assert.equal(linhas.length, 36);
  const vistos = new Set();
  linhas.forEach((linha, i) => {
    const [numero, naipe, planeta, signo] = linha.trim().split(' ');
    const s = SIGNO.indexOf(signo), decanato = i % 3;
    const d = decanatoDe(s * 30 + decanato * 10 + 5);
    assert.equal(d.carta.id, `${NAIPE[naipe]}-${numero.padStart(2, '0')}`, linha);
    assert.equal(d.planeta, PLANETA[planeta], linha);
    assert.equal(d.signo, s, linha);
    assert.equal(d.decanato, decanato + 1, linha);
    vistos.add(d.carta.id);
  });
  assert.equal(vistos.size, 36, 'cada carta de 2 a 10 tem um decanato só');
});

test('bordas: 0° é o começo de Áries, 359,9° é o fim de Peixes, e a volta continua', () => {
  assert.equal(decanatoDe(0).carta.id, 'paus-02');
  assert.equal(decanatoDe(9.99).carta.id, 'paus-02');
  assert.equal(decanatoDe(10).carta.id, 'paus-03');
  assert.equal(decanatoDe(359.9).carta.id, 'copas-10');
  assert.equal(decanatoDe(-0.1).carta.id, 'copas-10');
  assert.equal(decanatoDe(370).carta.id, 'paus-03');
});

test('os 22 trunfos com o atributo do Book T', () => {
  const esperado = { louco: 'Ar', mago: 'Mercúrio', sacerdotisa: 'Lua', imperatriz: 'Vênus', imperador: 'Áries', hierofante: 'Touro', enamorados: 'Gêmeos',
    carro: 'Câncer', forca: 'Leão', eremita: 'Virgem', 'roda-da-fortuna': 'Júpiter', justica: 'Libra', enforcado: 'Água', morte: 'Escorpião', temperanca: 'Sagitário',
    diabo: 'Capricórnio', torre: 'Marte', estrela: 'Aquário', lua: 'Peixes', sol: 'Sol', julgamento: 'Fogo e Espírito', mundo: 'Saturno e Terra' };
  for (const [id, atributo] of Object.entries(esperado)) assert.equal(astrologiaDaCarta(cartaPorId(`maior-${id}`)), atributo, id);
  assert.equal(trunfoDoSigno(125).id, 'maior-forca', 'Leão');
  assert.equal(trunfoDoSigno(345).id, 'maior-lua', 'Peixes');
});

test('na ficha: o decanato das cartas de 2 a 10; ases e figuras ficam sem', () => {
  assert.equal(astrologiaDaCarta(cartaPorId('paus-02')), 'Marte em Áries, 1º decanato (0° a 10°)');
  assert.equal(astrologiaDaCarta(cartaPorId('copas-10')), 'Marte em Peixes, 3º decanato (20° a 30°)');
  assert.equal(astrologiaDaCarta(cartaPorId('ouros-08')), 'Sol em Virgem, 1º decanato (0° a 10°)');
  assert.equal(astrologiaDaCarta(cartaPorId('espadas-01')), null);
  assert.equal(astrologiaDaCarta(cartaPorId('copas-14')), null);
  const comAtributo = CARTAS.filter(carta => astrologiaDaCarta(carta));
  assert.equal(comAtributo.length, 22 + 36);
});

test('o Sol de hoje: em 14/12/2026, perto de 22° de Sagitário, é o 10 de Paus (Saturno)', () => {
  const d = decanatoDoSol(new Date('2026-12-14T15:00:00Z'));
  assert.equal(d.nomeDoSigno, 'Sagitário');
  assert.equal(d.carta.id, 'paus-10');
  assert.equal(d.planeta, 'Saturno');
});

test('as cartas do mapa: com a hora, Sol, Lua e Ascendente com o decanato; sem a hora, a Lua só no signo', () => {
  const comHora = calcularMapa('1990-08-08', { hora: '14:30', cidade: { nome: 'São Paulo', latitude: -23.55, longitude: -46.63, fuso: 'America/Sao_Paulo' } });
  const pontos = cartasDoMapa(comHora);
  assert.deepEqual(pontos.map(p => p.ponto), ['sol', 'lua', 'ascendente']);
  assert.equal(pontos[0].signo, 'Leão');
  assert.equal(pontos[0].trunfos[0].id, 'maior-forca');
  assert.equal(pontos[0].decanatos.length, 1);
  assert.equal(pontos[0].decanatos[0].carta.id, 'paus-06', '15° de Leão: Júpiter em Leão');
  assert.equal(pontos[1].decanatos.length, 1);

  const semHora = cartasDoMapa(calcularMapa('1990-08-08', { semHora: true }));
  assert.deepEqual(semHora.map(p => p.ponto), ['sol', 'lua'], 'sem a hora não há Ascendente');
  assert.deepEqual(semHora[1].decanatos, [], 'a Lua anda 13° num dia: o decanato fica sem dizer');
  assert.ok(semHora[1].trunfos.length >= 1);
});

test('sem a hora, perto da troca de decanato, o Sol mostra os dois', () => {
  // Em 2026, o Sol entra no 2º decanato de Leão (10°) por volta de 2 de agosto.
  const dias = ['2026-07-31', '2026-08-01', '2026-08-02', '2026-08-03', '2026-08-04'].map(dia => cartasDoMapa(calcularMapa(dia, { semHora: true }))[0].decanatos.map(d => d.carta.id));
  assert.ok(dias.some(ids => ids.length === 2 && ids.includes('paus-05') && ids.includes('paus-06')), JSON.stringify(dias));
  assert.ok(dias.every(ids => ids.length <= 2));
});
