import test from 'node:test';
import assert from 'node:assert/strict';
import { loadComponent } from './load-component.mjs';

const { APP_ROUTES } = loadComponent('src/lib/app-routes.ts');
const palavras = (texto) => texto.trim().split(/\s+/).filter(Boolean);

test('every route has a functional subtitle of 3 to 6 words', () => {
  for (const rota of APP_ROUTES) {
    const n = palavras(rota.description).length;
    assert.ok(n >= 3 && n <= 6, `${rota.id}: "${rota.description}" has ${n} words`);
  }
});

test('no subtitle repeats another', () => {
  const vistos = new Map();
  for (const rota of APP_ROUTES) {
    const chave = rota.description.trim().toLocaleLowerCase('pt-BR');
    assert.ok(!vistos.has(chave), `${rota.id} repeats ${vistos.get(chave)}: "${rota.description}"`);
    vistos.set(chave, rota.id);
  }
});

test('the main sections carry the approved subtitles', () => {
  const por = Object.fromEntries(APP_ROUTES.map((r) => [r.id, r.description]));
  assert.equal(por.santuario, 'Seu dia e seu personagem');
  assert.equal(por.rituais, 'Tarefas que você faz uma vez');
  assert.equal(por.invocar, 'Criar encargo, ciclo ou trilha');
  assert.equal(por.pilares, 'Seus quatro elementos em equilíbrio');
  assert.equal(por.cassino, 'Sorteia sua próxima atividade');
  assert.equal(por.mapa, 'Todas as páginas do app');
});
