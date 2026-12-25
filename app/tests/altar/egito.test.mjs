import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// A página do Egito (ADR-031, seção 27; Matheus, 25/12/2026): a noite, a balança, as 42 declarações, a pessoa, os deuses, o ano e o nome.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/egito'; export { modeloPorId } from './src/lib/altar/modelos'; export { FICHAS } from './src/lib/altar/compendio'; export { LIMITES } from './src/lib/altar/tipos';`, resolveDir: '.', loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': './src' }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, tela = readFileSync('src/components/altar/PaginaDoEgito.tsx', 'utf8'), rotas = readFileSync('src/App.tsx', 'utf8');
const cena = id => { const caminho = `public/compendio/egito/cenas/${id}.webp`; assert.ok(existsSync(caminho) && statSync(caminho).size > 3_000 && statSync(caminho).size < 80_000, caminho); };
const leva = ({ para }) => assert.ok(rotas.includes(`path="${new URL(para, 'https://app').pathname}"`), para);
const CRENCA = /\b(deus|deuses|r[áa]|osíris|ísis|maat|alma|esp[íi]rit\w*|magia|ritual|altar|oferenda|sagrado|egito)\b/i;
const cabe = gesto => { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, CRENCA); };
const longe = (pontos, proporcao) => { for (const a of pontos) { assert.ok(a.x >= 10 && a.x <= 90 && a.y >= 8 && a.y <= 95, a.id); for (const b of pontos) if (a !== b) assert.ok(Math.hypot((a.x - b.x) * 2.88, (a.y - b.y) * 2.88 * proporcao) >= 48, `${a.id} e ${b.id}`); } };

test('são doze horas, com cena, texto e três gestos que cabem num encargo', () => {
  assert.equal(lib.HORAS.length, 12); assert.equal(new Set(lib.HORAS.map(item => item.id)).size, 12); cena('noite');
  for (const hora of lib.HORAS) { cena(hora.id); leva(hora.atalho); assert.match(hora.observe, /\?$/); assert.equal(hora.gestos.length, 3); hora.gestos.forEach(cabe); assert.ok(hora.rotulo.length <= 6, hora.rotulo); }
});

test('os toques da noite e da pessoa não se encostam na tela mais estreita', () => { longe(lib.HORAS, 1400 / 1200); longe(lib.PARTES, 1); cena('pessoa'); });

test('as 42 declarações estão todas, uma vez cada', () => {
  assert.deepEqual(lib.DECLARACOES.flatMap(grupo => grupo.itens.map(item => item.n)).sort((a, b) => a - b), Array.from({ length: 42 }, (_, i) => i + 1));
  const todas = new Set(lib.DECLARACOES.flatMap(grupo => grupo.itens.map(item => item.n)));
  assert.equal(new Set(lib.PESOS.map(peso => peso.n)).size, lib.PESOS.length);
  for (const peso of lib.PESOS) { assert.ok(todas.has(peso.n)); cabe(peso.reparo); }
});

test('a balança começa reta, pende a cada peso, para no quinto e não castiga', () => {
  assert.equal(lib.inclinacao(0), 0); assert.ok(lib.inclinacao(1) < lib.inclinacao(2)); assert.equal(lib.inclinacao(5), lib.inclinacao(10));
  assert.equal(lib.leituraDaBalanca(0).nome, 'Em equilíbrio'); assert.match(lib.leituraDaBalanca(10).texto, /não há monstro/); assert.match(lib.BALANCA.cuidado, /CAPS.*188/s);
});

test('a data copta bate com a do sistema, de 1950 a 2050, e nas viradas do ano', () => {
  const copta = new Intl.DateTimeFormat('en-u-ca-coptic', { day: 'numeric', month: 'numeric', timeZone: 'UTC' });
  const confere = data => { const partes = Object.fromEntries(copta.formatToParts(data).map(item => [item.type, Number(item.value)])), nossa = lib.dataCopta(new Date(data.getUTCFullYear(), data.getUTCMonth(), data.getUTCDate())); assert.deepEqual([nossa.dia, nossa.mes + 1], [partes.day, partes.month], data.toISOString()); };
  for (let dia = Date.UTC(1950, 0, 1); dia < Date.UTC(2050, 0, 1); dia += 7 * 86_400_000) confere(new Date(dia));
  for (let ano = 1950; ano < 2050; ano++) for (let dia = 5; dia < 14; dia++) confere(new Date(Date.UTC(ano, 8, dia)));
  const natal = lib.dataCopta(new Date(2026, 11, 25)); assert.equal(lib.MESES_COPTAS[natal.mes], 'Koiak'); assert.equal(natal.estacao, 0);
  assert.equal(lib.MESES_COPTAS.length, 13); assert.equal(lib.ESTACOES_DO_NILO.length, 4);
});

test('o nome vira sinais pelo som, com acento, cedilha e letras que faltavam', () => {
  const sons = nome => lib.nomeEmSinais(nome).map(item => item.som).join('');
  assert.equal(sons('Conceição'), 'konkeisao'); assert.equal(sons('Vânia'), 'fania'); assert.equal(sons('Chico'), 'xiko'); assert.equal(sons('123 !'), ''); assert.ok(lib.nomeEmSinais('a'.repeat(40)).length <= lib.LIMITE_DO_NOME);
  for (const { sinal } of lib.nomeEmSinais('abdefghijklmn').concat(lib.nomeEmSinais('opqrstuxyz'))) assert.ok(sinal.codePointAt(0) >= 0x13000 && sinal.codePointAt(0) <= 0x1342F);
});

test('sete partes, doze deuses e seis amuletos, com tudo preenchido', () => {
  assert.equal(new Set(lib.PARTES.map(item => item.id)).size, 7); assert.equal(new Set(lib.DEUSES.map(item => item.id)).size, 12); assert.equal(new Set(lib.AMULETOS.map(item => item.id)).size, 6);
  for (const item of lib.DEUSES) { cena(`deus-${item.id}`); for (const campo of ['nome', 'egipcio', 'objeto', 'quem', 'historia', 'naVida']) assert.ok(item[campo]?.length > 1, `${item.id}.${campo}`); }
});

test('as ligações e os rituais existem, e as fichas trazem a página', () => {
  for (const item of [...lib.CONTAS_DO_EGITO, ...lib.PRATICAS_DO_EGITO.itens]) if (item.atalho) leva(item.atalho);
  for (const { id, nome } of lib.PRATICAS_DO_EGITO.modelos) assert.equal(lib.modeloPorId(id)?.nome, nome);
  for (const id of ['kemetismo', 'egipcia-heka']) assert.ok(lib.FICHAS.find(item => item.id === id)?.ligacoes.some(item => item.para === '/altar?egito='), id);
});

test('os limites estão escritos: desenho novo, listas que mudam, linhagem sem prova e fontes; nada é guardado', () => {
  const T = lib.TEXTOS_DO_EGITO, historia = T.historia.map(item => item.texto).join(' ');
  assert.match(T.noiteDeOnde, /desenho é novo/); assert.match(T.pessoaDeOnde, /mudam com os séculos/); assert.match(T.nomeDeOnde, /aproximação/); assert.match(historia, /não há prova/); assert.match(lib.BALANCA.coracao, /não há acordo/);
  for (const id of ['serpente', 'afogados']) assert.match(lib.HORAS.find(item => item.id === id).cuidado, /188/);
  assert.ok(T.fontes.length >= 10 && T.fontes.every(fonte => fonte.url.startsWith('https://')));
  assert.doesNotMatch(tela, /localStorage|addAltar|registrar/);
});
