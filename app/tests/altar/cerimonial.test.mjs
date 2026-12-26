import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// A página da magia cerimonial (ADR-031, seção 31; Matheus, 25/12/2026): os traçados do Liber O, os rituais animados, a voz e as fichas.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/tracados'; export * from './src/lib/altar/guias/cerimonial-rituais'; export * from './src/lib/altar/guias/cerimonial'; export * from './src/lib/altar/cerimonial-id'; export { FICHAS, TEMAS, LIGACOES } from './src/lib/altar/compendio'; export { LIMITES } from './src/lib/altar/tipos'; export { partirSilaba, silabasDe, duracaoDaSilaba } from './src/components/altar/voz'; export { POSES, inicioDoNome, tempoDoTraco } from './src/components/altar/palco-cerimonial';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', alias: { '@': './src' }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, ler = nome => readFileSync(`src/components/altar/${nome}.tsx`, 'utf8'), tela = ler('PaginaCerimonial'), T = lib.TEXTOS_DO_CERIMONIAL;
const PODERES = ['terra', 'ar', 'agua', 'fogo', 'ativo', 'passivo'], MODOS = ['banir', 'invocar'], perto = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-9;
const variacoes = guiado => { const { modo, planeta, hora, nome } = lib.ESCOLHAS, tem = opcao => guiado.opcoes.includes(opcao); return (tem('modo') ? MODOS : [modo]).flatMap(m => (tem('planeta') ? lib.PLANETAS_DO_RITUAL.map(p => p.id) : [planeta]).flatMap(p => (tem('hora') ? lib.HORAS_DO_SOL.map(h => h.id) : [hora]).flatMap(h => (tem('nome') ? ['eheieh', 'ararita', 'eloah'] : [nome]).map(n => ({ modo: m, planeta: p, hora: h, nome: n }))))); };

test('os pentagramas são os do Liber O, e banir é invocar ao contrário', () => {
  // Terra invoca do Espírito para a Terra; Fogo, do Espírito para o Fogo; Ar, da Água para o Ar; Água, do Ar para a Água.
  const primeiro = { terra: ['espirito', 'terra'], fogo: ['espirito', 'fogo'], ar: ['agua', 'ar'], agua: ['ar', 'agua'], ativo: ['fogo', 'ar'], passivo: ['terra', 'agua'] };
  for (const poder of PODERES) {
    const invocar = lib.pontasDoPentagrama(poder, 'invocar'), banir = lib.pontasDoPentagrama(poder, 'banir');
    assert.deepEqual(invocar.slice(0, 2), primeiro[poder]); assert.deepEqual(banir.slice(0, 2), [...primeiro[poder]].reverse());
    for (const ordem of [invocar, banir]) { assert.equal(ordem.length, 6); assert.equal(ordem[0], ordem[5]); assert.equal(new Set(ordem).size, 5); }
  }
  // O caso mais conhecido: banir a Terra sai de baixo, à esquerda, para o alto.
  assert.deepEqual(lib.pontasDoPentagrama('terra', 'banir'), ['terra', 'espirito', 'fogo', 'ar', 'agua', 'terra']);
  assert.deepEqual(lib.pontasDoPentagrama('agua', 'invocar'), lib.pontasDoPentagrama('ar', 'banir'));
});

test('as pontas estão no lugar: Espírito no alto, Ar e Água em cima, Terra e Fogo embaixo', () => {
  const { espirito, ar, agua, terra, fogo } = lib.PONTAS;
  assert.ok(espirito[1] < ar[1] && ar[0] < 0 && agua[0] > 0 && terra[0] < 0 && fogo[0] > 0 && terra[1] > ar[1] && fogo[1] > agua[1]);
});

test('o hexagrama começa na ponta do planeta, invoca pelo relógio e termina na ponta oposta', () => {
  for (const [planeta, graus] of Object.entries(lib.GRAUS_DO_PLANETA)) for (const modo of MODOS) {
    const [um, dois] = lib.hexagrama(planeta, modo), ponta = g => [Math.sin(g * Math.PI / 180), -Math.cos(g * Math.PI / 180)];
    assert.ok(perto(um[0], ponta(graus)) && perto(dois[0], ponta(graus + 180)), planeta); assert.ok(perto(um[1], ponta(graus + (modo === 'invocar' ? 120 : -120)))); assert.ok(perto(um[0], um[3]) && perto(dois[0], dois[3]));
  }
  assert.equal(lib.tracosDoPlaneta('sol', 'invocar').length, 12); assert.equal(lib.tracosDoPlaneta('lua', 'banir').length, 2);
  // As quatro formas do menor: no Fogo os dois apontam para cima, no Ar se unem pela base e na Água, pela ponta.
  const base = tri => Math.max(...tri.map(p => p[1])), topo = tri => Math.min(...tri.map(p => p[1])), [f1, f2] = lib.hexagramaMenor('fogo', 'invocar'), [a1, a2] = lib.hexagramaMenor('ar', 'invocar'), [w1, w2] = lib.hexagramaMenor('agua', 'invocar');
  assert.ok(perto([f2[0][0], f2[0][1]], [0, topo(f2)]) && topo(f1) < topo(f2)); assert.ok(Math.abs(base(a1) - topo(a2)) < 1e-9); assert.ok(Math.abs(topo(w1) - base(w2)) < 1e-9);
});

test('o risco anda até a parte pedida, e o dedo é conferido', () => {
  const estrela = [lib.pentagrama('terra', 'banir')], meio = lib.ate(estrela, .5), total = lib.comprimento(estrela[0]);
  assert.ok(Math.abs(lib.comprimento(meio[0]) - total / 2) < 1e-9); assert.deepEqual(lib.ate(estrela, 0), []); assert.ok(Math.abs(lib.comprimento(lib.ate(estrela, 1)[0]) - total) < 1e-9);
  const gesto = (poder, modo) => { const p = lib.pentagrama(poder, modo); return p.slice(1).flatMap((b, i) => Array.from({ length: 21 }, (_, k) => [p[i][0] + (b[0] - p[i][0]) * k / 20 + .05 * Math.sin(k), p[i][1] + (b[1] - p[i][1]) * k / 20])); };
  for (const poder of PODERES) for (const modo of MODOS) assert.equal(lib.conferir(gesto(poder, modo), poder, modo).certo, true, `${poder} ${modo}`);
  assert.deepEqual(lib.conferir(gesto('terra', 'invocar'), 'terra', 'banir').foi, { poder: 'terra', modo: 'invocar' });
  assert.equal(lib.conferir(gesto('terra', 'banir').slice(0, 60), 'terra', 'banir').certo, false);
});

test('todo ritual cabe na tela cheia: passos, textos, nomes, tempo e elementos', () => {
  assert.deepEqual(lib.RITUAIS_GUIADOS.map(item => item.id).sort(), [...lib.RITUAIS_CERIMONIAIS].sort());
  for (const guiado of lib.RITUAIS_GUIADOS) for (const escolhas of variacoes(guiado)) {
    const passos = guiado.passos(escolhas), ritual = lib.ritualDoAltar(guiado, escolhas), onde = `${guiado.id} ${JSON.stringify(escolhas)}`;
    assert.ok(passos.length >= 5 && passos.length <= 20, `${onde}: ${passos.length}`); assert.ok(passos.length <= lib.LIMITES.passos); assert.ok(lib.ehCerimonial(ritual)); assert.ok(ritual.nome.length <= lib.LIMITES.nome);
    for (const passo of passos) {
      assert.ok(passo.texto.length <= 135, `${passo.texto.length}: ${passo.texto}`); assert.ok(passo.seg >= 4); assert.ok(passo.poses || passo.olhar !== undefined, passo.texto);
      if (passo.nome) assert.ok(lib.NOMES[passo.nome]); if (passo.tracos) assert.ok(passo.olhar !== undefined); if (passo.arcanjo) assert.equal(lib.LADOS[((passo.olhar % 4) + 4) % 4], passo.arcanjo, 'o guardião está no lado para onde se olha');
      for (const pose of passo.poses ?? []) assert.ok(lib.POSES[pose], pose); assert.doesNotMatch(passo.texto, /Prana|undefined/);
    }
  }
  assert.equal(lib.ehCerimonial({ id: 'cerimonial:nada' }), false); assert.equal(lib.ehCerimonial({ id: 'cruz' }), false);
});

test('o ritual menor do pentagrama segue a ordem conhecida', () => {
  const passos = lib.ritualGuiado('pentagrama').passos(lib.ESCOLHAS), estrelas = passos.filter(passo => passo.tracos), guardas = passos.filter(passo => passo.arcanjo);
  assert.deepEqual(passos.slice(0, 5).map(passo => passo.nome), ['ateh', 'malkuth', 'geburah', 'gedulah', 'olam']);
  assert.deepEqual(estrelas.map(passo => [passo.olhar, passo.nome]), [[0, 'yhvh'], [1, 'adonai'], [2, 'eheieh'], [3, 'agla']]);
  assert.deepEqual(guardas.map(passo => [passo.arcanjo, passo.nome]), [['leste', 'rafael'], ['oeste', 'gabriel'], ['sul', 'miguel'], ['norte', 'auriel']]);
  assert.deepEqual(estrelas[0].tracos[0], lib.pentagrama('terra', 'banir')); assert.deepEqual(lib.ritualGuiado('pentagrama').passos({ ...lib.ESCOLHAS, modo: 'invocar' }).find(passo => passo.tracos).tracos[0], lib.pentagrama('terra', 'invocar'));
  // No fim, as quatro estrelas e os quatro lados do círculo continuam na tela.
  const fim = lib.quadroDoPasso(passos, passos.findIndex(passo => passo.tudo)); assert.equal(fim.estrelas.length, 4); assert.equal(fim.arcos.length, 4); assert.equal(fim.arcanjos.length, 4);
  // A figura acende a cruz ponto a ponto.
  assert.deepEqual(lib.quadroDoPasso(passos, 3).luzes, ['testa', 'pes', 'ombro-direito']);
});

test('os outros também: elementos nos lados certos, volta para a esquerda e o Sol na hora certa', () => {
  const maior = lib.ritualGuiado('pentagrama-maior').passos({ ...lib.ESCOLHAS, modo: 'invocar' }).filter(passo => passo.tracos);
  assert.deepEqual(maior.map(passo => passo.nome), ['eheieh', 'yhvh', 'eheieh', 'elohim', 'agla', 'el', 'agla', 'adonai']);
  assert.deepEqual(lib.ritualGuiado('estrela-rubi').passos(lib.ESCOLHAS).filter(passo => passo.tracos).map(passo => [passo.olhar, passo.nome]), [[0, 'therion'], [-1, 'nuit'], [-2, 'babalon'], [-3, 'hadit']]);
  assert.deepEqual(lib.ritualGuiado('pilar').passos(lib.ESCOLHAS).flatMap(passo => passo.luzes ?? []), ['kether', 'daath', 'tiphareth', 'yesod', 'malkuth']);
  assert.deepEqual([5, 12, 18, 0, 23].map(lib.horaDoSol), ['amanhecer', 'meio-dia', 'por-do-sol', 'meia-noite', 'meia-noite']);
  assert.equal(lib.ritualGuiado('rosa-cruz').passos(lib.ESCOLHAS).filter(passo => passo.tracos).length, 7);
});

test('a voz sabe dizer toda sílaba, e o nome começa depois do risco', () => {
  for (const nome of Object.values(lib.NOMES)) for (const silaba of lib.silabasDe(nome.silabas)) { const { vogais, ataque } = lib.partirSilaba(silaba); assert.ok(vogais.length && vogais.every(v => 'aeiou'.includes(v)), silaba); assert.doesNotMatch(ataque, /[^a-z]/); }
  assert.deepEqual(lib.partirSilaba('gue').vogais, ['e']); assert.equal(lib.partirSilaba('xa').ataque, 'x'); assert.deepEqual(lib.partirSilaba('dai').vogais, ['a', 'i']);
  assert.ok(lib.duracaoDaSilaba(1) === 1.5 && lib.duracaoDaSilaba(12) < .7);
  const estrela = lib.ritualGuiado('pentagrama').passos(lib.ESCOLHAS).find(passo => passo.tracos), traco = lib.tempoDoTraco(estrela); assert.ok(lib.inicioDoNome(estrela) > traco.de + traco.dura);
});

test('as fichas são curtas, os gestos não contam de onde vêm e os desenhos existem', () => {
  assert.equal(lib.SALAS_DO_TEMPLO.length, 9); assert.equal(lib.ARMAS.length, 4); assert.equal(lib.LADOS_DO_TEMPLO.length, 4); assert.equal(lib.GRAUS.length, 11); assert.equal(lib.VERTENTES.length, 5);
  for (const item of [...lib.ARMAS, ...lib.LADOS_DO_TEMPLO]) { assert.match(item.observe, /\?$/); for (const gesto of item.gestos) { assert.ok(gesto.length <= lib.LIMITES.nome); assert.doesNotMatch(gesto, /ritual|magia|altar|pentagrama|banir|invocar|templo|anjo|energia/i); } for (const [, texto] of item.linhas) assert.ok(texto.length <= 230, texto); }
  for (const gesto of lib.GESTOS_DO_RITUAL) assert.ok(lib.POSES[gesto.pose], gesto.pose);
  const pasta = 'public/compendio/cerimonial/cenas', esperados = ['templo', ...lib.LADOS.flatMap(lado => [`lado-${lado}`, `guarda-${lado}`]), ...lib.ARMAS.map(item => `arma-${item.id}`), ...lib.VERTENTES.map(item => `via-${item.id}`)];
  for (const id of esperados) assert.ok(statSync(`${pasta}/${id}.webp`).size < 130_000, id); assert.equal(readdirSync(pasta).length, esperados.length);
});

test('todo atalho leva a algum lugar, e a página se acha pelo Altar e pelas fichas', () => {
  const fichas = new Set([...lib.FICHAS, ...lib.TEMAS].map(item => item.id)), paginas = new Set(['espiritos', 'anjos', 'planetas', 'runas']);
  const todos = [...lib.VERTENTES.map(item => `/altar?compendio=${item.ficha}`), ...[...lib.OUTROS_RITUAIS, ...lib.ARMAS].flatMap(item => item.atalho?.para ?? []), ...[...tela.matchAll(/to="(\/altar\?compendio=[^"]+)"/g)].map(m => m[1])];
  for (const para of todos) { const ficha = /compendio=(.+)$/.exec(para)?.[1]; if (ficha) assert.ok(fichas.has(ficha) || paginas.has(ficha), para); }
  for (const id of ['magia-cerimonial', 'golden-dawn', 'thelema', 'abramelin', 'magia-enoquiana', 'magia-salomonica']) { assert.ok(fichas.has(id), id); assert.ok(lib.LIGACOES[id].some(item => item.para.startsWith('/altar?cerimonial=')), id); }
  for (const lugar of Object.values(lib.LIGACOES).flat()) { const sala = /cerimonial=(.+)$/.exec(lugar.para)?.[1]; if (sala) assert.ok(lib.salaDoTemplo(sala), sala); }
  assert.match(readFileSync('src/pages/Altar.tsx', 'utf8'), /cerimonial !== null/); assert.match(readFileSync('src/lib/altar/explorar.ts', 'utf8'), /\/altar\?cerimonial=/);
});

test('sem promessa: cuidados, respeito aos nomes e a evocação só como história', () => {
  const texto = JSON.stringify([T, lib.OUTROS_RITUAIS, lib.RITUAIS_GUIADOS.map(({ id, passos, ...resto }) => resto), lib.VERTENTES]);
  assert.match(texto, /188/); assert.match(T.respeito, /judaísmo/); assert.match(T.anjos, /não há prova/); assert.match(lib.OUTROS_RITUAIS.find(item => item.id === 'evocacao').linhas.at(-1)[1], /como história/);
  assert.doesNotMatch(texto, /Prana|—|garant/i); assert.ok(T.fontes.every(fonte => fonte.url.startsWith('https://')) && T.fontes.length >= 12);
  assert.match(lib.ritualGuiado('vibrar').cuidado, /Pare/); assert.match(lib.ritualGuiado('pilar').cuidado, /não trata doença/);
});

test('o ritual guiado paga como um ritual igual da pessoa, e repetir no dia não paga de novo', () => {
  const novo = () => { const f = fixture(); return () => f.core.getState(); }, ganho = fazer => { const s = novo(), antes = s().user.totalScore; fazer(s); return s().user.totalScore - antes; };
  const cruz = lib.ritualDoAltar(lib.ritualGuiado('cruz'), lib.ESCOLHAS), meu = opcoes => ganho(s => s().registrarRitual(s().addRitual({ nome: cruz.nome, passos: cruz.passos }).id, opcoes));
  assert.ok(meu({ minutos: 10 }) > 0); assert.equal(ganho(s => s().registrarPronto(cruz, { minutos: 10 })), meu({ minutos: 10 }));
  assert.equal(ganho(s => { s().registrarPronto(cruz); s().registrarPronto(cruz); }), ganho(s => s().registrarPronto(cruz)));
  // Rituais diferentes pagam cada um o seu, como já é com os rituais da pessoa e os feitiços.
  assert.equal(ganho(s => { for (const guiado of lib.RITUAIS_GUIADOS) s().registrarPronto(lib.ritualDoAltar(guiado, lib.ESCOLHAS)); }), ganho(s => { for (const { nome } of lib.RITUAIS_GUIADOS) s().registrarRitual(s().addRitual({ nome, passos: cruz.passos }).id); }));
  assert.throws(() => novo()().registrarPronto({ ...cruz, id: 'cerimonial:nada' }), /não encontrado/);
  assert.doesNotMatch(tela + ler('TracarEstrela'), /registrarPronto|addAltar/);
});
