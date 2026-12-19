import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Ateliê (ADR-022), fase 4: evolução (fotos e links), ferramentas e a dança no Corpo trabalhado. Nada paga.
const out = await build({ stdin: { contents: `export * from './src/lib/atelie/tipos'; export * from './src/lib/atelie/ferramentas';
  export { contarCorpo, corpoVazio, PERFIL_DA_DANCA, NOME_DA_DANCA } from './src/lib/workout/corpo-trabalhado';
  export { dailyDateKey } from './src/lib/cycles/daily-tracking'; export { encodeCore, decodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const centavos = valor => Math.round(valor * 100);
const HOJE = lib.dailyDateKey(new Date());
const total = s => s().user.xp_fire + s().user.xp_earth + s().user.xp_water + s().user.xp_air;

function arte(tipo = 'desenho') {
  const f = fixture(), s = () => f.core.getState();
  const a = s().addArte({ nome: 'Desenho', tipo, situacao: 'praticando', esforco: 1 });
  f.core.setState(state => ({ atelieItens: state.atelieItens.map(item => item.kind === 'arte' ? { ...item, cadastro: '2026-01-01' } : item) }));
  return { f, s, arte: a };
}
const foto = `foto:${randomUUID()}/${randomUUID()}.jpg`;

test('evolução: foto e link numa obra, em ordem de data; só http(s) e foto do espaço privado; nada paga', () => {
  const { s, arte: a } = arte();
  const obra = s().addObra(a.id, { titulo: 'Retrato da vó' });
  const antes = total(s);
  const nova = s().addMidia(obra.id, { tipo: 'foto', dia: '2026-03-10', titulo: 'Segunda', ref: foto });
  s().addMidia(obra.id, { tipo: 'link', dia: '2026-02-01', titulo: 'Esboço', ref: 'https://exemplo.com/video' });
  s().addMidia(a.id, { tipo: 'link', dia: HOJE, ref: 'http://exemplo.com/a' });
  assert.deepEqual(lib.midiasDe(s().atelieItens, obra.id).map(m => m.dia), ['2026-02-01', '2026-03-10']);
  assert.equal(lib.midiasDe(s().atelieItens, a.id).length, 1, 'a mídia da arte fica à parte da da obra');
  assert.throws(() => s().addMidia(obra.id, { tipo: 'link', dia: HOJE, ref: 'javascript:alert(1)' }), /http/);
  assert.throws(() => s().addMidia(obra.id, { tipo: 'link', dia: HOJE, ref: 'texto solto' }), /http/);
  assert.throws(() => s().addMidia(obra.id, { tipo: 'foto', dia: HOJE, ref: 'https://x.com/a.jpg' }), /Foto inválida/);
  assert.throws(() => s().addMidia(obra.id, { tipo: 'foto', dia: HOJE, ref: 'foto:../../x' }), /Foto inválida/);
  assert.throws(() => s().addMidia(obra.id, { tipo: 'link', dia: '2999-01-01', ref: 'https://x.com' }), /até hoje/);
  assert.throws(() => s().addMidia('nada', { tipo: 'link', dia: HOJE, ref: 'https://x.com' }), /não encontrada/);
  assert.equal(centavos(total(s)), centavos(antes));
  s().removerMidia(nova.id);
  assert.equal(lib.midiasDe(s().atelieItens, obra.id).length, 1);
  assert.throws(() => s().removerMidia(nova.id), /não encontrado/);
});

test('tirar a obra ou a arte leva as mídias; a cópia de segurança guarda a referência da foto', () => {
  const { f, s, arte: a } = arte();
  const obra = s().addObra(a.id, { titulo: 'Paisagem' });
  s().addMidia(obra.id, { tipo: 'foto', dia: HOJE, ref: foto });
  const salvo = plain(f.core.persist.getOptions().partialize(s()));
  const volta = lib.decodeCore(plain(lib.encodeCore(salvo)));
  assert.equal(volta.atelieItens.find(i => i.kind === 'midia').ref, foto);
  s().removerObra(obra.id);
  assert.equal(s().atelieItens.some(i => i.kind === 'midia'), false);
  const outra = s().addObra(a.id, { titulo: 'Outra' });
  s().addMidia(outra.id, { tipo: 'link', dia: HOJE, ref: 'https://x.com' });
  s().addMidia(a.id, { tipo: 'link', dia: HOJE, ref: 'https://y.com' });
  s().removerArte(a.id);
  assert.equal(s().atelieItens.length, 0);
});

test('afinador: a nota mais próxima e os centésimos de semitom', () => {
  const la = lib.notaDaFrequencia(440);
  assert.deepEqual([la.nome, la.oitava, la.centavos], ['Lá', 4, 0]);
  const dó = lib.notaDaFrequencia(261.63);
  assert.deepEqual([dó.nome, dó.oitava, dó.centavos], ['Dó', 4, 0]);
  assert.ok(Math.abs(lib.notaDaFrequencia(450).centavos - 39) <= 1, '450 Hz fica ~39 centésimos acima do Lá');
  assert.ok(lib.notaDaFrequencia(430).centavos < 0);
  assert.equal(lib.notaDaFrequencia(442, 442).centavos, 0, 'Lá central ajustável');
  assert.equal(lib.notaDaFrequencia(5), null);
  assert.equal(lib.notaDaFrequencia(NaN), null);
  assert.equal(lib.notaDaFrequencia(440, 100), null);
});

test('afinador: acha a frequência de um tom no sinal e recusa silêncio e ruído', () => {
  const taxa = 44100, tom = (hz, amp = 0.5, n = 4096) => Float32Array.from({ length: n }, (_, i) => amp * Math.sin(2 * Math.PI * hz * i / taxa));
  for (const hz of [82.41, 110, 220, 329.63, 440, 880]) {
    const achado = lib.detectarFrequencia(tom(hz), taxa);
    assert.ok(achado && Math.abs(achado - hz) / hz < 0.01, `${hz} Hz → ${achado}`);
  }
  const harmonico = Float32Array.from({ length: 4096 }, (_, i) => 0.4 * Math.sin(2 * Math.PI * 196 * i / taxa) + 0.25 * Math.sin(2 * Math.PI * 392 * i / taxa) + 0.15 * Math.sin(2 * Math.PI * 588 * i / taxa));
  assert.ok(Math.abs(lib.detectarFrequencia(harmonico, taxa) - 196) < 2, 'com harmônicos, vale o som de baixo');
  assert.equal(lib.detectarFrequencia(new Float32Array(4096), taxa), null, 'silêncio');
  assert.equal(lib.detectarFrequencia(tom(440, 0.001), taxa), null, 'sinal fraco demais');
  assert.equal(lib.detectarFrequencia(Float32Array.from({ length: 4096 }, () => 0.002 * 0), taxa), null);
});

test('metrônomo: limites, intervalo, acento e o andamento batido no botão', () => {
  assert.deepEqual([lib.limitarBpm(10), lib.limitarBpm(999), lib.limitarBpm(90.4), lib.limitarBpm(NaN)], [30, 300, 90, 60]);
  assert.equal(lib.intervaloDoTempo(120), 0.5);
  assert.deepEqual([0, 1, 2, 3, 4, 5, 6, 7].map(i => lib.ehAcento(i, 4)), [true, false, false, false, true, false, false, false]);
  assert.deepEqual([0, 1, 2, 3, 4, 5].map(i => lib.ehAcento(i, 3)), [true, false, false, true, false, false]);
  assert.equal(lib.bpmDasBatidas([1000]), null);
  assert.equal(lib.bpmDasBatidas([0, 500, 1000, 1500]), 120);
  assert.equal(lib.bpmDasBatidas([0, 1000]), 60);
});

test('cronômetro com blocos e croqui: onde está o relógio, o que falta e quando acaba', () => {
  const blocos = lib.blocosValidos([{ nome: ' Aquecimento ', minutos: 10 }, { nome: '', minutos: 20 }, { nome: 'Lixo', minutos: 0 }, { nome: 'Longo', minutos: 999 }]);
  assert.deepEqual(plain(blocos), [{ nome: 'Aquecimento', minutos: 10 }, { nome: 'Bloco 2', minutos: 20 }]);
  assert.equal(lib.totalDosBlocos(blocos), 30);
  assert.deepEqual(lib.blocoAtual(blocos, 0), { indice: 0, faltam: 600 });
  assert.deepEqual(lib.blocoAtual(blocos, 601), { indice: 1, faltam: 1199 });
  assert.equal(lib.blocoAtual(blocos, 1800), null);
  assert.deepEqual([29, 30, 89, 90, 3600].map(lib.minutosDaPratica), [0, 1, 1, 2, 60]);
  const plano = lib.planoDoCroqui(60, 10);
  assert.deepEqual(plano, { poses: 10, segundosPorPose: 60, totalSegundos: 600 });
  assert.deepEqual(lib.planoDoCroqui(45, 500), { poses: 60, segundosPorPose: 30, totalSegundos: 1800 }, 'pose fora da lista volta a 30 s; poses até 60');
  assert.deepEqual(lib.poseAtual(plano, 0), { numero: 1, faltam: 60, acabou: false });
  assert.deepEqual(lib.poseAtual(plano, 59), { numero: 1, faltam: 1, acabou: false });
  assert.deepEqual(lib.poseAtual(plano, 60), { numero: 2, faltam: 60, acabou: false });
  assert.deepEqual(lib.poseAtual(plano, 600), { numero: 10, faltam: 0, acabou: true });
});

test('cada arte vê as ferramentas do seu tipo, e o cronômetro serve a todas', () => {
  assert.deepEqual(lib.ferramentasDoTipo('instrumento'), ['metronomo', 'afinador', 'cronometro']);
  assert.deepEqual(lib.ferramentasDoTipo('desenho'), ['croqui', 'cronometro']);
  assert.deepEqual(lib.ferramentasDoTipo('danca'), ['metronomo', 'cronometro']);
  assert.deepEqual(lib.ferramentasDoTipo('poesia'), ['cronometro']);
  for (const tipo of lib.TIPOS) assert.ok(lib.ferramentasDoTipo(tipo.id).includes('cronometro'), tipo.id);
});

test('dança no Corpo trabalhado: só prática e ensaio de artes de dança, como cardio, dentro da janela, sem pontos', () => {
  const { s, arte: dança } = arte('danca');
  const desenho = s().addArte({ nome: 'Desenho', tipo: 'desenho', situacao: 'praticando', esforco: 1 });
  const f = s;
  const registros = [
    { id: '1', kind: 'sessao', paiId: dança.id, dia: '2026-03-04', tipo: 'pratica', minutos: 60 },
    { id: '2', kind: 'sessao', paiId: dança.id, dia: '2026-03-05', tipo: 'ensaio', minutos: 30 },
    { id: '3', kind: 'sessao', paiId: dança.id, dia: '2026-03-06', tipo: 'estudo', minutos: 45 },
    { id: '4', kind: 'sessao', paiId: desenho.id, dia: '2026-03-04', tipo: 'pratica', minutos: 50 },
  ];
  const aulas = lib.minutosDeDanca(f().atelieItens, registros);
  assert.deepEqual(aulas.map(a => a.minutos), [60, 30]);
  const corpo = lib.contarCorpo([], [], undefined, aulas);
  assert.equal(corpo.cardio.feito, 90);
  assert.equal(corpo.cardio.musculos.quadriceps, 90);
  assert.equal(corpo.cardio.musculos.hamstrings, 45);
  assert.equal(corpo.forca.feito + corpo.alongamento.feito, 0, 'só entra no cardio');
  assert.ok(corpo.cardio.exercicios.glutes[lib.NOME_DA_DANCA] > 0);
  const janela = { inicio: new Date('2026-03-05T00:00:00').getTime(), fim: new Date('2026-03-06T00:00:00').getTime() };
  assert.equal(lib.contarCorpo([], [], janela, aulas).cardio.feito, 30, 'a janela corta o que está fora');
  assert.equal(lib.contarCorpo([], [], undefined, []).cardio.feito, 0, 'sem a ligação, nada muda');
  const antes = total(s);
  lib.minutosDeDanca(f().atelieItens, registros);
  assert.equal(centavos(total(s)), centavos(antes));
});
