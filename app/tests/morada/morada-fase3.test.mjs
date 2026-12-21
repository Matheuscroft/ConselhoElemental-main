import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase } from '../backup/load-account-db.mjs';

// Morada (ADR-026), fase 3a: a Garagem, a leitura de uso, o prazo por km ou horas ("o que vier primeiro") e a área Veículos.
const out = await build({ stdin: { contents: `export * from './src/lib/morada/tipos'; export * from './src/lib/morada/cuidados'; export * from './src/lib/morada/uso';
  export { recadosDaMorada } from './src/lib/recados/fontes/morada'; export { AREAS_WITH_SUBAREAS } from './src/constants/areas-with-subareas';`,
  resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));
const centavos = valor => Math.round(valor * 100);

const HOJE = '2026-03-10';
const casa = () => { const f = fixture(); return { f, s: () => f.core.getState() }; };
const ciclo = (s, id) => s().habits.find(habit => habit.id === `morada-cuidado-${id}`);
const carro = s => s().addBem({ nome: 'Carro', tipo: 'carro', cuidados: [{ titulo: 'Trocar o óleo', cadaDias: 365, cadaUso: 10000, usoNaUltimaVez: 40000, ultimaVez: '2026-01-02' }] });
const cuidadoDe = (s, bem) => s().moradaItens.find(item => item.kind === 'cuidado' && item.paiId === bem.id);
const estado = s => ({ tasks: [], habits: s().habits, user: s().user, metasDoCeu: [], mares: [], cofreItens: [], cofreLancamentos: [], lacosItens: [], lacosMomentos: [], moradaItens: s().moradaItens, moradaRegistros: s().moradaRegistros });

test('a área Veículos existe em Terra, com Manutenção e Documentos', () => {
  const area = lib.AREAS_WITH_SUBAREAS.find(item => item.id === 'area-veiculos');
  assert.equal(area.elementId, 'terra');
  assert.deepEqual(area.subareas.map(sub => sub.id), ['sub-veiculos-manutencao', 'sub-veiculos-documentos']);
  assert.ok(area.subareas.every(sub => sub.parentId === 'area-veiculos' && sub.elementId === 'terra'));
});

test('veículo: mede km sozinho, ganha os cuidados do modelo e paga na área Veículos; bem da casa segue em Casa & Ambiente', () => {
  const { s } = casa();
  const modelo = lib.tipoDeBem('carro').cuidados;
  assert.ok(modelo.some(cuidado => cuidado.titulo === 'Trocar o óleo' && cuidado.cadaUso === 10000));
  const veiculo = s().addBem({ nome: 'Carro', tipo: 'carro', cuidados: modelo.map(c => ({ titulo: c.titulo, cadaDias: c.cadaDias, cadaUso: c.cadaUso })) });
  assert.equal(veiculo.unidade, 'km');
  assert.equal(lib.ehVeiculo('bike'), true);
  assert.equal(lib.ehVeiculo('filtro'), false);
  const filho = cuidadoDe(s, veiculo);
  assert.equal(ciclo(s, filho.id).areaId, 'area-veiculos');
  assert.equal(ciclo(s, filho.id).subareaId, 'sub-veiculos-manutencao');
  const filtro = s().addBem({ nome: 'Filtro', tipo: 'filtro', cuidados: [{ titulo: 'Refil', cadaDias: 180 }] });
  assert.equal(ciclo(s, cuidadoDe(s, filtro).id).areaId, 'area-casa');
  assert.equal(filtro.unidade, undefined);
});

test('mudar o tipo do bem muda a área onde o cuidado paga, dali para frente', () => {
  const { s } = casa();
  const bem = s().addBem({ nome: 'Coisa', tipo: 'outro', cuidados: [{ titulo: 'Olhar', cadaDias: 30 }] });
  const id = cuidadoDe(s, bem).id;
  assert.equal(ciclo(s, id).areaId, 'area-casa');
  s().updateBem(bem.id, { nome: 'Coisa', tipo: 'bike' });
  assert.equal(ciclo(s, id).areaId, 'area-veiculos');
  assert.equal(s().moradaItens.find(item => item.id === bem.id).unidade, 'km');
});

test('leitura: uma por dia, a última vale; só em bem que mede uso; não paga', () => {
  const { s } = casa();
  const veiculo = carro(s), antes = s().user.totalScore;
  s().registrarUsoDoBem(veiculo.id, { dia: '2026-03-01', valor: 41000 });
  s().registrarUsoDoBem(veiculo.id, { dia: '2026-03-01', valor: 41100 });
  s().registrarUsoDoBem(veiculo.id, { dia: '2026-03-09', valor: 41800 });
  const leituras = lib.leiturasDoBem(s().moradaRegistros, veiculo.id);
  assert.deepEqual(leituras.map(leitura => [leitura.dia, leitura.valor]), [['2026-03-01', 41100], ['2026-03-09', 41800]]);
  assert.equal(s().user.totalScore, antes, 'leitura não paga nada');
  assert.equal(lib.leituraAtual(s().moradaRegistros, veiculo.id, HOJE).valor, 41800);
  assert.equal(lib.leituraAtual(s().moradaRegistros, veiculo.id, '2026-03-05').valor, 41100, 'o futuro não conta');
  const filtro = s().addBem({ nome: 'Filtro', tipo: 'filtro' });
  assert.throws(() => s().registrarUsoDoBem(filtro.id, { valor: 10 }), /não tem leitura de uso/);
  assert.throws(() => s().registrarUsoDoBem(veiculo.id, { valor: -1 }), /leitura válida/);
  assert.throws(() => s().registrarUsoDoBem(veiculo.id, { dia: '2999-01-01', valor: 5 }), /já chegou/);
  s().removerUsoDoBem(`${veiculo.id}:2026-03-09`);
  assert.equal(lib.leiturasDoBem(s().moradaRegistros, veiculo.id).length, 1);
});

test('uso por dia: precisa de duas leituras em dias diferentes e de uso que cresce', () => {
  const { s } = casa();
  const veiculo = carro(s);
  assert.equal(lib.usoPorDia(s().moradaRegistros, veiculo.id, HOJE), null);
  s().registrarUsoDoBem(veiculo.id, { dia: '2026-03-01', valor: 41000 });
  assert.equal(lib.usoPorDia(s().moradaRegistros, veiculo.id, HOJE), null, 'uma leitura só não dá taxa');
  s().registrarUsoDoBem(veiculo.id, { dia: '2026-03-09', valor: 41800 });
  assert.equal(lib.usoPorDia(s().moradaRegistros, veiculo.id, HOJE), 100, '800 km em 8 dias');
  s().registrarUsoDoBem(veiculo.id, { dia: '2026-03-10', valor: 41800 });
  assert.ok(lib.usoPorDia(s().moradaRegistros, veiculo.id, HOJE) > 0);
});

test('prazo por uso: base na leitura da última vez; falta, perto e passou', () => {
  const { s } = casa();
  const veiculo = carro(s), cuidado = cuidadoDe(s, veiculo);
  const por = hoje => lib.vencimentoPorUso(cuidado, veiculo, s().moradaRegistros, hoje);
  assert.equal(por(HOJE).estado, 'sem-leitura');
  assert.match(por(HOJE).texto, /anote a leitura/);
  s().registrarUsoDoBem(veiculo.id, { dia: '2026-03-01', valor: 41000 });
  let venc = por(HOJE);
  assert.equal(venc.limite, 50000);
  assert.equal(venc.restante, 9000);
  assert.equal(venc.estado, 'em-dia');
  assert.match(venc.texto, /Faltam 9\.000 km/);
  s().registrarUsoDoBem(veiculo.id, { dia: '2026-03-09', valor: 49500 });
  venc = por(HOJE);
  assert.equal(venc.estado, 'perto', 'faltam 500 km, menos de 10% de 10.000');
  assert.ok(venc.emDias >= 1);
  s().registrarUsoDoBem(veiculo.id, { dia: '2026-03-10', valor: 50300 });
  venc = por(HOJE);
  assert.equal(venc.estado, 'atrasado');
  assert.match(venc.texto, /Passou 300 km/);
  const semBase = s().addBem({ nome: 'Moto', tipo: 'moto', cuidados: [{ titulo: 'Óleo', cadaDias: 180, cadaUso: 3000 }] });
  const filho = cuidadoDe(s, semBase);
  s().registrarUsoDoBem(semBase.id, { dia: '2026-03-01', valor: 9000 });
  assert.match(lib.vencimentoPorUso(filho, semBase, s().moradaRegistros, HOJE).texto, /Informe o km da última vez/);
});

test('o que vier primeiro: o relógio traz as duas frases e vence pelo uso quando ele chega antes', () => {
  const { s } = casa();
  const veiculo = carro(s), cuidado = cuidadoDe(s, veiculo), registros = () => s().moradaRegistros;
  const relogio = () => lib.relogioDoCuidado(cuidadoDe(s, veiculo), lib.diasDoCiclo(s().habits, cuidado.id), HOJE, { bem: veiculo, registros: registros() });
  // Sem contexto, o relógio é o de sempre (só o tempo).
  const antigo = lib.relogioDoCuidado(cuidado, [], HOJE);
  assert.equal(antigo.vencePor, 'tempo');
  assert.equal(antigo.uso, null);
  assert.equal(relogio().vencePor, 'tempo', 'sem leitura, só o tempo manda');
  s().registrarUsoDoBem(veiculo.id, { dia: '2026-03-01', valor: 49000 });
  s().registrarUsoDoBem(veiculo.id, { dia: '2026-03-09', valor: 49800 });
  const perto = relogio();
  assert.equal(perto.vencePor, 'uso', 'faltam 200 km, ~2 dias, e o tempo só vence em dezembro');
  assert.ok(perto.emDias >= 1 && perto.emDias <= 3);
  assert.match(perto.texto, /Último há \d+ dias/);
  assert.match(perto.texto, /Faltam 200 km/);
  assert.match(perto.chave, /^uso:50000$/);
  s().registrarUsoDoBem(veiculo.id, { dia: '2026-03-10', valor: 50100 });
  const passou = relogio();
  assert.equal(passou.estado, 'atrasado');
  assert.equal(passou.vencePor, 'uso');
  assert.equal(passou.atraso, 1);
  // O tempo manda quando vence antes: cuidado de 5 dias, sem uso perto.
  const outro = s().addBem({ nome: 'Bike', tipo: 'bike', cuidados: [{ titulo: 'Corrente', cadaDias: 5, cadaUso: 300, ultimaVez: '2026-03-01', usoNaUltimaVez: 100 }] });
  s().registrarUsoDoBem(outro.id, { dia: '2026-03-02', valor: 110 });
  s().registrarUsoDoBem(outro.id, { dia: '2026-03-09', valor: 150 });
  const corrente = cuidadoDe(s, outro), r = lib.relogioDoCuidado(corrente, [], HOJE, { bem: outro, registros: registros() });
  assert.equal(r.vencePor, 'tempo');
  assert.equal(r.estado, 'atrasado');
});

test('"Fiz" com a leitura: guarda no histórico, vira a leitura do dia, zera a contagem e paga a base 5 uma vez', () => {
  const { s } = casa();
  const veiculo = carro(s), cuidado = cuidadoDe(s, veiculo), antes = s().user.totalScore;
  s().registrarUsoDoBem(veiculo.id, { dia: '2026-03-08', valor: 49900 });
  const pontos = s().fazerCuidado(cuidado.id, { dia: '2026-03-09', quem: 'profissional', onde: 'Oficina', valor: 28000, uso: 50050 });
  assert.equal(pontos, 5);
  assert.equal(centavos(s().user.totalScore - antes), 500, 'base 5, a leitura não soma');
  const detalhe = s().moradaRegistros.find(item => item.kind === 'historico');
  assert.equal(detalhe.uso, 50050);
  assert.equal(lib.leituraAtual(s().moradaRegistros, veiculo.id, HOJE).valor, 50050);
  const venc = lib.vencimentoPorUso(cuidado, veiculo, s().moradaRegistros, HOJE);
  assert.equal(venc.base, 50050);
  assert.equal(venc.limite, 60050);
  assert.equal(venc.restante, 10000);
  assert.equal(venc.estado, 'em-dia');
  const filtro = s().addBem({ nome: 'Filtro', tipo: 'filtro', cuidados: [{ titulo: 'Refil', cadaDias: 180 }] });
  assert.throws(() => s().fazerCuidado(cuidadoDe(s, filtro).id, { dia: '2026-03-09', quem: 'eu', uso: 10 }), /não tem leitura de uso/);
  assert.throws(() => s().fazerCuidado(cuidado.id, { dia: '2026-03-09', quem: 'eu', uso: -3 }), /leitura válida/);
});

test('outros bens podem medir horas; prazo por uso exige que o bem meça', () => {
  const { s } = casa();
  assert.throws(() => s().addBem({ nome: 'Filtro', tipo: 'filtro', cuidados: [{ titulo: 'Refil', cadaDias: 180, cadaUso: 100 }] }), /não tem leitura de uso/);
  const gerador = s().addBem({ nome: 'Gerador', tipo: 'eletrodomestico', unidade: 'horas', cuidados: [{ titulo: 'Trocar o óleo', cadaDias: 365, cadaUso: 100, usoNaUltimaVez: 0 }] });
  assert.equal(gerador.unidade, 'horas');
  s().registrarUsoDoBem(gerador.id, { dia: '2026-03-01', valor: 20 });
  assert.match(lib.vencimentoPorUso(cuidadoDe(s, gerador), gerador, s().moradaRegistros, HOJE).texto, /Faltam 80 horas/);
  assert.throws(() => s().addCuidado(gerador.id, { titulo: 'X', cadaDias: 30, cadaUso: 0 }), /maior que zero/);
  s().updateBem(gerador.id, { nome: 'Gerador', tipo: 'eletrodomestico', unidade: null });
  assert.equal(s().moradaItens.find(item => item.id === gerador.id).unidade, undefined);
});

test('editar o cuidado mantém ou tira o prazo por uso', () => {
  const { s } = casa();
  const veiculo = carro(s), cuidado = cuidadoDe(s, veiculo);
  s().updateCuidado(cuidado.id, { titulo: 'Óleo', cadaDias: 300, cadaUso: 8000, usoNaUltimaVez: 40500, ultimaVez: '2026-01-02' });
  let atual = cuidadoDe(s, veiculo);
  assert.deepEqual([atual.cadaUso, atual.usoNaUltimaVez], [8000, 40500]);
  s().updateCuidado(cuidado.id, { titulo: 'Óleo', cadaDias: 300, ultimaVez: '2026-01-02' });
  atual = cuidadoDe(s, veiculo);
  assert.equal('cadaUso' in atual, false);
  assert.equal('usoNaUltimaVez' in atual, false);
});

test('recados: perto do limite por km vira atenção com a frase do uso; sem nomes, texto genérico; id da ocorrência', () => {
  const { s } = casa();
  const veiculo = carro(s);
  const agora = new Date(`${HOJE}T10:00:00`);
  assert.deepEqual(plain(lib.recadosDaMorada(estado(s), agora, { nomes: true })), [], 'sem leitura e com o tempo longe, não avisa');
  s().registrarUsoDoBem(veiculo.id, { dia: '2026-03-01', valor: 49000 });
  s().registrarUsoDoBem(veiculo.id, { dia: '2026-03-09', valor: 49700 });
  const [com] = lib.recadosDaMorada(estado(s), agora, { nomes: true });
  assert.equal(com.tipo, 'atencao');
  assert.match(com.titulo, /Trocar o óleo · Carro: faltam 300 km/);
  assert.match(com.id, /^morada:cuidados:.+@uso:50000$/);
  const [sem] = lib.recadosDaMorada(estado(s), agora, { nomes: false });
  assert.doesNotMatch(sem.titulo, /óleo|Carro|km/i);
  s().registrarUsoDoBem(veiculo.id, { dia: '2026-03-10', valor: 50400 });
  assert.match(lib.recadosDaMorada(estado(s), agora, { nomes: true })[0].titulo, /passou 400 km/);
});

test('próximo cuidado e Santuário: o uso entra na ordem de quem vence primeiro', () => {
  const { s } = casa();
  const veiculo = carro(s), casaBem = s().addBem({ nome: 'Casa', tipo: 'casa', cuidados: [{ titulo: 'Revisão', cadaDias: 365, ultimaVez: '2026-01-01' }] });
  s().registrarUsoDoBem(veiculo.id, { dia: '2026-03-01', valor: 49000 });
  s().registrarUsoDoBem(veiculo.id, { dia: '2026-03-09', valor: 49800 });
  const bens = new Map([[veiculo.id, veiculo], [casaBem.id, casaBem]]);
  const lista = s().moradaItens.filter(item => item.kind === 'cuidado').map(cuidado => ({ cuidado, bem: bens.get(cuidado.paiId), relogio: lib.relogioDoCuidado(cuidado, [], HOJE, { bem: bens.get(cuidado.paiId), registros: s().moradaRegistros }) }));
  assert.equal(lib.proximoCuidado(lista).cuidado.titulo, 'Trocar o óleo');
});

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });

test('o servidor aceita a leitura em home_records e continua recusando tipo desconhecido', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const inserir = kind => db.query(`insert into progress_sync.home_records(user_id, id, kind, rev, data) values($1, $2, $3, 1, '{}'::jsonb)`, [userId, `${kind}-1`, kind]);
  for (const kind of ['historico', 'faxina', 'leitura']) await inserir(kind);
  await assert.rejects(() => inserir('qualquer'), /check/i);
});
