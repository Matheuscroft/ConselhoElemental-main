import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { REFERENCIA } from './referencia.mjs';

// Astrologia (ADR-013), fase 1: o cálculo, conferido contra o Swiss Ephemeris, e o fuso histórico.
const out = await build({
  stdin: {
    contents: ['astros', 'aspectos', 'casas', 'ceu', 'cidades', 'fuso', 'mapa', 'nascimento', 'zodiaco'].map(m => `export * from './src/lib/astrologia/${m}';`).join('\n'),
    resolveDir: process.cwd(), loader: 'ts',
  },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent',
});
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const {
  ASTROS, angulosEm, aspectoEntre, buscarCidades, fusoExiste, lerCidade, calcularMapa, casaDe, ceuEm, diferenca, grauNoSigno, instanteDe, lerAstrologia, lerData,
  mapaPronto, proximasMudancas, textoDoDeslocamento,
} = mod.exports;

const segundosDeArco = (a, b) => Math.abs(diferenca(a, b)) * 3600;
const SAO_PAULO = REFERENCIA[0].cidade;

for (const caso of REFERENCIA) {
  test(`mapa completo contra o Swiss Ephemeris: ${caso.nome}`, () => {
    const mapa = calcularMapa(caso.nascimento, { hora: caso.hora, cidade: caso.cidade });
    assert.equal(mapa.instante.utc.toISOString(), caso.utc);
    mapa.astros.forEach((astro, i) => {
      const erro = segundosDeArco(astro.longitude, caso.astros[i]);
      assert.ok(erro < 30, `${astro.nome}: ${erro.toFixed(1)}″`);
    });
    assert.equal(mapa.angulos.sistema, 'placidus');
    mapa.angulos.cuspides.forEach((cuspide, i) => assert.ok(segundosDeArco(cuspide, caso.cuspides[i]) < 1, `casa ${i + 1}`));
    assert.ok(segundosDeArco(mapa.angulos.ascendente, caso.cuspides[0]) < 1);
    assert.ok(segundosDeArco(mapa.angulos.meioDoCeu, caso.cuspides[9]) < 1);
    assert.deepEqual(mapa.astros.filter(a => a.retrogrado).map(a => a.id), caso.retrogrados);
    mapa.astros.forEach(astro => assert.equal(astro.casa, casaDe(astro.longitude, caso.cuspides), astro.nome));
    // Astros 46, Nodos 10, Quíron e Lilith 2, ângulos e Vértex 13, Fortuna 3.
    assert.equal(Object.values(mapa.elementos).reduce((a, b) => a + b), 74);
    assert.equal(Object.values(mapa.modalidades).reduce((a, b) => a + b), 74);
  });
}

test('dentro do círculo polar valem as casas de signo inteiro, com o Ascendente a leste do Meio do Céu', () => {
  for (const hora of [0, 3, 6, 9, 12, 15, 18, 21]) {
    const angulos = angulosEm(new Date(Date.UTC(2000, 5, 15, hora)), 69.65, 18.96);
    assert.equal(angulos.sistema, 'signo-inteiro');
    assert.ok(diferenca(angulos.ascendente, angulos.meioDoCeu) > 0);
    assert.equal(angulos.cuspides[0], Math.floor(angulos.ascendente / 30) * 30);
    angulos.cuspides.forEach((c, i) => assert.ok(Math.abs(diferenca(c, angulos.cuspides[0] + i * 30)) < 1e-9));
  }
});

test('toda longitude cai em exatamente uma casa, inclusive na virada de 360°', () => {
  const { cuspides } = angulosEm(new Date(REFERENCIA[0].utc), -23.5475, -46.6361);
  cuspides.forEach((c, i) => {
    assert.equal(casaDe(c, cuspides), i + 1);
    assert.equal(casaDe(c - 0.001, cuspides), i === 0 ? 12 : i);
  });
});

test('fuso histórico: horários de verão antigos, sem usar o fuso do aparelho', () => {
  const em = (ano, mes, dia) => instanteDe({ ano, mes, dia, hora: 12, minuto: 0 }, 'America/Sao_Paulo').deslocamentoMinutos;
  assert.equal(em(1986, 1, 15), -120);
  assert.equal(em(1998, 7, 15), -180);
  assert.equal(em(2018, 12, 15), -120);
  assert.equal(em(2026, 1, 15), -180);
  assert.equal(textoDoDeslocamento(-180), 'UTC−3');
  assert.equal(textoDoDeslocamento(330), 'UTC+5:30');
});

test('a hora que o relógio pulou e a que se repetiu na virada do horário de verão', () => {
  // São Paulo, 04/11/2018: de 00:00 o relógio foi direto para 01:00.
  const pulada = instanteDe({ ano: 2018, mes: 11, dia: 4, hora: 0, minuto: 30 }, 'America/Sao_Paulo');
  assert.equal(pulada.situacao, 'pulada');
  assert.equal(pulada.utc.toISOString(), '2018-11-04T03:30:00.000Z');
  // 16/02/2019: à meia-noite o relógio voltou para as 23:00.
  const local = { ano: 2019, mes: 2, dia: 16, hora: 23, minuto: 30 };
  const primeira = instanteDe(local, 'America/Sao_Paulo');
  const segunda = instanteDe(local, 'America/Sao_Paulo', 'segunda');
  assert.equal(primeira.situacao, 'repetida');
  assert.equal(primeira.utc.toISOString(), '2019-02-17T01:30:00.000Z');
  assert.equal(segunda.utc.toISOString(), '2019-02-17T02:30:00.000Z');
  const mapa = calcularMapa('2019-02-16', { hora: '23:30', ocorrencia: 'segunda', cidade: SAO_PAULO });
  assert.equal(mapa.instante.utc.toISOString(), '2019-02-17T02:30:00.000Z');
});

test('sem a hora: sem Ascendente nem casas, e o que mudou no dia é dito', () => {
  let achouLua = 0;
  for (let dia = 1; dia <= 28; dia += 1) {
    const mapa = calcularMapa(`1990-02-${String(dia).padStart(2, '0')}`, { semHora: true, cidade: SAO_PAULO });
    assert.equal(mapa.angulos, null);
    assert.equal(mapa.instante, null);
    assert.ok(mapa.astros.every(a => a.casa === null));
    const lua = mapa.astros.find(a => a.id === 'lua');
    if (lua.signosPossiveis) { achouLua += 1; assert.equal((lua.signosPossiveis[0] + 1) % 12, lua.signosPossiveis[1]); }
  }
  // A Lua muda de signo a cada dois dias e meio.
  assert.ok(achouLua >= 9 && achouLua <= 14, String(achouLua));
});

test('sem hora e sem cidade o mapa ainda sai, com o dia inteiro do planeta como margem', () => {
  const mapa = calcularMapa('1990-02-10', { semHora: true });
  assert.equal(mapa.astros.length, 10);
  assert.equal(mapa.angulos, null);
});

test('sem resposta sobre a hora não há mapa: o app nunca supõe meio-dia em silêncio', () => {
  assert.equal(calcularMapa('1990-02-10', { cidade: SAO_PAULO }), null);
  assert.equal(calcularMapa('1990-02-10', { hora: '10:00' }), null);
  assert.equal(mapaPronto({ cidade: SAO_PAULO }, '1990-02-10'), false);
  assert.equal(mapaPronto({ semHora: true }, '1990-02-10'), true);
  assert.equal(mapaPronto({ semHora: true }, null), false);
});

test('aspectos e tolerâncias: 8° com Sol ou Lua, 6° entre os demais, 4° no sextil', () => {
  const par = (a, b, graus) => aspectoEntre({ id: a, longitude: 10 }, { id: b, longitude: 10 + graus })?.tipo ?? null;
  assert.equal(par('sol', 'marte', 97.9), 'quadratura');
  assert.equal(par('sol', 'marte', 98.1), null);
  assert.equal(par('venus', 'marte', 125.9), 'trigono');
  assert.equal(par('venus', 'marte', 126.1), null);
  assert.equal(par('lua', 'marte', 64.1), null);
  assert.equal(par('lua', 'marte', 63.9), 'sextil');
  assert.equal(par('venus', 'marte', 353), null);
  assert.equal(par('venus', 'marte', 355), 'conjuncao');
  assert.equal(par('venus', 'marte', -178), 'oposicao');
});

test('grau e signo nunca arredondam para o signo seguinte', () => {
  assert.deepEqual(grauNoSigno(29.99999), { signo: 0, nome: 'Áries', grau: 29, minuto: 59 });
  assert.deepEqual(grauNoSigno(30), { signo: 1, nome: 'Touro', grau: 0, minuto: 0 });
  assert.equal(grauNoSigno(-0.001).nome, 'Peixes');
});

test('o céu de hoje funciona sem cadastro e traz mudanças de signo no futuro, em ordem', () => {
  const agora = new Date('2026-03-01T12:00:00Z');
  const ceu = ceuEm(agora);
  assert.equal(ceu.posicoes.length, ASTROS.length);
  assert.ok(ceu.posicoes.every(p => p.longitude >= 0 && p.longitude < 360));
  assert.ok(ceu.aspectos.every((a, i) => !i || ceu.aspectos[i - 1].orbe <= a.orbe));
  const mudancas = proximasMudancas(agora);
  assert.ok(mudancas.length > 5);
  assert.ok(mudancas.every((m, i) => m.date >= agora && (!i || mudancas[i - 1].date <= m.date)));
  assert.ok(mudancas.some(m => m.name === 'Entrada de Sol em Áries'));
});

test('dados guardados: o que não faz sentido é descartado na leitura', () => {
  assert.deepEqual(lerAstrologia(null), {});
  assert.deepEqual(lerAstrologia({ hora: '25:00', cidade: { nome: 'X', latitude: 91, longitude: 0, fuso: 'America/Recife' } }), {});
  assert.deepEqual(lerAstrologia({ cidade: { nome: 'X', latitude: 0, longitude: 0, fuso: 'Marte/Base' } }), {});
  assert.deepEqual(lerAstrologia({ hora: '08:05', semHora: true, nascimento: '1990-02-10', cidade: SAO_PAULO, extra: 1 }),
    { nascimento: '1990-02-10', hora: '08:05', cidade: SAO_PAULO });
  assert.equal(lerData('1899-12-31'), null);
  assert.equal(lerData('2001-02-29'), null);
  assert.equal(lerData('2999-01-01'), null);
});

test('lista de cidades: busca sem acento, com a região, e todo fuso conhecido pelo aparelho', async () => {
  const lista = JSON.parse(await readFile('src/data/astrologia/cidades.json', 'utf8'));
  const nomes = (busca) => buscarCidades(lista, busca).map(c => `${c.nome}/${c.regiao}`);
  assert.equal(nomes('sao paulo')[0], 'São Paulo/SP');
  assert.equal(nomes('recife')[0], 'Recife/PE');
  assert.equal(nomes('lisboa')[0], 'Lisboa/Portugal');
  assert.equal(nomes('santa maria rs')[0], 'Santa Maria/RS');
  assert.deepEqual(nomes('s'), []);
  assert.ok(buscarCidades(lista, 'san').length <= 8);
  assert.ok(lista.fusos.every(fusoExiste));
  assert.ok(lista.cidades.every(c => lerCidade({ nome: c[0], regiao: lista.regioes[c[1]], latitude: c[2], longitude: c[3], fuso: lista.fusos[c[4]] })));
  const municipios = JSON.parse(await readFile('src/data/feriados/municipios.json', 'utf8'));
  const tem = new Set(lista.cidades.map(c => `${c[0]}|${lista.regioes[c[1]]}`.toLowerCase()));
  // Todos os 5.570 municípios, inclusive os 9 que o GeoNames não traz com o nome do município. A conferência ignora acento, espaço e apóstrofo, como o gerador.
  const junto = (t) => t.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const tem2 = new Set(lista.cidades.map(c => `${junto(c[0])}|${lista.regioes[c[1]]}`));
  assert.deepEqual(municipios.filter(([, nome, uf]) => !tem2.has(`${junto(nome)}|${uf}`)).map(([, nome, uf]) => `${nome}/${uf}`), []);
});
