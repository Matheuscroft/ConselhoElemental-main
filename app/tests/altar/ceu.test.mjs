import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';
import * as Astronomia from 'astronomy-engine';

// "O céu dos povos daqui" (ADR-031, seção 69; Matheus, 27/12/2026): quatro figuras em cima de estrelas de verdade, a cruz, as histórias e o ano do rio.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/ceu'; export * from './src/lib/altar/guias/ceu-estrelas'; export * from './src/lib/altar/guias/ceu-figuras'; export { LIMITES } from './src/lib/altar/tipos'; export { fichaPorId } from './src/lib/altar/compendio';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': './src' }, external: ['react'] });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, T = lib.TEXTOS_DO_CEU, tela = readFileSync('src/components/altar/PaginaDoCeu.tsx', 'utf8'), gira = readFileSync('src/components/altar/CeuQueGira.tsx', 'utf8'), altar = readFileSync('src/pages/Altar.tsx', 'utf8');
const Motor = Astronomia.Constellation ? Astronomia : Astronomia.default;

test('cada estrela está na sua constelação, e o relógio do céu bate com o do motor de astronomia', () => {
  assert.ok(lib.ESTRELAS.length > 200);
  for (const estrela of lib.ESTRELAS) assert.equal(Motor.Constellation(estrela.hora, estrela.grau).symbol, estrela.sigla, JSON.stringify(estrela));
  // Oito da noite no relógio de Brasília são 23 h no horário mundial; a 45 graus oeste, o Sol anda junto com o relógio.
  for (let q = 0; q < lib.QUINZENAS; q++) {
    const dia = new Date(Date.UTC(2026, Math.floor(q / 2), q % 2 ? 23 : 8, 23)), certo = (Motor.SiderealTime(dia) - 3 + 24) % 24, erro = Math.abs(((lib.horaDoCeu(q) - certo + 36) % 24) - 12);
    assert.ok(erro < .3, `${lib.nomeDaQuinzena(q)}: ${erro}`);
  }
});

test('o que o texto diz do céu é o que o céu mostra', () => {
  const altura = (figura, lugar) => figura.marcos.map(marco => lib.noDesenho(marco.hora, marco.grau, lib.horaDoCeu(figura.quinzena), lib.LATITUDE[lugar]).altura);
  for (const id of ['ema', 'homem-velho', 'veado']) assert.ok(Math.min(...altura(lib.figuraDoCeu(id), 'sul')) > 5, id);
  assert.ok(Math.min(...altura(lib.figuraDoCeu('anta'), 'norte')) > 3); assert.ok(Math.min(...altura(lib.figuraDoCeu('anta'), 'sul')) < 0);
  assert.match(lib.figuraDoCeu('anta').quem, /norte do Brasil/); assert.match(tela, /Do sul, ela quase não sai do chão/);
  // O zênite fica no meio do desenho, o sul embaixo e o leste à esquerda, como quem olha deitado.
  const meio = lib.noDesenho(6, -25, 6, -25); assert.ok(Math.hypot(meio.x, meio.y) < 1e-6); assert.ok(lib.noDesenho(6, -80, 6, -25).y > 0); assert.ok(lib.noDesenho(9, -25, 6, -25).x < 0);
});

test('cada marco cai em cima da parte do corpo que o texto diz', () => {
  for (const figura of lib.FIGURAS) {
    const risco = lib.RISCOS[figura.id], [x0, y0, larg, alto] = risco.quadro, contorno = [risco.corpo, ...risco.partes].flatMap(parte => lib.macia(parte, true)).concat(risco.tracos.flat());
    for (const marco of figura.marcos) {
      const [x, y] = lib.emPe(risco, marco.hora, marco.grau); assert.ok(x > x0 && x < x0 + larg && y > y0 && y < y0 + alto, `${figura.id}: ${marco.nome}`);
      assert.ok(Math.min(...contorno.map(([a, b]) => Math.hypot(a - x, b - y))) < 8, `${figura.id}: ${marco.nome} longe do desenho`);
    }
    // Ir da figura em pé ao céu e voltar dá no mesmo ponto.
    for (const ponto of risco.corpo) { const [a, b] = lib.emPe(risco, ...lib.noCeu(risco, ponto)); assert.ok(Math.hypot(a - ponto[0], b - ponto[1]) < .01, figura.id); }
  }
});

test('o ano roda inteiro: uma figura por estação, a cruz em quatro posições e dez passos do rio', () => {
  assert.deepEqual([0, 5, 11, 17, 23].map(q => lib.figuraDaVez(q).id), ['homem-velho', 'veado', 'ema', 'anta', 'homem-velho']);
  for (const figura of lib.FIGURAS) { assert.equal(lib.figuraDaVez(figura.quinzena).id, figura.id); assert.equal(figura.aviso.toLowerCase(), lib.nomeDaQuinzena(figura.quinzena)); }
  // O giro do ponteiro segue a hora do Cruzeiro: em pé quando ele passa pelo sul.
  for (const [id, q] of [['outono', 5], ['inverno', 11], ['primavera', 17], ['verao', 23]]) { const certo = (lib.horaDoCeu(q) - 12.5) * 15, erro = Math.abs(((lib.posicaoDaCruz(id).gira - certo + 540) % 360) - 180); assert.ok(erro < 35, `${id}: ${erro}`); }
  assert.equal(lib.RIO.length, 10); assert.equal(lib.RIO[0].meses, 'Outubro'); for (const passo of lib.RIO) { assert.ok(passo.sinais.length && passo.texto, passo.id); for (const sinal of passo.sinais) assert.ok(lib.SINAIS[sinal]); }
});

test('cada coisa diz de que povo é, e o que é reservado fica de fora', () => {
  for (const item of [...lib.FIGURAS, ...lib.HISTORIAS]) assert.ok(item.quem.length > 6, item.id); for (const item of lib.OUTROS) assert.ok(item.povo && item.onde && item.fonte.startsWith('https://'), item.id);
  assert.match(T.reserva, /Esse não está aqui/); assert.match(T.vivos, /povos vivos/); assert.match(T.deOnde, /Falta a leitura de alguém de cada povo/); assert.match(T.rio, /Tolamãn Kenhíri/);
  const tudo = JSON.stringify([lib.FIGURAS, lib.CRUZ, lib.HISTORIAS, lib.RIO, lib.OUTROS, T]); assert.doesNotMatch(tudo, /—|ayahuasca|rapé\b|tenda do suor|animal de poder|\bíndio/); assert.equal(new Set(T.fontes.map(fonte => fonte.url)).size, T.fontes.length);
});

test('cada endereço leva a um lugar só, os desenhos existem, e nada se guarda nem paga', () => {
  const ids = [...lib.FIGURAS, ...lib.CRUZ, ...lib.HISTORIAS, ...lib.RIO, ...lib.OUTROS].map(item => item.id); assert.equal(new Set(ids).size, ids.length);
  for (const [id, lugar] of [['ema', 'figuras'], ['inverno', 'cruz'], ['onca', 'historias'], ['garca', 'rio'], ['tukano', 'outros'], ['', undefined]]) assert.equal(lib.lugarDoCeu(id), lugar);
  for (const item of [...lib.FIGURAS, ...lib.HISTORIAS]) { assert.equal(item.gestos.length, 3); for (const gesto of item.gestos) assert.ok(gesto.length <= lib.LIMITES.nome, gesto); }
  for (const item of lib.HISTORIAS) { const desenho = `public/compendio/ceu/cenas/${item.id}.webp`; assert.ok(existsSync(desenho) && statSync(desenho).size < 60_000, desenho); }
  for (const { para } of lib.OUTROS.filter(item => item.para)) { if (para.para === '/lua') continue; const [chave, valor] = para.para.split('?')[1].split('&')[0].split('='); assert.ok(altar.includes(`params.get('${chave}')`), para.para); if (chave === 'compendio') assert.ok(lib.fichaPorId(valor), para.para); }
  assert.doesNotMatch(tela + gira, /localStorage|addTask|registrar|usePrana/); assert.match(gira, /prefers-reduced-motion/);
});
