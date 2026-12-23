import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// A boca na Enfermaria (ADR-027), fase 1: o mapa dos dentes, o que é só registro e a rotina que conclui ao chegar à meta.
const out = await build({ stdin: { contents: `export * from './src/lib/enfermaria/dentes'; export * from './src/lib/enfermaria/arcadas'; export * from './src/lib/enfermaria/rotina-da-boca';
  export { resumoDoCorpo, ausencias } from './src/lib/enfermaria/corpo-de-cada-um'; export { resumoParaMedico } from './src/lib/enfermaria/resumo'; export { proximos } from './src/lib/enfermaria/regras';
  export { modeloDoCartao } from './src/components/cycles/cycle-card-model'; export { encodeCore, decodeCore } from './src/lib/domain/format2';
  export { manutencoesDoEspelho, catalogoVisivel } from './src/lib/espelho/catalogo'; export { SEM_INTERRUPTORES } from './src/lib/espelho/tipos';
  export { recadosDoEspelho } from './src/lib/recados/fontes/espelho'; export { recadosDaEnfermaria } from './src/lib/recados/fontes/enfermaria';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const dias = n => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const HOJE = dias(0);
const xp = s => { const u = s().user; return Math.round((u.xp_earth + u.xp_fire + u.xp_water + u.xp_air) * 1000) / 1000; };
const loja = () => { const f = fixture(); return () => f.core.getState(); };
const problema = (id, dentes, extra = {}) => ({ id, kind: 'problema', nome: id, local: { parte: 'boca-dentes' }, afeta: [], situacao: 'ativo', criadoEm: HOJE, dentes, ...extra });
const ida = (id, extra = {}) => ({ id, kind: 'atendimento', tipo: 'consulta', situacao: 'marcado', especialidade: 'odontologia', problemas: [], ...extra });
const estado = s => ({ itens: s().saudeItens, registros: s().saudeRegistros, tasks: s().tasks, habits: s().habits });
const ciclo = (s, id) => lib.cicloDoCuidado(s().habits, id);
const feitoEm = (h, dia) => h.completions.some(c => JSON.stringify(c).includes(dia));

test('32 dentes com nome e número; direita e esquerda são as da pessoa, nas duas arcadas', () => {
  assert.equal(lib.DENTES.length, 32);
  assert.equal(new Set(lib.DENTES.map(d => d.nome)).size, 32);
  assert.deepEqual([11, 24, 36, 48].map(lib.nomeDoDente), ['Incisivo central superior direito', 'Primeiro pré-molar superior esquerdo', 'Primeiro molar inferior esquerdo', 'Siso inferior direito']);
  const em = n => lib.DENTES_DESENHADOS.find(d => d.numero === n);
  for (const d of lib.DENTES) {
    const { x, y } = em(d.numero);
    assert.equal(x < lib.LARGURA_DA_BOCA / 2, d.lado === 'direito', `${d.numero}: o lado direito da pessoa fica à esquerda da tela`);
    assert.equal(y < lib.ALTURA_DA_BOCA / 2, d.arcada === 'superior', `${d.numero}: a arcada de cima fica em cima`);
  }
  assert.ok(em(11).y < em(18).y && em(41).y > em(48).y, 'os da frente nas pontas, os sisos no meio');
});

test('o desenho cabe na tela, não tem dente em cima de dente, e o toque acha o dente certo', () => {
  for (const d of lib.DENTES_DESENHADOS) {
    assert.doesNotMatch([d.d, d.frente, ...d.sulcos].join(' '), /NaN|undefined|Infinity/);
    assert.equal(lib.denteEm(d.x, d.y), d.numero);
    const alcance = Math.max(d.meiaLargura, d.meiaProfundidade);
    assert.ok(d.x - alcance > 0 && d.x + alcance < lib.LARGURA_DA_BOCA && d.y - alcance > 0 && d.y + alcance < lib.ALTURA_DA_BOCA, `${d.numero} cabe`);
    for (const outro of lib.DENTES_DESENHADOS) if (outro.numero > d.numero) {
      assert.ok(Math.hypot(d.x - outro.x, d.y - outro.y) > (d.meiaLargura + outro.meiaLargura) * .8, `${d.numero} e ${outro.numero} não se cobrem`);
    }
  }
  assert.equal(lib.denteEm(lib.LARGURA_DA_BOCA / 2, 190), null, 'no céu da boca, nenhum');
  assert.deepEqual([lib.vizinhosDoDente(11), lib.vizinhosDoDente(18), lib.vizinhosDoDente(38)], [{ antes: 12, depois: 21 }, { antes: undefined, depois: 17 }, { antes: 37, depois: undefined }]);
});

test('o estado do dente é só registro: não paga, tem o mesmo id em todo aparelho, e sem nada a dizer sai', () => {
  const s = loja(), antes = xp(s);
  s().guardarDente(36, { feitos: [{ tipo: 'restauracao', desde: '2019' }, { tipo: 'canal', desde: '2024-05' }, { tipo: 'invento' }], noLugar: 'implante' });
  s().guardarDente(18, { presenca: 'ausente', noLugar: 'implante', motivo: 'extraido', desde: '2020', feitos: [{ tipo: 'restauracao' }] });
  assert.equal(xp(s), antes);
  assert.equal(s().tasks.length + s().habits.length, 0);
  const d36 = s().saudeItens.find(i => i.id === 'dente:36');
  assert.deepEqual([d36.kind, d36.parte, d36.feitos.length, 'noLugar' in d36], ['parte', 'boca-dentes', 2, false], 'só dente ausente tem algo no lugar');
  const marcas = lib.marcasDosDentes(s().saudeItens);
  assert.equal(lib.descricaoDoDente(marcas.get(36)), 'Restauração, canal');
  assert.deepEqual([marcas.get(18).feitos, lib.descricaoDoDente(marcas.get(18)), lib.descricaoDoDente(marcas.get(11))], [[], 'Implante', 'Nada anotado']);
  // As partes do corpo não enxergam os dentes, nem em versões antigas do app.
  assert.deepEqual([lib.resumoDoCorpo(s().saudeItens).length, lib.ausencias(s().saudeItens).size], [0, 0]);
  s().guardarParteDoCorpo({ parte: 'boca-dentes' }, {});
  assert.equal(s().saudeItens.length, 2, 'guardar a parte "Boca e dentes" vazia não leva os dentes junto');
  s().guardarDente(36, {});
  assert.equal(s().saudeItens.some(i => i.id === 'dente:36'), false);
  const volta = lib.decodeCore(JSON.parse(JSON.stringify(lib.encodeCore(s()))));
  assert.deepEqual(volta.saudeItens, JSON.parse(JSON.stringify(s().saudeItens)));
});

test('o problema pinta os dentes dele, vale o mais urgente, e resolvido não pinta', () => {
  const itens = [problema('cárie', [36, 37]), problema('dor', [36], { situacao: 'investigando' }), problema('velha', [11], { situacao: 'resolvido' }), problema('gengivite', undefined)];
  const marcas = lib.marcasDosDentes(itens);
  assert.deepEqual([marcas.get(36).situacao, marcas.get(36).problemas, marcas.get(37).problemas, marcas.get(11).situacao, marcas.get(12).situacao], ['ativo', 2, 1, undefined, undefined]);
  assert.match(lib.resumoParaMedico({ itens, registros: [], tasks: [], habits: [] }, HOJE, { meses: 6, corpo: true }), /cárie \(Boca e dentes, dentes 36 e 37\)/);
});

test('ida ao dentista: a que já tinha passado é só registro; a de hoje e a que estava marcada pagam', () => {
  assert.equal(lib.idaSoDeRegistro(ida('a', { situacao: 'aconteceu', dia: dias(-30) }), HOJE), true);
  assert.equal(lib.idaSoDeRegistro(ida('a', { situacao: 'aconteceu', dia: HOJE }), HOJE), false);
  assert.equal(lib.idaSoDeRegistro(ida('a', { situacao: 'aconteceu', dia: dias(-1) }), HOJE, ida('a', { dia: dias(-1) })), false, 'estava marcada antes');
  assert.equal(lib.idaSoDeRegistro(ida('a', { situacao: 'aconteceu', dia: dias(-30), especialidade: 'cardiologia' }), HOJE), false, 'só a boca');
  const s = loja(), antes = xp(s);
  s().guardarAtendimento(ida('velha', { situacao: 'aconteceu', dia: dias(-30), soRegistro: true, dentes: [36] }));
  assert.deepEqual([xp(s), s().tasks.length], [antes, 0]);
  assert.equal(lib.ultimaIdaAoDentista(estado(s), HOJE), dias(-30), 'mas entra no histórico');
  s().guardarAtendimento(ida('marcada', { dia: HOJE, dentes: [36, 37] }));
  s().responderAtendimento('marcada', 'fui');
  const depois = xp(s);
  assert.ok(depois > antes, 'o "Fui" paga como sempre');
  s().anotarFeitosDaIda([36, 37], ['restauracao'], HOJE, 'marcada');
  s().anotarFeitosDaIda([36], ['restauracao'], HOJE, 'marcada');
  s().anotarFeitosDaIda([37], ['extracao'], HOJE, 'marcada');
  assert.equal(xp(s), depois, 'o que fizeram não paga de novo');
  assert.equal(lib.registroDoDente(s().saudeItens, 36).feitos.length, 1, 'responder duas vezes não repete');
  assert.deepEqual([lib.registroDoDente(s().saudeItens, 37).presenca, lib.registroDoDente(s().saudeItens, 37).motivo], ['ausente', 'extraido']);
  assert.deepEqual(lib.linhaDoDente(estado(s), 36).map(p => p.dia), [HOJE, HOJE, dias(-30)]);
  assert.deepEqual([lib.seisMesesDepois('2026-08-31'), lib.seisMesesDepois('2026-12-22')], ['2027-02-28', '2027-06-22']);
});

test('escovar: conclui ao chegar à meta, uma vez no dia, e desmarcar desfaz', () => {
  const s = loja(), zero = xp(s), hoje = new Date();
  s().ligarCuidadoDaBoca('escovar', 3);
  assert.deepEqual([ciclo(s, 'escovar').areaId, ciclo(s, 'escovar').subareaId, ciclo(s, 'escovar').recurrenceType], ['area-saude-fisica', 'sub-saude-fisica-bucal', 'DAILY']);
  s().marcarCuidadoDaBoca('escovar'); s().marcarCuidadoDaBoca('escovar');
  assert.deepEqual([xp(s), feitoEm(ciclo(s, 'escovar'), HOJE)], [zero, false], 'duas de três ainda não');
  s().marcarCuidadoDaBoca('escovar');
  const pago = xp(s);
  assert.ok(pago > zero);
  s().marcarCuidadoDaBoca('escovar');
  assert.equal(xp(s), pago, 'a quarta não paga de novo');
  assert.equal(ciclo(s, 'escovar').completions.length, 1);
  s().desmarcarCuidadoDaBoca('escovar'); s().desmarcarCuidadoDaBoca('escovar');
  assert.deepEqual([xp(s), ciclo(s, 'escovar').completions.length, lib.vezesNoDia(ciclo(s, 'escovar'), hoje)], [zero, 0, 2]);
  // Paga o mesmo que um ciclo comum igual.
  const c = loja(), base = xp(c), comum = c().addHabit({ title: 'Comum', areaId: 'area-saude-fisica', subareaId: 'sub-saude-fisica-bucal', recurrenceType: 'DAILY', effortLevel: 1 });
  c().completeHabit(comum.id, 0, new Date());
  assert.equal(Math.round((xp(c) - base) * 1000), Math.round((pago - zero) * 1000));
});

test('nos Ciclos: a caixinha marca o que falta, desmarcar devolve só o que ela somou, e o cartão conta as vezes', () => {
  const s = loja(), hoje = new Date();
  s().ligarCuidadoDaBoca('escovar', 3);
  s().marcarCuidadoDaBoca('escovar');
  const id = ciclo(s, 'escovar').id, feito = () => ciclo(s, 'escovar').completions.length === 1;
  const cartao = () => lib.modeloDoCartao({ habit: ciclo(s, 'escovar') }, { data: hoje, concluido: feito, areaDe: () => undefined });
  assert.deepEqual([cartao().origem, cartao().dado.texto, cartao().estado], ['boca', '1/3', 'parcial']);
  s().concluirCicloDaBoca(id, hoje, 0);
  assert.deepEqual([feito(), lib.vezesNoDia(ciclo(s, 'escovar'), hoje)], [true, 3]);
  s().desfazerCicloDaBoca(id, hoje);
  assert.deepEqual([feito(), lib.vezesNoDia(ciclo(s, 'escovar'), hoje)], [false, 1], 'a que foi marcada à mão fica');
  s().marcarCuidadoDaBoca('escovar'); s().marcarCuidadoDaBoca('escovar');
  assert.equal(feito(), true);
  s().desfazerCicloDaBoca(id, hoje);
  assert.deepEqual([feito(), lib.vezesNoDia(ciclo(s, 'escovar'), hoje)], [false, 2]);
  s().concluirCicloDaBoca(id, hoje, 0);
  s().desmarcarCuidadoDaBoca('escovar');
  assert.deepEqual([feito(), lib.vezesNoDia(ciclo(s, 'escovar'), hoje)], [false, 2], 'na boca, sai uma por vez');
});

test('mudar a meta vale de hoje em diante; parar guarda o histórico e ligar de novo reabre o mesmo ciclo', () => {
  const s = loja(), ontem = new Date(); ontem.setDate(ontem.getDate() - 1);
  s().ligarCuidadoDaBoca('escovar', 2);
  const id = ciclo(s, 'escovar').id;
  s().marcarCuidadoDaBoca('escovar', ontem); s().marcarCuidadoDaBoca('escovar', ontem); s().marcarCuidadoDaBoca('escovar');
  s().ligarCuidadoDaBoca('escovar', 4);
  assert.deepEqual([lib.metaDaBoca(ciclo(s, 'escovar'), ontem), lib.metaDaBoca(ciclo(s, 'escovar'), new Date()), ciclo(s, 'escovar').completions.length], [2, 4, 1]);
  s().ligarCuidadoDaBoca('escovar', 1);
  assert.equal(ciclo(s, 'escovar').completions.length, 2, 'a meta menor já estava cumprida hoje');
  s().desligarCuidadoDaBoca('escovar');
  assert.deepEqual([lib.estaLigado(ciclo(s, 'escovar'), HOJE), ciclo(s, 'escovar').completions.length], [false, 2]);
  s().ligarCuidadoDaBoca('escovar', 3);
  assert.deepEqual([ciclo(s, 'escovar').id, lib.estaLigado(ciclo(s, 'escovar'), HOJE)], [id, true]);
  s().ligarCuidadoDaBoca('fio', 1); s().desligarCuidadoDaBoca('fio');
  assert.equal(ciclo(s, 'fio'), undefined, 'sem histórico, o ciclo sai');
  assert.throws(() => s().ligarCuidadoDaBoca('escovar', 0), /1 a 5/);
  s().apagarTudoDaEnfermaria();
  assert.ok(ciclo(s, 'escovar'), 'a rotina continua da pessoa');
});

test('a troca da escova só aparece na Boca: fora do Espelho, com o mesmo registro, os mesmos pontos e o recado genérico', () => {
  const s = loja();
  const escova = s().addManutencaoDoCatalogo('troca-da-escova', dias(-100)), corte = s().addManutencaoDoCatalogo('corte-de-cabelo', dias(-40));
  assert.deepEqual(lib.manutencoesDoEspelho(s().espelhoItens).map(m => m.id), [corte.id]);
  assert.equal(lib.catalogoVisivel({ ...lib.SEM_INTERRUPTORES, cabelo: true }).some(i => i.id === 'troca-da-escova'), false, 'nem para escolher');
  const recados = fonte => fonte(s(), new Date(), { nomes: true });
  assert.deepEqual(recados(lib.recadosDoEspelho).map(r => r.titulo), ['Corte de cabelo: faz 40 dias']);
  const [daBoca, ...resto] = recados(lib.recadosDaEnfermaria);
  assert.deepEqual([resto.length, daBoca.titulo, daBoca.apoio, daBoca.acao.rota], [0, 'Um cuidado da sua rotina', 'Já passou do prazo', '/enfermaria/boca']);
  assert.doesNotMatch(JSON.stringify(daBoca), /escova|dente|boca[^"]/i);
  const antes = xp(s);
  s().fazerManutencao(escova.id, HOJE);
  assert.ok(xp(s) > antes, 'paga como antes');
  assert.equal(recados(lib.recadosDaEnfermaria).length, 0, 'trocou, o recado some');
  s().arquivarManutencao(escova.id, true);
  assert.equal(recados(lib.recadosDaEnfermaria).length, 0);
});
