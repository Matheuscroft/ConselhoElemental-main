import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { loadComponent } from '../elemental/load-component.mjs';

const { BrasaoDaTrilha } = loadComponent('src/components/quests/BrasaoDaTrilha.tsx');
const { VazioConquista } = loadComponent('src/components/quests/VazioConquista.tsx');
const { EstadoVazioRitual } = loadComponent('src/components/rituals/EstadoVazioRitual.tsx');
const ler = caminho => readFileSync(new URL(`../../src/${caminho}`, import.meta.url), 'utf8');
const render = (Componente, props) => renderToStaticMarkup(React.createElement(Componente, props));

test('o brasão diz onde você está, não é botão e esconde os losangos da leitura', () => {
  const h = render(BrasaoDaTrilha, { tipo: 'jornada', element: 'ar', done: 1, total: 4 });
  assert.match(h, /Jornada · Ar/);
  assert.match(h, /Etapa 2 de 4/);
  assert.doesNotMatch(h, /<button|<a |tabindex|role="button"/);
  assert.equal((h.match(/data-marco="feito"/g) ?? []).length, 1);
  assert.equal((h.match(/data-marco="atual"/g) ?? []).length, 1);
  assert.match(h, /tr-brasao-losangos" aria-hidden="true"/);
});

test('a trilha completa vira ouro e diz que todos os rituais foram concluídos', () => {
  const h = render(BrasaoDaTrilha, { tipo: 'obra', element: 'terra', done: 3, total: 3 });
  assert.match(h, /data-completa/);
  assert.match(h, /Trilha completa/);
  assert.match(h, /Todos os encargos concluídos/);
  assert.doesNotMatch(h, /data-marco="atual"/);
});

test('o vazio em corrente tem três nós, anel de quatro cores só no primeiro e nenhum botão próprio', () => {
  const h = render(VazioConquista, { forma: 'corrente', titulo: 'Nenhuma trilha traçada ainda' });
  assert.equal((h.match(/cq-corrente-no"/g) ?? []).length, 3);
  assert.equal((h.match(/cq-corrente-anel/g) ?? []).length, 1);
  assert.doesNotMatch(h, /<button/);
  assert.equal((render(VazioConquista, { forma: 'corrente', compacto: true, titulo: 'x' }).match(/cq-corrente-anel/g) ?? []).length, 0);
  assert.match(render(VazioConquista, { titulo: 'x' }), /cq-vazio-runa/);
});

test('o vazio de Rituais abre em leque de cartas e tem uma só ação preenchida: nenhuma', () => {
  const h = render(EstadoVazioRitual, { tipo: 'pending', aoCriar: () => {} });
  assert.match(h, /A mesa está limpa/);
  assert.equal((h.match(/class="cr-carta"/g) ?? []).length, 5);
  assert.doesNotMatch(h, /data-tipo="primario"/);
  assert.match(render(EstadoVazioRitual, { tipo: 'completed' }), /Nada selado ainda hoje/);
  assert.match(render(EstadoVazioRitual, { tipo: 'pending', filtrado: true, elemento: 'fogo' }), /Nenhum encargo de Fogo/);
});

test('os arquivos do lote não usam vidro, tamanho de letra literal, duração literal nem loop infinito', () => {
  for (const arquivo of ['components/quests/brasao-da-trilha.css', 'components/quests/guia-de-familias.css']) {
    const css = ler(arquivo);
    assert.doesNotMatch(css, /backdrop-filter/, arquivo);
    assert.doesNotMatch(css, /font-size:\s*[\d.]+(px|rem|em)/, arquivo);
    assert.doesNotMatch(css, /\b\d+(\.\d+)?m?s\b(?![^;{]*var)/, arquivo);
    assert.doesNotMatch(css, /infinite/, arquivo);
  }
  const vazio = ler('components/quests/quests-uau.css').match(/\.cq-corrente[^\n]*/g).join('\n');
  assert.doesNotMatch(vazio, /infinite|\b\d+m?s\b/);
  assert.doesNotMatch(ler('components/rituals/rituals.css').match(/\.rit-vazio[^\n]*/g).join('\n'), /infinite|\b\d+m?s\b/);
});
