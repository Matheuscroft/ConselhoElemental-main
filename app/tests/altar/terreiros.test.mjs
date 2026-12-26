import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// Umbanda, Candomblé e Quimbanda (ADR-031, seções 49 a 51; Matheus, 26/12/2026): três religiões vivas, três páginas, e o respeito em comum.
const out = await build({ stdin: { contents: `export * as umbanda from './src/lib/altar/guias/umbanda'; export * as candomble from './src/lib/altar/guias/candomble'; export * as quimbanda from './src/lib/altar/guias/quimbanda'; export { LIMITES } from './src/lib/altar/tipos'; export { PORTAS } from './src/lib/altar/explorar'; export { LIGACOES } from './src/lib/altar/compendio'; export { DESTINOS } from './src/lib/altar/guias/magia';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', tsconfig: 'tsconfig.app.json', logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, { umbanda: u, candomble: k, quimbanda: q } = lib, ler = nome => readFileSync(nome, 'utf8');
const paginas = { umbanda: ler('src/components/altar/PaginaDaUmbanda.tsx'), candomble: ler('src/components/altar/PaginaDoCandomble.tsx'), quimbanda: ler('src/components/altar/PaginaDaQuimbanda.tsx') }, desenhos = ler('src/components/altar/DesenhosDosTerreiros.tsx'), altar = ler('src/pages/Altar.tsx');
const salas = { umbanda: [u.GUIAS, u.ORIGEM_DA_UMBANDA], candomble: [k.ORIXAS, k.HISTORIA_DO_CANDOMBLE], quimbanda: [q.CAMINHOS] }, respostas = { umbanda: [u.VISITA], candomble: [k.NACOES, k.NA_CASA, k.PERGUNTAS_DO_CANDOMBLE], quimbanda: [q.FAMA] };
const cenas = Object.values(salas).flat().flatMap(sala => sala.cenas), textos = { umbanda: JSON.stringify(u), candomble: JSON.stringify(k), quimbanda: JSON.stringify(q) }, tudo = Object.values(textos).join(' ');

test('cada endereço abre uma coisa só, e nenhuma cena fica sem o que contar', () => {
  for (const nome of Object.keys(salas)) { const ids = [...salas[nome].flatMap(sala => sala.cenas), ...respostas[nome].flat()].map(item => item.id); assert.equal(new Set(ids).size, ids.length, nome); }
  for (const cena of cenas) { assert.ok(cena.linhas.length >= 2, cena.id); assert.match(cena.observe, /\?$/, cena.id); assert.equal(cena.gestos.length, 2, cena.id); }
});

test('a paisagem tem os doze orixás, com espaço para o dedo entre eles', () => {
  assert.deepEqual(k.PAISAGEM.map(item => item.id), k.ORIXAS.cenas.map(item => item.id)); assert.equal(k.PAISAGEM.length, 12); assert.equal(k.PAISAGEM[0].id, 'exu'); assert.equal(k.PAISAGEM.at(-1).id, 'oxala');
  // Num celular de 320 px, a paisagem tem perto de 256 por 341.
  for (const [i, a] of k.PAISAGEM.entries()) { assert.ok(a.x >= 9 && a.x <= 91 && a.y >= 7 && a.y <= 93.6, a.id); for (const b of k.PAISAGEM.slice(i + 1)) assert.ok(Math.abs(a.x - b.x) * 2.56 >= 44 || Math.abs(a.y - b.y) * 3.41 >= 44, `${a.id} e ${b.id}`); }
});

test('são religiões, e diferentes entre si', () => {
  assert.match(textos.umbanda, /São duas religiões/); assert.match(textos.candomble, /A Umbanda é outra religião/); assert.match(textos.quimbanda, /religião/); assert.ok(u.COMPARACAO.length >= 4);
  // O "por onde começar" indica caminhos de magia: religião com casa e iniciação não se indica por teste.
  assert.ok(!lib.DESTINOS.some(item => ['umbanda', 'candomble', 'quimbanda'].includes(item.id)));
});

test('o app não diz o orixá de ninguém', () => {
  assert.match(k.PERGUNTAS_DO_CANDOMBLE.find(item => item.id === 'meu').texto, /O app não diz/); assert.match(tudo, /Quem vê isso é a mãe ou o pai de santo, com os búzios/); assert.doesNotMatch(paginas.candomble + desenhos, /birth|nascimento|signo|Math\.random/);
});

test('Exu não é o diabo, em nenhuma das três', () => {
  assert.match(k.orixa('exu').cuidado, /Exu não é o diabo/); assert.match(q.TRES_EXUS.at(-1).texto, /em nenhuma das três luzes aparece o diabo/); assert.match(JSON.stringify(q.CAMINHOS), /Nenhum mito iorubá o trata como diabo/); assert.match(u.guiaDaUmbanda('esquerda').linhas.at(-1)[1], /Não quer dizer maldade/);
});

test('amor não se amarra, e ameaça é golpe', () => {
  assert.equal(q.FAMA.find(item => item.id === 'amarracao').marca, 'Golpe'); assert.match(textos.quimbanda, /Amor não se amarra/); assert.match(q.TEXTOS_DA_QUIMBANDA.medo, /Isso é golpe.*188/);
});

test('não ensina rito nem fundamento, não promete cura e não paga pontos', () => {
  for (const [nome, sala] of [['umbanda', u.TEXTOS_DA_UMBANDA], ['candomble', k.TEXTOS_DO_CANDOMBLE], ['quimbanda', q.TEXTOS_DA_QUIMBANDA]]) { assert.match(sala.limite, /médico, remédio ou terapia/, nome); assert.match(sala.deOnde, /Falta a leitura de alguém da religião.*não vale pontos/, nome); assert.ok(paginas[nome].includes('.limite}'), nome); }
  assert.doesNotMatch(tudo, /Prana\b|—|garant[ei]|como (fazer|riscar) |despacho|padê|laroy|saravá/i); assert.match(k.orixa('ossaim').cuidado, /por conta própria/);
  assert.doesNotMatch(Object.values(paginas).join('') + desenhos, /localStorage|sessionStorage|useAppStore|addTask|supabase|fetch\(|console\.|setInterval|new Audio/);
});

test('os gestos cabem nos Encargos e não dizem de onde vieram', () => {
  for (const { gestos } of cenas) for (const gesto of gestos) { assert.ok(gesto.length <= Math.min(80, lib.LIMITES.nome), gesto); assert.doesNotMatch(gesto, /orix|exu|guia|gira|terreiro|santo|altar|ritual|magia|deus|esp[íi]rito|ora[çc]|axé/i); }
});

test('o respeito está nas três, com o Disque 100', () => {
  assert.match(u.RESPEITO.texto, /racismo religioso/); assert.match(desenhos, /tel:100/); for (const pagina of Object.values(paginas)) assert.match(pagina, /<RespeitoEFontes /);
});

test('todo atalho existe, e o app leva às três', () => {
  const links = [...cenas.flatMap(item => item.atalho?.para ?? []), ...[...Object.values(paginas).join('').matchAll(/to="(\/[^"]*)"/g)].map(achado => achado[1])];
  for (const para of links) { const [rota, resto] = para.split('?'), [nome, valor] = resto.split('='); assert.equal(rota, '/altar', para); assert.ok(altar.includes(`params.get('${nome}')`), para); if (valor && salas[nome]) assert.ok(salas[nome].some(sala => sala.cenas.some(item => item.id === valor)), para); }
  assert.deepEqual(lib.PORTAS.find(item => item.id === 'afro').paginas, ['umbanda', 'candomble', 'quimbanda']); for (const nome of Object.keys(paginas)) assert.ok(lib.LIGACOES[nome].some(item => item.para === `/altar?${nome}=`), nome);
});

test('os desenhos existem e são leves', () => {
  const nomes = { umbanda: u.GIRA.map(item => item.id), candomble: ['paisagem', 'atabaques'], quimbanda: q.TRES_EXUS.map(item => item.id) };
  for (const nome of Object.keys(salas)) for (const id of [...nomes[nome], ...salas[nome].flatMap(sala => sala.cenas.map(item => item.id))]) { const caminho = `public/compendio/${nome}/cenas/${id}.webp`; assert.ok(existsSync(caminho) && statSync(caminho).size > 3_000 && statSync(caminho).size < 130_000, caminho); }
  for (const lista of [u.TEXTOS_DA_UMBANDA, k.TEXTOS_DO_CANDOMBLE, q.TEXTOS_DA_QUIMBANDA]) for (const fonte of lista.fontes) assert.match(fonte.url, /^https:\/\//);
  assert.match(ler('src/pages/altar.css'), /prefers-reduced-motion: reduce\) \{ \.terr-passos/);
});
