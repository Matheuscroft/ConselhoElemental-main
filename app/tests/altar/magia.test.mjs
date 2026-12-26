import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// O que é magia (ADR-031, seção 34; Matheus, 25/12/2026): a porta do Altar, com cinco respostas, as peças, os costumes e por onde começar.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/magia'; export { LIMITES } from './src/lib/altar/tipos'; export { FICHAS, TEMAS } from './src/lib/altar/compendio';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', tsconfig: 'tsconfig.app.json' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, tela = readFileSync('src/components/altar/PaginaDaMagia.tsx', 'utf8'), altar = readFileSync('src/pages/Altar.tsx', 'utf8');
const PECAS = ['intencao', 'simbolo', 'gesto', 'palavra', 'momento'], cenas = lib.PECAS.cenas;

test('são cinco respostas, cada uma com a sua frase, a sua cor e uma pergunta, e nenhuma dita como certa', () => {
  assert.equal(lib.OLHARES.length, 5);
  for (const campo of ['id', 'nome', 'frase', 'cor', 'observe']) assert.equal(new Set(lib.OLHARES.map(item => item[campo])).size, 5, campo);
  for (const item of lib.OLHARES) { assert.match(item.observe, /\?$/); assert.equal(item.linhas.length, 3); assert.ok(item.curto.length <= 13, item.curto); assert.equal(lib.olharDe(item.id), item); for (const [, texto] of item.linhas) assert.ok(texto.length >= 40 && texto.length <= 190, `${item.id}: ${texto.length}`); }
  assert.equal(lib.olharDe('nada'), undefined); assert.match(lib.TEXTOS_DA_MAGIA.abertura, /não há uma resposta só/i);
});

test('as cinco peças têm exemplo e gestos que cabem num encargo sem contar de onde vêm', () => {
  assert.deepEqual(cenas.map(item => item.id), PECAS);
  for (const item of cenas) { assert.match(item.observe, /\?$/); assert.equal(item.gestos.length, 2); for (const gesto of item.gestos) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, /magia|m[áa]gic|ritual|\brito|altar|feiti|s[íi]mbolo|inten[çc][ãa]o|vela/i); } }
  assert.equal(new Set(cenas.flatMap(item => item.gestos)).size, 10);
});

test('cada costume mostra as cinco peças, e cada vela, um uso', () => {
  assert.equal(lib.COSTUMES.length, 6);
  for (const item of lib.COSTUMES) { assert.deepEqual(Object.keys(item.pecas), PECAS, item.id); for (const texto of Object.values(item.pecas)) assert.ok(texto.length >= 5 && texto.length <= 60, texto); assert.ok(item.nota.length <= 170); assert.equal(lib.costumeDe(item.id), item); }
  assert.deepEqual(lib.QUATRO_VELAS.map(item => item.id), ['magia', 'religiao', 'supersticao', 'magica']); assert.match(lib.QUATRO_VELAS[1].texto, /não é um tipo de magia/i);
});

test('três perguntas levam a dois caminhos diferentes, e todo caminho pode aparecer', () => {
  const [a, b, c] = lib.PERGUNTAS, vistos = new Set(), ids = new Set(lib.DESTINOS.map(item => item.id));
  for (const pergunta of lib.PERGUNTAS) for (const opcao of pergunta.opcoes) for (const id of Object.keys(opcao.para)) assert.ok(ids.has(id), id);
  for (const x of a.opcoes) for (const y of b.opcoes) for (const z of c.opcoes) {
    const palpites = lib.porOndeComecar({ gosto: x.id, jeito: y.id, busca: z.id }); assert.equal(new Set(palpites).size, 2);
    assert.ok(palpites.some(item => x.para[item.id]), `${x.id} ${y.id} ${z.id}: ao menos um vem do que a pessoa gosta`); palpites.forEach(item => vistos.add(item.id));
  }
  assert.deepEqual([...ids].filter(id => !vistos.has(id)), []);
  assert.deepEqual(lib.porOndeComecar({}), []); assert.deepEqual(lib.porOndeComecar({ gosto: 'natureza', jeito: 'lendo' }), []); assert.deepEqual(lib.porOndeComecar({ gosto: 'x', jeito: 'y', busca: 'z' }), []);
});

test('todo atalho existe, e a página abre pelo endereço', () => {
  const fichas = new Set([...lib.FICHAS.map(item => item.id), ...lib.TEMAS.map(item => `tema-${item.id}`), 'pedras', 'ervas', 'runas']), links = [...lib.DESTINOS.map(item => item.para), ...cenas.flatMap(item => item.atalho?.para ?? []), ...[...tela.matchAll(/to="(\/altar[^"]*)"/g)].map(achado => achado[1])];
  for (const para of links) { const [chave, valor] = para.split('?')[1]?.split('=') ?? []; if (!chave) continue; assert.ok(altar.includes(`params.get('${chave}')`), para); if (chave === 'compendio' && valor) assert.ok(fichas.has(valor), para); if (chave === 'aba') assert.ok(altar.includes(`id: '${valor}', rotulo`), para); }
  assert.match(altar, /magia !== null/); for (const arquivo of ['Hoje', 'Explorar']) assert.match(readFileSync(`src/components/altar/${arquivo}.tsx`, 'utf8'), /<PortaDaMagia \/>/);
});

test('os desenhos existem e são leves', () => {
  for (const nome of ['prisma', 'velas', ...PECAS.map(id => `peca-${id}`), ...lib.COSTUMES.map(item => `costume-${item.id}`)]) { const caminho = `public/compendio/magia/cenas/${nome}.webp`; assert.ok(existsSync(caminho) && statSync(caminho).size > 3_000 && statSync(caminho).size < 130_000, caminho); }
});

test('nada se guarda, nada paga, e o texto não promete', () => {
  assert.doesNotMatch(tela, /localStorage|useAppStore|addTask/);
  const textos = JSON.stringify(lib.TEXTOS_DA_MAGIA) + JSON.stringify([lib.OLHARES, lib.PECAS, lib.COSTUMES, lib.QUATRO_VELAS, lib.ESPERAR, lib.DESTINOS, lib.PERGUNTAS]);
  assert.doesNotMatch(textos, /Prana|—|garant|\bcura\b/i); assert.match(textos, /Médico, remédio e terapia/); assert.match(textos, /não valem pontos/);
  for (const fonte of lib.TEXTOS_DA_MAGIA.fontes) assert.match(fonte.url, /^https:\/\//);
});
