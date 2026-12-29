import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';

const ler = caminho => readFileSync(new URL(`../../src/${caminho}`, import.meta.url), 'utf8');

test('a fita das cenas vem antes da cena: trocar não pede descer o texto todo', () => {
  const sala = ler('components/altar/CenasDaSala.tsx');
  assert.ok(sala.indexOf('className="cenas-fita"') > 0 && sala.indexOf('className="cenas-fita"') < sala.indexOf('className="cenas-trilho"'));
  assert.match(sala, /<span>\{item\.nome\}<\/span><\/button>/);
});

test('o marcador das páginas longas acompanha todas as páginas do Altar', () => {
  assert.match(ler('pages/Altar.tsx'), /<PaginaPedida \/><IndiceDaPagina \/>/);
  assert.match(ler('components/altar/IndiceDaPagina.tsx'), /aria-haspopup="dialog"/);
});

test('"Usar na minha vida" se repete em cada cena, então nunca é o botão principal', () => {
  for (const nome of readdirSync(new URL('../../src/components/altar/', import.meta.url)).filter(item => item.endsWith('.tsx'))) {
    for (const linha of ler(`components/altar/${nome}`).split('\n').filter(item => item.includes('Usar na minha vida'))) {
      const antes = linha.slice(0, linha.lastIndexOf('Usar na minha vida')), botao = antes.slice(antes.lastIndexOf('<button'));
      assert.doesNotMatch(botao, /data-tipo="primario"/, nome);
    }
  }
});
