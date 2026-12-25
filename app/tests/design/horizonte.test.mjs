import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { loadComponent } from '../elemental/load-component.mjs';

// A luz dos botões vem do elemento do módulo aberto (Fábio, 24/12/2026: "ver se está tudo combinando").
const { horizonteDoCaminho, horizonteDoModulo } = loadComponent('src/lib/horizonte.ts');
const { ELEMENTOS_DA_ROSA, ROTAS_POR_ELEMENTO } = loadComponent('src/components/mais/constelacoes.ts');
const app = readFileSync('src/App.tsx', 'utf8'), ceu = readFileSync('src/styles/botao-ceu.css', 'utf8');
const nomes = [...new Set([...app.matchAll(/path="\/([a-z-]+)/g)].map(([, nome]) => nome))];
const comLuz = nomes.filter((nome) => horizonteDoModulo(nome));

test('cada módulo acende no elemento do mapa de páginas, e os Treinos no fogo', () => {
  assert.ok(comLuz.length >= 25, `achei ${comLuz.length}`);
  for (const elemento of ELEMENTOS_DA_ROSA) {
    for (const rota of ROTAS_POR_ELEMENTO[elemento]) {
      const luz = horizonteDoModulo(rota);
      if (!luz) continue;
      assert.equal(luz, ['treinos', 'fitness'].includes(rota) ? 'fogo' : elemento, rota);
    }
  }
});

test('todo módulo com luz é um endereço de verdade', () => {
  const fonte = readFileSync('src/lib/horizonte.ts', 'utf8');
  const escritos = [...fonte.slice(fonte.indexOf('MODULOS'), fonte.indexOf('};')).matchAll(/'([a-z-]+)'/g)].map(([, nome]) => nome);
  assert.equal(new Set(escritos).size, escritos.length, 'módulo repetido');
  assert.deepEqual(escritos.filter((nome) => !nomes.includes(nome)), []);
  assert.deepEqual([...comLuz].sort(), [...escritos].sort());
});

// Telas gerais e as que têm luz própria (Oráculo e Cassino). Módulo novo entra em lib/horizonte.ts, não aqui.
const GERAIS = ['cassino', 'ciclos', 'estacoes', 'forja', 'grandes-obras', 'grimorio', 'invocar', 'jornadas', 'laboratorio', 'lua', 'mapa', 'oraculo', 'panorama', 'pilares', 'rituais', 'santuario'];
test('módulo novo não entra sem a luz dele', () => {
  const semLuz = ELEMENTOS_DA_ROSA.flatMap((elemento) => ROTAS_POR_ELEMENTO[elemento]).filter((rota) => !/^(temporal|treinos-)/.test(rota) && !horizonteDoModulo(rota));
  assert.deepEqual(semLuz.sort(), GERAIS);
});

test('dentro do módulo a luz continua, em Pilares é a do elemento aberto e nas telas gerais é a da casa', () => {
  assert.equal(horizonteDoCaminho('/enfermaria/boca'), 'terra');
  assert.equal(horizonteDoCaminho('/liceu/abc'), 'ar');
  for (const elemento of ['terra', 'fogo', 'agua', 'ar']) assert.equal(horizonteDoCaminho(`/pilares/${elemento}/area-x`), elemento);
  for (const caminho of ['/', '/santuario', '/ciclos', '/rituais', '/temporal/semana', '/grimorio', '/oraculo', '/cassino-arcano', '/pilares', '/pilares/toString', '/constructor']) {
    assert.equal(horizonteDoCaminho(caminho), undefined, caminho);
  }
});

test('a receita do botão conhece as quatro luzes', () => {
  for (const elemento of ['terra', 'fogo', 'agua', 'ar']) {
    assert.match(ceu, new RegExp(`\\[data-horizonte="${elemento}"\\]\\s*\\{\\s*--botao-luz:\\s*var\\(--aura-${elemento}\\)`), elemento);
  }
});
