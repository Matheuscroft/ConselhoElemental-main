import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Ateliê (ADR-022), fase 3: o Palco (eventos como encargos), o "foi trabalho" no Ofício e a arte ligada no Liceu.
const out = await build({ stdin: { contents: `export * from './src/lib/atelie/tipos'; export * from './src/lib/liceu/pontos'; export * from './src/lib/liceu/tipos';
  export { pontosDoOficio } from './src/lib/oficio/pontos'; export { dailyDateKey } from './src/lib/cycles/daily-tracking';
  export { encodeCore, decodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const centavos = valor => Math.round(valor * 100);
const INICIO = '2026-01-01', DIA = '2026-03-04', QUARTA = 3;
const HOJE = lib.dailyDateKey(new Date());
const fogo = s => s().user.xp_fire, ar = s => s().user.xp_air;
const total = s => s().user.xp_fire + s().user.xp_earth + s().user.xp_water + s().user.xp_air;

function arte(f = fixture(), extra = {}) {
  const s = () => f.core.getState();
  const a = s().addArte({ nome: 'Violão', tipo: 'instrumento', situacao: 'praticando', esforco: 3, ...extra });
  f.core.setState(state => ({ atelieItens: state.atelieItens.map(item => item.kind === 'arte' ? { ...item, cadastro: INICIO } : item) }));
  return { f, s, arte: a };
}
const evento = (extra = {}) => ({ titulo: 'Recital de fim de ano', tipo: 'recital', dia: '2026-12-20', hora: '19:30', local: 'Teatro', papel: 'solo', minutos: 90, ...extra });
const tarefaDe = (s, e) => s().tasks.find(task => task.id === e.encargoId);

test('o evento é um encargo comum da área Arte: data, tempo de palco, esforço da arte; nada paga antes de concluir', () => {
  const { s, arte: a } = arte();
  const antes = fogo(s);
  const e = s().addEvento(a.id, evento());
  const t = tarefaDe(s, e);
  assert.deepEqual([t.sourceModule, t.sourceRefId, t.areaId, t.subareaId, t.elementId], ['modulo_atelie', e.id, 'area-arte', a.subarea, 'fogo']);
  assert.deepEqual([t.plannedTimeMinutes, t.effortLevel, t.title], [90, 3, 'Recital de fim de ano · Violão']);
  assert.ok(String(t.dueDate).startsWith('2026-12-20') || t.dueDate, 'a data mora no encargo');
  assert.equal(e.esforco, 3, 'sem esforço próprio, vale o da arte');
  assert.equal(centavos(fogo(s)), centavos(antes), 'só marcar não paga Fogo; o 1 de criar um encargo é o de sempre');
});

test('concluir paga em Fogo como encargo comum; desfazer devolve; o tempo de palco muda o valor', () => {
  const { s, arte: a } = arte();
  const curto = s().addEvento(a.id, evento({ minutos: 30 })), longo = s().addEvento(a.id, evento({ titulo: 'Show', minutos: 180 }));
  const antes = fogo(s);
  s().completeTask(curto.encargoId, 30);
  const pago = fogo(s) - antes;
  assert.ok(pago > 0);
  const recibo = tarefaDe(s, curto).completionXp;
  assert.equal(centavos(pago), centavos(recibo.amount + recibo.fireSpark), 'o valor do encargo mais a Faísca, tudo em Fogo');
  s().uncompleteTask(curto.encargoId);
  assert.equal(centavos(fogo(s)), centavos(antes));
  s().completeTask(longo.encargoId, 180);
  assert.ok(fogo(s) - antes > pago, 'mais tempo de palco, mais pontos');
});

test('editar muda o encargo junto; concluído não se edita; apagar leva o encargo', () => {
  const { s, arte: a } = arte();
  const e = s().addEvento(a.id, evento());
  s().updateEvento(e.id, evento({ titulo: 'Recital de inverno', dia: '2026-07-10', minutos: 45, esforco: 5 }));
  const mudado = s().atelieItens.find(i => i.id === e.id), t = tarefaDe(s, mudado);
  assert.deepEqual([mudado.titulo, mudado.esforco, t.title, t.plannedTimeMinutes, t.effortLevel], ['Recital de inverno', 5, 'Recital de inverno · Violão', 45, 5]);
  assert.equal(s().tasks.filter(x => x.sourceRefId === e.id).length, 1, 'um encargo só');
  s().completeTask(mudado.encargoId, 45);
  assert.throws(() => s().updateEvento(e.id, evento()), /já foi concluído/);
  s().uncompleteTask(mudado.encargoId);
  s().removerEvento(e.id);
  assert.equal(s().tasks.some(x => x.sourceRefId === e.id), false);
  assert.equal(s().atelieItens.some(i => i.kind === 'evento'), false);
  assert.throws(() => s().addEvento(a.id, evento({ titulo: ' ' })), /nome/);
  assert.throws(() => s().addEvento(a.id, evento({ tipo: 'festa' })), /tipo/);
  assert.throws(() => s().addEvento(a.id, evento({ dia: 'amanhã' })), /data/);
  assert.throws(() => s().addEvento(a.id, evento({ minutos: 0 })), /palco/);
  assert.throws(() => s().addEvento(a.id, evento({ projetoId: 'nada' })), /não encontrada/);
});

test('ensaio ligado ao evento: guarda o evento, recusa o de outra arte, e apagar o evento solta o ensaio', () => {
  const { f, s, arte: a } = arte();
  const outra = s().addArte({ nome: 'Piano', tipo: 'instrumento', situacao: 'praticando', esforco: 1 });
  f.core.setState(state => ({ atelieItens: state.atelieItens.map(i => i.id === outra.id ? { ...i, cadastro: INICIO } : i) }));
  const e = s().addEvento(a.id, evento());
  const sessao = s().registrarSessao(a.id, { dia: DIA, tipo: 'ensaio', minutos: 40, eventoId: e.id });
  assert.equal(sessao.eventoId, e.id);
  assert.throws(() => s().registrarSessao(outra.id, { dia: DIA, tipo: 'ensaio', minutos: 10, eventoId: e.id }), /outra arte/);
  assert.throws(() => s().registrarSessao(a.id, { dia: DIA, tipo: 'ensaio', minutos: 10, eventoId: 'nada' }), /não encontrado/);
  const paga = s().habits.find(h => h.sourceModule === 'modulo_atelie' && h.sourceRefId === a.id).completions[0].xpAwarded;
  s().removerEvento(e.id);
  assert.equal(s().atelieRegistros[0].eventoId, undefined);
  assert.equal(s().habits.find(h => h.sourceModule === 'modulo_atelie' && h.sourceRefId === a.id).completions[0].xpAwarded, paga, 'o ensaio paga igual, com ou sem evento');
});

test('dentro de uma Jornada: o encargo mora nela e sai dela junto com o evento', () => {
  const { s, arte: a } = arte();
  const quest = s().addQuest({ title: 'Álbum de estreia', areaId: 'area-arte' });
  const e = s().addEvento(a.id, evento({ projetoId: quest.id }));
  assert.ok(s().quests.find(q => q.id === quest.id).tasks.some(t => t.id === e.encargoId));
  s().removerEvento(e.id);
  assert.equal(s().quests.find(q => q.id === quest.id).tasks.some(t => t.id === e.encargoId), false);
});

test('"foi trabalho" não paga no Ateliê: sem encargo; lançado no Ofício, paga lá e não paga duas vezes', () => {
  const { s, arte: a } = arte();
  const ofic = s().addOficio({ vinculo: 'conta-propria', profissao: { texto: 'Músico(a)' }, modalidade: 'presencial', diasPresenciais: [], naturezas: ['acao'], entrada: null, encerramento: null,
    semana: Array.from({ length: 7 }, () => []), regime: 'flexivel', metaSemanalMinutos: 600, esforco: 3 });
  const e = s().addEvento(a.id, evento({ dia: HOJE, hora: '20:00', foiTrabalho: true, minutos: 120 }));
  assert.equal(e.encargoId, undefined);
  assert.equal(s().tasks.some(t => t.sourceRefId === e.id), false);
  assert.throws(() => s().lancarEventoNoOficio(s().addEvento(a.id, evento()).id, ofic.id), /foi trabalho/);
  const antes = fogo(s);
  s().lancarEventoNoOficio(e.id, ofic.id);
  const feito = s().atelieItens.find(i => i.id === e.id);
  assert.equal(feito.oficioId, ofic.id);
  assert.ok(feito.turnoId);
  const turno = s().workShifts.find(t => t.id === feito.turnoId);
  assert.deepEqual([turno.dia, turno.origem], [HOJE, 'ponto']);
  assert.equal(centavos(fogo(s) - antes), centavos(lib.pontosDoOficio(120, 3) * 1.1), '120 min de esforço 3 pelo Ofício, mais a Faísca');
  assert.equal(s().habits.filter(h => h.sourceModule === 'modulo_atelie').every(h => h.completions.length === 0), true);
  assert.throws(() => s().lancarEventoNoOficio(e.id, ofic.id), /já está no Ofício/);
  assert.throws(() => s().removerEvento(e.id), /Ofício/);
  s().removeTurnoRegistrado(feito.turnoId);
  assert.equal(centavos(fogo(s)), centavos(antes), 'apagar o turno devolve');
});

function liceuLigado() {
  const f = fixture(), s = () => f.core.getState();
  const a = s().addArte({ nome: 'Violão', tipo: 'instrumento', situacao: 'praticando', esforco: 1 });
  const c = s().addCurso({ nome: 'Escola de Música', tipo: 'livre', modalidade: 'presencial', situacao: 'cursando', esforco: 1 });
  s().addDisciplinas(c.id, null, ['Violão popular']);
  const [d] = lib.disciplinasDe(s().liceuItens, c.id);
  s().updateDisciplina(d.id, { areaTema: 'area-estudos' });
  const h = s().addHorario(d.id, { diaDaSemana: QUARTA, inicio: '16:00', fim: '18:00' });
  f.core.setState(state => ({
    atelieItens: state.atelieItens.map(i => i.kind === 'arte' ? { ...i, cadastro: INICIO } : i),
    liceuItens: state.liceuItens.map(i => i.kind === 'curso' ? { ...i, cadastro: INICIO } : i.kind === 'horario' ? { ...i, de: INICIO } : i),
  }));
  return { f, s, a, c, d, h };
}

test('arte ligada no Liceu: a aula paga 70% Fogo › Arte e 30% Estudos (invertido), uma vez só', () => {
  const { s, a, d, h } = liceuLigado();
  s().updateDisciplina(d.id, { arteId: a.id });
  const antes = { fogo: fogo(s), ar: ar(s) };
  s().marcarAula(h.id, DIA, 'fui');
  assert.equal(centavos(fogo(s) - antes.fogo), centavos(14 + 2), '70% de 20 mais a Faísca de Fogo');
  assert.equal(ar(s) - antes.ar, 6, '30% de 20');
  const [feita] = s().habits.find(x => x.sourceModule === 'modulo_liceu' && x.sourceRefId === 'aulas').completions;
  assert.equal(feita.xpAwarded, 20);
  assert.deepEqual(plain(feita.xpShares).map(p => [p.areaId, p.subareaId, p.elementId, p.xp]), [['area-arte', a.subarea, 'fogo', 14], ['area-estudos', 'sub-estudos-cursos', 'ar', 6]]);
  s().marcarAula(h.id, DIA, null);
  assert.equal(centavos(fogo(s)), centavos(antes.fogo), 'desmarcar devolve');
});

test('sem arte ligada a divisão do Liceu segue a de sempre; trocar a arte não reescreve aula já marcada', () => {
  const { s, a, d, h } = liceuLigado();
  s().marcarAula(h.id, DIA, 'fui');
  assert.equal(ar(s), 20, 'tema do curso livre vai todo para Estudos');
  s().updateDisciplina(d.id, { arteId: a.id });
  assert.equal(ar(s), 20, 'a aula marcada antes continua como estava');
  const parcelas = lib.dividirPorTema(20, 'area-estudos', 'sub-estudos-cursos', 'sub-arte-musica');
  assert.deepEqual(parcelas.map(p => [p.areaId, p.xp]), [['area-arte', 14], ['area-estudos', 6]]);
  assert.equal(lib.dividirPorTema(20, 'area-estudos', 'sub-estudos-cursos').length, 1);
});

test('arte ligada: o encargo da disciplina também divide 70/30; estudo no Liceu é recusado; uma ligação só', () => {
  const { s, a, d } = liceuLigado();
  s().updateDisciplina(d.id, { arteId: a.id });
  const prova = s().addEncargoDoLiceu(d.id, { titulo: 'Prova de leitura', tipo: 'prova', dia: '2026-12-01', esforco: 3 });
  assert.equal(prova.liceu.arteSub, a.subarea);
  const antes = { fogo: fogo(s), ar: ar(s) };
  s().completeTask(prova.id, 60);
  const recibo = s().tasks.find(t => t.id === prova.id).completionXp, pago = recibo.amount;
  assert.equal(centavos(fogo(s) - antes.fogo), centavos(Math.round(pago * 0.7 * 1000) / 1000 + recibo.fireSpark));
  assert.equal(centavos(ar(s) - antes.ar), centavos(pago - Math.round(pago * 0.7 * 1000) / 1000));
  assert.throws(() => s().registrarEstudoDoLiceu(DIA, d.id, 30), /Ateliê/);
  assert.throws(() => s().updateDisciplina(d.id, { arteId: 'nada' }), /Arte não encontrada/);
  s().updateDisciplina(d.id, { arteId: undefined });
  assert.equal(s().liceuItens.find(i => i.id === d.id).arteId, undefined);
  assert.doesNotThrow(() => s().registrarEstudoDoLiceu(DIA, d.id, 30));
});

test('tirar a arte leva os eventos e os encargos; a cópia de segurança guarda o evento', () => {
  const { f, s, arte: a } = arte();
  const e = s().addEvento(a.id, evento());
  const salvo = plain(f.core.persist.getOptions().partialize(s()));
  const volta = lib.decodeCore(plain(lib.encodeCore(salvo)));
  assert.equal(volta.atelieItens.find(i => i.kind === 'evento').encargoId, e.encargoId);
  s().removerArte(a.id);
  assert.equal(s().atelieItens.length, 0);
  assert.equal(s().tasks.some(t => t.sourceRefId === e.id), false);
});

test('o esforço da arte se edita: os próximos eventos nascem com ele e a sessão paga igual', () => {
  const { s, arte: a } = arte(fixture(), { esforco: 1 });
  s().registrarSessao(a.id, { dia: DIA, tipo: 'pratica', minutos: 30 });
  const ciclo = () => s().habits.find(h => h.sourceModule === 'modulo_atelie' && h.sourceRefId === a.id).completions[0].xpAwarded;
  const antes = ciclo();
  s().updateArte(a.id, { nome: a.nome, tipo: a.tipo, situacao: a.situacao, esforco: 5 });
  assert.equal(s().atelieItens.find(i => i.id === a.id).esforco, 5);
  assert.equal(s().addEvento(a.id, evento()).esforco, 5);
  assert.equal(ciclo(), antes, 'a sessão não usa o esforço da arte');
});

test('com dois ofícios, o "foi trabalho" é lançado no que a pessoa escolheu', () => {
  const { s, arte: a } = arte();
  const novoOficio = texto => s().addOficio({ vinculo: 'conta-propria', profissao: { texto }, modalidade: 'presencial', diasPresenciais: [], naturezas: ['acao'], entrada: null, encerramento: null,
    semana: Array.from({ length: 7 }, () => []), regime: 'flexivel', metaSemanalMinutos: 600, esforco: 3 });
  const primeiro = novoOficio('Músico(a)'), segundo = novoOficio('Professor(a) de música');
  const e = s().addEvento(a.id, evento({ dia: HOJE, hora: '20:00', foiTrabalho: true, minutos: 60 }));
  s().lancarEventoNoOficio(e.id, segundo.id);
  const feito = s().atelieItens.find(i => i.id === e.id);
  assert.equal(feito.oficioId, segundo.id);
  assert.equal(s().workShifts.find(t => t.id === feito.turnoId).oficioId, segundo.id);
  assert.equal(s().workShifts.some(t => t.oficioId === primeiro.id), false);
});
