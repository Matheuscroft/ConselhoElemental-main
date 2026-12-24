import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { build } from 'esbuild';

// O momento e a afinidade (ADR-031, fase 7): convite, sem condição, sem ponto e sem porcentagem.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/momento'; export * from './src/lib/altar/afinidade'; export { CAMINHOS } from './src/lib/altar/caminhos'; export { deslocamentoEm } from './src/lib/astrologia/fuso';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, external: ['astronomy-engine'], alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, createRequire(import.meta.url));
const lib = mod.exports;
const recife = { latitude: -8.0476, longitude: -34.877 }, fuso = instante => lib.deslocamentoEm(instante.getTime(), 'America/Recife') / 60_000;
const dia = (texto, lugar = recife, desloc = fuso) => lib.diaPlanetario(new Date(texto), lugar, desloc);

test('24/12/2026 é quinta, de Júpiter, com o sol de Recife', () => {
  const quinta = dia('2026-12-24T15:00:00Z');
  assert.equal(quinta.planeta.id, 'jupiter');
  assert.equal(lib.planetaDoDia('2026-12-24').id, 'jupiter');
  // Fim de dezembro em Recife: nasce por volta das 5h05 e se põe por volta das 17h35 (UTC-3).
  const minutos = data => (data.getUTCHours() * 60 + data.getUTCMinutes() + 1440 - 180) % 1440;
  assert.ok(Math.abs(minutos(quinta.horas[0].inicio) - 305) < 12, String(minutos(quinta.horas[0].inicio)));
  assert.ok(Math.abs(minutos(quinta.horas[12].inicio) - 1055) < 12, String(minutos(quinta.horas[12].inicio)));
});

test('são 24 horas seguidas, 12 claras e 12 escuras, e no verão a clara é mais longa', () => {
  const { horas } = dia('2026-12-24T15:00:00Z');
  assert.equal(horas.length, 24);
  assert.equal(horas.filter(hora => hora.clara).length, 12);
  for (let i = 1; i < 24; i++) assert.equal(horas[i].inicio.getTime(), horas[i - 1].fim.getTime());
  assert.ok(horas[0].fim - horas[0].inicio > horas[12].fim - horas[12].inicio);
});

test('a primeira hora é do planeta do dia, segue a ordem caldaica e cai certo no dia seguinte', () => {
  const ordem = ['jupiter', 'marte', 'sol', 'venus', 'mercurio', 'lua', 'saturno'];
  assert.deepEqual([...dia('2026-12-24T15:00:00Z').horas].map(hora => hora.planeta.id), Array.from({ length: 24 }, (_, i) => ordem[i % 7]));
  for (let n = 20; n < 27; n++) {
    const um = dia(`2026-12-${n}T15:00:00Z`), outro = dia(`2026-12-${n + 1}T15:00:00Z`);
    assert.equal(um.horas[0].planeta.id, um.planeta.id);
    // A 25ª hora é a primeira do outro dia: a ordem dos dias da semana nasce daqui.
    assert.equal(ordem[(ordem.indexOf(um.horas[23].planeta.id) + 1) % 7], outro.planeta.id);
  }
});

test('antes de o sol nascer ainda é o dia do planeta anterior', () => {
  const madrugada = new Date('2026-12-24T06:00:00Z'), dela = dia(madrugada);
  assert.equal(dela.planeta.id, 'mercurio');
  assert.equal(lib.horaEm(dela, madrugada).clara, false);
  assert.ok(lib.horaEm(dela, madrugada).fim > madrugada);
});

test('onde o sol não nasce, não há hora planetária', () => {
  assert.equal(dia('2026-12-24T12:00:00Z', { latitude: 78.2, longitude: 15.6 }, () => 60), null);
});

test('a tendência é o elemento que mais aparece; com tudo igual, nenhum', () => {
  assert.deepEqual([...lib.tendenciaDoMapa({ fogo: 10, terra: 20, ar: 5, agua: 30 })], ['agua']);
  assert.deepEqual([...lib.tendenciaDoMapa({ fogo: 30, terra: 20, ar: 5, agua: 30 })], ['agua', 'fogo']);
  assert.deepEqual([...lib.tendenciaDoMapa({ fogo: 9, terra: 9, ar: 9, agua: 9 })], []);
  assert.doesNotMatch(JSON.stringify(lib.TENDENCIAS), /%|\d|chance|nunca|incapaz/i);
});

test('a prática só aparece com cinco registros, e a Água de todo ritual não encobre o outro elemento', () => {
  const feito = (...elementos) => ({ kind: 'feito', elementos });
  assert.deepEqual([...lib.elementosPraticados(Array(4).fill(feito('agua', 'fogo')))], []);
  assert.deepEqual([...lib.elementosPraticados([...Array(4).fill(feito('agua', 'fogo')), feito('agua')])], ['fogo']);
  assert.deepEqual([...lib.elementosPraticados([...Array(4).fill(feito('agua', 'fogo')), { ...feito('agua'), apagado: true }])], []);
  assert.deepEqual([...lib.elementosPraticados(Array(5).fill(feito('agua')))], ['agua']);
});

test('todo caminho citado num título existe, e nenhum título é de cargo recebido', () => {
  const nomes = new Set([...lib.CAMINHOS].map(item => item.nome));
  for (const titulo of lib.TITULOS) for (const nome of titulo.caminhos) assert.ok(nomes.has(nome), `${titulo.id}: ${nome}`);
  assert.doesNotMatch(JSON.stringify(lib.TITULOS.map(titulo => [titulo.masculino, titulo.feminino])), /xam|paj|m[ãa]e|pai|babal|ogã|padre|pastor|monge|rabin/i);
  assert.ok(![...lib.TITULOS].some(titulo => titulo.caminhos.some(nome => ['Candomblé', 'Umbanda', 'Pajelança', 'Xamanismo'].includes(nome))));
});

test('pode haver vários títulos, na forma do mago; sem mago, as duas; sem caminho, nenhum', () => {
  const de = nome => ({ catalogo: [...lib.CAMINHOS].find(item => item.nome === nome).id });
  assert.deepEqual([...lib.titulosDe([de('Wicca'), de('Benzimento')], true, 'feminino')], ['Bruxa', 'Benzedeira', 'Oraculista']);
  assert.deepEqual([...lib.titulosDe([de('Wicca'), de('Alquimia ocidental')], false)], ['Bruxa ou bruxo', 'Alquimista']);
  assert.deepEqual([...lib.titulosDe([{ catalogo: undefined }], false, 'masculino')], []);
});
