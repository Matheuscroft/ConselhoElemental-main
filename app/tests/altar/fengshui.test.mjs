import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// O feng shui (ADR-031, seção 36; Matheus, 26/12/2026): a casa que se toca, as nove áreas, a planta da pessoa e a ida e volta com a Morada.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/fengshui'; export { acharSala } from './src/lib/altar/guias/salas'; export { modeloPorId } from './src/lib/altar/modelos'; export { FICHAS } from './src/lib/altar/compendio'; export { LIMITES } from './src/lib/altar/tipos'; export { COMODOS, dicaDoComodo } from './src/lib/morada/casa'; export { DESTINOS } from './src/lib/altar/guias/magia';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': './src' }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, SALAS = lib.SALAS_DO_FENG_SHUI, textos = lib.TEXTOS_DO_FENG_SHUI, ler = nome => readFileSync(nome, 'utf8'), tela = ler('src/components/altar/PaginaDoFengShui.tsx'), rotas = ler('src/App.tsx'), altar = ler('src/pages/Altar.tsx'), faxina = ler('src/components/morada/Faxina.tsx'), morada = ler('src/pages/Morada.tsx');
const cena = id => { const caminho = `public/compendio/fengshui/cenas/${id}.webp`; assert.ok(existsSync(caminho) && statSync(caminho).size > 3_000 && statSync(caminho).size < 130_000, caminho); };
const todas = SALAS.flatMap(sala => sala.cenas), por = Object.fromEntries(todas.map(item => [item.id, item]));

test('são sete lugares: quatro guardiões, seis ajustes, oito cômodos, nove áreas, cinco travas, cinco elementos e a história', () => {
  assert.deepEqual(Object.fromEntries(SALAS.map(sala => [sala.id, sala.cenas.length])), { guardioes: 4, ajustes: 6, comodos: 8, bagua: 9, travas: 5, elementos: 5, historia: 0 });
  const ids = [...SALAS, ...todas].map(item => item.id); assert.equal(new Set(ids).size, ids.length);
  for (const item of todas) { assert.ok(item.tema && item.linhas.length === 3 && item.linhas.every(([nome, texto]) => nome && texto.length > 5), item.id); assert.ok(item.linhas.some(([nome]) => nome === 'Na vida real'), item.id); assert.ok(lib.acharSala(SALAS, item.id).cenas.includes(item)); }
  assert.equal(lib.acharSala(SALAS, ''), undefined);
});

test('toda cena tem o seu desenho', () => { for (const id of ['casa', 'historia', ...todas.map(item => item.id)]) cena(id); });

test('os toques da casa não se encostam na tela mais estreita', () => {
  for (const a of SALAS) { assert.ok(a.x >= 10 && a.x <= 90 && a.y >= 8 && a.y <= 90, a.id); for (const b of SALAS) if (a !== b) assert.ok(Math.abs(a.x - b.x) / 100 * 288 >= 48 || Math.abs(a.y - b.y) / 100 * 336 >= 48, `${a.id} e ${b.id}`); }
});

test('o gesto cabe num encargo e não conta a crença de ninguém; todo atalho leva a algo que existe', () => {
  for (const item of todas) {
    assert.equal(item.gestos.length, 3, item.id); assert.match(item.observe, /\?$/);
    for (const gesto of item.gestos) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, /feng|\bqi\b|energia|bagu|magia|ritual|altar|sorte|prosperidade|drag[ãa]o|tigre|f[êe]nix|elemento/i); }
    if (item.atalho) assert.ok(rotas.includes(`path="${item.atalho.para}"`), item.atalho.para);
  }
  for (const id of ['abrir-a-casa', 'uma-gaveta']) { assert.ok(lib.modeloPorId(id).passos.length >= 4); assert.ok(tela.includes(`modelo=${id}`), id); }
  assert.ok(altar.includes("params.get('fengshui')")); assert.ok(lib.FICHAS.find(item => item.id === 'feng-shui').ligacoes.some(item => item.para === '/altar?fengshui=')); assert.ok(lib.DESTINOS.some(item => item.para === '/altar?fengshui='));
});

test('o mapa tem nove quadrados, e a porta cai numa das três áreas de baixo', () => {
  assert.equal(new Set(lib.BAGUA.map(item => `${item.fila}${item.coluna}`)).size, 9);
  lib.BAGUA.forEach((item, i) => assert.equal(item.fila * 3 + item.coluna, i, 'a ordem da lista é a da tela'));
  assert.deepEqual(lib.PORTAS.map(item => { const area = lib.BAGUA.find(outra => outra.id === item.area); return [area.fila, area.coluna]; }), [[2, 0], [2, 1], [2, 2]]);
  assert.equal(por.carreira.linhas[0][1], 'Na parede da porta, no meio.');
});

test('qualquer cômodo em qualquer área dá um conselho, e nenhum é ruim; a planta não é guardada', () => {
  for (const area of lib.BAGUA) for (const comodo of lib.COMODOS_DO_FENG_SHUI) { const achado = lib.naMinhaPlanta(area.id, comodo.id); assert.equal(achado.area.id, area.id); assert.ok(achado.frase.includes(comodo.dica)); assert.doesNotMatch(achado.frase, /azar|ruim|errado|perig/i); }
  assert.equal(lib.naMinhaPlanta('prosperidade', ''), undefined); assert.equal(lib.naMinhaPlanta('', 'quarto'), undefined);
  assert.doesNotMatch(tela, /localStorage|sessionStorage|addAltar|registrar/); assert.match(textos.plantaNota, /Nada disto fica guardado/);
});

test('do feng shui se vai ao cômodo na Morada, sem começar a faxina, e de lá se volta', () => {
  const itens = [{ id: 'a', kind: 'lista', titulo: 'Faxina do quarto', comodo: 'Quarto' }, { id: 'b', kind: 'lista', titulo: 'Cozinha', arquivado: true }, { id: 'c', kind: 'bem', titulo: 'Sala' }];
  assert.deepEqual(lib.atalhoDaMorada('quarto', itens), { rotulo: 'Abrir na Morada: Faxina do quarto', para: '/morada?comodo=quarto' });
  for (const id of ['cozinha', 'sala']) assert.deepEqual(lib.atalhoDaMorada(id, itens), { rotulo: 'Montar a lista na Morada', para: `/morada?comodo=${id}` });
  for (const comodo of lib.COMODOS) { const dica = lib.dicaDoComodo(comodo.id); if (comodo.id === 'outro') assert.equal(dica, undefined); else { const id = dica.replace('/altar?fengshui=', ''); assert.equal(lib.acharSala(SALAS, id).id, 'comodos', id); assert.ok(por[id].atalho, id); } }
  assert.match(morada, /params\.get\('comodo'\)/); assert.match(faxina, /dicaDoComodo/);
  // Quem começa a faxina sozinho é só `aberta` (`?lista=`): o pedido do feng shui não entra ali.
  assert.doesNotMatch(faxina.slice(faxina.indexOf('useState(() => {'), faxina.indexOf('const salva')), /comodoPedido/);
});

test('todo começo leva a uma cena, e a casa que machuca tem telefone', () => {
  for (const item of lib.CASA_HOJE) assert.ok(por[item.cena], item.frase); assert.equal(new Set(lib.CASA_HOJE.map(item => item.cena)).size, lib.CASA_HOJE.length);
  assert.match(textos.aviso, /não cura, não traz dinheiro/); assert.match(textos.aviso, /vende objeto caro/); assert.match(textos.aviso, /180/);
});

test('gás, dengue, planta tóxica, espelho no sol e produto misturado têm aviso', () => {
  assert.match(por.cozinha.cuidado, /ventilação do gás/); assert.match(por.fonte.cuidado, /dengue/); assert.match(por.varanda.cuidado, /dengue/); assert.match(por.planta.cuidado, /tóxicas/); assert.match(por.espelho.cuidado, /incêndio/);
  assert.match(por.servico.cuidado, /água sanitária/); assert.match(por.entrada.cuidado, /saída/); assert.match(por.peso.cuidado, /prende na parede/); assert.match(por.entulho.cuidado, /não é preguiça/); assert.match(por.fogo.cuidado, /Vela só com alguém/);
});

test('o que é tradição, o que faz sentido e o que ninguém provou ficam separados', () => {
  const historia = textos.historia.map(item => item.texto).join(' '), tudo = JSON.stringify([SALAS, textos]);
  for (const item of lib.COMODOS_DO_FENG_SHUI) assert.deepEqual(item.linhas.map(([nome]) => nome), ['O que se diz', 'O que faz sentido', 'Na vida real'], item.id);
  assert.match(por.quarto.linhas[1][1], /Mede gosto, e não sono melhor/); assert.match(historia, /ninguém provou/); assert.match(historia, /não diminuiu a ansiedade/); assert.match(historia, /há quem duvide/); assert.match(historia, /1966/);
  assert.match(lib.acharSala(SALAS, 'bagua').deOnde, /escola da bússola/); assert.match(textos.deOnde, /Falta a leitura de quem pratica/);
  assert.doesNotMatch(tudo, /comprovad|garante|atrai dinheiro/i);
  assert.ok(textos.fontes.length >= 15 && textos.fontes.every(fonte => fonte.url.startsWith('https://'))); assert.equal(new Set(textos.fontes.map(fonte => fonte.url)).size, textos.fontes.length);
});
