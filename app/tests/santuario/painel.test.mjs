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

test('sem nada gravado, o painel traz todos os cartões no tamanho padrão', () => {
  for (const bruto of [undefined, null, 'x', {}, { cartoes: 3 }]) {
    const painel = p.lerPainel(bruto);
    assert.deepEqual(painel.cartoes.map(c => c.id), ['botica', 'treino', 'hidratacao', 'alimentacao', 'repouso', 'mare', 'enfermaria', 'lacos', 'leitura', 'idiomas', 'oficio', 'liceu', 'atelie', 'morada', 'espelho', 'arcadia', 'listas', 'jardim', 'bestiario', 'astrolabio', 'metas', 'oraculo', 'cofre', 'chakras', 'altar']);
    assert.deepEqual(pos(painel, 'hidratacao'), { id: 'hidratacao', tamanho: '1x1', col: 1, linha: 1 }, 'a água divide a linha com os treinos');
    assert.deepEqual(pos(painel, 'botica'), { id: 'botica', tamanho: '2x1', col: 0, linha: 0 });
    assert.deepEqual(pos(painel, 'treino'), { id: 'treino', tamanho: '1x1', col: 0, linha: 1 });
  }
});

test('ler o perfil não confia no que veio: ignora desconhecido e repetido, troca tamanho não permitido e reacomoda', () => {
  const painel = p.lerPainel(p.paraGravar({ cartoes: [
    { id: 'treino', tamanho: '2x2', col: 1, linha: 0 }, { id: 'nada', tamanho: '1x1' }, { id: 'botica', tamanho: '2x2', col: 1, linha: 0 }, { id: 'botica' }, null,
  ] }));
  assert.deepEqual(painel.cartoes.map(c => c.id), ['treino', 'botica']);
  assert.equal(pos(painel, 'treino').tamanho, '2x2');
  assert.equal(pos(painel, 'botica').col, 0, 'um cartão de duas colunas começa na da esquerda');
  assert.ok(!sobrepoe(painel));
  assert.deepEqual(p.lerPainel(p.paraGravar({ cartoes: [] })).cartoes, [], 'um painel esvaziado de propósito continua vazio');
});

test('um cartão novo entra num painel já salvo, e o de Constância, que saiu, some', () => {
  const antigo = { cartoes: [{ id: 'constancia', tamanho: '1x1', col: 0, linha: 0 }, { id: 'botica', tamanho: '2x1', col: 0, linha: 1 }] };
  const painel = p.lerPainel(antigo);
  assert.deepEqual(painel.cartoes.map(c => c.id), ['botica', 'treino', 'hidratacao', 'alimentacao', 'repouso', 'mare', 'enfermaria', 'lacos', 'leitura', 'idiomas', 'oficio', 'liceu', 'atelie', 'morada', 'espelho', 'arcadia', 'listas', 'jardim', 'bestiario', 'astrolabio', 'metas', 'oraculo', 'cofre', 'chakras', 'altar']);
  assert.deepEqual(pos(painel, 'botica'), { id: 'botica', tamanho: '2x1', col: 0, linha: 0 });
  assert.deepEqual(pos(painel, 'treino'), { id: 'treino', tamanho: '1x1', col: 0, linha: 1 });
  assert.deepEqual(pos(painel, 'hidratacao'), { id: 'hidratacao', tamanho: '1x1', col: 1, linha: 1 });
  assert.ok(!sobrepoe(painel));
});

test('um cartão tirado e salvo não volta sozinho', () => {
  const salvo = p.paraGravar(p.removerCartao(p.painelPadrao(), 'hidratacao'));
  assert.deepEqual(p.lerPainel(salvo).cartoes.map(c => c.id), ['botica', 'treino', 'alimentacao', 'repouso', 'mare', 'enfermaria', 'lacos', 'leitura', 'idiomas', 'oficio', 'liceu', 'atelie', 'morada', 'espelho', 'arcadia', 'listas', 'jardim', 'bestiario', 'astrolabio', 'metas', 'oraculo', 'cofre', 'chakras', 'altar']);
});

/** Os testes de movimento usam dois cartões, para a grade esperada caber na cabeça. */
const dois = () => p.removerCartao(p.removerCartao(p.removerCartao(p.removerCartao(p.removerCartao(p.removerCartao(p.removerCartao(p.removerCartao(p.removerCartao(p.removerCartao(p.removerCartao(p.removerCartao(p.removerCartao(p.removerCartao(p.removerCartao(p.removerCartao(p.removerCartao(p.removerCartao(p.removerCartao(p.removerCartao(p.removerCartao(p.removerCartao(p.removerCartao(p.painelPadrao(), 'hidratacao'), 'leitura'), 'mare'), 'oficio'), 'repouso'), 'alimentacao'), 'idiomas'), 'oraculo'), 'metas'), 'astrolabio'), 'cofre'), 'chakras'), 'liceu'), 'lacos'), 'enfermaria'), 'atelie'), 'morada'), 'espelho'), 'arcadia'), 'listas'), 'jardim'), 'bestiario'), 'altar');

test('um cartão pequeno pode ficar na coluna da direita, e o resto não se mexe', () => {
  let painel = p.mudarTamanho(dois(), 'botica', '1x1');
  painel = p.moverCartao(painel, 'treino', 1, 0);
  assert.deepEqual([pos(painel, 'botica').col, pos(painel, 'botica').linha], [0, 0]);
  assert.deepEqual([pos(painel, 'treino').col, pos(painel, 'treino').linha], [1, 0]);
});

test('quem toma o lugar de outro empurra o outro para baixo; sem buraco vertical', () => {
  let painel = p.mudarTamanho(dois(), 'botica', '1x1');
  painel = p.moverCartao(painel, 'treino', 0, 0);
  assert.deepEqual([pos(painel, 'treino').col, pos(painel, 'treino').linha], [0, 0]);
  assert.deepEqual([pos(painel, 'botica').col, pos(painel, 'botica').linha], [0, 1]);
  painel = p.moverCartao(painel, 'treino', 1, 5);
  assert.equal(pos(painel, 'treino').linha, 0, 'solto longe, sobe até encostar no topo');
  assert.ok(!sobrepoe(painel));
});

test('esticar um cartão da direita faz ele ocupar as duas colunas, e o vizinho desce', () => {
  let painel = p.mudarTamanho(dois(), 'botica', '1x1');
  painel = p.moverCartao(painel, 'treino', 1, 0);
  painel = p.mudarTamanho(painel, 'treino', '2x1');
  assert.equal(pos(painel, 'treino').col, 0);
  assert.equal(pos(painel, 'treino').linha, 0, 'quem foi esticado fica onde estava');
  assert.equal(pos(painel, 'botica').linha, 1, 'o outro desce');
  assert.ok(!sobrepoe(painel));
  assert.equal(p.mudarTamanho(painel, 'treino', '2x2').cartoes.find(c => c.id === 'treino').tamanho, '2x2', 'todos os cartões aceitam os mesmos quatro tamanhos');
});

test('mover, tirar e adicionar mantêm a grade sem sobreposição', () => {
  let painel = dois();
  painel = p.mudarTamanho(painel, 'botica', '2x2');
  painel = p.moverCartao(painel, 'treino', 1, 0);
  assert.ok(!sobrepoe(painel));
  assert.equal(p.moverCartao(painel, 'treino', 1, 0), painel, 'sem mudança, o mesmo objeto');
  painel = p.removerCartao(painel, 'botica');
  assert.deepEqual(p.cartoesAusentes(painel).map(c => c.id), ['botica', 'hidratacao', 'alimentacao', 'repouso', 'mare', 'enfermaria', 'lacos', 'leitura', 'idiomas', 'oficio', 'liceu', 'atelie', 'morada', 'espelho', 'arcadia', 'listas', 'jardim', 'bestiario', 'astrolabio', 'metas', 'oraculo', 'cofre', 'chakras', 'altar']);
  assert.equal(pos(painel, 'treino').linha, 0);
  painel = p.adicionarCartao(painel, 'botica');
  assert.equal(pos(painel, 'botica').tamanho, '2x1');
  assert.ok(!sobrepoe(painel));
  assert.equal(p.adicionarCartao(painel, 'botica'), painel, 'não duplica');
  assert.equal(p.deslocarCartao(painel, 'treino', 0, 0), painel);
});

test('todos os cartões aceitam os mesmos tamanhos, e nenhum passa de 2 colunas por 2 linhas', () => {
  for (const c of p.CARTOES) assert.deepEqual([...c.tamanhos].sort(), ['1x1', '1x2', '2x1', '2x2']);
  for (const t of p.TAMANHOS) assert.ok(t.colunas <= 2 && t.linhas <= 2);
  for (const c of p.CARTOES) { assert.ok(c.tamanhos.includes(c.padrao)); for (const t of c.tamanhos) assert.ok(p.TAMANHOS.some(x => x.valor === t)); }
  assert.equal(p.LINHAS_MAX, undefined, 'o painel não tem limite de linhas');
});

test('o painel cresce o quanto precisar: com todos os cartões grandes, nenhum se sobrepõe nem é cortado', () => {
  let painel = p.painelPadrao();
  for (const c of p.CARTOES) painel = p.mudarTamanho(painel, c.id, '2x2');
  assert.equal(painel.cartoes.length, p.CARTOES.length);
  assert.ok(!sobrepoe(painel));
  assert.equal(p.linhasUsadas(painel), p.CARTOES.length * 2);
  const ultimo = p.CARTOES.at(-1).id;
  painel = p.removerCartao(painel, ultimo);
  painel = p.adicionarCartao(painel, ultimo);
  assert.equal(pos(painel, ultimo).linha, (p.CARTOES.length - 1) * 2, 'quem volta entra no fim');
  const lido = p.lerPainel({ cartoes: [{ id: 'botica', tamanho: '2x1', col: 0, linha: 1e12 }], conhecidos: p.CARTOES.map(c => c.id) });
  assert.equal(lido.cartoes[0].linha, 0, 'linha absurda vinda do perfil sobe até o topo');
});
