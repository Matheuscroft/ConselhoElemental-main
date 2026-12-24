import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Ciclo menstrual (ADR-037): desligado para todos, a previsão só com base, e nada paga, vaza ou se perde.
const out = await build({ stdin: { contents: `export * from './src/lib/enfermaria/ciclo-menstrual'; export { ehDoCaderno, notasDe, ehVacina } from './src/lib/enfermaria/tipos'; export { semProblema } from './src/lib/enfermaria/regras';
  export { recadosDaEnfermaria } from './src/lib/recados/fontes/enfermaria'; export * as painel from './src/lib/santuario/painel'; export { ORIGENS, reunir } from './src/lib/meu-diario/regras';
  export { somarDias } from './src/lib/temporal/ultima-vez'; export { dailyDateKey } from './src/lib/cycles/daily-tracking'; export { APP_ROUTES } from './src/lib/app-routes';
  export { recordsFaithfully, toRecords } from './src/lib/sync/records'; export { encodeCore, decodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent', external: ['react', 'lucide-react'] });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, plain = valor => JSON.parse(JSON.stringify(valor)), HOJE = lib.dailyDateKey(new Date()), antes = dias => lib.somarDias(HOJE, -dias);
const loja = () => { const f = fixture(); return { f, s: () => f.core.getState() }; };
const pontos = s => { const u = s().user; return [u.xp_earth, u.xp_water, u.xp_fire, u.xp_air, u.totalXP, u.pranaLevel, s().tasks.length, s().habits.length]; };
const dia = (d, fluxo = 'medio') => ({ id: `ciclo:dia:${d}`, kind: 'nota', ciclo: 'dia', dia: d, fluxo }), ajustes = extra => ({ id: 'ciclo:ajustes', kind: 'nota', ciclo: 'ajustes', ligado: true, ...extra });
const comecos = (hoje, ...ha) => ha.map(n => dia(lib.somarDias(hoje, -n)));
const noPainel = s => lib.painel.lerPainel(s().user.painelSantuario).cartoes.some(c => c.id === 'ciclo');

test('começa desligado: fora do painel, do que se oferece e do menu', () => {
  const { s } = loja(); assert.equal(lib.cicloLigado(s().saudeRegistros), false); assert.equal(noPainel(s), false);
  const vazio = { cartoes: [] }; assert.ok(!lib.painel.cartoesAusentes(vazio).some(c => c.id === 'ciclo')); assert.ok(lib.painel.cartoesAusentes(vazio, ['ciclo']).some(c => c.id === 'ciclo'));
  assert.ok(!lib.painel.painelPadrao().cartoes.some(c => c.id === 'ciclo')); assert.ok(!lib.painel.lerPainel({ cartoes: [], conhecidos: [] }).cartoes.some(c => c.id === 'ciclo'), 'não entra sozinho como os cartões novos');
  assert.ok(!JSON.stringify(lib.APP_ROUTES).match(/menstru/i)); assert.throws(() => s().guardarDiaMenstrual(HOJE, { fluxo: 'leve' }), /Ligue/);
});

test('ligar, anotar, desligar e apagar: um registro por dia, sem pontos, e desligar não perde nada', () => {
  const { s } = loja(), inicio = pontos(s), dias = () => plain(lib.diasMenstruaisDe(s().saudeRegistros));
  assert.throws(() => s().ligarCicloMenstrual({ costume: 5 }), /entre 15 e 60/); assert.throws(() => s().ligarCicloMenstrual({ ultima: lib.somarDias(HOJE, 1) }), /já passou/); assert.equal(s().saudeRegistros.length, 0, 'erro não liga pela metade');
  s().ligarCicloMenstrual({ costume: 30, ultima: antes(10) }); assert.ok(noPainel(s)); assert.deepEqual(dias(), [dia(antes(10), 'veio')]);
  s().guardarDiaMenstrual(HOJE, { fluxo: 'leve', sintomas: ['colica', 'inventado'], nota: ' ' }); s().guardarDiaMenstrual(HOJE, { fluxo: 'intenso', sintomas: ['colica'] });
  assert.deepEqual(dias().at(-1), { ...dia(HOJE, 'intenso'), sintomas: ['colica'] }); assert.equal(dias().length, 2); assert.throws(() => s().guardarDiaMenstrual(lib.somarDias(HOJE, 1), { fluxo: 'leve' }), /já passou/);
  s().guardarDiaMenstrual(HOJE, {}); assert.equal(dias().length, 1, 'sem nada marcado, o dia sai');
  s().desligarCicloMenstrual(); assert.equal(lib.cicloLigado(s().saudeRegistros), false); assert.equal(dias().length, 1);
  s().ligarCicloMenstrual(); assert.equal(lib.ajustesDoCiclo(s().saudeRegistros).costume, 30, 'religar guarda o que a pessoa disse'); s().mudarAjustesDoCiclo({ semPrevisao: true }); assert.deepEqual(plain(lib.ajustesDoCiclo(s().saudeRegistros)), ajustes({ semPrevisao: true }));
  s().guardarVacina({ vacina: 'Gripe', dia: antes(3) }); s().apagarCicloMenstrual(); assert.deepEqual(plain(s().saudeRegistros).map(r => r.vacina), ['Gripe']); assert.deepEqual(pontos(s), inicio);
});

test('menstruações: um dia esquecido não abre outra, e o escape não conta', () => {
  const lista = plain(lib.menstruacoes([dia('2026-01-01'), dia('2026-01-02'), dia('2026-01-05', 'leve'), dia('2026-01-15', 'escape'), dia('2026-01-29'), { ...dia('2026-02-10'), fluxo: undefined }]));
  assert.deepEqual(lista, [{ inicio: '2026-01-01', fim: '2026-01-05', ciclo: 28 }, { inicio: '2026-01-29', fim: '2026-01-29' }]);
});

test('previsão: sem base não chuta; com dois ciclos usa os da pessoa; falta de anotação não entra na conta', () => {
  const hoje = '2026-12-24', ver = (...registros) => plain(lib.estadoDoCiclo(registros, hoje));
  assert.deepEqual(ver(ajustes()), { menstruacoes: [], menstruada: false });
  const um = ver(ajustes(), ...comecos(hoje, 11)); assert.deepEqual([um.diaDoCiclo, um.menstruada, um.previsao], [12, false, undefined]); assert.equal(ver(ajustes(), ...comecos(hoje, 0)).menstruada, true);
  assert.deepEqual(ver(ajustes({ costume: 28 }), ...comecos(hoje, 11)).previsao, { dia: '2027-01-10', de: '2027-01-07', ate: '2027-01-13', por: 'costume' });
  assert.deepEqual([ver(ajustes({ costume: 40 }), ...comecos(hoje, 65, 35, 5)).tamanho, ver(ajustes(), ...comecos(hoje, 65, 35, 5)).previsao.por], [30, 'ciclos']);
  const tres = ver(ajustes(), ...comecos(hoje, 95, 70, 40, 5)); assert.deepEqual([tres.tamanho, tres.previsao.de, tres.previsao.ate], [30, '2027-01-13', '2027-01-23'], 'a faixa é a dos ciclos: de 25 a 35');
  assert.equal(ver(ajustes(), ...comecos(hoje, 165, 65, 35, 5)).tamanho, 30, 'um buraco de 100 dias é anotação que falta');
  assert.equal(ver(ajustes({ costume: 28, semPrevisao: true }), ...comecos(hoje, 5)).previsao, undefined); assert.equal(ver(ajustes({ costume: 28 }), ...comecos(hoje, 91)).previsao, undefined);
  const p = { dia: '2026-12-24', de: '2026-12-21', ate: '2026-12-27' }; assert.deepEqual(['2026-12-20', '2026-12-21', '2026-12-28'].map(d => lib.previsaoCurta(p, d)), ['Perto de 24/12', 'Por estes dias', 'Era perto de 24/12']);
});

test('não vira caderno, nota, recado nem texto do diário, e viaja inteiro para a conta', () => {
  const { f, s } = loja(); s().ligarCicloMenstrual({ ultima: antes(40), costume: 28 }); s().guardarDiaMenstrual(HOJE, { sintomas: ['colica'], nota: 'segredo' });
  const registros = s().saudeRegistros; assert.ok(registros.every(r => !lib.ehDoCaderno(r) && !lib.ehVacina(r)) && !lib.notasDe(registros).length); assert.equal(lib.semProblema({ itens: [], registros }, 'x', true).registros.length, registros.length);
  assert.deepEqual(plain(lib.recadosDaEnfermaria({ tasks: [], habits: [], saudeRegistros: registros }, new Date(), { nomes: true })), []);
  assert.ok(!JSON.stringify(lib.reunir({ listasItens: [], books: [], liceuItens: [], sleepEntries: [], mares: [], diarioDoCeu: [], leiturasDoOraculo: [], altarRegistros: [], saudeRegistros: registros }, lib.ORIGENS.map(o => o.id))).includes('segredo'));
  const core = plain(lib.encodeCore(plain(f.core.persist.getOptions().partialize(s())))), progresso = { core, fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) };
  assert.deepEqual(plain(lib.decodeCore(core).saudeRegistros), plain(registros)); assert.ok(lib.recordsFaithfully(progresso)); assert.ok(plain(lib.toRecords(progresso)).filter(l => l.table === 'health_records').every(l => l.kind === 'nota'));
});
