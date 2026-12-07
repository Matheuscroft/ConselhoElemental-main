import test from 'node:test';
import assert from 'node:assert/strict';
import { loadComponent } from '../elemental/load-component.mjs';

const p = loadComponent('src/lib/santuario/painel.ts');
const pos = (painel, id) => painel.cartoes.find(c => c.id === id);
const sobrepoe = painel => painel.cartoes.some((a, i) => painel.cartoes.some((b, j) => {
  if (i >= j) return false;
  const ta = p.tamanhoDe(a.tamanho), tb = p.tamanhoDe(b.tamanho);
  return a.col < b.col + tb.colunas && b.col < a.col + ta.colunas && a.linha < b.linha + tb.linhas && b.linha < a.linha + ta.linhas;
}));

test('sem nada gravado, o painel traz todos os cartões, um embaixo do outro, no tamanho padrão', () => {
  for (const bruto of [undefined, null, 'x', {}, { cartoes: 3 }]) {
    const painel = p.lerPainel(bruto);
    assert.deepEqual(painel.cartoes.map(c => c.id), ['botica', 'constancia']);
    assert.deepEqual(pos(painel, 'botica'), { id: 'botica', tamanho: '2x1', col: 0, linha: 0 });
    assert.deepEqual(pos(painel, 'constancia'), { id: 'constancia', tamanho: '1x1', col: 0, linha: 1 });
  }
});

test('ler o perfil não confia no que veio: ignora desconhecido e repetido, troca tamanho não permitido e reacomoda', () => {
  const painel = p.lerPainel({ cartoes: [
    { id: 'constancia', tamanho: '2x2', col: 1, linha: 0 }, { id: 'nada', tamanho: '1x1' }, { id: 'botica', tamanho: '2x2', col: 1, linha: 0 }, { id: 'botica' }, null,
  ] });
  assert.deepEqual(painel.cartoes.map(c => c.id), ['constancia', 'botica']);
  assert.equal(pos(painel, 'constancia').tamanho, '2x2');
  assert.equal(pos(painel, 'botica').col, 0, 'um cartão de duas colunas começa na da esquerda');
  assert.ok(!sobrepoe(painel));
  assert.deepEqual(p.lerPainel({ cartoes: [] }).cartoes, [], 'um painel esvaziado de propósito continua vazio');
});

test('um cartão pequeno pode ficar na coluna da direita, e o resto não se mexe', () => {
  let painel = p.mudarTamanho(p.painelPadrao(), 'botica', '1x1');
  painel = p.moverCartao(painel, 'constancia', 1, 0);
  assert.deepEqual([pos(painel, 'botica').col, pos(painel, 'botica').linha], [0, 0]);
  assert.deepEqual([pos(painel, 'constancia').col, pos(painel, 'constancia').linha], [1, 0]);
});

test('quem toma o lugar de outro empurra o outro para baixo; sem buraco vertical', () => {
  let painel = p.mudarTamanho(p.painelPadrao(), 'botica', '1x1');
  painel = p.moverCartao(painel, 'constancia', 0, 0);
  assert.deepEqual([pos(painel, 'constancia').col, pos(painel, 'constancia').linha], [0, 0]);
  assert.deepEqual([pos(painel, 'botica').col, pos(painel, 'botica').linha], [0, 1]);
  painel = p.moverCartao(painel, 'constancia', 1, 5);
  assert.equal(pos(painel, 'constancia').linha, 0, 'solto longe, sobe até encostar no topo');
  assert.ok(!sobrepoe(painel));
});

test('esticar um cartão da direita faz ele ocupar as duas colunas, e o vizinho desce', () => {
  let painel = p.mudarTamanho(p.painelPadrao(), 'botica', '1x1');
  painel = p.moverCartao(painel, 'constancia', 1, 0);
  painel = p.mudarTamanho(painel, 'constancia', '2x1');
  assert.equal(pos(painel, 'constancia').col, 0);
  assert.equal(pos(painel, 'constancia').linha, 0, 'quem foi esticado fica onde estava');
  assert.equal(pos(painel, 'botica').linha, 1, 'o outro desce');
  assert.ok(!sobrepoe(painel));
  assert.equal(p.mudarTamanho(painel, 'constancia', '2x2').cartoes.find(c => c.id === 'constancia').tamanho, '2x2', 'todos os cartões aceitam os mesmos quatro tamanhos');
});

test('mover, tirar e adicionar mantêm a grade sem sobreposição', () => {
  let painel = p.painelPadrao();
  painel = p.mudarTamanho(painel, 'botica', '2x2');
  painel = p.moverCartao(painel, 'constancia', 1, 0);
  assert.ok(!sobrepoe(painel));
  assert.equal(p.moverCartao(painel, 'constancia', 1, 0), painel, 'sem mudança, o mesmo objeto');
  painel = p.removerCartao(painel, 'botica');
  assert.deepEqual(p.cartoesAusentes(painel).map(c => c.id), ['botica']);
  assert.equal(pos(painel, 'constancia').linha, 0);
  painel = p.adicionarCartao(painel, 'botica');
  assert.equal(pos(painel, 'botica').tamanho, '2x1');
  assert.ok(!sobrepoe(painel));
  assert.equal(p.adicionarCartao(painel, 'botica'), painel, 'não duplica');
  assert.equal(p.deslocarCartao(painel, 'constancia', 0, 0), painel);
});

test('todos os cartões aceitam os mesmos tamanhos, e nenhum passa de 2 colunas por 2 linhas', () => {
  for (const c of p.CARTOES) assert.deepEqual([...c.tamanhos].sort(), ['1x1', '1x2', '2x1', '2x2']);
  for (const t of p.TAMANHOS) assert.ok(t.colunas <= 2 && t.linhas <= 2);
  for (const c of p.CARTOES) { assert.ok(c.tamanhos.includes(c.padrao)); for (const t of c.tamanhos) assert.ok(p.TAMANHOS.some(x => x.valor === t)); }
  assert.ok(p.linhasUsadas(p.painelPadrao()) <= p.LINHAS_MAX);
});
