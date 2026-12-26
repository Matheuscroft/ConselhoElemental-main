import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// A Goécia por dentro (ADR-031, seção 45; Matheus, 26/12/2026): a lenda, quem os espíritos eram antes, o círculo, quem trabalha com eles hoje e "O seu vaso".
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/goecia'; export { ESPIRITOS } from './src/lib/altar/espiritos'; export { LIMITES } from './src/lib/altar/tipos'; export { DESTINOS } from './src/lib/altar/guias/magia';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', tsconfig: 'tsconfig.app.json', logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, ler = nome => readFileSync(nome, 'utf8'), pagina = ler('src/components/altar/PaginaDaGoecia.tsx'), desenhos = ler('src/components/altar/DesenhosDaGoecia.tsx'), altar = ler('src/pages/Altar.tsx');
const cenas = lib.LENDA.cenas, textos = JSON.stringify([lib.TEXTOS_DA_GOECIA, lib.LENDA, lib.ROSTOS, lib.PARTES, lib.JEITOS, lib.HORA_MARCADA]);

test('a lenda tem cinco cenas, e cada uma diz de onde vem', () => {
  assert.deepEqual(cenas.map(item => item.id), ['anel', 'templo', 'odre', 'lago', 'pescador']);
  for (const item of cenas) { assert.deepEqual(item.linhas.map(([nome]) => nome), ['A história', 'De onde vem']); assert.match(item.observe, /\?$/); assert.equal(lib.cenaDaLenda(item.id), item); }
  assert.match(lib.LENDA.deOnde, /personagem de lenda/); assert.equal(lib.cenaDaLenda('nada'), undefined);
});

test('os gestos cabem nos Encargos e não dizem de onde vieram', () => {
  for (const gesto of [...cenas.flatMap(item => { assert.equal(item.gestos.length, 2); return item.gestos; }), ...lib.HORA_MARCADA.gestos]) {
    assert.ok(gesto.length <= Math.min(80, lib.LIMITES.nome), gesto); assert.doesNotMatch(gesto, /go[ée]cia|altar|ritual|magia|dem[ôo]nio|esp[íi]rito|vaso|selo|Salom/i);
  }
});

test('os seis rostos são espíritos da lista dos 72, e cada um diz o quanto se sabe', () => {
  assert.equal(lib.ROSTOS.length, 6);
  for (const rosto of lib.ROSTOS) { const espirito = lib.ESPIRITOS.find(item => item.id === rosto.id); assert.ok(espirito, rosto.id); assert.ok(espirito.gravuras.length || espirito.selos.length, rosto.id); assert.ok(rosto.certeza, rosto.id); }
  assert.match(lib.rostoDe('amon').certeza, /Não se sabe/); assert.match(lib.rostoDe('asmoday').texto, /já era do mal/); assert.match(lib.TEXTOS_DA_GOECIA.poucos, /ninguém sabe/);
});

test('cada parte do círculo está no desenho e no botão', () => {
  assert.deepEqual(lib.PARTES.map(item => item.id), ['circulo', 'serpente', 'mestre', 'estrelas', 'triangulo', 'disco', 'vaso']);
  for (const { id } of lib.PARTES) assert.ok(desenhos.includes(`grupo('${id}')`), id);
  const usados = [...cenas, ...lib.ROSTOS, ...lib.PARTES].map(item => item.id); assert.equal(new Set([...usados, 'hoje']).size, usados.length + 1, 'um endereço para cada coisa');
});

test('é história: não ensina a chamar, separa Exu e aponta ajuda', () => {
  assert.match(textos, /não ensina a chamar espíritos/); assert.match(pagina, /TEXTOS_DA_GOECIA\.aviso/); assert.match(textos, /Exu não é demônio/); assert.match(textos, /orixá no Candomblé e guia na Umbanda/);
  assert.match(textos, /cobra para tirar/); assert.match(textos, /médico ou psicólogo/); assert.match(textos, /Não pare remédio/); assert.match(textos, /Não há prova/); assert.match(pagina, /tel:188/);
  assert.doesNotMatch(textos, /conjuro|\bpés de\b|metro|hora de Saturno|Prana\b|—|garant/i); assert.match(textos, /não valem pontos/);
  assert.ok(!lib.DESTINOS.some(item => item.para.includes('goecia')), 'não é sugestão para quem está começando');
});

test('nada se guarda, nada paga e nada toca sozinho', () => {
  assert.doesNotMatch(pagina + desenhos, /localStorage|sessionStorage|useAppStore|addTask|supabase/); assert.match(desenhos, /\[aberto, setAberto\] = useState\(false\)/); assert.match(pagina, /\[guardado, setGuardado\] = useState\(false\)/);
  assert.match(textos, /some quando você sai/); assert.match(ler('src/pages/altar.css'), /prefers-reduced-motion: reduce\) \{ \.goe-vaso \*/);
});

test('todo atalho existe, e a página abre pelo endereço e aparece onde se procura', () => {
  const links = [...cenas.flatMap(item => item.atalho?.para ?? []), ...[...pagina.matchAll(/to="(\/[^"]*)"/g)].map(achado => achado[1])];
  for (const para of links) { const [rota, resto] = para.split('?'); assert.equal(rota, '/altar', para); const nome = resto.split('=')[0]; assert.ok(nome === 'aba' || altar.includes(`params.get('${nome}')`), para); }
  assert.match(altar, /goecia !== null/); for (const arquivo of ['src/lib/altar/explorar.ts', 'src/components/altar/Espiritos.tsx']) assert.match(ler(arquivo), /\/altar\?goecia=/, arquivo);
  assert.match(ler('src/lib/altar/guias/cerimonial.ts'), /\/altar\?goecia=/); assert.match(ler('src/lib/altar/compendio.ts'), /goetia: \[GOECIA, OS_72\], |goetia: \[GOECIA, OS_72, TEURGIA\]/);
});

test('os desenhos existem e são leves', () => {
  for (const nome of ['vaso', 'vaso-aberto', 'chao', 'hoje', ...cenas.map(item => item.id), ...lib.ROSTOS.map(item => `deus-${item.id}`)]) { const caminho = `public/compendio/goecia/cenas/${nome}.webp`; assert.ok(existsSync(caminho) && statSync(caminho).size > 3_000 && statSync(caminho).size < 130_000, caminho); }
  for (const fonte of lib.TEXTOS_DA_GOECIA.fontes) assert.match(fonte.url, /^https:\/\//);
});
