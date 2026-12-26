import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// A Teurgia por dentro (ADR-031, seção 46; Matheus, 26/12/2026): o pavio, a escada das seis luzes, a corrente do Sol, a oração em três tempos e as histórias.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/teurgia'; export { LIMITES } from './src/lib/altar/tipos'; export { DESTINOS } from './src/lib/altar/guias/magia';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', tsconfig: 'tsconfig.app.json', logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, ler = nome => readFileSync(nome, 'utf8'), pagina = ler('src/components/altar/PaginaDaTeurgia.tsx'), desenhos = ler('src/components/altar/DesenhosDaTeurgia.tsx'), altar = ler('src/pages/Altar.tsx');
const cenas = lib.HISTORIAS.cenas, textos = JSON.stringify([lib.TEXTOS_DA_TEURGIA, lib.LUZES, lib.CORRENTE, lib.TEMPOS, lib.HISTORIAS, lib.DEPOIS_DA_ORACAO]);

test('a escada desce dos deuses às almas, na ordem de Jâmblico, e cada luz cabe na figura', () => {
  assert.deepEqual(lib.LUZES.map(item => item.id), ['deuses', 'arcanjos', 'anjos', 'daimons', 'herois', 'almas']);
  lib.LUZES.forEach((luz, i) => { assert.ok(luz.aparece && luz.deixa, luz.id); assert.ok(luz.x > 18 && luz.x < 82 && luz.y > 8 && luz.y < 92, luz.id); if (i) assert.ok(luz.y > lib.LUZES[i - 1].y, luz.id); });
  assert.match(lib.luzDe('deuses').aparece, /parada/); assert.match(lib.luzDe('daimons').aparece, /turvo/); assert.match(textos, /ainda não é demônio/); assert.match(textos, /arcontes/);
});

test('cada elo da corrente do Sol se toca no jardim e tem botão', () => {
  assert.deepEqual(lib.CORRENTE.map(item => item.id), ['lotus', 'heliotropio', 'galo', 'leao', 'pedra', 'louro', 'palmeira']);
  for (const { id } of lib.CORRENTE) assert.match(desenhos, new RegExp(`foco\\('${id}'\\)|\\['${id}', \\d`), id);
  assert.match(lib.TEXTOS_DA_TEURGIA.natureza, /já é fé/); assert.match(desenhos, /aria-valuetext=\{momento\}/);
});

test('a oração tem três tempos, e o que é do app está dito', () => {
  assert.deepEqual(lib.TEMPOS.map(item => item.nome), ['Juntar', 'Concordar', 'Descansar']); assert.match(lib.TEXTOS_DA_TEURGIA.oracao, /é do app/); assert.match(lib.TEXTOS_DA_TEURGIA.deOnde, /rascunho/);
});

test('cada história diz de onde vem e pergunta algo', () => {
  assert.deepEqual(cenas.map(item => item.id), ['chuva', 'fontes', 'sosipatra', 'estatua', 'imperador']);
  for (const item of cenas) { assert.equal(item.linhas[0][0], 'A história'); assert.equal(item.linhas.at(-1)[0], 'De onde vem'); assert.match(item.observe, /\?$/); assert.equal(lib.historiaDe(item.id), item); }
  const usados = [...cenas, ...lib.LUZES, ...lib.CORRENTE].map(item => item.id); assert.equal(new Set([...usados, 'oracao', 'goecia', 'historia']).size, usados.length + 3, 'um endereço para cada coisa');
});

test('os gestos cabem nos Encargos e não dizem de onde vieram', () => {
  for (const { gestos } of [...cenas, lib.DEPOIS_DA_ORACAO]) { assert.equal(gestos.length, 2); for (const gesto of gestos) { assert.ok(gesto.length <= Math.min(80, lib.LIMITES.nome), gesto); assert.doesNotMatch(gesto, /teurgia|altar|ritual|magia|deus|anjo|esp[íi]rito|ora[çc]/i); } }
});

test('não ensina a chamar espírito, não promete e cuida da saúde', () => {
  assert.match(textos, /não ensina a animar estátua nem a receber espírito/); assert.match(textos, /Nenhum rito troca médico, remédio ou terapia/); assert.match(textos, /ninguém precisa pagar/); assert.match(textos, /engano de demônios/);
  assert.doesNotMatch(textos, /conjuro|Prana\b|—|garant/i); assert.match(textos, /não valem pontos/); assert.match(pagina, /TEXTOS_DA_TEURGIA\.limite/);
});

test('nada se guarda, nada paga e nada toca sozinho', () => {
  assert.doesNotMatch(pagina + desenhos, /localStorage|sessionStorage|useAppStore|addTask|supabase|setInterval/); assert.match(desenhos, /\[aceso, setAceso\] = useState\(false\)/); assert.match(ler('src/pages/altar.css'), /prefers-reduced-motion: reduce\) \{ \.teu-pavio \*/);
});

test('todo atalho existe, e a página e a Goécia apontam uma para a outra', () => {
  const links = [...cenas.flatMap(item => item.atalho?.para ?? []), ...[...pagina.matchAll(/to="(\/[^"]*)"/g)].map(achado => achado[1])];
  for (const para of links) { const [rota, resto] = para.split('?'); assert.equal(rota, '/altar', para); const nome = resto.split('=')[0]; assert.ok(nome === 'aba' || altar.includes(`params.get('${nome}')`), para); }
  assert.match(pagina, /\/altar\?goecia=/); for (const arquivo of ['src/components/altar/PaginaDaGoecia.tsx', 'src/lib/altar/explorar.ts']) assert.match(ler(arquivo), /\/altar\?teurgia=/, arquivo);
  assert.match(altar, /teurgia !== null/); assert.match(ler('src/lib/altar/compendio.ts'), /teurgia: \[TEURGIA, /); assert.ok(lib.DESTINOS.some(item => item.id === 'teurgia'));
});

test('os desenhos existem e são leves', () => {
  for (const nome of ['escada', 'jardim', 'pavio', ...lib.LUZES.map(item => `luz-${item.id}`), ...cenas.map(item => item.id)]) { const caminho = `public/compendio/teurgia/cenas/${nome}.webp`; assert.ok(existsSync(caminho) && statSync(caminho).size > 3_000 && statSync(caminho).size < 130_000, caminho); }
  for (const fonte of lib.TEXTOS_DA_TEURGIA.fontes) assert.match(fonte.url, /^https:\/\//);
});
