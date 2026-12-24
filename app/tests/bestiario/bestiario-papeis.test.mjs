import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Bestiário (ADR-030, fase 4): a folha para quem cuida, o resumo para a consulta e a referência de vacinas. Nada disto paga nem fica guardado.
const out = await build({ stdin: { contents: `export * from './src/lib/bestiario/tipos'; export * from './src/lib/bestiario/papel'; export * from './src/lib/bestiario/vacinas'; export { dailyDateKey } from './src/lib/cycles/daily-tracking';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;

const HOJE = lib.dailyDateKey(new Date());
const mais = dias => { const d = new Date(`${HOJE}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + dias); return d.toISOString().slice(0, 10); };
const curta = dia => `${dia.slice(8, 10)}/${dia.slice(5, 7)}`, inteira = dia => dia.split('-').reverse().join('/');
const casa = () => { const f = fixture(), s = () => f.core.getState(); return { s, nina: s().addBicho({ apelido: 'Nina', especie: 'gato', veterinario: 'Dra. Lia', ondeFica: 'Quarto', lembrar: ['Tem medo de trovão'] }) }; };
const fonte = s => ({ itens: s().bestiarioItens, registros: s().bestiarioRegistros, habits: s().habits, jardim: s().jardimItens, regas: s().jardimRegistros });
const bichos = s => lib.bichosDe(s().lacosItens, s().bestiarioItens);
const folha = (s, extra = {}) => lib.folhaDaAusencia({ bichos: bichos(s), de: mais(1), ate: mais(7), hoje: HOJE, plantas: true, veterinario: true, ...extra }, fonte(s));
const planta = (extra = {}) => ({ id: 'p1', kind: 'planta', nome: 'Jiboia', lugar: 'Sala', rega: { cadaDias: 3 }, cadastro: mais(-30), ultimaRega: HOJE, ...extra });

test('a folha da ausência: a rotina, só o que cai no período, e o veterinário se a pessoa quiser', () => {
  const { s, nina } = casa(), antes = JSON.stringify([s().user, s().habits.length]);
  s().addRotinaDoBicho(nina, { tipo: 'comida', vezes: 2 });
  s().addRotinaDoBicho(nina, { tipo: 'remedio', titulo: 'Gotas', vezes: 1, fim: mais(3) });
  s().addRotinaDoBicho(nina, { tipo: 'remedio', titulo: 'Já acabou antes', vezes: 1, fim: HOJE });
  s().addConsulta(nina, { dia: mais(4), motivo: 'Retorno', aconteceu: false });
  s().addConsulta(nina, { dia: mais(20), motivo: 'Longe', aconteceu: false });
  s().addVacina(nina, { nome: 'V4', dia: mais(-300), proxima: mais(5) });
  const depois = JSON.stringify([s().user, s().habits.length]), papel = folha(s, { recado: ' Ração no armário \n\n' }), texto = lib.papelEmTexto(papel);
  assert.equal(papel.titulo, 'Cuidar de Nina');
  assert.deepEqual(papel.secoes.map(item => item.titulo), ['Recado', 'Nina, gato']);
  assert.deepEqual(papel.secoes[1].linhas, ['Comida, 2 vezes ao dia, todos os dias', `Gotas, 1 vez ao dia, todos os dias, até ${curta(mais(3))}`, `Vacina V4: ${curta(mais(5))}`, `Consulta, Retorno: ${curta(mais(4))}`, 'Onde fica: Quarto', 'Para lembrar: Tem medo de trovão', 'Veterinário: Dra. Lia']);
  assert.match(texto, /^Cuidar de Nina\nDe .+ a .+\n\nRecado:\n• Ração no armário\n\nNina, gato:\n• Comida/);
  assert.doesNotMatch(lib.papelEmTexto(folha(s, { veterinario: false })), /Lia/);
  assert.equal(JSON.stringify([s().user, s().habits.length]), depois, 'montar a folha não muda nada');
  assert.ok(antes);
});

test('item de alguns dias da semana só entra se um deles cai no período', () => {
  const { s, nina } = casa(), semana = new Date(`${mais(3)}T12:00:00Z`).getUTCDay();
  s().addRotinaDoBicho(nina, { tipo: 'escovar', vezes: 1, dias: [semana] });
  const linhas = papel => papel.secoes.flatMap(item => item.linhas).filter(linha => linha.startsWith('Escovar'));
  assert.equal(linhas(folha(s)).length, 1);
  assert.equal(linhas(folha(s, { de: mais(1), ate: mais(2) })).length, 0);
});

test('plantas: os dias de regar seguem o ritmo, a úmida espera e a atrasada começa no primeiro dia', () => {
  assert.deepEqual(lib.diasDeRegar(planta(), [], HOJE, mais(1), mais(7)), [mais(3), mais(6)]);
  assert.deepEqual(lib.diasDeRegar(planta({ rega: { cadaDias: 2 } }), [], HOJE, mais(5), mais(9)), [mais(6), mais(8)], 'antes da ida, quem rega é a pessoa');
  assert.deepEqual(lib.diasDeRegar(planta({ ultimaRega: mais(-10) }), [], HOJE, HOJE, mais(4)), [HOJE, mais(3)]);
  const umida = [{ id: 'x', kind: 'rega', paiId: 'p1', dia: HOJE, resposta: 'umida', voltarEm: mais(2) }];
  assert.deepEqual(lib.diasDeRegar(planta({ ultimaRega: mais(-10) }), umida, HOJE, HOJE, mais(4)), [mais(2)]);
});

test('plantas na folha: a guardada fica fora e a que faz mal aos bichos da folha avisa', () => {
  const { s } = casa(), jardim = [planta({ especie: 'jiboia' }), planta({ id: 'p2', nome: 'Antiga', guardada: true })];
  const linhas = extra => lib.folhaDaAusencia({ bichos: bichos(s), de: mais(1), ate: mais(4), hoje: HOJE, plantas: true, veterinario: true, ...extra }, { ...fonte(s), jardim, regas: [] }).secoes.find(item => item.titulo === 'Plantas')?.linhas;
  assert.deepEqual(linhas(), [`Jiboia (Sala): regar em ${curta(mais(3))}; deixar longe dos bichos, faz mal a eles`]);
  assert.deepEqual(linhas({ bichos: [] }), [`Jiboia (Sala): regar em ${curta(mais(3))}`]);
  assert.equal(linhas({ plantas: false }), undefined);
});

test('o período: ida no passado, volta antes da ida e longo demais', () => {
  assert.equal(lib.erroDoPeriodo(HOJE, HOJE, HOJE), '');
  assert.match(lib.erroDoPeriodo('', HOJE, HOJE), /Escolha/);
  assert.match(lib.erroDoPeriodo(mais(-1), HOJE, HOJE), /já passou/);
  assert.match(lib.erroDoPeriodo(mais(2), mais(1), HOJE), /depois da ida/);
  assert.match(lib.erroDoPeriodo(HOJE, mais(200), HOJE), /até 90 dias/);
});

test('o resumo da consulta: só o anotado, a última dose de cada vacina, sem julgar', () => {
  const { s, nina } = casa();
  s().addVacina(nina, { nome: 'V4', dia: mais(-400), lote: 'velho' });
  s().addVacina(nina, { nome: 'v4', dia: mais(-30), lote: 'B2' });
  s().addVacina(nina, { nome: 'Só marcada', proxima: mais(9) });
  for (const [dias, gramas] of [[-60, 3800], [-1, 4200]]) s().registrarPeso(nina, gramas, mais(dias));
  s().addConsulta(nina, { dia: mais(-15), motivo: 'Alergia', aconteceu: true, nota: 'Trocar a ração\nVoltar em um mês' });
  s().addRotinaDoBicho(nina, { tipo: 'remedio', titulo: 'Gotas', vezes: 2 });
  const papel = lib.resumoDaConsulta(bichos(s)[0], fonte(s), HOJE, 'Coça a orelha'), de = titulo => papel.secoes.find(item => item.titulo === titulo)?.linhas;
  assert.deepEqual(de('O que notei'), ['Coça a orelha']);
  assert.deepEqual(de('Peso'), [`${inteira(mais(-1))}: 4,2 kg`, `${inteira(mais(-60))}: 3,8 kg`]);
  assert.deepEqual(de('Última dose de cada vacina'), [`v4: ${inteira(mais(-30))}, lote B2`]);
  assert.deepEqual(de('Remédios agora'), ['Gotas, 2 vezes ao dia, todos os dias']);
  assert.deepEqual(de('Últimas consultas'), [`${inteira(mais(-15))}: Alergia. Trocar a ração Voltar em um mês`]);
  assert.equal(de('Rotina'), undefined, 'seção vazia não aparece');
  assert.doesNotMatch(lib.papelEmTexto(papel), /atras|falta|venc|R\$/i);
});

test('vacinas: a referência reconhece o que foi anotado, não inventa e não vale para outras espécies', () => {
  const { s, nina } = casa(), acha = (especie, id, nome) => lib.VACINAS[especie].find(item => item.id === id).acha.test(nome);
  assert.deepEqual(Object.keys(lib.VACINAS), ['cachorro', 'gato']);
  for (const nome of ['v10', 'v 8', 'decupla', 'polivalente']) assert.ok(acha('cachorro', 'polivalente', nome), nome);
  assert.ok(acha('gato', 'raiva', 'antirrabica') && acha('gato', 'polivalente', 'quintupla'));
  assert.ok(!acha('gato', 'polivalente', 'v10') && !acha('cachorro', 'polivalente', 'antirrabica'));
  const raiva = lib.VACINAS.gato.find(item => item.id === 'raiva');
  assert.equal(lib.doseAnotada(raiva, s().bestiarioRegistros, nina), undefined);
  s().addVacina(nina, { nome: 'Antirrábica', dia: mais(-5) });
  assert.equal(lib.doseAnotada(raiva, s().bestiarioRegistros, nina).dia, mais(-5));
  assert.deepEqual(lib.nomesDeVacina('gato', s().bestiarioRegistros, nina), ['Antirrábica', 'V3', 'V4', 'V5', 'FeLV']);
  assert.deepEqual(lib.nomesDeVacina('ave', [], nina), []);
});
