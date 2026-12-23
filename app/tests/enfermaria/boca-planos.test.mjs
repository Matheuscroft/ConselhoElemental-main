import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// A boca na Enfermaria (ADR-027), fase 2: aparelho e planos por etapas. Só registro; o que se repete é ciclo comum.
const out = await build({ stdin: { contents: `export * from './src/lib/enfermaria/dentes'; export * from './src/lib/enfermaria/planos'; export * from './src/lib/enfermaria/rotina-da-boca'; export { TRACOS } from './src/lib/enfermaria/arcadas';
  export { resumoDoCorpo, ausencias } from './src/lib/enfermaria/corpo-de-cada-um'; export { resumoParaMedico } from './src/lib/enfermaria/resumo'; export { partesDoCorpoDe, planosDe, aparelhosDe } from './src/lib/enfermaria/tipos';
  export { encodeCore, decodeCore } from './src/lib/domain/format2'; export { recadosDaEnfermaria } from './src/lib/recados/fontes/enfermaria';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const dias = n => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const HOJE = dias(0), ANO = Number(HOJE.slice(0, 4));
const xp = s => { const u = s().user; return Math.round((u.xp_earth + u.xp_fire + u.xp_water + u.xp_air) * 1000) / 1000; };
const loja = () => { const f = fixture(); return () => f.core.getState(); };
const estado = s => ({ itens: s().saudeItens, registros: s().saudeRegistros, tasks: s().tasks, habits: s().habits });
const plano = (id, extra = {}) => ({ id: `plano:${id}`, kind: 'parte', parte: 'boca-dentes', plano: 'implante', dentes: [36], situacao: 'pensando', criadoEm: HOJE, ...extra });
const aparelho = (id, extra = {}) => ({ id: `aparelho:${id}`, kind: 'parte', parte: 'boca-dentes', aparelho: 'fixo', arcada: 'ambas', ...extra });
const ida = (id, extra = {}) => ({ id, kind: 'atendimento', tipo: 'consulta', situacao: 'marcado', especialidade: 'odontologia', problemas: [], dentes: [36], ...extra });
const lido = (s, id) => lib.planosDe(s().saudeItens).find(p => p.id === `plano:${id}`);
const ligado = (s, id) => lib.estaLigado(lib.cicloDoCuidado(s().habits, id), HOJE);

test('plano e aparelho são só registro: não pagam, não criam encargo nem ciclo, e vão e voltam na sincronização', () => {
  const s = loja(), antes = xp(s);
  s().guardarPlano(plano('a', { etapas: [{ id: 'e1', nome: ' Avaliação ' }, { id: 'e2', nome: '  ' }, { id: 'e3', nome: 'Espera', como: 'espera', previsao: `${ANO + 1}-03` }] }));
  s().guardarPlano(plano('b', { plano: 'clareamento', dentes: [] }));
  s().guardarAparelho(aparelho('x', { desde: `${ANO - 1}-03`, previsao: `${ANO + 1}-03` }));
  s().mudarEtapaDoPlano('plano:a', 'e1', { feita: true });
  s().mudarSituacaoDoPlano('plano:a', 'andamento');
  s().concluirPlano('plano:b', true);
  assert.deepEqual([xp(s), s().tasks.length, s().habits.length], [antes, 0, 0]);
  assert.deepEqual(lido(s, 'a').etapas.map(e => [e.nome, e.feita ?? false]), [['Avaliação', true], ['Espera', false]], 'a etapa sem nome sai');
  assert.equal(lib.ondeDoPlano(lido(s, 'b')), 'Boca toda');
  const volta = lib.decodeCore(JSON.parse(JSON.stringify(lib.encodeCore(s()))));
  assert.deepEqual(volta.saudeItens, JSON.parse(JSON.stringify(s().saudeItens)));
  // O corpo não os confunde com partes, e apagar tudo os leva.
  assert.deepEqual([lib.partesDoCorpoDe(s().saudeItens).length, lib.resumoDoCorpo(s().saudeItens).length, lib.ausencias(s().saudeItens).size], [0, 0, 0]);
  s().apagarTudoDaEnfermaria();
  assert.equal(s().saudeItens.length, 0);
});

test('o que falta é dito: tipo, nome e dente do plano; datas do aparelho', () => {
  const s = loja();
  assert.throws(() => s().guardarPlano(plano('a', { dentes: [] })), /Escolha o dente/);
  assert.throws(() => s().guardarPlano(plano('a', { dentes: [99] })), /Escolha o dente/);
  assert.throws(() => s().guardarPlano(plano('a', { plano: 'outro', nome: ' ' })), /nome/);
  assert.equal(lib.conferirPlano(plano('a', { plano: 'outro', nome: 'Enxerto', dentes: [] })), null);
  assert.throws(() => s().guardarAparelho(aparelho('x', { desde: `${ANO + 1}-01` })), /futuro/);
  assert.throws(() => s().guardarAparelho(aparelho('x', { desde: `${ANO - 1}-05`, ate: `${ANO - 1}-02` })), /depois do começo/);
  assert.equal(s().saudeItens.length, 0);
  const pretende = lib.prepararAparelho(aparelho('x', { pretende: 'pensando', desde: `${ANO - 1}-05`, previsao: `${ANO + 1}-01` }));
  assert.deepEqual([pretende.desde, pretende.previsao, lib.faseDoAparelho(pretende)], [undefined, undefined, 'planejado']);
});

test('a ida ligada cumpre a etapa; quem paga é o "Fui", e a cirurgia não paga', () => {
  const s = loja();
  s().guardarPlano(plano('a', { etapas: lib.roteiroDe('implante').map((e, i) => ({ id: `e${i}`, ...e })) }));
  const etapas = () => lib.etapasDoPlano(estado(s), lido(s, 'a'));
  assert.deepEqual([etapas().length, lib.andamentoDoPlano(etapas())], [7, '0 de 7 etapas · próxima: Avaliação e tomografia']);
  assert.deepEqual(etapas().map(e => e.como), [undefined, 'cirurgia', 'cirurgia', 'cirurgia', 'espera', undefined, undefined]);
  s().guardarAtendimento(ida('i1', { dia: HOJE }));
  s().mudarEtapaDoPlano('plano:a', 'e0', { atendimentoId: 'i1' });
  assert.equal(etapas()[0].pronta, false, 'marcada ainda não é feita');
  const antes = xp(s);
  s().responderAtendimento('i1', 'fui');
  const depois = xp(s);
  assert.ok(depois > antes);
  assert.equal(etapas()[0].pronta, true);
  s().guardarAtendimento(ida('i2', { tipo: 'procedimento', dia: HOJE }));
  s().mudarEtapaDoPlano('plano:a', 'e3', { atendimentoId: 'i2' });
  s().responderAtendimento('i2', 'fui');
  assert.equal(xp(s), depois, 'a cirurgia fica só no registro');
  assert.match(lib.andamentoDoPlano(etapas()), /^2 de 7/);
  s().voltarAtendimento('i1');
  assert.equal(etapas()[0].pronta, false, 'desfazer a ida devolve a etapa');
  s().apagarAtendimentoDaEnfermaria('i2');
  assert.deepEqual([etapas()[3].pronta, etapas()[3].ida], [false, undefined], 'a ida apagada solta a etapa');
});

test('o dente só muda quando a pessoa confirma, e o que já estava anotado não se repete', () => {
  const s = loja(), antes = xp(s), dente = n => lib.registroDoDente(s().saudeItens, n);
  s().guardarPlano(plano('a', { etapas: [{ id: 'e1', nome: 'Coroa' }] }));
  assert.equal(lib.perguntaDoFim(lido(s, 'a')), 'O dente 36 agora tem implante?');
  assert.equal(lib.marcasDosDentes(s().saudeItens).get(36).planos, 1);
  assert.equal(lib.descricaoDoDente(lib.marcasDosDentes(s().saudeItens).get(36)), 'Plano em aberto');
  s().mudarEtapaDoPlano('plano:a', 'e1', { feita: true });
  assert.deepEqual([lib.planoPareceFeito(estado(s), lido(s, 'a')), lido(s, 'a').situacao, dente(36)], [true, 'pensando', undefined], 'pergunta, mas não fecha nem mexe no dente');
  s().concluirPlano('plano:a', true);
  assert.deepEqual([dente(36).presenca, dente(36).noLugar, lido(s, 'a').situacao, lido(s, 'a').fechadoEm], ['ausente', 'implante', 'feito', HOJE]);
  assert.equal(lib.marcasDosDentes(s().saudeItens).get(36).planos, 0, 'sai do mapa');
  // Quatro sisos num plano só.
  s().guardarPlano(plano('sisos', { plano: 'extracao', dentes: [48, 18, 28, 38] }));
  assert.equal(lib.perguntaDoFim(lido(s, 'sisos')), 'Os dentes 18, 28, 38 e 48 já foram extraídos?');
  s().concluirPlano('plano:sisos', true);
  assert.deepEqual([18, 28, 38, 48].map(n => dente(n).motivo), Array(4).fill('extraido'));
  // O canal anotado depois da ida já vale; o de anos atrás, não.
  s().guardarDente(11, { feitos: [{ tipo: 'canal', desde: '2010' }] });
  s().guardarPlano(plano('canal', { plano: 'canal', dentes: [11] }));
  assert.equal(lib.planoPareceFeito(estado(s), lido(s, 'canal')), false);
  s().anotarFeitosDaIda([11], ['canal'], HOJE, 'i9');
  assert.equal(lib.planoPareceFeito(estado(s), lido(s, 'canal')), true);
  s().concluirPlano('plano:canal', true);
  assert.equal(dente(11).feitos.length, 2);
  // Encerrar sem anotar, desistir e retomar.
  s().guardarPlano(plano('f', { plano: 'faceta', dentes: [21] }));
  s().concluirPlano('plano:f', false);
  assert.equal(dente(21), undefined);
  s().mudarSituacaoDoPlano('plano:f', 'desisti');
  assert.deepEqual([lib.planosEmAberto(s().saudeItens).length, lib.historiaDoDente(estado(s), 21).map(p => p.texto).sort()], [0, ['Desisti do plano: faceta', 'Plano: faceta']]);
  s().mudarSituacaoDoPlano('plano:f', 'andamento');
  assert.equal('fechadoEm' in lido(s, 'f'), false);
  s().apagarPlano('plano:f');
  assert.equal(lido(s, 'f'), undefined);
  s().apagarPlano('dente:36');
  assert.ok(dente(36), 'apagar plano só apaga plano');
  assert.equal(xp(s), antes);
});

test('mexer no dente não leva os planos, e apagar o que está anotado nele também não', () => {
  const s = loja();
  s().guardarPlano(plano('a'));
  s().guardarDente(36, { presenca: 'incluso' });
  s().guardarDente(36, {});
  assert.ok(lido(s, 'a'));
});

test('os cuidados do aparelho são ciclos comuns, só para quem usa, e param com ele', () => {
  const s = loja(), ids = tipos => lib.cuidadosPara(tipos).map(c => c.id);
  assert.deepEqual([ids([]), ids(['fixo']).at(-1), ids(['contencao', 'placa']).slice(-2)], [['escovar', 'fio', 'lingua', 'enxaguante'], 'elastico', ['contencao', 'placa']]);
  s().guardarAparelho(aparelho('x')); s().guardarAparelho(aparelho('y', { aparelho: 'contencao', arcada: 'inferior' }));
  s().ligarCuidadoDaBoca('escovar', 2); s().ligarCuidadoDaBoca('elastico', 1); s().ligarCuidadoDaBoca('contencao', 1);
  const zero = xp(s);
  s().marcarCuidadoDaBoca('elastico');
  const pago = xp(s) - zero;
  assert.ok(pago > 0);
  s().ligarCuidadoDaBoca('fio', 1);
  const antes = xp(s);
  s().marcarCuidadoDaBoca('fio');
  assert.equal(Math.round((xp(s) - antes) * 1000), Math.round(pago * 1000), 'paga o mesmo que o fio dental');
  const total = xp(s);
  s().guardarAparelho(aparelho('x', { ate: HOJE.slice(0, 7) }));
  assert.deepEqual(['escovar', 'elastico', 'contencao'].map(id => ligado(s, id)), [true, false, true]);
  assert.deepEqual([lib.cicloDoCuidado(s().habits, 'elastico').completions.length, xp(s)], [1, total], 'o histórico e os pontos ficam');
  s().apagarAparelho('aparelho:y');
  assert.equal(lib.cicloDoCuidado(s().habits, 'contencao'), undefined, 'sem histórico, o ciclo sai');
});

test('a troca do alinhador conta da última vez e paga como um ciclo comum', () => {
  const s = loja(), ciclo = () => lib.cicloDoAlinhador(s().habits);
  s().guardarAparelho(aparelho('x', { aparelho: 'alinhador' }));
  assert.throws(() => s().ligarTrocaDoAlinhador(1), /2 a 90/);
  assert.equal(ciclo(), undefined);
  s().ligarTrocaDoAlinhador(14, dias(3));
  assert.deepEqual([ciclo().recurrenceType, ciclo().recurrenceConfig.fromLast, lib.relogioDoAlinhador(ciclo(), HOJE).emDias], ['INTERVAL', true, 3]);
  const zero = xp(s);
  s().trocarAlinhador(true); s().trocarAlinhador(true);
  assert.deepEqual([ciclo().completions.length, lib.relogioDoAlinhador(ciclo(), HOJE).emDias], [1, 14]);
  assert.ok(xp(s) > zero);
  const id = ciclo().id;
  s().ligarTrocaDoAlinhador(10);
  assert.deepEqual([ciclo().id, lib.relogioDoAlinhador(ciclo(), HOJE).emDias], [id, 10]);
  s().trocarAlinhador(false);
  assert.deepEqual([ciclo().completions.length, xp(s)], [0, zero]);
  s().trocarAlinhador(true);
  s().guardarAparelho(aparelho('x', { aparelho: 'alinhador', ate: HOJE.slice(0, 7) }));
  assert.equal(lib.estaLigado(ciclo(), HOJE), false);
  assert.equal(lib.cuidadoDoCiclo(ciclo()), undefined, 'nos Ciclos é um ciclo como os outros');
});

test('o resumo leva o aparelho em uso e os planos em andamento; os recados não dizem nada disso', () => {
  const s = loja();
  s().guardarAparelho(aparelho('x', { desde: '2025-03' })); s().guardarAparelho(aparelho('z', { aparelho: 'movel', ate: '2020' })); s().guardarAparelho(aparelho('p', { aparelho: 'placa', pretende: 'indicado' }));
  s().guardarPlano(plano('a', { situacao: 'andamento', etapas: [{ id: 'e', nome: 'Pino' }] })); s().guardarPlano(plano('b', { plano: 'faceta', dentes: [11] }));
  const texto = lib.resumoParaMedico(estado(s), HOJE, { meses: 6, corpo: true });
  assert.match(texto, /BOCA\n- Aparelho fixo: em cima e embaixo · desde 03\/2025\n- Em andamento: implante, primeiro molar inferior esquerdo \(36\) · 0 de 1 etapa/);
  assert.doesNotMatch(texto, /móvel|laca|aceta/);
  assert.doesNotMatch(lib.resumoParaMedico(estado(s), HOJE, { meses: 6, corpo: false }), /BOCA/);
  s().guardarAtendimento(ida('i1', { dia: HOJE }));
  assert.doesNotMatch(JSON.stringify(lib.recadosDaEnfermaria(s(), new Date(), { nomes: true })), /implante|aparelho|dente|36/i);
  assert.deepEqual(lib.aparelhosEmOrdem(s().saudeItens).map(a => a.id), ['aparelho:x', 'aparelho:p', 'aparelho:z']);
});

test('o traço do aparelho é um caminho válido nas duas arcadas', () => {
  for (const t of Object.values(lib.TRACOS)) for (const d of Object.values(t)) { assert.match(d, /^M[\d.]+ [\d.]+C/); assert.doesNotMatch(d, /NaN|undefined/); }
});

test('tempo do aparelho: só com o começo e a previsão da pessoa, e sem passar do total', () => {
  const uso = (desde, previsao, resto = {}) => lib.tempoDoAparelho({ desde, previsao, ...resto }, '2026-12-23');
  assert.deepEqual(uso('2026-05', '2027-08'), { meses: 7, total: 15 });
  assert.deepEqual(uso('2025-01', '2026-06'), { meses: 17, total: 17 });
  assert.equal(uso('2026', '2027-08'), null);
  assert.equal(uso('2026-05', undefined), null);
  assert.equal(uso('2026-05', '2027-08', { ate: '2026-11' }), null);
});
