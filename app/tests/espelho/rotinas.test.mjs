import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// A rotina no espelho (22/12/2026): a ferramenta de cada passo, a rotina da hora, o próximo passo e o ajuste dos passos sem mexer na régua dos pontos.
const out = await build({ stdin: { contents: `export * from './src/lib/espelho/rotinas'; export { ferramentaDoPasso, FERRAMENTAS } from './src/lib/espelho/ferramentas'; export { MODELOS_DE_ROTINA } from './src/lib/espelho/catalogo';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, plain = valor => JSON.parse(JSON.stringify(valor));
const cicloDe = (s, id) => s().habits.find(habit => habit.id === `espelho-rotina-${id}`), passosDe = (s, id) => cicloDe(s, id).childHabits.map(filho => [filho.title, filho.plannedTimeMinutes]);
const loja = () => { const f = fixture(); return () => f.core.getState(); };

test('cada passo dos modelos tem a sua ferramenta, sem repetir dentro da rotina', () => {
  for (const modelo of lib.MODELOS_DE_ROTINA) {
    const ids = modelo.passos.map(passo => lib.ferramentaDoPasso(passo.titulo, modelo.subarea));
    for (const id of ids) assert.ok(lib.FERRAMENTAS.includes(id), id);
    assert.equal(new Set(ids).size, ids.length, `${modelo.id}: ${ids}`);
  }
  assert.equal(lib.ferramentaDoPasso('PROTETOR solar', 'sub-cuidado-pele'), 'frasco-protetor');
  assert.equal(lib.ferramentaDoPasso('Máscara', 'sub-cuidado-cabelo'), 'pote', 'com acento também');
  assert.equal(lib.ferramentaDoPasso('algo só meu', 'sub-cuidado-pele'), 'conta-gotas', 'sem pista, vale a subárea');
});

test('a agenda em palavras e quando a rotina volta', () => {
  assert.equal(lib.textoDaAgenda({ agenda: { tipo: 'diaria' }, periodo: 'manha' }), 'Todo dia, de manhã');
  assert.equal(lib.textoDaAgenda({ agenda: { tipo: 'semana', dias: [0] } }), 'No domingo');
  assert.equal(lib.textoDaAgenda({ agenda: { tipo: 'semana', dias: [1, 3, 5] }, periodo: 'noite' }), 'Seg, qua e sex, de noite');
  assert.deepEqual(plain(lib.quandoVolta({ tipo: 'diaria' }, 2)), { emDias: 1, texto: 'amanhã' });
  assert.deepEqual(plain(lib.quandoVolta({ tipo: 'semana', dias: [0] }, 2)), { emDias: 5, texto: 'no domingo' });
  assert.deepEqual(plain(lib.quandoVolta({ tipo: 'semana', dias: [2] }, 2)), { emDias: 7, texto: 'na terça' });
});

test('a rotina da hora: a que está pela metade, depois a desta parte do dia', () => {
  const manha = { id: 'm', periodo: 'manha', feitos: 0, total: 3 }, noite = { id: 'n', periodo: 'noite', feitos: 0, total: 4 }, livre = { id: 'l', feitos: 0, total: 2 };
  assert.equal(lib.rotinaDaHora([noite, manha], 8), 'm'); assert.equal(lib.rotinaDaHora([manha, noite], 21), 'n'); assert.equal(lib.rotinaDaHora([manha, noite], 1), 'n');
  assert.equal(lib.rotinaDaHora([manha, { ...livre, feitos: 1 }], 8), 'l');
  assert.equal(lib.rotinaDaHora([{ ...manha, feitos: 3 }, livre], 8), 'l');
  assert.equal(lib.rotinaDaHora([{ ...manha, feitos: 3 }], 8), 'm', 'tudo feito: mostra a primeira');
  assert.equal(lib.rotinaDaHora([], 8), undefined);
});

test('o próximo passo segue a ordem e volta ao que ficou para trás', () => {
  const passos = (...feitos) => feitos.map((feito, i) => ({ id: `${i}`, feito }));
  assert.equal(lib.proximoPasso(passos(true, false, false), '0'), '1');
  assert.equal(lib.proximoPasso(passos(false, true, true), '2'), '0');
  assert.equal(lib.proximoPasso(passos(true, true, false), '2'), undefined, 'o que acabou de ser marcado não volta');
});

test('os minutos andam de um em um e, depois de 10, de cinco em cinco', () => {
  assert.deepEqual([[9, 1], [10, 1], [12, 1], [240, 1], [15, -1], [12, -1], [10, -1], [0, -1]].map(([valor, para]) => lib.mudarMinutos(valor, para)), [10, 15, 15, 240, 10, 10, 9, 0]);
});

test('ajustar os passos: muda, põe, tira e reordena, com o tempo da rotina refeito', () => {
  const s = loja(), rotina = s().addRotinaDeModelo('pele-manha'), [limpar, hidratar, protetor] = cicloDe(s, rotina.id).childHabits;
  s().ajustarPassosDaRotina(rotina.id, [{ id: protetor.id, titulo: 'Protetor', minutos: 3 }, { titulo: 'Tônico' }, { id: limpar.id, titulo: limpar.title, minutos: 2 }, { titulo: '   ' }]);
  assert.deepEqual(passosDe(s, rotina.id), [['Protetor', 3], ['Tônico', 0], ['Limpar o rosto', 2]]);
  assert.ok(!cicloDe(s, rotina.id).childHabits.some(filho => filho.id === hidratar.id));
  assert.equal(cicloDe(s, rotina.id).plannedTimeMinutes, 5);
  assert.ok(cicloDe(s, rotina.id).childHabits.every(filho => filho.plannedPoints === 1 && filho.subareaId === 'sub-cuidado-pele'), 'a régua é a de sempre');
  const antes = JSON.stringify(s().habits); s().ajustarPassosDaRotina(rotina.id, cicloDe(s, rotina.id).childHabits.map(filho => ({ id: filho.id, titulo: filho.title, minutos: filho.plannedTimeMinutes || undefined })));
  assert.equal(JSON.stringify(s().habits), antes, 'salvar sem mudar não mexe em nada');
});

test('ajustar guarda o histórico e os pontos dos passos que ficam; o que sai leva os dele, como nos Ciclos', () => {
  const s = loja(), rotina = s().addRotinaDeModelo('pele-manha'), [limpar, hidratar, protetor] = cicloDe(s, rotina.id).childHabits;
  s().completeHabitChild(limpar.id, 2, new Date()); s().completeHabitChild(hidratar.id, 1, new Date());
  const comum = loja(), igual = comum().addRotinaDeModelo('pele-manha'); comum().completeHabitChild(cicloDe(comum, igual.id).childHabits[0].id, 2, new Date());
  s().ajustarPassosDaRotina(rotina.id, [protetor, hidratar, limpar].map(filho => ({ id: filho.id, titulo: `${filho.title}!`, minutos: 7 }))); assert.equal(s().user.xp_earth, 3, 'renomear, mudar o tempo e a ordem não mexe nos pontos');
  s().ajustarPassosDaRotina(rotina.id, [{ id: protetor.id, titulo: protetor.title, minutos: 1 }, { id: limpar.id, titulo: 'Lavar o rosto', minutos: 2 }]);
  assert.equal(s().user.xp_earth, comum().user.xp_earth, 'fica só o que o passo que ficou rendeu');
  assert.equal(cicloDe(s, rotina.id).childHabits.find(filho => filho.id === limpar.id).completions.length, 1);
});

test('ajustar recusa sem mexer em nada: rotina vazia, tempo absurdo ou passos demais', () => {
  const s = loja(), rotina = s().addRotinaDeModelo('pele-manha'), antes = JSON.stringify(passosDe(s, rotina.id));
  assert.throws(() => s().ajustarPassosDaRotina(rotina.id, [{ titulo: ' ' }]), /ao menos um passo/);
  assert.throws(() => s().ajustarPassosDaRotina(rotina.id, [{ titulo: 'a', minutos: 999 }]), /minutos/);
  assert.throws(() => s().ajustarPassosDaRotina(rotina.id, Array.from({ length: 21 }, () => ({ titulo: 'a' }))), /até 20/);
  assert.throws(() => s().ajustarPassosDaRotina('nada', [{ titulo: 'a' }]), /não encontrada/);
  assert.equal(JSON.stringify(passosDe(s, rotina.id)), antes);
});
