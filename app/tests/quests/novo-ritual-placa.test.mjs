import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const ler = (arquivo) => readFileSync(resolve(root, arquivo), 'utf8');
const semComentarios = (texto) => texto.replace(/\/\*[\s\S]*?\*\//g, '');

// "Novo encargo" abre um caminho novo: veste a Fita do Conselho, a forma especial do botão do app (Fábio, 24/12/2026).
test('"Novo encargo" é a Fita do Conselho e a única da página', () => {
  const pagina = semComentarios(ler('src/pages/Rituais.tsx'));
  const botao = pagina.match(/<button[^>]*className="ds-botao rit-novo"[\s\S]*?<\/button>/)?.[0] ?? '';
  for (const parte of ['data-tipo="primario"', 'data-forma="fita"', 'data-curta=""', 'Novo encargo']) assert.ok(botao.includes(parte), parte);
  assert.equal((pagina.match(/data-forma="fita"/g) ?? []).length, 1, 'uma só fita na página');
});

test('a página não redesenha o botão: a forma vem toda da receita do app', () => {
  const css = semComentarios(ler('src/components/rituals/rituals.css') + ler('src/components/rituals/carta-de-ritual.css'));
  for (const [, seletor, corpo] of css.matchAll(/([^{}]*\.(?:rit-novo|rc-iniciar)[^{}]*)\{([^{}]*)\}/g)) {
    assert.equal(/(^|[;\s])(background|border|border-radius|box-shadow|clip-path|color|font-size|animation)\s*:/.test(corpo), false, seletor.trim());
  }
});

test('Iniciar e Continuar são a janela curta em pedra, e o selo de concluir segue como destaque da carta', () => {
  const tsx = semComentarios(ler('src/components/rituals/CartaDeRitual.tsx'));
  const botao = tsx.match(/<button[^>]*className="ds-botao rc-iniciar"[\s\S]*?<\/button>/)?.[0] ?? '';
  for (const parte of ['data-tipo="secundario"', 'data-curto=""', "'Continuar' : 'Iniciar'"]) assert.ok(botao.includes(parte), parte);
});
