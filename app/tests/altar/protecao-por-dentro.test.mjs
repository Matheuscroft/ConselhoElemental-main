import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// Proteção e limpeza por dentro (ADR-031, seção 59): os lugares do castelo, a limpeza em três tempos, as frases do portão, os quatro lados, os sinais de golpe, os desenhos, os cuidados e as ligações.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/protecao'; export { acharSala } from './src/lib/altar/guias/salas'; export { SALAS_DOS_SONHOS } from './src/lib/altar/guias/sonhos'; export { MODELOS } from './src/lib/altar/modelos'; export { LIMITES } from './src/lib/altar/tipos'; export { FICHAS, ligacoesDe } from './src/lib/altar/compendio'; export { DESTINOS, PERGUNTAS } from './src/lib/altar/guias/magia'; export { PORTAS, PONTES } from './src/lib/altar/explorar';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': `${process.cwd()}/src` }, loader: { '.json': 'json' } });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, salas = lib.SALAS_DA_PROTECAO, cenas = salas.flatMap(sala => sala.cenas), cena = id => cenas.find(item => item.id === id), daSala = id => salas.find(sala => sala.id === id).cenas.map(item => item.id);
const tudo = JSON.stringify([salas, lib.O_QUE_PESA, lib.FECHAR_O_PORTAO, lib.LADOS, lib.SINAIS_DE_GOLPE, lib.TEXTOS_DA_PROTECAO]), pagina = readFileSync('src/components/altar/PaginaDaProtecao.tsx', 'utf8');

test('são onze lugares e sessenta cenas, e nenhum nome se repete', () => {
  assert.deepEqual(Object.fromEntries(salas.map(sala => [sala.id, sala.cenas.length])), { torre: 5, capela: 6, tesouro: 7, muralha: 6, espelho: 5, quarto: 7, braseiro: 5, masmorra: 7, portao: 6, estante: 0, fosso: 6 });
  const ids = [...salas, ...cenas].map(item => item.id); assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) assert.ok(lib.acharSala(salas, id), id);
});

test('cada cena conta, explica, dá um exemplo de hoje, uma pergunta e três gestos', () => {
  for (const item of cenas) {
    assert.equal(item.linhas.length, 3, item.id); assert.equal(item.linhas[2][0], 'Na vida real', item.id); assert.match(item.observe, /\?$/, item.id); assert.equal(item.gestos.length, 3, item.id);
  }
  assert.equal(new Set(cenas.map(item => item.observe)).size, cenas.length); assert.equal(new Set(cenas.flatMap(item => item.gestos)).size, cenas.length * 3);
});

test('os gestos cabem num encargo e não levam o assunto da página', () => {
  for (const gesto of cenas.flatMap(item => item.gestos)) { assert.ok(gesto.length <= lib.LIMITES.nome, gesto); assert.doesNotMatch(gesto, /prote[çg]|energia|ritual|magia|\bdeus\b|espírito|amuleto|oração|reza|feitiço|olhado/i, gesto); }
});

test('cada frase leva a um motivo do quarto', () => {
  assert.deepEqual([...lib.O_QUE_PESA.map(item => item.cena)].sort(), [...daSala('quarto')].sort());
});

test('a limpeza tem sempre três tempos, acaba e manda não repetir', () => {
  const vistas = new Set();
  for (const tempo of lib.TEMPOS) for (const { id } of lib.COM_QUE) { const passos = lib.montarLimpeza(tempo, id); assert.deepEqual(passos.map(([nome]) => nome), ['Limpar', 'Guardar', 'Fechar']); assert.ok(passos.every(([, texto]) => texto.length > 15), `${tempo} ${id}`); vistas.add(passos[0][1]); }
  assert.equal(vistas.size, 12); assert.match(lib.montarLimpeza(30, 'agua')[2][1], /Não precisa repetir/); assert.match(lib.TEXTOS_DA_PROTECAO.limpezaNota, /Uma vez basta/);
});

test('o portão tem uma frase gentil e uma firme, e quem dá medo não se enfrenta com frase', () => {
  assert.equal(new Set(lib.FECHAR_O_PORTAO.flatMap(item => [item.gentil, item.firme])).size, lib.FECHAR_O_PORTAO.length * 2); assert.match(lib.TEXTOS_DA_PROTECAO.recadoNota, /segurança vem antes/);
  assert.equal(lib.LADOS.length, 4); assert.equal(new Set(lib.LADOS.map(item => item.frase)).size, 4);
});

test('os sinais de golpe pesam: remédio ou ameaça já bastam para parar', () => {
  const nivel = (...ids) => lib.lerSinais(new Set(ids)).nivel;
  assert.equal(nivel(), 0); assert.equal(nivel('susto'), 1); assert.equal(nivel('susto', 'pressa'), 1); assert.equal(nivel('susto', 'pressa', 'segredo'), 2); assert.equal(nivel('remedio'), 2); assert.equal(nivel('pior'), 2);
  const ids = lib.SINAIS_DE_GOLPE.map(item => item.id); assert.equal(new Set(ids).size, ids.length); assert.ok(ids.includes('remedio') && ids.includes('pior')); assert.match(lib.TEXTOS_DA_PROTECAO.golpeNota, /Não acusa ninguém/);
});

test('não diz que alguém está sob ataque, separa crença do que se mediu e respeita de quem é', () => {
  assert.match(lib.TEXTOS_DA_PROTECAO.aviso, /Não diz que você está sob ataque/); assert.match(lib.TEXTOS_DA_PROTECAO.aviso, /188/); assert.doesNotMatch(tudo, /garant|você deve\b|—|você está carregad|alguém fez/i);
  assert.match(JSON.stringify(cena('olhar-que-pesa')), /Não há prova/); assert.match(JSON.stringify(cena('mezuza')), /mandamento/); assert.match(JSON.stringify(cena('salvia')), /pedem que os outros não usem/); assert.match(JSON.stringify(cena('quem-cuida')), /preconceito/); assert.match(JSON.stringify(cena('e-se-for')), /nem que sim nem que não/);
  const fontes = lib.TEXTOS_DA_PROTECAO.fontes; assert.equal(new Set(fontes.map(fonte => fonte.url)).size, fontes.length); assert.ok(fontes.every(fonte => fonte.url.startsWith('https://')));
});

test('o que é perigoso vem com o cuidado e com quem ajuda', () => {
  for (const [id, esperado] of [['ar-da-casa', /193.*192/], ['defumacao', /gás sem cheiro/], ['incenso', /Janela aberta/], ['vela', /sozinha/], ['quando-e-alguem', /180.*190/], ['tristeza-que-fica', /188/], ['ponte', /psicólogo ou psiquiatra/], ['misogi', /coração/], ['a-saida', /190/], ['largue-o-remedio', /médico/], ['sino-da-tempestade', /raio/], ['panelas', /autistas/]]) assert.match(cena(id).cuidado, esperado, id);
});

test('cada cena tem desenho, e o castelo e a casa do guarda também', () => {
  for (const id of ['castelo', 'estante', ...cenas.map(item => item.id)]) { const caminho = `public/compendio/protecao/cenas/${id}.webp`; assert.ok(existsSync(caminho), caminho); const peso = statSync(caminho).size; assert.ok(peso > 3_000 && peso < 140_000, `${caminho}: ${peso}`); }
  assert.ok(existsSync('public/compendio/capas/protecao.webp'));
});

test('no celular, dá para tocar em cada lugar do castelo sem errar', () => {
  const larg = 288, alto = larg * 1120 / 960;
  salas.forEach((a, i) => salas.slice(i + 1).forEach(b => assert.ok(Math.hypot((a.x - b.x) * larg / 100, (a.y - b.y) * alto / 100) >= 48, `${a.id} e ${b.id}`)));
  for (const sala of salas) assert.ok(sala.x >= 12 && sala.x <= 88 && sala.y >= 6 && sala.y <= 94, sala.id);
});

test('a página não guarda nada nem dá pontos', () => {
  assert.doesNotMatch(pagina, /useAppStore|getState|localStorage|\bxp\b|prana/i);
});

test('os caminhos de dentro e de fora existem', () => {
  for (const id of lib.RITUAIS_DA_PROTECAO) { const modelo = lib.MODELOS.find(item => item.id === id); assert.ok(modelo && modelo.passos.length >= 5, id); assert.ok(pagina.includes(`modelo=${id}`), id); }
  for (const { id, modelo } of cenas) if (modelo) assert.ok(lib.MODELOS.some(item => item.id === modelo), id);
  assert.ok(lib.DESTINOS.some(item => item.id === 'protecao')); assert.ok(lib.PERGUNTAS.some(item => item.opcoes.some(opcao => opcao.para.protecao))); assert.ok(lib.PORTAS.find(porta => porta.id === 'popular').paginas.includes('protecao')); assert.ok(lib.PONTES.find(ponte => ponte.id === 'protecao').mais.includes('protecao'));
  const app = readFileSync('src/App.tsx', 'utf8'), altar = readFileSync('src/pages/Altar.tsx', 'utf8'), fichas = new Set(lib.FICHAS.map(item => item.id));
  for (const { id, atalho } of cenas) if (atalho) {
    const [rota, resto = ''] = atalho.para.split('?'), q = new URLSearchParams(resto); assert.ok(app.includes(`path="${rota}"`), atalho.para); if (rota === '/altar') assert.ok(altar.includes(`params.get('${[...q.keys()][0]}')`), atalho.para);
    if (q.has('sonhos')) assert.ok(lib.acharSala(lib.SALAS_DOS_SONHOS, q.get('sonhos')), atalho.para); if (q.has('compendio') && q.get('compendio') !== 'guarda') assert.ok(fichas.has(q.get('compendio')), `${id}: ${atalho.para}`);
  }
  for (const [, alvo] of readFileSync('src/lib/altar/compendio.ts', 'utf8').matchAll(/noCastelo\('([^']+)'\)/g)) assert.ok(lib.acharSala(salas, alvo), alvo);
});
