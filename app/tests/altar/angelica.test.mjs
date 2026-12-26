import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// Magia angelical (ADR-031, seção 47; Matheus, 26/12/2026): os rostos do anjo, de onde vem pedir coisas a eles, os jeitos de falar, o pedido e a peneira.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/angelica'; export { OS_72 } from './src/lib/altar/anjos'; export { LIMITES } from './src/lib/altar/tipos'; export { DESTINOS } from './src/lib/altar/guias/magia';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', tsconfig: 'tsconfig.app.json', logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, ler = nome => readFileSync(nome, 'utf8'), pagina = ler('src/components/altar/PaginaAngelica.tsx'), desenhos = ler('src/components/altar/DesenhosAngelicos.tsx'), altar = ler('src/pages/Altar.tsx');
const cenas = lib.ESTRADA.cenas, textos = JSON.stringify([lib.TEXTOS_ANGELICOS, lib.ESTRADA, lib.ROSTOS_DO_ANJO, lib.JEITOS_DE_FALAR, lib.PARA_QUEM, lib.PENEIRA, lib.A_MINHA_PARTE]);

test('a história anda na ordem do tempo, e cada parada diz o que mudou', () => {
  assert.deepEqual(cenas.map(item => item.id), ['tobias', 'razim', 'palacios', 'raziel', 'notoria', 'dee', 'nomes', 'cartas']);
  for (const item of cenas) { assert.equal(item.linhas[0][0], 'O que conta', item.id); assert.ok(item.linhas.length > 1, item.id); assert.match(item.observe, /\?$/); assert.equal(lib.paradaDaEstrada(item.id), item); }
  assert.match(JSON.stringify(cenas.find(item => item.id === 'nomes')), /ideia moderna/); assert.match(cenas.find(item => item.id === 'dee').cuidado, /não passa por cima do seu não/);
});

test('cada endereço abre uma coisa só', () => {
  const usados = [...cenas, ...lib.ROSTOS_DO_ANJO, ...lib.JEITOS_DE_FALAR].map(item => item.id); assert.equal(new Set([...usados, 'pedido', 'peneira']).size, usados.length + 2);
  assert.equal(lib.rostoDoAnjo('nada'), undefined); assert.equal(lib.jeitoDeFalar('isla').nome, 'Islã');
});

test('religião aparece como religião', () => {
  assert.match(lib.jeitoDeFalar('judeus').quem, /A oração é para Deus/); assert.match(lib.jeitoDeFalar('isla').como, /Não se reza a eles/); assert.match(lib.jeitoDeFalar('catolicos').como, /não dar nome/); assert.match(lib.jeitoDeFalar('umbanda').como, /se aprende nela/);
});

test('a peneira manda parar em qualquer sinal, e o mais grave leva ao 188', () => {
  assert.equal(lib.respostaDaPeneira([]), 'nada'); for (const item of lib.PENEIRA) assert.equal(lib.respostaDaPeneira([item.id]), item.grave ? 'grave' : 'pare', item.id); assert.equal(lib.respostaDaPeneira(['dinheiro', 'machucar']), 'grave');
  assert.match(lib.TEXTOS_ANGELICOS.grave, /188.*192/); assert.match(desenhos, /tel:188/); assert.match(textos, /médico ou psicólogo/);
});

test('o pedido não sai da tela', () => {
  assert.doesNotMatch(pagina + desenhos, /localStorage|sessionStorage|useAppStore|addTask|supabase|fetch\(|console\.|setInterval/); assert.match(desenhos, /setTexto\(''\); setEntregue\(false\)/); assert.match(desenhos, /maxLength=\{LIMITE_DO_PEDIDO\}/); assert.match(textos, /não foi guardado/);
  assert.doesNotMatch(pagina, /abrir\(texto|angelica: texto/); assert.match(desenhos, /\[alado, setAlado\] = useState\(false\)/); assert.match(ler('src/pages/altar.css'), /prefers-reduced-motion: reduce\) \{ \.ang-viajante \*/);
});

test('os gestos cabem nos Encargos e não dizem de onde vieram', () => {
  for (const { gestos } of [...cenas, lib.A_MINHA_PARTE]) for (const gesto of gestos) { assert.ok(gesto.length <= Math.min(80, lib.LIMITES.nome), gesto); assert.doesNotMatch(gesto, /anjo|altar|ritual|magia|deus|esp[íi]rito|ora[çc]|cabal/i); }
});

test('não ensina a chamar, não promete e não cobra', () => {
  assert.match(textos, /não ensina a chamar anjos nem espíritos/); assert.match(textos, /Pedido nenhum troca médico, remédio ou terapia/); assert.match(textos, /ninguém precisa pagar/); assert.match(textos, /não valem pontos/);
  assert.doesNotMatch(textos, /conjuro|Prana\b|—|garant/i); assert.match(pagina, /TEXTOS_ANGELICOS\.limite/);
});

test('todo atalho existe, e a lista de anjos e a página apontam uma para a outra', () => {
  const links = [...cenas.flatMap(item => item.atalho?.para ?? []), ...[...pagina.matchAll(/to="(\/[^"]*)"/g)].map(achado => achado[1])];
  for (const para of links) { const [rota, resto] = para.split('?'); if (['/liceu', '/oraculo'].includes(para)) continue; assert.equal(rota, '/altar', para); const nome = resto.split('=')[0]; assert.ok(altar.includes(`params.get('${nome}')`), para); }
  assert.match(pagina, /compendio=anjos/); assert.match(ler('src/components/altar/Anjos.tsx'), /\/altar\?angelica=/); assert.match(ler('src/components/altar/PaginaDaTeurgia.tsx'), /\/altar\?angelica=/); assert.match(ler('src/lib/altar/explorar.ts'), /\/altar\?angelica=/); assert.ok(lib.DESTINOS.some(item => item.id === 'angelica'));
});

test('os desenhos existem, são leves e usam os mesmos 72 trios da lista', () => {
  for (const nome of ['viajante', 'viajante-asas', 'janela', ...lib.ROSTOS_DO_ANJO.map(item => item.id), ...cenas.map(item => item.id)]) { const caminho = `public/compendio/angelica/cenas/${nome}.webp`; assert.ok(existsSync(caminho) && statSync(caminho).size > 3_000 && statSync(caminho).size < 130_000, caminho); }
  assert.ok(ler('scripts/desenhos/cenas-angelicas.mjs').includes(lib.OS_72.map(item => item.letras).join(' ')));
  for (const fonte of lib.TEXTOS_ANGELICOS.fontes) assert.match(fonte.url, /^https:\/\//);
});
