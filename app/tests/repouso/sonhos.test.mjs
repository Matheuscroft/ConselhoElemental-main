import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Sonhos (ADR-010, fase 2): o diário dentro do Repouso. Só o sonho com texto vale o ciclo "Anotar o sonho" (+5 de Água, uma vez por
// dia); "não lembro" marca a tentativa e não pontua; o sonho não atrapalha a noite; os recados nunca citam o que se sonhou.
const empacotar = async conteudo => {
  const out = await build({ stdin: { contents: conteudo, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false,
    alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
  return mod.exports;
};
const m = await empacotar(`export * from './src/lib/repouso/noites'; export * from './src/lib/repouso/sonhos'; export { recadosDoRepouso } from './src/lib/recados/fontes/repouso'; export { collectLedger } from './src/lib/domain/ledger'; export { toRecords } from './src/lib/sync/records';`);

const ha = dias => m.diasAntes(new Date(), dias);
const dia = dias => m.chaveDoDia(ha(dias));
const sonho = (dias, extra = {}) => ({ dia: dia(dias), texto: 'Eu voava sobre o mar.', ...extra });
const noite = dias => ({ tipo: 'noite', dia: dia(dias), dormiu: dias === 0 ? '16:01' : '23:00', acordou: dias === 0 ? '00:01' : '07:00' });
const ciclo = s => s().habits.find(habit => habit.sourceModule === 'modulo_sonhos');
const xp = s => [s().user.xp_earth, s().user.xp_fire, s().user.xp_water, s().user.xp_air];
const comCiclo = (s, desde = 40) => { const habit = s().putSonhosInCycles(); s().updateHabit(habit.id, { startDate: ha(desde) }); return habit; };

test('o sonho precisa de texto, limpa as etiquetas e respeita os 7 dias', () => {
  const { core } = fixture();
  const s = () => core.getState();
  const r = s().addSonho(sonho(1, { etiquetas: ['#Mar', ' mar ', 'Voando', ''], tom: 'bom', lucido: true }));
  assert.deepEqual([r.tipo, r.dia, r.minutos, r.metaMinutos, r.sonho.lembrou, r.sonho.etiquetas, r.sonho.tom, r.sonho.lucido, r.sonho.recorrente], ['sonho', dia(1), 0, null, true, ['mar', 'voando'], 'bom', true, false]);
  assert.throws(() => s().addSonho(sonho(1, { texto: '   ' })), /Escreva o sonho/);
  assert.throws(() => s().addSonho(sonho(1, { texto: 'x', etiquetas: Array.from({ length: 9 }, (_, i) => `e${i}`) })), /até 8 etiquetas/);
  assert.throws(() => s().addSonho(sonho(1, { texto: 'x', etiquetas: ['a'.repeat(25)] })), /até 24/);
  assert.throws(() => s().addSonho(sonho(1, { texto: 'x', tom: 'alegre' })), /bom, estranho ou pesadelo/);
  assert.throws(() => s().addSonho(sonho(-1)), /não chegou/);
  assert.throws(() => s().addSonho(sonho(8)), /7 dias/);
  assert.equal(s().addSonho(sonho(1, { texto: 'Outro sonho da mesma noite.' })).dia, dia(1), 'mais de um sonho no dia');
  const editado = s().updateSonho(r.id, { texto: 'Eu voava sobre o rio.', etiquetas: ['rio'] });
  assert.deepEqual([editado.id, editado.dia, editado.sonho.texto, editado.sonho.etiquetas], [r.id, dia(1), 'Eu voava sobre o rio.', ['rio']]);
  assert.throws(() => s().updateSonho(r.id, { texto: '' }), /Escreva o sonho/);
});

test('sem o ciclo nada pontua; com ele, +5 de Água só com o sonho do dia, uma vez, e apagar desfaz', () => {
  const sem = fixture().core;
  sem.getState().addSonho(sonho(0));
  assert.deepEqual(xp(sem.getState), [0, 0, 0, 0]);
  assert.equal(ciclo(sem.getState), undefined);

  const { core } = fixture();
  const s = () => core.getState();
  const prana = s().user.pranaLevel;
  const habit = comCiclo(s);
  assert.deepEqual([habit.title, habit.areaId, habit.subareaId, habit.elementId, habit.baseValue, habit.plannedPoints, habit.plannedTimeMinutes, habit.recurrenceType],
    ['Anotar o sonho', 'area-espiritualidade', 'sub-espiritualidade-autoconhecimento', 'agua', 5, 5, 0, 'DAILY']);
  assert.equal(s().putSonhosInCycles().id, habit.id, 'um ciclo só');
  s().completeHabit(habit.id, 0);
  assert.equal(ciclo(s).completions.length, 0, 'nenhum caminho conclui sem o sonho do dia');
  const registro = s().addSonho(sonho(0));
  assert.equal(ciclo(s).completions.length, 1);
  assert.equal(xp(s)[2], 5, '+5 de Água');
  const outro = fixture().core;
  const comum = outro.getState().addHabit({ title: 'Comum', areaId: 'area-espiritualidade', subareaId: 'sub-espiritualidade-autoconhecimento', elementId: 'agua', recurrenceType: 'DAILY', plannedPoints: 5, baseValue: 5, plannedTimeMinutes: 0 });
  outro.getState().completeHabit(comum.id, 0);
  assert.deepEqual(xp(s), xp(outro.getState), 'paga como um ciclo comum');
  s().addSonho(sonho(0, { texto: 'Um segundo sonho.' }));
  assert.deepEqual([ciclo(s).completions.length, xp(s)[2]], [1, 5], 'uma vez por dia');
  s().removeSono(registro.id);
  assert.equal(ciclo(s).completions.length, 1, 'ainda há um sonho no dia');
  s().removeSono(s().sleepEntries.find(item => item.tipo === 'sonho').id);
  assert.deepEqual([ciclo(s).completions.length, ...xp(s)], [0, 0, 0, 0, 0], 'sem sonho, os pontos saem');
  assert.equal(s().user.pranaLevel, prana, 'o Prana não muda');
  s().takeSonhosOutOfCycles();
  s().addSonho(sonho(0));
  assert.equal(ciclo(s).completions.length, 0, 'fora dos Ciclos, as novas não pontuam');
});

test('"não lembro" marca a tentativa, não pontua e cede ao sonho do mesmo dia', () => {
  const { core } = fixture();
  const s = () => core.getState();
  comCiclo(s);
  const tentativa = s().marcarNaoLembro(dia(0));
  assert.deepEqual([tentativa.tipo, tentativa.sonho.lembrou, tentativa.sonho.texto, m.marcaDoDia(s().sleepEntries, dia(0))], ['sonho', false, '', 'tentou']);
  assert.equal(s().marcarNaoLembro(dia(0)).id, tentativa.id, 'uma tentativa por dia');
  assert.deepEqual([ciclo(s).completions.length, ...xp(s)], [0, 0, 0, 0, 0], 'tentar não pontua');
  assert.equal(m.todosOsSonhos(s().sleepEntries).length, 0, 'a tentativa não é sonho');
  s().addSonho(sonho(0));
  assert.deepEqual([s().sleepEntries.filter(item => item.tipo === 'sonho').length, m.marcaDoDia(s().sleepEntries, dia(0)), ciclo(s).completions.length], [1, 'sonho', 1], 'o sonho toma o lugar da tentativa');
  assert.equal(s().marcarNaoLembro(dia(0)), null, 'com sonho no dia, não há o que marcar');
  assert.throws(() => s().marcarNaoLembro(dia(9)), /7 dias/);
});

test('o sonho não atrapalha a noite: meta, cochilos, ciclo do sono e noites abaixo da meta seguem iguais', () => {
  const { core } = fixture();
  const s = () => core.getState();
  s().addSono(noite(1));
  const antes = { curtas: m.abaixoDaMeta(s().sleepEntries, new Date(), 7), apoio: m.sugerirProfissional(s().sleepEntries, dia(0)) };
  s().addSonho(sonho(1)); s().marcarNaoLembro(dia(2));
  assert.deepEqual({ curtas: m.abaixoDaMeta(s().sleepEntries, new Date(), 7), apoio: m.sugerirProfissional(s().sleepEntries, dia(0)) }, antes);
  assert.equal(m.noiteDoDia(s().sleepEntries, dia(1)).tipo, 'noite');
  assert.equal(m.cochilosDoDia(s().sleepEntries, dia(1)).length, 0);
  assert.equal(m.ultimosDias(s().sleepEntries, new Date(), 7).filter(item => item.noite).length, 1);
  s().addSono(noite(2));
  assert.equal(s().sleepEntries.filter(item => item.tipo === 'noite').length, 2, 'dá para registrar a noite de um dia que já tem sonho');
  s().removeAllSono();
  assert.equal(s().sleepEntries.length, 0, 'apagar tudo leva os sonhos junto');
});

test('busca sem acento, etiquetas, tom, selos e as mais usadas', () => {
  const { core } = fixture();
  const s = () => core.getState();
  s().addSonho(sonho(0, { texto: 'Estava na escola e esqueci a prova.', etiquetas: ['escola', 'prova'], tom: 'estranho', recorrente: true }));
  s().addSonho(sonho(1, { texto: 'Nadava no mar com golfinhos.', etiquetas: ['água', 'mar'], tom: 'bom', lucido: true }));
  s().addSonho(sonho(2, { texto: 'Fui perseguida numa casa escura.', etiquetas: ['casa'], tom: 'pesadelo' }));
  s().marcarNaoLembro(dia(3));
  const lista = s().sleepEntries;
  const textos = filtro => m.filtrarSonhos(lista, filtro).map(item => item.sonho.texto.slice(0, 6));
  assert.deepEqual(textos({}), ['Estava', 'Nadava', 'Fui pe'], 'do mais recente para o mais antigo, sem a tentativa');
  assert.deepEqual(textos({ busca: 'AGUA' }), ['Nadava'], 'acha pela etiqueta, sem acento nem maiúscula');
  assert.deepEqual(textos({ busca: 'perseguida' }), ['Fui pe']);
  assert.deepEqual(textos({ tom: 'bom' }), ['Nadava']);
  assert.deepEqual(textos({ lucido: true }), ['Nadava']);
  assert.deepEqual(textos({ recorrente: true }), ['Estava']);
  assert.deepEqual(textos({ etiqueta: 'casa' }), ['Fui pe']);
  assert.equal(textos({ busca: 'xyz' }).length, 0);
  assert.deepEqual(m.etiquetasMaisUsadas(lista, 2).map(item => item.vezes), [1, 1]);
});

test('os recados convidam sem citar o sonho: manhã com a noite registrada, e o convite raro de quem já usa o diário', () => {
  const agora = new Date(); agora.setHours(9, 0, 0, 0);
  const hoje = m.chaveDoDia(agora);
  const recados = (sleepEntries, quando = agora) => m.recadosDoRepouso({ sleepEntries }, quando, { nomes: true, hemisferio: 'south' }).filter(item => item.id.startsWith('repouso:sonho'));
  const { core } = fixture();
  const s = () => core.getState();
  assert.equal(recados(s().sleepEntries).length, 0, 'sem noite hoje, nada');
  s().addSono(noite(0));
  const [manha] = recados(s().sleepEntries);
  assert.deepEqual([manha.id, manha.tipo, manha.titulo, manha.acao.rota, manha.janela], [`repouso:sonho:${hoje}`, 'convite', 'Anotou o sonho?', '/repouso?aba=sonhos', { de: 6, ate: 13 }]);
  s().marcarNaoLembro(dia(0));
  assert.equal(recados(s().sleepEntries).length, 0, 'tentar lembrar também responde ao convite');
  s().removeSono(s().sleepEntries.find(item => item.tipo === 'sonho').id);
  s().addSonho(sonho(0, { texto: 'Um segredo que não pode aparecer.', etiquetas: ['segredo'] }));
  assert.equal(recados(s().sleepEntries).length, 0, 'com o sonho anotado, nada');

  // O convite raro: só com 3 sonhos guardados e 14 dias de pausa.
  const antigos = [20, 21, 22].map(n => ({ ...s().sleepEntries.find(item => item.tipo === 'sonho'), id: `a${n}`, dia: dia(n) }));
  const [parado] = recados(antigos);
  assert.deepEqual([parado.id, parado.titulo, parado.dispensar], [`repouso:sonho-parado:${dia(20)}`, 'O diário de sonhos está quieto', { dias: 30 }]);
  assert.equal(recados(antigos.slice(0, 2)).length, 0, 'dois sonhos não bastam');
  assert.equal(recados(antigos.map(item => ({ ...item, dia: dia(5) }))).length, 0, 'recente, não há pausa');
  const texto = JSON.stringify(recados(antigos)) + JSON.stringify(manha);
  assert.ok(!/segredo|voava|mar/i.test(texto), 'o recado nunca cita o sonho');
});

test('fora da Harmonia do dia, e o sonho vira uma linha em sleep_entries', async () => {
  const dias = Array.from({ length: 30 }, (_, i) => `2026-11-${String(i + 1).padStart(2, '0')}`);
  const nucleo = {
    habits: [
      { id: 'sonho', sourceModule: 'modulo_sonhos', completions: [] },
      { id: 'outro', completions: dias.map(d => ({ id: `o${d}`, completionDate: `${d}T12:00:00.000Z`, score: 5 })) },
    ],
    tasks: [],
    user: { dayCloses: dias.map(d => ({ id: d, due: [{ ref: 'habit:sonho', element: 'agua' }, { ref: 'habit:outro', element: 'agua' }] })) },
  };
  const harmonia = m.collectLedger({ core: nucleo }).filter(event => event.source === 'harmony');
  assert.equal(harmonia.length, 30 * 4, 'dia sem sonho nunca impede o dia impecável');

  const f = fixture();
  f.core.getState().addSonho(sonho(1)); f.core.getState().marcarNaoLembro(dia(2));
  const arquivo = JSON.parse(await f.createProgressBackup(f.captureProgress('http://fixture.test')));
  const linhas = m.toRecords({ core: arquivo.stores.core.state, fitness: arquivo.stores.fitness.state }).filter(row => row.table === 'sleep_entries');
  assert.deepEqual(linhas.map(row => row.data.sonho.lembrou).sort(), [false, true]);
  assert.ok(linhas.every(row => row.id === row.data.id));
});

test('do registro da noite, onde o Santuário abre, se chega aos sonhos com um toque', async () => {
  const { readFileSync } = await import('node:fs');
  assert.match(readFileSync('src/components/repouso/RegistroDeSono.tsx', 'utf8'), /aoVerSonhos[\s\S]*Anotar um sonho/);
  assert.match(readFileSync('src/pages/Repouso.tsx', 'utf8'), /aoVerSonhos=\{form\.editando \|\| form\.daVela \? undefined/);
  assert.match(readFileSync('src/components/repouso/DiarioDeSonhos.tsx', 'utf8'), /projeção, a viagem astral/);
});
