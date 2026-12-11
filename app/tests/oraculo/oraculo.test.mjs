import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { build } from 'esbuild';

// Oráculo (ADR-014), fase 1: cartas, textos, tiragens, sorteio e leitura. Sem tela e sem servidor.
const PASTA = 'src/lib/oraculo';
const out = await build({
  stdin: {
    contents: ['cartas', 'textos', 'textos-maiores', 'textos-menores', 'tiragens', 'baralho', 'leitura'].map(m => `export * from './${PASTA}/${m}';`).join('\n'),
    resolveDir: process.cwd(), loader: 'ts',
  },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent',
});
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const {
  CARTAS, NAIPES, SOBRE_AS_INVERTIDAS, TEXTOS_DOS_MAIORES, TEXTOS_DOS_MENORES, TEXTOS_EM_REVISAO, TIRAGENS, abandonar, abrirLeitura, anotar, cartaDoDia, cartaPorId,
  colocar, concluir, cortado, cortar, embaralhado, embaralhar, escolher, inteiroAte, lerLeituras, podeConcluir, proximaPosicao, retirar, textoDaCarta, tiragemPorId, virar,
} = mod.exports;

const REGISTRO = { id: 'leitura-1', dia: '2026-12-10', registradaEm: '2026-12-11T00:30:00.000Z' };
const abrir = (entrada, registro = REGISTRO) => abrirLeitura({ modo: 'virtual', tiragem: 'tres-cartas', ...entrada }, registro);
/** Fonte previsível de 32 bits (mulberry32), para o teste dar sempre o mesmo resultado. */
const fonte = semente => () => {
  semente = (semente + 0x6D2B79F5) >>> 0;
  let t = semente;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return (t ^ (t >>> 14)) >>> 0;
};
const copia = valor => JSON.parse(JSON.stringify(valor));

test('são 78 cartas únicas: 22 maiores numerados de 0 a 21 e 14 por naipe', () => {
  assert.equal(CARTAS.length, 78);
  assert.equal(new Set(CARTAS.map(c => c.id)).size, 78);
  assert.equal(new Set(CARTAS.map(c => c.nome)).size, 78);
  assert.deepEqual(CARTAS.filter(c => c.tipo === 'maior').map(c => c.numero), Array.from({ length: 22 }, (_, i) => i));
  for (const naipe of NAIPES) assert.deepEqual(CARTAS.filter(c => c.naipe === naipe.id).map(c => c.numero), Array.from({ length: 14 }, (_, i) => i + 1));
  CARTAS.forEach(c => assert.equal(c.palavras.length, 3, c.id));
});

test('os ids e os elementos combinados no ADR não mudam', () => {
  assert.equal(cartaPorId('maior-forca').numero, 8);
  assert.equal(cartaPorId('maior-justica').numero, 11);
  assert.equal(cartaPorId('copas-03').nome, 'Três de Copas');
  assert.equal(cartaPorId('espadas-14').nome, 'Rei de Espadas');
  assert.equal(cartaPorId('ouros-11').figura, 'valete');
  assert.deepEqual(Object.fromEntries(NAIPES.map(n => [n.id, n.elemento])), { paus: 'fogo', copas: 'agua', espadas: 'ar', ouros: 'terra' });
  assert.ok(CARTAS.filter(c => c.tipo === 'menor').every(c => c.elemento === NAIPES.find(n => n.id === c.naipe).elemento));
  assert.ok(CARTAS.filter(c => c.tipo === 'maior').every(c => !('elemento' in c)));
});

test('há exatamente 100 textos, um para cada carta e mais 22 invertidos, todos diferentes e em revisão', () => {
  assert.equal(TEXTOS_EM_REVISAO, true);
  assert.deepEqual(Object.keys(TEXTOS_DOS_MAIORES).sort(), CARTAS.filter(c => c.tipo === 'maior').map(c => c.id).sort());
  assert.deepEqual(Object.keys(TEXTOS_DOS_MENORES).sort(), CARTAS.filter(c => c.tipo === 'menor').map(c => c.id).sort());
  const textos = [...Object.values(TEXTOS_DOS_MAIORES).flatMap(t => [t.normal, t.invertida]), ...Object.values(TEXTOS_DOS_MENORES).map(t => t.normal)];
  assert.equal(textos.length, 100);
  assert.equal(new Set(textos).size, 100);
  CARTAS.forEach(c => assert.equal(textoDaCarta(c.id).simbolos.length, 3, c.id));
});

test('os textos convidam a pensar e não fazem previsão', () => {
  const proibido = /\bvocê vai\b|vai acontecer|com certeza|\bsorte\b|\bazar\b|destino|doença|saúde|gravidez|dinheiro|riqueza|trai[çr]/i;
  for (const { id } of CARTAS) for (const invertida of [false, true]) {
    const { texto } = textoDaCarta(id, invertida);
    assert.match(texto, /\b(pode|podem|poderia)\b/i, id);
    assert.match(texto, /\?$/, id);
    assert.doesNotMatch(texto, proibido, id);
    assert.ok(texto.length >= 110 && texto.length <= 260, `${id}: ${texto.length} caracteres`);
    if (id !== 'maior-morte') assert.doesNotMatch(texto, /\bmort[eo]/i, id);
  }
  assert.match(textoDaCarta('maior-morte').texto, /não anuncia a morte de ninguém/);
  assert.match(textoDaCarta('espadas-10').texto, /não anuncia tragédia/);
});

test('o menor invertido traz o texto normal com a explicação; o maior tem texto próprio', () => {
  assert.equal(textoDaCarta('copas-03', true).texto, textoDaCarta('copas-03').texto);
  assert.equal(textoDaCarta('copas-03', true).explicacao, SOBRE_AS_INVERTIDAS);
  assert.equal(textoDaCarta('copas-03').explicacao, undefined);
  assert.notEqual(textoDaCarta('maior-lua', true).texto, textoDaCarta('maior-lua').texto);
  assert.equal(textoDaCarta('maior-lua', true).explicacao, undefined);
  assert.equal(textoDaCarta('inexistente'), null);
});

test('as seis tiragens têm o número certo de posições, com ids únicos e perguntas', () => {
  const tamanhos = Object.fromEntries(TIRAGENS.map(t => [t.id, t.versoes.map(v => v.posicoes.length)]));
  assert.deepEqual(tamanhos, { 'uma-carta': [1], 'tres-cartas': [3, 3], 'dois-caminhos': [5], 'quatro-elementos': [4], ferradura: [7], 'cruz-celta': [10] });
  TIRAGENS.flatMap(t => t.versoes).forEach(v => {
    assert.equal(new Set(v.posicoes.map(p => p.id)).size, v.posicoes.length);
    v.posicoes.forEach(p => assert.match(p.pergunta, /\?$/));
  });
});

test('o inteiro sorteado descarta a sobra da faixa, que favoreceria as primeiras cartas', () => {
  const teto = 2 ** 32 - (2 ** 32 % 78);
  const valores = [2 ** 32 - 1, teto, teto - 1];
  assert.equal(inteiroAte(78, () => valores.shift()), 77);
  assert.equal(valores.length, 0);
  assert.throws(() => inteiroAte(0), /inválido/);
});

test('embaralhar mantém as 78 cartas, sem repetir, e só inverte quando a pessoa quer', () => {
  for (let i = 0; i < 50; i += 1) {
    const baralho = embaralhado(i % 2 === 0);
    assert.equal(new Set(baralho.map(c => c.carta)).size, 78);
    if (i % 2) assert.ok(baralho.every(c => c.invertida === false));
  }
});

test('o sorteio não tem viés: cada carta cai em cada lugar com a mesma frequência, e metade sai invertida', () => {
  const rodadas = 7800, acaso = fonte(20261210), esperado = rodadas / 78;
  const lugares = [0, 1, 38, 77], contagem = lugares.map(() => new Map());
  let invertidas = 0;
  for (let i = 0; i < rodadas; i += 1) {
    const baralho = embaralhado(true, acaso);
    lugares.forEach((lugar, k) => contagem[k].set(baralho[lugar].carta, (contagem[k].get(baralho[lugar].carta) ?? 0) + 1));
    invertidas += Number(baralho[0].invertida);
  }
  // Qui-quadrado com 77 graus de liberdade: acima de 125 a chance de ser acaso é menor que 1 em 1.000.
  contagem.forEach((mapa, k) => {
    const qui = CARTAS.reduce((soma, c) => soma + ((mapa.get(c.id) ?? 0) - esperado) ** 2 / esperado, 0);
    assert.ok(qui < 125, `lugar ${lugares[k]}: ${qui.toFixed(1)}`);
  });
  assert.ok(Math.abs(invertidas / rodadas - 0.5) < 0.02, String(invertidas / rodadas));
});

test('o acaso nunca vem de Math.random', () => {
  for (const arquivo of readdirSync(PASTA)) {
    const codigo = readFileSync(`${PASTA}/${arquivo}`, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
    assert.doesNotMatch(codigo, /Math\.random/, arquivo);
  }
});

test('cortar só muda o ponto de partida do monte', () => {
  const baralho = embaralhado(true, fonte(1)), corte = cortado(baralho, 30);
  assert.deepEqual(corte[0], baralho[30]);
  assert.deepEqual(corte[77], baralho[29]);
  assert.throws(() => cortado(baralho, 0), /Corte/);
  assert.throws(() => cortado(baralho, 78), /Corte/);
});

test('leitura virtual: a carta entra fechada na mesa, sai do leque e só então é virada', () => {
  let leitura = embaralhar(abrir({ pergunta: '  O que preciso ver?  ' }), true, fonte(7));
  assert.equal(leitura.pergunta, 'O que preciso ver?');
  const escolhida = leitura.monte[12];
  leitura = escolher(leitura, 12);
  assert.deepEqual(leitura.mesa, [{ posicao: 'situacao', ...escolhida, virada: false }]);
  assert.equal(leitura.monte.length, 77);
  assert.ok(!leitura.monte.some(c => c.carta === escolhida.carta));
  leitura = virar(leitura, 'situacao');
  assert.deepEqual(leitura.mesa[0], { posicao: 'situacao', ...escolhida, virada: true });
  assert.throws(() => virar(leitura, 'conselho'), /não há carta/);
  assert.throws(() => escolher(leitura, 77), /leque/);
});

test('retomar a leitura guardada dá as mesmas cartas, e depois da primeira não se embaralha de novo', () => {
  let leitura = escolher(embaralhar(abrir(), true, fonte(3)), 0);
  const [retomada] = lerLeituras(copia([leitura]));
  assert.deepEqual(retomada, leitura);
  const terminar = l => escolher(escolher(l, 5), 20);
  assert.deepEqual(terminar(retomada).mesa, terminar(leitura).mesa);
  assert.throws(() => embaralhar(retomada, true), /não muda mais/);
  assert.throws(() => cortar(retomada, 10), /não muda mais/);
  leitura = terminar(leitura);
  assert.equal(proximaPosicao(leitura), null);
  assert.throws(() => escolher(leitura, 0), /completa/);
});

test('a leitura só conclui com tudo virado, e o monte não fica guardado', () => {
  let leitura = cortar(embaralhar(abrir(), false, fonte(9)), 20);
  assert.throws(() => concluir(leitura), /falta carta/);
  for (let i = 0; i < 3; i += 1) leitura = escolher(leitura, i);
  assert.equal(podeConcluir(leitura), false);
  for (const { posicao } of leitura.mesa) leitura = virar(leitura, posicao);
  const concluida = concluir(leitura);
  assert.equal(concluida.estado, 'concluida');
  assert.ok(!('monte' in concluida));
  assert.throws(() => virar(concluida, 'situacao'), /encerrada/);
});

test('abandonar guarda como não terminada, com o que já estava na mesa', () => {
  const leitura = abandonar(escolher(embaralhar(abrir(), true, fonte(4)), 0));
  assert.equal(leitura.estado, 'nao-terminada');
  assert.equal(leitura.mesa.length, 1);
  assert.ok(!('monte' in leitura));
  assert.equal(lerLeituras(copia([leitura])).length, 1);
});

test('leitura física: recusa carta repetida, e corrigir a posição mantém a anotação', () => {
  let leitura = colocar(abrir({ modo: 'fisica' }), 'situacao', 'maior-lua', true);
  assert.throws(() => colocar(leitura, 'conselho', 'maior-lua'), /já está na mesa/);
  assert.throws(() => colocar(leitura, 'conselho', 'copas-15'), /Carta desconhecida/);
  assert.throws(() => colocar(leitura, 'nenhuma', 'copas-02'), /Posição desconhecida/);
  leitura = colocar(anotar(leitura, 'Lembrou um sonho', 'situacao'), 'situacao', 'maior-sol');
  assert.deepEqual(leitura.mesa, [{ posicao: 'situacao', carta: 'maior-sol', invertida: false, virada: true, anotacao: 'Lembrou um sonho' }]);
  leitura = colocar(colocar(leitura, 'conselho', 'copas-02'), 'obstaculo', 'maior-lua');
  assert.equal(concluir(leitura).estado, 'concluida');
  assert.equal(proximaPosicao(retirar(leitura, 'obstaculo')).id, 'obstaculo');
});

test('cada modo usa só os seus gestos', () => {
  const fisica = abrir({ modo: 'fisica' });
  assert.throws(() => embaralhar(fisica, true), /virtual/);
  assert.throws(() => colocar(abrir(), 'situacao', 'maior-sol'), /baralho/);
  assert.throws(() => escolher(abrir(), 0), /Embaralhe/);
});

test('mudar a tiragem depois não altera a leitura já feita', () => {
  const leitura = abrir({ tiragem: 'cruz-celta' }), antes = copia(leitura.tiragem);
  const original = tiragemPorId('cruz-celta').versoes[0].posicoes[0], nome = original.nome;
  original.nome = 'Outro nome';
  try { assert.deepEqual(leitura.tiragem, antes); } finally { original.nome = nome; }
  assert.equal(abrir({ versao: 'tempo' }).tiragem.posicoes[2].id, 'futuro');
  assert.throws(() => abrir({ tiragem: 'nenhuma' }), /Tiragem desconhecida/);
  assert.throws(() => abrir({ versao: 'nenhuma' }), /Tiragem desconhecida/);
});

test('a carta do dia é uma carta só e é achada pelo dia', () => {
  assert.throws(() => abrir({ cartaDoDia: true }), /uma carta só/);
  const leitura = abrir({ tiragem: 'uma-carta', cartaDoDia: true });
  assert.equal(cartaDoDia([abrir({ tiragem: 'uma-carta' }), leitura], '2026-12-10'), leitura);
  assert.equal(cartaDoDia([leitura], '2026-12-11'), undefined);
});

test('anotar vale depois de encerrada; texto vazio apaga e o limite é respeitado', () => {
  const fim = concluir(colocar(abrir({ modo: 'fisica', tiragem: 'uma-carta' }), 'carta', 'ouros-08'));
  const anotada = anotar(anotar(fim, ' Fez sentido '), 'Detalhe', 'carta');
  assert.equal(anotada.anotacao, 'Fez sentido');
  assert.equal(anotada.mesa[0].anotacao, 'Detalhe');
  assert.deepEqual(anotar(anotar(anotada, ''), ' ', 'carta'), fim);
  assert.throws(() => anotar(fim, 'a'.repeat(4001)), /4000/);
  assert.throws(() => abrir({ pergunta: 'a'.repeat(301) }), /300/);
});

test('nenhum gesto altera a leitura recebida', () => {
  const leitura = embaralhar(abrir(), true, fonte(5)), antes = copia(leitura);
  virar(escolher(leitura, 3), 'situacao'); cortar(leitura, 10); abandonar(leitura); anotar(leitura, 'x');
  assert.deepEqual(leitura, antes);
});

test('o que vem da conta sem a forma de uma leitura é descartado', () => {
  const boa = copia(escolher(embaralhar(abrir(), true, fonte(6)), 0));
  const ruins = [
    null, 'x', {}, { ...boa, dia: '10/12/2026' }, { ...boa, modo: 'outra' }, { ...boa, estado: 'x' }, { ...boa, tiragem: null }, { ...boa, tiragem: { posicoes: [null] } },
    { ...boa, mesa: [{ ...boa.mesa[0], carta: 'copas-99' }] }, { ...boa, mesa: [{ ...boa.mesa[0], posicao: 'nenhuma' }] }, { ...boa, monte: [{ carta: 'x' }] },
  ];
  assert.deepEqual(lerLeituras([...ruins, boa]), [boa]);
  assert.deepEqual(lerLeituras(undefined), []);
});
