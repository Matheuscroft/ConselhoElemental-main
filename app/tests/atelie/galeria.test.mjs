import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Ateliê (ADR-022, 25/12/2026): as palavras de cada arte, a parede de quadros e o caderno de ideias.
const out = await build({ stdin: { contents: `export * from './src/lib/atelie/tipos'; export * from './src/lib/atelie/palavras'; export * from './src/lib/atelie/galeria'; export * from './src/lib/atelie/relogios';
  export { collectLedger } from './src/lib/domain/ledger';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));

function atelie(tipo = 'pintura') {
  const f = fixture(), s = () => f.core.getState();
  const arte = s().addArte({ nome: 'Aquarela', tipo, situacao: 'praticando', esforco: 1 });
  f.core.setState(state => ({ atelieItens: state.atelieItens.map(item => item.kind === 'arte' ? { ...item, cadastro: '2026-01-01' } : item) }));
  return { f, s, arte };
}
const pontos = s => { const { xp_fire, xp_earth, xp_water, xp_air } = s().user; return [xp_fire, xp_earth, xp_water, xp_air]; };

test('palavras: toda arte tem as suas, curtas o bastante para a aba, e as situações guardadas não mudam', () => {
  for (const tipo of lib.TIPOS) {
    const palavras = lib.palavrasDe(tipo.id);
    for (const campo of ['obras', 'nova', 'exemplo', 'palco', 'caderno']) assert.ok(palavras?.[campo], `${tipo.id} sem ${campo}`);
    for (const aba of [palavras.obras, palavras.palco, palavras.caderno]) assert.ok(aba.length <= 11, `${tipo.id}: "${aba}" não cabe na aba`);
    assert.deepEqual(plain(lib.situacoesDe(tipo.id).map(item => item.id)), plain(lib.SITUACOES_DA_OBRA.map(item => item.id)));
    assert.ok(lib.situacoesDe(tipo.id).every(item => item.nome));
  }
  assert.equal(lib.palavrasDe('pintura').obras, 'Quadros');
  assert.equal(lib.palavrasDe('poesia').palco, 'Publicações');
  assert.equal(lib.nomeDaSituacao('ficcao', 'repertorio'), 'Publiquei');
  assert.equal(lib.nomeDaSituacao('instrumento', 'aprendendo'), lib.SITUACOES_DA_OBRA.find(item => item.id === 'aprendendo').nome);
});

test('galeria: em andamento primeiro, guardadas por último, com o tempo das sessões e a foto mais nova', () => {
  const { s, arte } = atelie();
  const guardada = s().addObra(arte.id, { titulo: 'Antiga', situacao: 'aposentado' }), quero = s().addObra(arte.id, { titulo: 'Futura' }), fazendo = s().addObra(arte.id, { titulo: 'Caju', situacao: 'aprendendo' });
  s().registrarSessao(arte.id, { dia: '2026-03-04', tipo: 'pratica', minutos: 30, obraId: fazendo.id });
  s().registrarSessao(arte.id, { dia: '2026-03-05', tipo: 'pratica', minutos: 15, obraId: fazendo.id });
  s().registrarSessao(arte.id, { dia: '2026-03-05', tipo: 'pratica', minutos: 60 });
  const midia = (id, tipo, dia) => ({ id, kind: 'midia', paiId: fazendo.id, tipo, dia, ref: `foto:x/${id}.jpg` });
  const itens = [...s().atelieItens, midia('b', 'foto', '2026-03-09'), midia('a', 'foto', '2026-03-02'), midia('c', 'link', '2026-03-20')];
  const quadros = lib.quadrosDe(itens, s().atelieRegistros, arte.id);
  assert.deepEqual(plain(quadros.map(quadro => quadro.obra.id)), [fazendo.id, quero.id, guardada.id]);
  assert.deepEqual([quadros[0].minutos, quadros[0].sessoes, quadros[0].ultima, quadros[0].foto.id], [45, 2, '2026-03-05', 'b']);
  assert.deepEqual([quadros[1].minutos, quadros[1].foto, quadros[1].ultima], [0, undefined, undefined]);
});

test('capa desenhada: a mesma obra tem sempre a mesma, e obras diferentes variam', () => {
  const tirar = semente => { const sorteio = lib.sorteioDe(semente); return [0, 1, 2, 3].map(() => sorteio()); };
  assert.deepEqual(tirar('obra-1'), tirar('obra-1'));
  assert.notDeepEqual(tirar('obra-1'), tirar('obra-2'));
  assert.ok(Array.from({ length: 200 }, (_, i) => tirar(`o${i}`)).flat().every(valor => valor >= 0 && valor < 1));
  assert.equal(new Set(Array.from({ length: 200 }, (_, i) => Math.floor(lib.sorteioDe(`o${i}`)() * 6))).size, 6, 'as seis cores aparecem');
});

test('caderno: editar, prender no alto, ligar a uma obra e soltar, sem mudar o dia nem pagar', () => {
  const { f, s, arte } = atelie();
  const antes = pontos(s), obra = s().addObra(arte.id, { titulo: 'Caju' });
  const uma = s().addIdeia(arte.id, 'Fundo azul'), outra = s().addIdeia(arte.id, 'Papel áspero');
  f.core.setState(state => ({ atelieItens: state.atelieItens.map(item => item.id === uma.id ? { ...item, dia: '2026-02-01' } : item) }));
  assert.deepEqual(plain(lib.cadernoDe(s().atelieItens, arte.id).map(nota => nota.ideia.id)), [outra.id, uma.id]);
  s().updateIdeia(uma.id, { fixada: true });
  assert.equal(lib.cadernoDe(s().atelieItens, arte.id)[0].ideia.id, uma.id);
  s().updateIdeia(uma.id, { texto: '  Fundo ocre ', obraId: obra.id });
  const ligada = lib.cadernoDe(s().atelieItens, arte.id)[0];
  assert.deepEqual([ligada.ideia.texto, ligada.ideia.dia, ligada.ideia.fixada, ligada.obra.id], ['Fundo ocre', '2026-02-01', true, obra.id]);
  s().updateIdeia(uma.id, { obraId: '', fixada: false });
  const solta = s().atelieItens.find(item => item.id === uma.id);
  assert.equal(solta.paiId, arte.id);
  assert.ok(!('fixada' in solta), 'solta não guarda campo vazio');
  assert.throws(() => s().updateIdeia(uma.id, { texto: '   ' }), /Escreva a ideia/);
  const desenho = s().addArte({ nome: 'Desenho', tipo: 'desenho', situacao: 'praticando', esforco: 1 }), alheia = s().addObra(desenho.id, { titulo: 'Retrato' });
  assert.throws(() => s().updateIdeia(uma.id, { obraId: alheia.id }), /outra arte/);
  assert.deepEqual(pontos(s), antes);
});

test('a ideia vira obra que se quer fazer, continua no caderno ligada a ela, e não vira duas vezes', () => {
  const { s, arte } = atelie(), antes = pontos(s), ideia = s().addIdeia(arte.id, 'Natureza-morta com caju.\nLuz da tarde');
  assert.throws(() => s().ideiaViraObra(ideia.id, '  '));
  assert.equal(s().atelieItens.find(item => item.id === ideia.id).paiId, arte.id, 'sem título, nada muda');
  const obra = s().ideiaViraObra(ideia.id, lib.tituloDaIdeia(ideia.texto));
  assert.deepEqual([obra.titulo, obra.situacao], ['Natureza-morta com caju', 'quero']);
  assert.equal(lib.cadernoDe(s().atelieItens, arte.id)[0].obra.id, obra.id);
  assert.throws(() => s().ideiaViraObra(ideia.id, 'De novo'), /já está ligada/);
  assert.deepEqual(pontos(s), antes);
  s().removerObra(obra.id);
  assert.equal(lib.cadernoDe(s().atelieItens, arte.id)[0].obra, undefined, 'tirar a obra devolve a ideia');
});

test('título da ideia: a primeira linha, cortada numa palavra inteira', () => {
  assert.equal(lib.tituloDaIdeia('  Caju, \n outra linha'), 'Caju');
  const longo = lib.tituloDaIdeia('Uma série de aquarelas pequenas sobre as janelas antigas do bairro onde cresci');
  assert.ok(longo.length <= 60 && 'Uma série de aquarelas pequenas sobre as janelas antigas do bairro onde cresci'.startsWith(`${longo} `));
  assert.equal(lib.tituloDaIdeia('a'.repeat(90)).length, 60);
});

test('relógio da sessão guarda a obra escolhida e ignora valor estranho', () => {
  const ler = obra => lib.lerRelogios(JSON.stringify({ 'sessao:a': { antes: 5, desde: null, obra } }))['sessao:a'];
  assert.equal(ler('obra-1').obra, 'obra-1');
  assert.ok(!('obra' in ler(7)) && !('obra' in ler('')));
});
