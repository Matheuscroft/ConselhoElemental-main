import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const ler = (arquivo) => readFileSync(resolve(root, arquivo), 'utf8');
const semComentarios = (texto) => texto.replace(/\/\*[\s\S]*?\*\//g, '');

// O botao "Novo encargo" e a placa dourada da familia do .tr-iniciar: o unico dourado cheio da tela.
test('"Novo encargo" e uma placa propria, sem ds-botao, e continua o unico primario da barra de cabecalho', () => {
  const pagina = semComentarios(ler('src/pages/Rituais.tsx'));
  const botao = pagina.match(/<button[^>]*className="rit-novo"[\s\S]*?<\/button>/)?.[0] ?? '';
  assert.ok(botao.includes('data-tipo="primario"'), 'continua primario');
  assert.ok(botao.includes('rit-novo-placa') && botao.includes('rit-novo-gema') && botao.includes('Novo encargo'));
  assert.equal(/ds-botao/.test(botao), false, 'nao reutiliza o ds-botao dos outros lugares');
  assert.equal((pagina.match(/className="rit-novo"/g) ?? []).length, 1, 'uma so placa dourada na pagina');
});

test('a placa tem pontas em entalhe, labio, halo que sai uma vez e movimento reduzido; sem vidro, tamanho ou duracao a mao', () => {
  const css = semComentarios(ler('src/components/rituals/rituals.css'));
  const bloco = css.slice(css.indexOf('.ritual-page .rit-novo {'), css.indexOf('.rit-cena .ds-botao {'));
  assert.ok(bloco.includes('clip-path: polygon('), 'pontas em entalhe');
  assert.ok(/block-size: 5[0-2]px/.test(bloco), 'altura de 48 a 52 px');
  assert.ok(bloco.includes('translateY(var(--rit-labio))'), 'afunda ao pressionar');
  assert.ok(/font-family: var\(--ds-font-heading\)/.test(bloco), 'rotulo em Cinzel');
  assert.equal(/backdrop-filter/.test(bloco), false);
  assert.equal(/font-size:\s*[\d.]+(px|rem|em)/.test(bloco), false, 'sem font-size literal');
  assert.equal(/\b\d+(\.\d+)?m?s\b/.test(bloco.replace(/@keyframes[^}]*\}[^}]*\}/g, '')), false, 'sem duracao literal');
  assert.equal(/infinite/.test(bloco), false, 'o halo nao repete');
  assert.ok(/prefers-reduced-motion: reduce[\s\S]*rit-novo::after \{ animation: none; \}/.test(css), 'movimento reduzido apaga o halo');
});

test('Iniciar e Continuar sao a placa secundaria da mesma familia: sem ds-botao, sem dourado cheio, sem vidro, tamanho ou duracao a mao', () => {
  const tsx = semComentarios(ler('src/components/rituals/CartaDeRitual.tsx'));
  const botao = tsx.match(/<button[^>]*className="rc-iniciar"[\s\S]*?<\/button>/)?.[0] ?? '';
  assert.ok(botao.includes('rc-iniciar-placa') && botao.includes('rc-iniciar-gema') && !/ds-botao/.test(botao));
  const css = semComentarios(ler('src/components/rituals/carta-de-ritual.css'));
  const bloco = css.slice(css.indexOf('.rc-iniciar {'), css.indexOf('.rc-iniciar:focus-visible'));
  assert.ok(bloco.includes('clip-path: polygon(') && bloco.includes('translateY(var(--rc-labio))'));
  assert.equal(/el-gold|backdrop-filter|infinite/.test(bloco), false);
  assert.equal(/font-size:\s*[\d.]+(px|rem|em)/.test(bloco) || /\b\d+(\.\d+)?m?s\b/.test(bloco), false);
  assert.ok(css.includes('.rc-iniciar:focus-visible { outline: 2px solid'), 'foco por outline, fora do clip-path');
});
