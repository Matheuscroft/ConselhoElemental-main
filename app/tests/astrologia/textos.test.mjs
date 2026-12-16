import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// ADR-013: textos próprios, em revisão, sem previsão e sem falar de saúde, dinheiro ou destino.
const out = await build({
  stdin: { contents: `export * from './src/lib/astrologia/textos'; export * from './src/lib/astrologia/astros'; export * from './src/lib/astrologia/zodiaco';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent',
});
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const t = mod.exports;

const todos = () => {
  const lista = [];
  for (const astro of t.ASTROS) {
    t.SIGNOS.forEach((signo, i) => lista.push(t.textoDoAstroNoSigno(astro.id, i), t.textoDoAstroNoCeu(astro.id, i, astro.nome, signo)));
    for (let casa = 1; casa <= 12; casa += 1) lista.push(t.textoDoAstroNaCasa(astro.id, casa));
    for (const outro of t.ASTROS) for (const tipo of ['conjuncao', 'sextil', 'quadratura', 'trigono', 'oposicao']) if (outro !== astro) lista.push(t.textoDoAspecto(astro.id, outro.id, tipo));
  }
  t.SIGNOS.forEach((signo, i) => lista.push(t.textoDoAscendente(i), t.textoDoMeioDoCeu(signo, i)));
  for (let casa = 1; casa <= 12; casa += 1) lista.push(t.textoDaCasa(casa));
  for (const astro of t.ASTROS) for (const ponto of [...t.ASTROS.map(a => a.id), 'ascendente', 'meioDoCeu']) for (const tipo of ['conjuncao', 'sextil', 'quadratura', 'trigono', 'oposicao']) lista.push(...t.textoDoTransito(astro.id, astro.nome, ponto, tipo));
  for (const ponto of [...t.ASTROS.map(a => a.id), 'ascendente', 'meioDoCeu']) for (const tipo of ['conjuncao', 'sextil', 'quadratura', 'trigono', 'oposicao']) lista.push(...t.textoDaLigacao(ponto, 'sol', tipo, 'Alguém'));
  for (let casa = 1; casa <= 12; casa += 1) lista.push(t.textoDaChegada(casa));
  return [...lista, t.SOBRE_O_ASCENDENTE, t.SOBRE_O_MEIO_DO_CEU, t.TEXTO_RETROGRADO, t.TEXTO_DAS_PASSAGENS];
};

test('Sol, Lua e Ascendente têm um texto próprio em cada um dos 12 signos', () => {
  for (const lista of [t.SOL_NO_SIGNO, t.LUA_NO_SIGNO, t.ASCENDENTE_NO_SIGNO]) assert.equal(lista.length, 12);
  assert.equal(new Set([...t.SOL_NO_SIGNO, ...t.LUA_NO_SIGNO, ...t.ASCENDENTE_NO_SIGNO]).size, 36);
  const planetas = [t.MERCURIO_NO_SIGNO, t.VENUS_NO_SIGNO, t.MARTE_NO_SIGNO, t.JUPITER_NO_SIGNO, t.SATURNO_NO_SIGNO, t.URANO_NO_SIGNO, t.NETUNO_NO_SIGNO, t.PLUTAO_NO_SIGNO, ...Object.values(t.ASTRO_NA_CASA)];
  assert.equal(planetas.length, 18);
  for (const lista of planetas) assert.equal(lista.length, 12);
  assert.equal(new Set(planetas.flat()).size, 216);
  // Aspectos entre os pessoais: 39 textos, só os que existem no céu.
  const aspectos = Object.values(t.ASPECTO_ENTRE_PESSOAIS).flatMap(tipos => Object.values(tipos));
  assert.equal(aspectos.length, 39);
  assert.equal(new Set(aspectos).size, 39);
  for (const texto of aspectos) assert.doesNotMatch(texto, /\bvocê\b|dinheiro|saúde|doença|destino|morte|certamente|\bvai\b|\bvão\b|\bserá\b|\bterá\b/i, texto);
  // Pessoais com os cinco lentos: 25 pares x 5 aspectos = 125 textos, todos diferentes.
  const lentos = Object.values(t.ASPECTO_COM_LENTOS).flatMap(tipos => Object.values(tipos));
  assert.equal(Object.keys(t.ASPECTO_COM_LENTOS).length, 25);
  assert.equal(lentos.length, 125);
  assert.equal(new Set([...lentos, ...aspectos]).size, 164);
  for (const texto of lentos) assert.doesNotMatch(texto, /\bvocê\b|dinheiro|saúde|doença|destino|morte|sorte|azar|riqueza|financ|\bcura|invest|certamente|\bvai\b|\bvão\b|\bserá\b|\bterá\b|\birá\b/i, texto);
  // Entre os cinco lentos: 10 pares x 5 aspectos = 50 textos, todos diferentes dos demais.
  const geracionais = Object.values(t.ASPECTO_ENTRE_LENTOS).flatMap(tipos => Object.values(tipos));
  assert.equal(Object.keys(t.ASPECTO_ENTRE_LENTOS).length, 10);
  assert.equal(geracionais.length, 50);
  assert.equal(new Set([...geracionais, ...lentos, ...aspectos]).size, 214);
  for (const texto of geracionais) assert.doesNotMatch(texto, /\bvocê\b|dinheiro|saúde|doença|destino|morte|sorte|azar|riqueza|financ|\bcura|invest|certamente|\bvai\b|\bvão\b|\bserá\b|\bterá\b|\birá\b/i, texto);
  assert.match(t.textoDoAspecto('saturno', 'jupiter', 'quadratura'), /^A vontade de crescer/);
  assert.match(t.textoDoAspecto('jupiter', 'saturno', 'quadratura'), /^A vontade de crescer/);
  assert.match(t.textoDoAspecto('saturno', 'lua', 'quadratura'), /^Emoção e limite/);
  assert.match(t.textoDoAspecto('lua', 'saturno', 'quadratura'), /^Emoção e limite/);
  // Quíron e Lilith com os dez astros e entre si: 21 pares x 5 aspectos = 105 textos, todos diferentes dos demais.
  const dosPontos = Object.values(t.ASPECTO_DOS_PONTOS).flatMap(tipos => Object.values(tipos));
  assert.equal(Object.keys(t.ASPECTO_DOS_PONTOS).length, 21);
  assert.equal(dosPontos.length, 105);
  assert.equal(new Set([...dosPontos, ...geracionais, ...lentos, ...aspectos]).size, 319);
  for (const texto of dosPontos) assert.doesNotMatch(texto, /\bvocê\b|dinheiro|saúde|doença|destino|morte|sorte|azar|riqueza|financ|\bcura|invest|certamente|\bvai\b|\bvão\b|\bserá\b|\bterá\b|\birá\b/i, texto);
  // Quíron, Lilith e Fortuna em cada signo e casa: 6 listas de 12 = 72 textos, todos diferentes.
  const extras = [t.QUIRON_NO_SIGNO, t.QUIRON_NA_CASA, t.LILITH_NO_SIGNO, t.LILITH_NA_CASA, t.FORTUNA_NO_SIGNO, t.FORTUNA_NA_CASA];
  for (const lista of extras) assert.equal(lista.length, 12);
  const textosExtras = extras.flat();
  assert.equal(new Set(textosExtras).size, 72);
  for (const texto of textosExtras) assert.doesNotMatch(texto, /\bvocê\b|dinheiro|saúde|doença|destino|morte|sorte|azar|riqueza|financ|\bcura|invest|certamente|\bvai\b|\bvão\b|\bserá\b|\bterá\b|\birá\b/i, texto);
  for (const ponto of ['quiron', 'lilith', 'fortuna']) {
    const [sobre, signo, casa] = t.textoDoPontoExtra(ponto, 3, 'Câncer', 5);
    assert.ok(sobre && signo && casa);
    assert.doesNotMatch(signo, /^Em /);
    assert.doesNotMatch(casa, /^Na casa/);
  }
  assert.match(t.textoDoPontoExtra('nodoNorte', 3, 'Câncer', 5)[1], /^Em Câncer/);
  assert.equal(t.textoDoPontoExtra('lilith', 3, 'Câncer', null).length, 2);
  // Moldura dos trânsitos: tom de 11 astros, 22 sobre os ângulos e 52 sobre o mesmo ponto.
  const tons = Object.values(t.TOM_DO_TRANSITO);
  const angulos = Object.values(t.TRANSITO_SOBRE_O_ANGULO).flatMap(a => [a.ascendente, a.meioDoCeu]);
  const mesmos = Object.values(t.TRANSITO_SOBRE_O_MESMO).flatMap(tipos => Object.values(tipos));
  assert.equal(tons.length, 11);
  assert.equal(angulos.length, 22);
  assert.equal(mesmos.length, 52);
  assert.equal(new Set([...tons, ...angulos, ...mesmos]).size, 85);
  // Ligações entre duas pessoas: 11 pares x 5 aspectos = 55 textos.
  const ligacoes = Object.values(t.LIGACAO_ENTRE_DOIS).flatMap(tipos => Object.values(tipos));
  assert.equal(Object.keys(t.LIGACAO_ENTRE_DOIS).length, 11);
  assert.equal(ligacoes.length, 55);
  assert.equal(new Set(ligacoes).size, 55);
  for (const texto of [...tons, ...angulos, ...mesmos, ...ligacoes]) assert.doesNotMatch(texto, /\bvocê\b|dinheiro|saúde|doença|destino|morte|sorte|azar|riqueza|financ|\bcura|invest|certamente|\bvai\b|\bvão\b|\bserá\b|\bterá\b|\birá\b/i, texto);
  const transito = (astro, ponto, tipo) => t.textoDoTransito(astro, 'X', ponto, tipo);
  assert.ok(transito('saturno', 'lua', 'quadratura').includes(t.textoDoAspecto('saturno', 'lua', 'quadratura')));
  assert.ok(transito('saturno', 'lua', 'quadratura').includes(t.TOM_DO_TRANSITO.saturno));
  assert.ok(transito('jupiter', 'ascendente', 'trigono').includes(t.TRANSITO_SOBRE_O_ANGULO.jupiter.ascendente));
  assert.ok(transito('saturno', 'saturno', 'conjuncao').includes(t.TRANSITO_SOBRE_O_MESMO.saturno.conjuncao));
  assert.ok(transito('netuno', 'netuno', 'conjuncao').some(frase => frase.startsWith('Nesse período')));
  assert.equal(transito('marte', 'sol', 'sextil').length, 4);
  assert.ok(t.textoDaLigacao('sol', 'lua', 'trigono', 'Ana').includes(t.LIGACAO_ENTRE_DOIS['sol-lua'].trigono));
  assert.ok(t.textoDaLigacao('lua', 'sol', 'trigono', 'Ana').includes(t.LIGACAO_ENTRE_DOIS['sol-lua'].trigono));
  // Todas as ligações possíveis têm texto próprio: 14 pontos, 105 pares, 5 aspectos.
  const pontosLigacao = [...t.ASTROS.map(a => a.id), 'quiron', 'lilith', 'ascendente', 'meioDoCeu'];
  const tipos = ['conjuncao', 'sextil', 'quadratura', 'trigono', 'oposicao'];
  let pares = 0;
  pontosLigacao.forEach((a, i) => pontosLigacao.slice(i).forEach(b => {
    pares += 1;
    for (const tipo of tipos) {
      assert.ok(t.textoProprioDaLigacao(a, b, tipo), `${a}-${b} ${tipo}`);
      assert.ok(!t.textoDaLigacao(a, b, tipo, 'Ana')[1].startsWith('Entre vocês'), `${a}-${b} ${tipo}`);
      assert.equal(t.textoProprioDaLigacao(a, b, tipo), t.textoProprioDaLigacao(b, a, tipo), `${a}-${b} ${tipo}`);
    }
  }));
  assert.equal(pares, 105);
  const grupos = [t.LIGACAO_DOS_PESSOAIS, t.LIGACAO_DOS_PONTOS, t.LIGACAO_DOS_LENTOS];
  assert.deepEqual(grupos.map(g => Object.keys(g).length), [29, 23, 15]);
  const porGrupo = grupos.flatMap(g => Object.values(g).flatMap(textos => Object.values(textos)));
  const dosAngulos = Object.values(t.LIGACAO_DOS_ANGULOS);
  assert.equal(porGrupo.length, 201);
  assert.equal(dosAngulos.length, 27);
  assert.equal(new Set([...porGrupo, ...dosAngulos, ...ligacoes]).size, 283);
  for (const texto of [...porGrupo, ...dosAngulos]) assert.doesNotMatch(texto, /\bvocê\b|dinheiro|saúde|doença|destino|morte|sorte|azar|riqueza|financ|\bcura|invest|certamente|\bvai\b|\bvão\b|\bserá\b|\bterá\b|\birá\b/i, texto);
  assert.match(t.textoDoAspecto('quiron', 'sol', 'quadratura'), /^Vontade e ponto sensível/);
  assert.match(t.textoDoAspecto('sol', 'quiron', 'quadratura'), /^Vontade e ponto sensível/);
  assert.match(t.textoDoAspecto('lilith', 'quiron', 'oposicao'), /^Cuidar e recusar/);
  assert.match(t.textoDoAspecto('sol', 'lua', 'quadratura'), /^Vontade e emoção/);
  assert.match(t.textoDoAspecto('lua', 'sol', 'quadratura'), /^Vontade e emoção/);
  const retrogrados = Object.values(t.RETROGRADO_NO_SIGNO);
  assert.equal(retrogrados.length, 9);
  for (const lista of retrogrados) assert.equal(lista.length, 12);
  assert.equal(new Set(retrogrados.flat()).size, 108);
  for (const texto of retrogrados.flat()) assert.doesNotMatch(texto, /\bvocê\b|dinheiro|saúde|doença|destino|morte|certamente|vai (ter|ser|acontecer|ganhar|perder)/i, texto);
  for (const texto of planetas.flat()) assert.doesNotMatch(texto, /\bvocê\b|dinheiro|invest|saúde|doença|destino|morte|certamente|vai (ter|ser|acontecer|ganhar|perder)/i, texto);
  assert.equal(t.TEXTOS_EM_REVISAO, true);
});

test('todo item do mapa tem texto, sem lacunas', () => {
  for (const texto of todos()) {
    assert.ok(texto && texto.length > 20, texto);
    assert.doesNotMatch(texto, /undefined|null|NaN|\$\{/);
  }
});

test('nenhum texto promete futuro nem fala de saúde, dinheiro ou destino', () => {
  const proibido = /(^|[^\p{L}])(dinheiro|riqueza|finan\p{L}*|saúde|doença\p{L}*|cura\p{L}*|morte|destino|sorte|azar|vai|vão|irá|irão|será|serão|terá|terão|acontecerá)(?=$|[^\p{L}])/iu;
  for (const texto of todos()) assert.doesNotMatch(texto, proibido);
});
