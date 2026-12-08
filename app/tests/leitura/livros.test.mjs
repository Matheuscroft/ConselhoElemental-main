import test from 'node:test';
import assert from 'node:assert/strict';
import { GENEROS, validarLivro, lerIsbn } from '../../src/lib/leitura/livros.ts';
import { buscarPorIsbn, capaDaOpenLibrary } from '../../src/lib/leitura/isbn.ts';

const livro = extra => validarLivro({ titulo: '1984', paginas: 416, genero: 'ficcao', ...extra }, 'l1', '2026-12-08T12:00:00.000Z');
const resposta = (status, body) => ({ ok: status < 400, status, json: async () => body });

test('ISBN-13 and ISBN-10 are accepted only when the check digit closes', () => {
  assert.equal(lerIsbn('978-85-359-1484-9'), '9788535914849');
  assert.equal(lerIsbn('85-359-1484-6'), '8535914846');
  assert.equal(lerIsbn('85-359-1484-0'), null);
  assert.equal(lerIsbn('9788535914848'), null);
  assert.equal(lerIsbn('123'), null);
});

test('the genre suggests the secondary area; the person can change or remove it', () => {
  assert.equal(livro().areaSecundariaId, null);
  assert.equal(livro({ genero: 'espiritualidade' }).areaSecundariaId, 'area-espiritualidade');
  assert.equal(livro({ genero: 'espiritualidade', areaSecundariaId: null }).areaSecundariaId, null);
  assert.equal(livro({ areaSecundariaId: 'area-arte' }).areaSecundariaId, 'area-arte');
  assert.equal(livro({ areaSecundariaId: 'area-leitura' }).areaSecundariaId, null);
  assert.equal(new Set(GENEROS.map(g => g.id)).size, GENEROS.length);
});

test('title, pages and genre are required, and the current page never passes the total', () => {
  assert.throws(() => livro({ titulo: ' ' }), /título/);
  assert.throws(() => livro({ paginas: 0 }), /páginas/);
  assert.throws(() => livro({ genero: 'outro' }), /gênero/);
  assert.throws(() => livro({ paginaInicial: 500 }), /total/);
  assert.equal(livro({ paginaInicial: 100 }).paginaAtual, 100);
});

test('the search fills the form, taking the cover from Open Library when there is none', async () => {
  const pedidos = [];
  const dados = { title: '1984', subtitle: null, authors: ['George Orwell', 'Heloisa Jahn'], publisher: 'Companhia das Letras', year: 2009, format: 'PHYSICAL', page_count: 416, cover_url: null };
  const achado = await buscarPorIsbn('9788535914849', async url => { pedidos.push(url); return resposta(200, dados); });
  assert.equal(achado.paginas, 416);
  assert.deepEqual(achado.autores, ['George Orwell', 'Heloisa Jahn']);
  assert.equal(achado.capa, capaDaOpenLibrary('9788535914849'));
  assert.equal(pedidos.length, 1, 'não espera a Open Library');
});

test('an unknown ISBN falls back to manual entry; a failed search says so', async () => {
  assert.equal(await buscarPorIsbn('9788535914849', async () => resposta(404, {})), null);
  await assert.rejects(buscarPorIsbn('9788535914849', async () => resposta(500, {})), /cadastre à mão/);
  await assert.rejects(buscarPorIsbn('9788535914849', async () => { throw new Error('rede'); }), /cadastre à mão/);
  await assert.rejects(buscarPorIsbn('1', async () => assert.fail('no request')), /ISBN/);
});

test('with a Google Books key the cover comes from there; without one or without a result, Open Library', async () => {
  const dados = { title: 'Corpus', page_count: 336, cover_url: null };
  const pedidos = [];
  const responder = google => async url => { pedidos.push(url); return url.includes('googleapis') ? google() : resposta(200, dados); };
  const achou = await buscarPorIsbn('9786557362600', responder(() => resposta(200, { items: [{ volumeInfo: { imageLinks: { thumbnail: 'http://books.google.com/x?id=1&edge=curl&zoom=1' } } }] })), 'chave');
  assert.equal(achou.capa, 'https://books.google.com/x?id=1&zoom=1');
  assert.match(pedidos[1], /q=isbn:9786557362600.*key=chave/);
  for (const falha of [() => resposta(200, { totalItems: 0 }), () => resposta(429, {}), () => { throw new Error('rede'); }]) {
    assert.equal((await buscarPorIsbn('9786557362600', responder(falha), 'chave')).capa, capaDaOpenLibrary('9786557362600'));
  }
  pedidos.length = 0;
  await buscarPorIsbn('9786557362600', responder(() => assert.fail('no key, no request')));
  assert.equal(pedidos.length, 1);
});
