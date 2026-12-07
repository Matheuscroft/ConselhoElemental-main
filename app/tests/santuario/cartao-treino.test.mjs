import test from 'node:test';
import assert from 'node:assert/strict';
import { loadComponent } from '../elemental/load-component.mjs';

const c = loadComponent('src/lib/workout/cartao-treino.ts');
const hoje = new Date(2026, 11, 9, 15); // quarta, 09/12/2026
const iso = (dia, hora = 10) => new Date(2026, 11, dia, hora).toISOString();
const treino = (id, feitoEm) => ({ id, title: id, sourceModule: 'modulo_treino', sourceRefId: `t-${id}`, completions: feitoEm ? [{ completionDate: iso(feitoEm) }] : [] });
const sessao = (nome, dia) => ({ id: nome, nameSnapshot: nome, startedAt: iso(dia, 8), completedAt: iso(dia, 9) });

test('o que falta hoje vem antes do que já foi feito, e ciclos que não são de treino não contam', () => {
  const doDia = [{ id: 'ler', completions: [] }, treino('peito', 9), treino('costas'), treino('pernas')];
  const r = c.treinoDoDia(doDia, null, hoje);
  assert.deepEqual([r.situacao, r.habit.id, r.templateId, r.outros], ['pendente', 'costas', 't-costas', 1]);
});

test('uma sessão aberta vem na frente de tudo', () => {
  const r = c.treinoDoDia([treino('peito'), treino('costas')], { coreHabitId: 'costas', templateId: 't-costas' }, hoje);
  assert.deepEqual([r.situacao, r.habit.id, r.outros], ['andamento', 'costas', 1]);
  const avulso = c.treinoDoDia([], { templateId: undefined }, hoje);
  assert.deepEqual([avulso.situacao, avulso.habit], ['andamento', undefined]);
});

test('feito hoje, e dia sem treino; a conclusão de ontem não vale para hoje', () => {
  assert.equal(c.treinoDoDia([treino('peito', 9)], null, hoje).situacao, 'feito');
  assert.equal(c.treinoDoDia([treino('peito', 8)], null, hoje).situacao, 'pendente');
  assert.equal(c.treinoDoDia([{ id: 'ler', completions: [] }], null, hoje).situacao, 'livre');
});

test('a semana marca os dias treinados a partir do início escolhido', () => {
  const historico = [sessao('a', 6), sessao('b', 7), sessao('c', 7), sessao('velho', 1)];
  const domingo = c.semanaTreinada(historico, hoje, 0);
  assert.deepEqual(domingo.map(d => d.dia.getDate()), [6, 7, 8, 9, 10, 11, 12]);
  assert.deepEqual(domingo.map(d => d.treinou), [true, true, false, false, false, false, false]);
  assert.equal(domingo[3].hoje, true);
  assert.deepEqual(c.semanaTreinada(historico, hoje, 1).map(d => d.dia.getDate()), [7, 8, 9, 10, 11, 12, 13]);
});

test('o último treino é o mais recente, dito em palavras', () => {
  assert.equal(c.ultimoTreino([], hoje), null);
  assert.deepEqual(c.ultimoTreino([sessao('novo', 8), sessao('velho', 1)], hoje), { nome: 'novo', quando: 'ontem' });
  assert.equal(c.ultimoTreino([sessao('x', 9)], hoje).quando, 'hoje');
  assert.equal(c.ultimoTreino([sessao('x', 1)], hoje).quando, 'há 8 dias');
});
