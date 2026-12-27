import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Vícios (ADR-041): desligado para todos, um deslize não zera nada, dia sem anotar não conta como "sem", e nada paga nem vaza.
const out = await build({ stdin: { contents: `export * from './src/lib/enfermaria/vicios'; export { ehDoCaderno, notasDe, ehVacina } from './src/lib/enfermaria/tipos'; export { semProblema } from './src/lib/enfermaria/regras';
  export { ehDoCicloMenstrual } from './src/lib/enfermaria/ciclo-menstrual'; export { recadosDaEnfermaria } from './src/lib/recados/fontes/enfermaria'; export * as painel from './src/lib/santuario/painel'; export { ORIGENS, reunir } from './src/lib/meu-diario/regras';
  export { somarDias } from './src/lib/temporal/ultima-vez'; export { dailyDateKey } from './src/lib/cycles/daily-tracking'; export { APP_ROUTES } from './src/lib/app-routes';
  export { recordsFaithfully, toRecords } from './src/lib/sync/records'; export { encodeCore, decodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent', external: ['react', 'lucide-react'] });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, plain = valor => JSON.parse(JSON.stringify(valor)), HOJE = lib.dailyDateKey(new Date()), antes = n => lib.somarDias(HOJE, -n);
const loja = () => { const f = fixture(); return { f, s: () => f.core.getState() }; };
const pontos = s => { const u = s().user; return [u.xp_earth, u.xp_water, u.xp_fire, u.xp_air, u.totalXP, u.pranaLevel, s().tasks.length, s().habits.length]; };
const vicio = extra => ({ id: 'vicio:cigarro', kind: 'nota', vicio: 'ajustes', tipo: 'cigarro', meta: 'parar', desde: '2026-01-01', criadoEm: '2026-01-01T10:00:00.000Z', ligado: true, ...extra });
const dia = (d, quantos, extra) => ({ id: `vicio:cigarro:${d}`, kind: 'nota', vicio: 'dia', de: 'vicio:cigarro', dia: d, ...(quantos === undefined ? {} : { quantos }), ...extra });

test('começa desligado: fora do painel, do que se oferece e do menu', () => {
  const { s } = loja(), vazio = { cartoes: [] }; assert.equal(lib.temVicioLigado(s().saudeRegistros), false);
  assert.ok(!lib.painel.painelPadrao().cartoes.some(c => c.id === 'onda')); assert.ok(!lib.painel.cartoesAusentes(vazio).some(c => c.id === 'onda')); assert.ok(lib.painel.cartoesAusentes(vazio, ['onda']).some(c => c.id === 'onda'));
  assert.ok(!/v[ií]cio/i.test(JSON.stringify(lib.APP_ROUTES))); assert.throws(() => s().guardarDiaDoVicio('vicio:cigarro', HOJE, { quantos: 0 }), /acompanhado/);
});

test('acompanhar não põe o cartão no Santuário; só quando a pessoa pede', () => {
  const { s } = loja(), noPainel = () => lib.painel.lerPainel(s().user.painelSantuario).cartoes.some(c => c.id === 'onda');
  s().acompanharVicio('cigarro', { meta: 'parar' }); assert.equal(noPainel(), false); s().mostrarOnda(true); assert.equal(noPainel(), true); s().mostrarOnda(false); assert.equal(noPainel(), false);
});

test('anotar, desligar, religar e apagar: sem pontos, e desligar não perde nada', () => {
  const { s } = loja(), inicio = pontos(s), dias = () => plain(lib.diasDoVicio(s().saudeRegistros, 'vicio:cigarro'));
  assert.throws(() => s().acompanharVicio('cigarro', { meta: 'diminuir' }), /limite/); assert.throws(() => s().acompanharVicio('outro', { meta: 'parar', nome: ' ' }), /nome/); assert.throws(() => s().acompanharVicio('cigarro', { meta: 'parar', costume: 0 }), /de 1/); assert.equal(s().saudeRegistros.length, 0, 'erro não liga pela metade');
  const id = s().acompanharVicio('cigarro', { meta: 'parar', costume: 10, preco: 75, porque: ' Correr sem cansar ' }); assert.equal(id, 'vicio:cigarro'); assert.equal(lib.vicioPorId(s().saudeRegistros, id).porque, 'Correr sem cansar');
  s().guardarDiaDoVicio(id, HOJE, lib.maisUm(dias()[0], 21)); s().guardarDiaDoVicio(id, HOJE, lib.maisUm(dias()[0], 22, true)); s().guardarDiaDoVicio(id, HOJE, lib.vontadeQuePassou(dias()[0], 9)); s().guardarDiaDoVicio(id, HOJE, lib.comPuxao(dias()[0], 'briga')); s().guardarDiaDoVicio(id, HOJE, lib.comPuxao(dias()[0], 'cafe', 'briga'));
  assert.deepEqual(dias(), [dia(HOJE, 2, { vontades: 2, passaram: 1, puxou: { cafe: 1 }, horas: [0, 1, 0, 2] })]);
  assert.throws(() => s().guardarDiaDoVicio(id, antes(1), { quantos: 0 }), /desde/); assert.throws(() => s().guardarDiaDoVicio(id, lib.somarDias(HOJE, 1), { quantos: 0 }), /desde/); assert.throws(() => s().guardarDiaDoVicio(id, HOJE, { quantos: -1 }), /Anote/);
  s().planejarVicio(id, 'cafe', 'agua'); s().ligarVicio(id, false); assert.equal(lib.temVicioLigado(s().saudeRegistros), false); assert.equal(dias().length, 1); assert.equal(lib.viciosGuardados(s().saudeRegistros).length, 1);
  s().acompanharVicio('cigarro', { meta: 'observar' }); const voltou = lib.vicioPorId(s().saudeRegistros, id); assert.deepEqual([voltou.meta, voltou.desde, plain(voltou.planos)], ['observar', HOJE, { cafe: 'agua' }]); assert.equal(dias().length, 1);
  s().guardarDiaDoVicio(id, HOJE); assert.equal(dias().length, 0, 'desfazer o primeiro toque tira o dia');
  const a = s().acompanharVicio('outro', { meta: 'observar', nome: 'Compras' }), b = s().acompanharVicio('outro', { meta: 'observar', nome: 'Jogo' }); assert.notEqual(a, b); s().guardarDiaDoVicio(a, HOJE, { quantos: 0 });
  s().guardarVacina({ vacina: 'Gripe', dia: antes(3) }); for (const v of [id, a, b]) s().apagarVicio(v); assert.deepEqual(plain(s().saudeRegistros).map(r => r.vacina), ['Gripe']); assert.deepEqual(pontos(s), inicio);
});

test('um deslize não zera, e dia sem anotar não conta como sem', () => {
  const hoje = '2026-03-10', d = (n, q, x) => dia(lib.somarDias(hoje, -n), q, x), ver = (ajustes, ...dias) => lib.quadroDoVicio(vicio(ajustes), dias, hoje);
  const q = ver({}, d(0, 1), d(2, 0), d(3, 0), d(4, 5), d(5, 0), d(40, 0)); assert.deepEqual([q.dias.length, q.anotados, q.sem, q.ontemVago, q.hoje], [30, 5, 3, true, 1]);
  assert.equal(ver({}, d(1, undefined, { vontades: 1, passaram: 1 })).anotados, 0, 'só vontade não responde se foi sem'); assert.deepEqual([ver({ desde: hoje }).dias.length, ver({ desde: hoje }).ontemVago], [1, false]);
  const w = ver({ meta: 'diminuir', limite: 3 }, d(0, 2), d(1, 4), d(2, 3), d(8, 9)); assert.deepEqual([w.semana.length, w.anotadosNaSemana, w.dentro, w.media], [7, 3, 2, 3]);
});

test('dinheiro só dos dias anotados, e nunca negativo', () => {
  const hoje = '2026-03-10', conta = (costume, ...qs) => lib.quadroDoVicio(vicio({ costume, preco: 75 }), qs.map((q, i) => dia(lib.somarDias(hoje, -i), q)), hoje).poupado;
  assert.equal(conta(10, 0, 4, undefined), 1200); assert.equal(conta(2, 9, 9), 0); assert.equal(conta(undefined, 0), 0);
});

test('o que puxa, a parte do dia e o plano da onda', () => {
  const hoje = '2026-03-10', x = lib.quadroDoVicio(vicio(), [dia(hoje, 1, { puxou: { cafe: 2, briga: 3 }, horas: [0, 1, 0, 3], vontades: 4, passaram: 3 }), dia('2026-03-09', 0, { puxou: { cafe: 2 } })], hoje);
  assert.deepEqual(plain(x.puxou), [{ id: 'cafe', n: 4 }, { id: 'briga', n: 3 }]); assert.deepEqual([x.parte, x.vontades, x.passaram], ['à noite', 4, 3]);
  assert.equal(lib.quadroDoVicio(vicio(), [dia(hoje, 1, { horas: [0, 3, 0, 3] })], hoje).parte, undefined, 'empate não vira conclusão'); assert.equal(lib.quadroDoVicio(vicio(), [dia(hoje, 1, { horas: [0, 0, 0, 2] })], hoje).parte, undefined);
  assert.equal(lib.planoDaOnda(vicio({ planos: { briga: 'sair' } }), x.puxou), 'Sair de perto'); assert.equal(lib.planoDaOnda(vicio(), x.puxou), ''); assert.deepEqual([0, 4, 11, 16, 23].map(lib.parteDoDia), [0, 0, 1, 2, 3]);
});

test('a onda sobe, passa e nunca segura o ar', () => {
  assert.equal(lib.falaDaOnda(0), 'Ela está vindo. Você não precisa fazer nada.'); assert.equal(lib.falaDaOnda(1), 'Passou?'); assert.equal(new Set([0, .2, .4, .55, .7, .9, 1].map(lib.falaDaOnda)).size, 7);
  let antes = lib.arDaOnda(0).cheio; for (let t = .5; t < 20; t += .5) { const { entra, cheio } = lib.arDaOnda(t); assert.ok(t % 10 === 4 || t % 10 === 0 || (entra ? cheio > antes : cheio < antes), `parado em ${t}`); antes = cheio; }
});

test('bebida avisa antes de parar, e a emergência vem primeiro', () => {
  assert.equal(lib.ajudaPara('bebida')[0], 'sos'); assert.match(lib.AVISO_DA_BEBIDA, /não deve parar de uma vez/); assert.deepEqual([lib.AJUDA.sos.fone, lib.AJUDA.cvv.fone], ['192', '188']);
  for (const { id } of lib.VICIOS) { const ajuda = lib.ajudaPara(id); assert.ok(ajuda.includes('cvv')); if (id !== 'bebida') assert.ok(!ajuda.includes('sos')); } assert.ok(lib.FONTES.every(f => f.url.startsWith('https://')));
});

test('não vira caderno, ciclo menstrual, recado nem texto do diário, e viaja inteiro para a conta', () => {
  const { f, s } = loja(), id = s().acompanharVicio('bebida', { meta: 'diminuir', limite: 2, costume: 4, preco: 1200, porque: 'segredo' }); s().guardarDiaDoVicio(id, HOJE, lib.comPuxao(lib.maisUm(undefined, 20, true), 'festa')); s().planejarVicio(id, 'festa', 'sair');
  const registros = s().saudeRegistros; assert.equal(registros.length, 2); assert.ok(registros.every(r => !lib.ehDoCaderno(r) && !lib.ehVacina(r) && !lib.ehDoCicloMenstrual(r)) && !lib.notasDe(registros).length); assert.equal(lib.semProblema({ itens: [], registros }, 'x', true).registros.length, 2);
  assert.deepEqual(plain(lib.recadosDaEnfermaria({ tasks: [], habits: [], saudeRegistros: registros }, new Date(), { nomes: true })), []);
  assert.ok(!JSON.stringify(lib.reunir({ listasItens: [], books: [], liceuItens: [], sleepEntries: [], mares: [], diarioDoCeu: [], leiturasDoOraculo: [], altarRegistros: [], saudeRegistros: registros }, lib.ORIGENS.map(o => o.id))).includes('segredo'));
  const core = plain(lib.encodeCore(plain(f.core.persist.getOptions().partialize(s())))), progresso = { core, fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) };
  assert.deepEqual(plain(lib.decodeCore(core).saudeRegistros), plain(registros)); assert.ok(lib.recordsFaithfully(progresso)); assert.ok(plain(lib.toRecords(progresso)).filter(l => l.table === 'health_records').every(l => l.kind === 'nota'));
});
