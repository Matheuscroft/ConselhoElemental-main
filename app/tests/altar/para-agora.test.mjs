import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// O momento sugere (ADR-031, seção 17): poucas ideias, com motivo, que respeitam o caminho e somem quando a pessoa já fez.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/para-agora'; export { CAMINHOS } from './src/lib/altar/caminhos'; export { modeloPorId } from './src/lib/altar/modelos'; export { praticaPorId } from './src/lib/altar/praticas';
  export { SABAS, diaDoSaba, festasEntre } from './src/lib/altar/roda';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const de = nome => { const achado = lib.CAMINHOS.find(caminho => caminho.nome === nome); assert.ok(achado, nome); return { id: `caminho:${achado.id}`, kind: 'caminho', nome, catalogo: achado.id }; };
const agora = (hoje, extra = {}) => lib.sugestoesDeAgora({ hoje, hora: 12, caminhos: [], itens: [], registros: [], ...extra });
const ids = lista => lista.map(item => item.id);
const maisDias = (dia, n) => new Date(Date.parse(`${dia}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
const roda = (...observa) => ({ id: 'roda', kind: 'roda', observa, hemisferio: 'south' });
const feito = (dia, extra) => ({ id: 'f', kind: 'feito', dia, nome: 'x', elementos: ['agua'], ...extra });
// Um dia comum: longe de sabá e sem Lua nova ou cheia.
const lua = lib.festasEntre({ observa: ['cheia'], hemisferio: 'south' }, '2027-01-05', '2027-03-01')[0].dia;
const COMUM = maisDias(lua, 4);
const semana = (dia, alvo) => { let d = dia; while (new Date(`${d}T12:00:00Z`).getUTCDay() !== alvo) d = maisDias(d, 1); return d; };

test('toda sugestão tem motivo, resumo e aponta para algo que existe, em qualquer dia do ano e com qualquer caminho', () => {
  const caminhos = lib.CAMINHOS.map(caminho => [{ id: `caminho:${caminho.id}`, kind: 'caminho', nome: caminho.nome, catalogo: caminho.id }]);
  for (let i = 0; i < 365; i += 1) {
    const lista = agora(maisDias('2027-01-01', i), { caminhos: i % 5 ? caminhos[i % caminhos.length] : [], itens: [roda('sabas', 'cheia', 'nova')], hora: i % 24 });
    assert.ok(lista.length >= 1 && lista.length <= lib.QUANTAS); assert.equal(new Set(ids(lista)).size, lista.length);
    for (const { porque, titulo, resumo, acao } of lista) {
      assert.ok(porque && titulo && resumo && !/undefined/.test(porque + titulo + resumo));
      assert.ok(acao.tipo === 'pratica' ? lib.praticaPorId(acao.id) : acao.tipo === 'modelo' ? lib.modeloPorId(acao.id) : lib.SABAS.some(saba => saba.id === acao.id), acao.id);
    }
  }
  for (const { nomes, pratica } of lib.DIAS_DA_SEMANA) { nomes.forEach(de); assert.ok(lib.praticaPorId(pratica)); }
});

test('a Lua: no dia dela, para quem não segue só caminho cristão, judaico ou islâmico, a não ser que a observe', () => {
  assert.equal(ids(agora(lua))[0], 'modelo:lua-cheia'); assert.equal(agora(lua)[0].porque, 'Hoje é Lua cheia');
  assert.ok(!ids(agora(maisDias(lua, 1))).includes('modelo:lua-cheia'));
  const catolico = [de('Católica popular')];
  assert.ok(!ids(agora(lua, { caminhos: catolico })).includes('modelo:lua-cheia'));
  assert.ok(ids(agora(lua, { caminhos: catolico, itens: [roda('cheia')] })).includes('modelo:lua-cheia'));
  assert.ok(ids(agora(lua, { caminhos: [...catolico, de('Umbanda')] })).includes('modelo:lua-cheia'));
});

test('os sabás: só para quem observa, com contagem antes, ritual no dia e folga depois, até anotar', () => {
  const dia = lib.diaDoSaba(lib.SABAS.find(saba => saba.id === 'litha'), 2027, 'south'), itens = [roda('sabas')], achar = (quando, extra) => agora(quando, { itens, ...extra }).find(item => /litha/.test(item.id));
  assert.equal(achar(maisDias(dia, -4)), undefined);
  assert.deepEqual([achar(maisDias(dia, -3)).porque, achar(maisDias(dia, -3)).acao.tipo, achar(maisDias(dia, -1)).porque], ['Faltam 3 dias', 'roda', 'Falta 1 dia']);
  assert.deepEqual([achar(dia).porque, achar(dia).acao.id, agora(dia, { itens })[0].id], ['Hoje é Litha', 'saba-litha', 'modelo:saba-litha']);
  assert.equal(achar(maisDias(dia, 1)).porque, 'Litha foi ontem');
  assert.equal(achar(dia, { registros: [feito(dia, { festa: 'litha:2027' })] }), undefined);
  assert.equal(agora(dia).find(item => /litha/.test(item.id)), undefined);
});

test('o dia da semana e o planeta seguem o caminho', () => {
  const domingo = semana(COMUM, 0), sexta = semana(COMUM, 5), porques = (dia, nome, hora = 12) => agora(dia, { caminhos: [de(nome)], hora }).map(item => item.porque);
  assert.equal(porques(domingo, 'Católica popular')[0], 'Hoje é domingo'); assert.ok(!porques(sexta, 'Católica popular').includes('Hoje é domingo'));
  assert.equal(porques(sexta, 'Islã')[0], 'Sexta é dia da oração em comunidade'); assert.equal(porques(sexta, 'Judaísmo')[0], 'O Shabat começa hoje, ao pôr do sol');
  assert.ok(porques(sexta, 'Hermetismo').includes('Hoje é dia de Vênus')); assert.ok(!porques(sexta, 'Hermetismo', 5).some(texto => /Vênus/.test(texto))); assert.ok(!porques(sexta, 'Wicca').some(texto => /Vênus/.test(texto)));
});

test('o objeto com data vencida pergunta; guardado ou em dia, não', () => {
  const objeto = extra => ({ id: 'o', kind: 'consagrado', nome: 'Anel', tipo: 'anel', dia: '2026-01-10', renovaEmMeses: 6, cadastro: '2026-01-10', ...extra }), tem = extra => ids(agora(COMUM, { itens: [objeto(extra)] })).includes('objeto:o');
  assert.deepEqual([tem(), tem({ guardado: true }), tem({ renovado: [COMUM] }), tem({ renovaEmMeses: undefined })], [true, false, false, false]);
});

test('quem já praticou hoje só recebe o que tem data; o que já fez não volta; e o ritual da pessoa vale no lugar do modelo', () => {
  assert.equal(agora(COMUM, { registros: [feito(COMUM, { pratica: 'mantra' })] }).length, 0);
  const meu = { id: 'r', kind: 'ritual', nome: 'Minha Lua', passos: [], modelo: 'lua-cheia', cadastro: lua };
  assert.deepEqual({ ...agora(lua, { itens: [meu] })[0].acao }, { tipo: 'ritual', id: 'r' }); assert.equal(agora(lua, { itens: [meu] })[0].titulo, 'Minha Lua');
  assert.equal(agora(lua, { itens: [{ ...meu, guardado: true }] })[0].acao.tipo, 'modelo');
  assert.equal(agora(lua, { itens: [meu], registros: [feito(lua, { paiId: 'r' })] }).length, 0);
});

test('sem data nenhuma: do caminho, mudando a cada dia, e só o que se faz sozinho; sem caminho, a hora', () => {
  const umbanda = [de('Umbanda')], hoje = ids(agora(COMUM, { caminhos: umbanda })), amanha = ids(agora(maisDias(COMUM, 1), { caminhos: umbanda }));
  assert.equal(hoje.length, 2); assert.notEqual(hoje[0], amanha[0]); assert.ok(!hoje.concat(amanha).includes('pratica:celebracao'));
  assert.equal(agora(COMUM, { caminhos: umbanda })[0].porque, 'Do seu caminho: Umbanda');
  assert.deepEqual([6, 12, 19, 23, 3].map(hora => ids(agora(COMUM, { hora }))[0]), ['pratica:saudar-sol', 'pratica:respiracao', 'pratica:gratidao', 'pratica:nidra', 'pratica:nidra']);
});
