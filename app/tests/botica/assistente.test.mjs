import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { fixture } from '../cycles/load-store.mjs';
import { loadComponent } from '../elemental/load-component.mjs';

const lib = loadComponent('src/lib/botica/itens.ts');
const as = loadComponent('src/lib/botica/assistente.ts');
const require = createRequire(import.meta.url);

test('tipos: a lista do assistente tem os 20 tipos pedidos, todos cadastráveis, e as formas antigas continuam válidas', () => {
  assert.equal(lib.ORDEM_DAS_FORMAS.length, 20);
  assert.equal(new Set(lib.ORDEM_DAS_FORMAS).size, 20);
  for (const valor of lib.ORDEM_DAS_FORMAS) assert.ok(lib.FORMAS.some(f => f.valor === valor), valor);
  for (const antiga of ['shampoo', 'sache', 'colirio']) {
    assert.ok(lib.FORMAS.some(f => f.valor === antiga && f.legado), `${antiga} segue válida para quem já tem`);
    assert.ok(!lib.ORDEM_DAS_FORMAS.includes(antiga));
  }
  // unidade no singular e no plural das formas novas
  assert.equal(lib.unidadeDe('capsula_gel', 1), 'cápsula de gel');
  assert.equal(lib.unidadeDe('capsula_gel', 2), 'cápsulas de gel');
  assert.equal(lib.unidadeDe('supositorio', 3), 'supositórios');
  assert.equal(lib.formaDe('aparelho').contavel, false);
  assert.equal(lib.formaDe('goma').contavel, true);
  // o item salva com cada forma nova
  const base = { nome: 'X', categoria: 'remedio', necessario: false, inicio: '2026-12-06', horarios: [{ hora: '08:00', dose: 1 }], recurrenceType: 'DAILY', recurrenceConfig: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] } };
  for (const forma of lib.ORDEM_DAS_FORMAS) assert.doesNotThrow(() => lib.validarItem({ ...base, forma }, () => 'id'), forma);
});

test('etapas: "quando necessário" não tem horários e cada tela valida só o que mostra', () => {
  const r = as.rascunhoNovo();
  assert.deepEqual(as.etapasDe(r).map(e => e.id), ['tipo', 'nome', 'aparencia', 'frequencia', 'horarios', 'estoque', 'revisar']);
  assert.ok(!as.etapasDe({ necessario: true }).some(e => e.id === 'horarios'));
  assert.deepEqual(as.etapasDe(r, true).map(e => e.id), ['tipo', 'nome', 'horarios'], 'cadastro rápido: só o essencial');
  assert.deepEqual(as.etapasDe({ necessario: true }, true).map(e => e.id), ['tipo', 'nome']);
  assert.equal(as.validarEtapa('revisar', { ...r, nome: 'Vitamina D' }), null, 'os padrões do cadastro rápido já formam um item válido');
  assert.match(as.validarEtapa('nome', r), /nome/i, 'sem nome não passa da tela do nome');
  assert.equal(as.validarEtapa('nome', { ...r, nome: 'Vitamina D' }), null);
  assert.equal(as.validarEtapa('tipo', r), null);
  assert.equal(as.validarEtapa('aparencia', r), null);
  // horários: iguais, dose fora do passo
  assert.match(as.validarEtapa('horarios', { ...r, horarios: [{ hora: '08:00', dose: '1' }, { hora: '08:00', dose: '1' }] }), /iguais/);
  assert.match(as.validarEtapa('horarios', { ...r, horarios: [{ hora: '08:00', dose: '0,3' }] }), /múltiplo/);
  assert.equal(as.validarEtapa('horarios', { ...r, horarios: [{ hora: '08:00', dose: '0,5' }] }), null);
  // frequência: fim antes do início; semanal sem dias
  assert.match(as.validarEtapa('frequencia', { ...r, fim: '2000-01-01' }), /final/);
  assert.ok(as.validarEtapa('frequencia', { ...r, agenda: { type: 'WEEKLY', config: { daysOfWeek: [] } } }));
  assert.equal(as.validarEtapa('frequencia', { ...r, necessario: true, fim: '2000-01-01' }), null);
  // estoque
  assert.ok(as.validarEtapa('estoque', { ...r, estoque: 'abc' }));
  assert.ok(as.validarEtapa('estoque', { ...r, estoque: '-2' }));
  assert.equal(as.validarEtapa('estoque', { ...r, estoque: '30' }), null);
  assert.equal(as.validarEtapa('estoque', { ...r, estoque: '' }), null);
  assert.ok(as.validarEtapa('estoque', { ...r, avisoDias: '0' }));
  assert.equal(as.validarEtapa('estoque', { ...r, avisoDias: '0', lembrar: false }), null, 'sem lembrete, os dias não importam');
  // revisão pega o que sobrou
  assert.ok(as.validarEtapa('revisar', r), 'sem nome, a revisão não deixa salvar');
  assert.equal(as.validarEtapa('revisar', { ...r, nome: 'Vitamina D' }), null);
});

test('estoque no cadastro: item novo vira compra, edição lança só a diferença, forma não contável não lança', () => {
  const r = { ...as.rascunhoNovo(), nome: 'Ômega', forma: 'capsula_gel' };
  assert.equal(as.movimentoDeEstoque(r, true), null, 'vazio não lança nada');
  assert.deepEqual(as.movimentoDeEstoque({ ...r, estoque: '30' }, true), { tipo: 'compra', quantidade: 30 });
  assert.equal(as.movimentoDeEstoque({ ...r, estoque: '0' }, true), null);
  assert.deepEqual(as.movimentoDeEstoque({ ...r, estoque: '25', estoqueBase: 30 }, false), { tipo: 'ajuste', quantidade: -5 });
  assert.deepEqual(as.movimentoDeEstoque({ ...r, estoque: '12,5', estoqueBase: 10 }, false), { tipo: 'ajuste', quantidade: 2.5 });
  assert.equal(as.movimentoDeEstoque({ ...r, estoque: '30', estoqueBase: 30 }, false), null, 'igual ao que já era');
  assert.equal(as.movimentoDeEstoque({ ...r, forma: 'pomada', estoque: '30' }, true), null, 'pomada não conta unidades');
});

test('rascunho de um item existente traz o estoque e o lembrete, e entradaDe guarda o lembrete desligado', () => {
  const { store } = fixture();
  const novo = { ...as.rascunhoNovo(), nome: 'Ômega', forma: 'capsula_gel', lembrar: false };
  const salvo = store.getState().saveBoticaItem(as.entradaDe(novo));
  assert.equal(salvo.lembrarReabastecer, false);
  const ligado = store.getState().saveBoticaItem(as.entradaDe({ ...novo, nome: 'Outro', lembrar: true }));
  assert.equal('lembrarReabastecer' in ligado, false, 'ligado é o padrão e não ocupa espaço');
  const r = as.rascunhoDe(salvo, 12, true);
  assert.equal(r.lembrar, false); assert.equal(r.estoque, '12'); assert.equal(r.estoqueBase, 12);
  assert.equal(as.rascunhoDe(salvo, 12, false).estoque, '', 'sem compras registradas o campo começa vazio');
  assert.equal(as.rascunhoDe(salvo, null, false).estoqueBase, null);
});

test('lembrete desligado: sem aviso de reposição no estoque nem no frasco, mesmo com pouco', () => {
  const base = { id: 'i', nome: 'A', forma: 'capsula', categoria: 'remedio', necessario: false, horarios: [{ id: 'h', hora: '08:00', dose: 1 }], recurrenceType: 'DAILY', recurrenceConfig: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] }, avisoDias: 7 };
  assert.equal(lib.situacaoDoEstoque(base, 3).avisar, true);
  assert.equal(lib.situacaoDoEstoque({ ...base, lembrarReabastecer: false }, 3).avisar, false);
  const frascos = [{ id: 'f1', itemId: 'i', abertoEm: '2026-11-01', acabouEm: '2026-11-11', recordedAt: 'x' }, { id: 'f2', itemId: 'i', abertoEm: '2026-11-20', recordedAt: 'x' }];
  const ligado = lib.previsaoDoFrasco(base, { frascos }, '2026-11-27');
  assert.equal(ligado.avisar, true);
  assert.equal(lib.previsaoDoFrasco({ ...base, lembrarReabastecer: false }, { frascos }, '2026-11-27').avisar, false);
});

test('assistente desenhado: cada tela aparece e a revisão lista o item com o botão de editar cada parte', () => {
  const { AssistenteItem } = loadComponent('src/components/botica/AssistenteItem.tsx');
  const { renderToStaticMarkup } = require('react-dom/server');
  const React = require('react');
  const noop = () => {};
  const html = renderToStaticMarkup(React.createElement(AssistenteItem, { rascunho: as.rascunhoNovo(), editando: false, aoMudar: noop, aoSalvar: noop, aoCancelar: noop }));
  assert.match(html, /Etapa 1 de 3/, 'item novo começa no cadastro rápido');
  const edicao = renderToStaticMarkup(React.createElement(AssistenteItem, { rascunho: as.rascunhoNovo(), editando: true, aoMudar: noop, aoSalvar: noop, aoCancelar: noop }));
  assert.match(edicao, /Etapa 1 de 7/, 'editar mostra todas as telas');
  assert.match(html, /role="radiogroup"[^>]*aria-label="Tipo do item"/);
  for (const rotulo of ['Cápsula de gel', 'Tópico', 'Aparelho', 'Espuma', 'Goma', 'Loção', 'Pomada', 'Supositório', 'Outro']) assert.ok(html.includes(rotulo), rotulo);
  assert.match(html, /role="progressbar"[^>]*aria-valuenow="1"/);
  assert.match(html, /Cancelar/);
});

test('o verbo da dose acompanha o tipo do item', () => {
  const { verboDe } = lib;
  assert.equal(verboDe('comprimido').eu, 'Tomei');
  assert.equal(verboDe('pomada').eu, 'Apliquei');
  assert.equal(verboDe('adesivo').eu, 'Apliquei');
  assert.equal(verboDe('aparelho').eu, 'Usei');
  assert.equal(verboDe('spray').eu, 'Usei');
});

test('concentração: número e unidade na tela, um texto só na gravação, e o texto antigo não se perde', () => {
  const c = loadComponent('src/lib/botica/concentracao.ts');
  assert.deepEqual({ ...c.separarConcentracao('500 mg') }, { valor: '500', unidade: 'mg' });
  assert.deepEqual({ ...c.separarConcentracao('2%') }, { valor: '2', unidade: '%' });
  assert.deepEqual({ ...c.separarConcentracao('2,5MG/ML') }, { valor: '2,5', unidade: 'mg/ml' });
  for (const livre of ['500', 'forte', '875 mg + 125 mg']) assert.deepEqual({ ...c.separarConcentracao(livre) }, { valor: livre, unidade: '' });
  assert.equal(c.juntarConcentracao({ valor: '5,', unidade: 'mg' }), '5, mg');
  assert.equal(c.separarConcentracao('5, mg').valor, '5,');
  assert.equal(c.juntarConcentracao({ valor: '2', unidade: '%' }), '2%');
  assert.equal(c.juntarConcentracao({ valor: '', unidade: 'mg' }), '');
  assert.equal(c.juntarConcentracao({ valor: 'abc', unidade: 'mg' }), '');
});
