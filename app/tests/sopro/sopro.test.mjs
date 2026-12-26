import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Sopro (ADR-039; Matheus, 26/12/2026): quatro portas com guia, o tempo da sessão e o registro, que é o do Altar: mesmos pontos, uma vez por dia.
const out = await build({ stdin: { contents: `export * from './src/lib/sopro/praticas'; export * from './src/lib/sopro/sessao'; export * from './src/lib/sopro/pendente'; export { praticaPorId } from './src/lib/altar/praticas'; export { paginaDoAltar } from './src/lib/altar/explorar';
  export { jaFoiPaga } from './src/lib/altar/pontos'; export { encodeCore, decodeCore } from './src/lib/domain/format2'; export { dailyDateKey } from './src/lib/cycles/daily-tracking';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, ler = arquivo => readFileSync(arquivo, 'utf8');

const HOJE = lib.dailyDateKey(new Date());
const ONTEM = (() => { const d = new Date(`${HOJE}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); })();
const novo = () => { const f = fixture(); return { f, s: () => f.core.getState() }; };
const pagoEm = (s, dia = HOJE) => s().habits.find(habit => habit.id === 'altar-dia')?.completions.find(feita => feita.dateKey === dia)?.xpAwarded;
const sessao = (id, extra = {}) => { const pratica = lib.praticaDoSopro(id); return lib.abrirSessao(pratica, { ...lib.escolhasIniciais(pratica), ...extra }, 0); };

test('o catálogo: ids únicos, toda porta tem práticas, e cada uma vale uma prática do Altar que se faz sozinho', () => {
  const ids = lib.PRATICAS_DO_SOPRO.map(item => item.id); assert.equal(new Set(ids).size, ids.length); assert.equal(ids.length, 25);
  for (const porta of [...lib.PORTAS_DO_SOPRO.map(item => item.id), 'noite']) assert.ok(lib.daPorta(porta).length >= 2, porta);
  for (const pratica of lib.PRATICAS_DO_SOPRO) {
    const vale = lib.praticaPorId(pratica.vale); assert.ok(vale && vale.quem === 'sozinho' && !vale.semTempo, pratica.id);
    assert.ok(pratica.ritmo || pratica.cena, pratica.id); assert.ok(pratica.ritmo || pratica.falas?.length || pratica.elemento, pratica.id);
    assert.ok(pratica.min.length >= 2 && pratica.min.every(min => Number.isInteger(min) && min >= 1 && min <= 60), pratica.id);
    if (pratica.altar) assert.ok(lib.paginaDoAltar(pratica.altar.pagina), `${pratica.id}: ${pratica.altar.pagina}`);
  }
  for (const momento of lib.MOMENTOS) assert.ok(lib.doMomento(momento.id).length >= 2, momento.id);
  for (const id of lib.PARA_O_SONO) assert.ok(lib.praticaDoSopro(id), id);
  for (let hora = 0; hora < 24; hora++) assert.ok(lib.paraEstaHora(hora).pratica, String(hora));
});

test('nenhum guia prende nem acelera o ar; o que faz isso só aparece explicado', () => {
  const ritmos = [...lib.PRATICAS_DO_SOPRO.filter(item => item.ritmo).map(item => [item.id, item.ritmo]), ...['ar', 'fogo', 'agua', 'terra'].map(id => [id, lib.ritmoDe(lib.praticaDoSopro('elemento'), id)]), ['calmo', lib.CALMO]];
  assert.ok(ritmos.length >= 12);
  for (const [id, ritmo] of ritmos) {
    let antes = ritmo.at(-1).ar;
    for (const fase of ritmo) { assert.notEqual(fase.ar, antes, `${id}: o ar parado é ar preso`); antes = fase.ar; }
    assert.ok(lib.cicloDe(ritmo) / ritmo.filter(fase => fase.ar === 0).length >= 8, `${id}: rápido demais`);
  }
  const nomes = lib.CONHECER.flatMap(grupo => grupo.itens.map(item => item.nome));
  for (const nome of ['Quadrada', '4-7-8', 'Kapalabhati', 'Holotrópica']) { assert.ok(nomes.includes(nome)); assert.ok(!lib.PRATICAS_DO_SOPRO.some(item => item.nome === nome)); }
});

test('o ritmo: sobe, desce, troca de lado e nunca sai de 0 a 1', () => {
  const longa = lib.praticaDoSopro('longa').ritmo, em = t => lib.noAr(longa, t);
  assert.deepEqual([em(0).ar, em(4).ar, em(4).texto, em(3.9).texto, em(0).resta, em(9.5).resta, em(10).texto], [0, 1, 'Solte', 'Puxe o ar', 4, 1, 'Puxe o ar']);
  for (const pratica of lib.PRATICAS_DO_SOPRO.filter(item => item.ritmo)) for (let t = 0; t < 60; t += .13) { const { ar, resta } = lib.noAr(pratica.ritmo, t); assert.ok(ar >= 0 && ar <= 1 && resta >= 1, `${pratica.id} ${t}`); }
  assert.deepEqual([0, 5, 11, 15].map(t => lib.noAr(lib.praticaDoSopro('narinas').ritmo, t).lado), [-1, 1, 1, -1]);
});

test('o tempo: três segundos de chegada, volta inteira no fim, pausa que não conta e saída antes da hora', () => {
  const s = sessao('longa', { min: 1 });
  assert.deepEqual([lib.segundosDa(s, 0), lib.segundosDa(s, 3000), lib.segundosDa(s, 13_000), s.total], [-3, 0, 10, 60]);
  assert.equal(sessao('zumbido', { min: 1 }).total, 60); assert.equal(sessao('despertar', { min: 1 }).total, 63, 'termina soltando o ar');
  const parada = lib.pausar(s, 20_000); assert.equal(lib.segundosDa(parada, 999_000), 17);
  const volta = lib.continuar(parada, 1_000_000); assert.equal(lib.segundosDa(volta, 1_000_000), 10, 'volta puxando o ar');
  const lago = lib.continuar(lib.pausar(sessao('atencao'), 20_000), 50_000); assert.equal(lib.segundosDa(lago, 50_000), 17, 'sem ritmo, continua de onde parou');
  assert.equal(lib.segundosDa(s, 9e9), s.total);
  const cinco = sessao('longa', { min: 5 });
  assert.deepEqual([cinco.total, 179, 180, -2, 59].map(t => lib.minutosFeitos(cinco, t)), [5, 2, 3, 0, 0]);
  assert.deepEqual([0, 99, 100, 599, 600].map(t => lib.falaEm(6, t, 600)), [0, 0, 1, 5, 5]); assert.equal(lib.relogio(65), '1:05');
});

test('feito no Sopro é a prática do Altar: base 5, uma vez por dia, e só soma o tempo com o que já foi feito', () => {
  const { s } = novo(), feito = s().registrarSopro('longa', { minutos: 3, sentir: 'leve' });
  assert.deepEqual([feito.nome, feito.pratica, feito.guia, feito.minutos, feito.sentir, feito.elementos.join()], ['Solta longa', 'respiracao', 'longa', 3, 'leve', 'agua,ar']);
  const antes = novo(); antes.s().registrarPratica('respiracao', { minutos: 3 }); assert.equal(pagoEm(s), pagoEm(antes.s), 'o mesmo que a respiração do Altar já pagava');
  s().registrarSopro('zumbido', { minutos: 2 }); antes.s().registrarPratica('respiracao', { minutos: 2 }); assert.equal(pagoEm(s), pagoEm(antes.s), 'outra respiração, a mesma prática');
  assert.ok(lib.jaFoiPaga(s().altarRegistros, [], 'pratica:respiracao', HOJE));
  const so = pagoEm(s); s().registrarSopro('raizes', { minutos: 1 }); assert.ok(pagoEm(s) > so, 'aterramento é outra prática');
  assert.throws(() => s().registrarSopro('nada'), /não encontrada/); assert.throws(() => s().registrarSopro('longa', { minutos: 0 }), /tempo/);
});

test('quem dormiu anota de manhã, no dia em que fez; cópia e volta guardam o guia; apagar não tira pontos', () => {
  const { s } = novo(); s().registrarSopro('nidra', { minutos: 10, dia: ONTEM }); assert.ok(pagoEm(s, ONTEM) >= 5); assert.equal(pagoEm(s), undefined);
  const volta = lib.decodeCore(lib.encodeCore(JSON.parse(JSON.stringify(s())))); assert.equal((volta.state ?? volta).altarRegistros[0].guia, 'nidra');
  const pago = pagoEm(s, ONTEM); s().removerDoDiarioDoAltar(s().altarRegistros[0].id); assert.equal(pagoEm(s, ONTEM), pago); assert.ok(!s().altarRegistros.some(item => item.guia), 'o nome do que foi feito sai do diário');
});

test('o convite de anotar some sozinho e não aceita o que não faz sentido', () => {
  const bom = { pratica: 'nidra', minutos: 10, dia: HOJE, quando: 1000 }, abrir = (extra, agora = 2000) => lib.abrirPendente(JSON.stringify({ ...bom, ...extra }), agora);
  assert.deepEqual(abrir({}), bom); assert.equal(abrir({}, 1000 + 37 * 3600_000), null);
  for (const extra of [{ pratica: 'x' }, { minutos: 0 }, { minutos: 1.5 }, { minutos: 61 }, { dia: 'ontem' }, { quando: null }]) assert.equal(abrir(extra), null, JSON.stringify(extra));
  assert.equal(lib.abrirPendente('{', 0), null); assert.equal(lib.abrirPendente(null, 0), null);
});

test('as telas: cada endereço é lido, o canvas é escondido de quem ouve a tela e o som se abre no toque', () => {
  const pagina = ler('src/pages/Sopro.tsx'), telas = ler('src/components/sopro/Telas.tsx'), guia = ler('src/components/sopro/Guia.tsx');
  for (const chave of ['pratica', 'porta', 'momento', 'grupo']) { assert.ok(pagina.includes(`params.get('${chave}')`), chave); assert.ok(telas.includes(`/sopro?${chave}=`), chave); }
  assert.ok(ler('src/components/sopro/Cena.tsx').includes('aria-hidden="true"')); assert.match(guia, /useTelaAcesa\(correndo\)/);
  assert.match(pagina, /const comecar = [\s\S]*sons\.sino\(\)[\s\S]*setGuia/); assert.doesNotMatch(ler('src/components/sopro/sons.ts'), /fetch\(|new Audio\(|\.mp3/);
});
