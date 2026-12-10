import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Caldeirão (ADR-011), fases 2 e 3: receitas, refeições salvas, código de barras, a IA (do app e da função), o mês,
// os cruzamentos e a exportação. Nada aqui muda pontos.
const empacotar = async conteudo => {
  const out = await build({ stdin: { contents: conteudo, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false,
    alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent', define: { 'import.meta': '{}' } });
  const mod = { exports: {} };
  new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
  return mod.exports;
};
const c = await empacotar(`export * from './src/lib/alimentacao/receitas'; export * from './src/lib/alimentacao/codigo'; export * from './src/lib/alimentacao/ia';
  export * from './src/lib/alimentacao/padroes'; export * from './src/lib/alimentacao/dia'; export { chaveDoDia, diasAntes } from './src/lib/repouso/noites';`);
const funcao = await empacotar(`export * from './supabase/functions/caldeirao-ler/index';`);

const nutri = (kcal, extra = {}) => ({ kcal, carbo: 0, acucares: null, acucaresAdicionados: null, proteina: 0, gordura: 0, saturadas: null, trans: null, fibra: 0, sodio: 0, ...extra });
const alimento = (id, nome, kcal, extra) => ({ id, nome, base: 'g', medidas: [], ...nutri(kcal, extra) });
const ha = dias => c.diasAntes(new Date(), dias);
const dia = dias => c.chaveDoDia(ha(dias));

test('receita: por 100 g pelo peso pronto, porção, e nutriente que falta num ingrediente fica sem valor', () => {
  const ingredientes = [
    { alimentoId: 'a', nome: 'Arroz', gramas: 200, por100: nutri(100, { proteina: 2 }) },
    { alimentoId: 'b', nome: 'Frango', gramas: 100, por100: nutri(200, { proteina: 30, fibra: null }) },
  ];
  const sem = c.montarReceita({ nome: 'Marmita', ingredientes }, 'r1');
  assert.deepEqual([sem.kcal, sem.proteina, sem.fibra, sem.medidas], [133.3, 11.3, null, []], '400 kcal em 300 g');
  const com = c.montarReceita({ nome: 'Marmita', ingredientes, rendimentoG: 400, porcoes: 2 }, 'r1');
  assert.deepEqual([com.kcal, com.medidas, com.receita.ingredientes.length], [100, [{ nome: '1 porção', quantidade: 200 }], 2]);
  assert.throws(() => c.montarReceita({ nome: 'x', ingredientes: [] }, 'r'), /ingrediente/);
  assert.throws(() => c.montarReceita({ nome: 'x', ingredientes, rendimentoG: 10 }, 'r'), /pequeno demais/);
});

test('na conta: a receita entra na despensa e a refeição salva lança tudo num toque, sem mudar os pontos por item', () => {
  const f = fixture(), s = () => f.core.getState();
  const receita = s().saveRecipe({ nome: 'Vitamina', ingredientes: [{ alimentoId: 'a', nome: 'Leite', gramas: 200, por100: nutri(60) }] });
  assert.equal(s().pantryFoods[0].id, receita.id);
  s().addFood({ dia: dia(0), refeicaoId: 'cafe' }, receita, 'receita', { quantidade: 200 });
  s().addQuickFood({ dia: dia(0), refeicaoId: 'cafe' }, { kcal: 300, nome: 'Pão' });
  s().saveSavedMeal('Meu café', s().foodEntries.map(item => item.id));
  const salva = s().alimentacaoSettings().salvas[0];
  assert.deepEqual([salva.nome, salva.itens.map(item => item.nome)], ['Meu café', ['Vitamina', 'Pão']]);
  s().addSavedMeal(salva.id, { dia: dia(1), refeicaoId: 'cafe' });
  assert.equal(s().foodEntries.filter(item => item.dia === dia(1)).length, 2);
  assert.equal(new Set(s().foodEntries.map(item => item.id)).size, 4);
  s().removeSavedMeal(salva.id);
  assert.deepEqual(s().alimentacaoSettings().salvas, []);
});

test('código de barras: só código de produto válido, e a base aberta vira cadastro (sódio em mg, impossível em branco)', async () => {
  assert.equal(c.codigoDeProduto('789 1000100103'), '7891000100103');
  assert.equal(c.codigoDeProduto('7891000100104'), null, 'dígito verificador errado');
  assert.equal(c.codigoDeProduto('arroz'), null);
  const resposta = { product: { product_name_pt: 'Leite condensado', brands: 'Nestlé, Moça', serving_quantity: 20, serving_size: '20 g',
    nutriments: { 'energy-kcal_100g': 325, carbohydrates_100g: 55, proteins_100g: 7, fat_100g: 8, sodium_100g: 0.12, fiber_100g: 500 } } };
  const pedidos = [];
  const buscar = async url => { pedidos.push(url); return { ok: true, status: 200, json: async () => resposta }; };
  const { situacao, alimento: lido } = await c.consultarCodigo('7891000100103', buscar);
  assert.deepEqual([situacao, lido.nome, lido.marca, lido.kcal, lido.sodio, lido.fibra, lido.acucares, lido.codigo],
    ['achou', 'Leite condensado', 'Nestlé', 325, 120, null, null, '7891000100103']);
  assert.match(pedidos[0], /openfoodfacts\.org\/api\/v2\/product\/7891000100103\.json\?fields=/);
  assert.equal((await c.consultarCodigo('x', async () => ({ ok: false, status: 404 }))).situacao, 'nao_achou');
  assert.equal((await c.consultarCodigo('x', async () => { throw new Error('offline'); })).situacao, 'falhou');
});

test('o que a IA devolve é conferido: rótulo sem calorias não preenche, e a descrição só casa com a despensa e a tabela', () => {
  assert.equal(c.doRotulo({ legivel: false, kcal: 100 }), null);
  assert.equal(c.doRotulo({ kcal: 5000 }), null);
  const rotulo = c.doRotulo({ legivel: true, base: 'ml', kcal: 60, proteina: 3, sodio: 50, gordura: 'muita', porcao: 200, medidaCaseira: '1 copo' });
  assert.deepEqual([rotulo.base, rotulo.kcal, rotulo.gordura, rotulo.medidas], ['ml', 60, null, [{ nome: '1 copo', quantidade: 200 }]]);
  const fontes = [alimento('p1', 'Pão, trigo, francês', 300), alimento('o1', 'Ovo, de galinha, inteiro, cozido', 146)];
  const itens = c.daDescricao({ itens: [{ nome: 'ovo cozido', gramas: 100, dito: '2 ovos', kcal: 9999 }, { nome: 'pão francês', gramas: null, dito: '1 pão' }, { nome: 'jiló frito', gramas: 80, dito: 'jiló' }] }, fontes);
  assert.deepEqual(itens.map(item => [item.opcoes[0]?.id, item.gramas]), [['o1', 100], ['p1', null], [undefined, 80]]);
  assert.deepEqual(c.daDescricao({ itens: 'x' }, fontes), []);
});

const ambiente = { ASSISTANT_ALLOWED_ORIGINS: 'http://localhost:5173', SUPABASE_URL: 'https://auth.example.test', SUPABASE_ANON_KEY: 'publica', GEMINI_API_KEY: 'chave-de-teste' };
const preparar = (provedor, env = {}) => {
  const chamadas = [], auditoria = [];
  const handler = funcao.createHandler({
    env: nome => ({ ...ambiente, ...env })[nome], now: () => 1000, audit: evento => auditoria.push(evento),
    fetch: async (url, init) => {
      chamadas.push({ url: String(url), init });
      return String(url).includes('/auth/v1/user') ? Response.json({ id: 'u1' }) : provedor();
    },
  });
  return { handler, chamadas, auditoria };
};
const pedir = (corpo, headers = {}) => new Request('http://localhost/caldeirao-ler', {
  method: 'POST', body: JSON.stringify(corpo),
  headers: { authorization: 'Bearer token-de-teste', origin: 'http://localhost:5173', 'content-type': 'application/json', ...headers },
});
const refeicao = { tarefa: 'refeicao', texto: '2 ovos secretos', consent: true };
const respondeu = () => Response.json({ steps: [{ type: 'model_output', content: [{ type: 'text', text: '{"itens":[]}' }] }] });

test('função da IA: sem chave, sem consentimento, sem login ou de outra origem, nada vai para o Google', async () => {
  for (const [pedido, env, status] of [
    [pedir(refeicao), { GEMINI_API_KEY: '' }, 503],
    [pedir(refeicao, { authorization: '' }), {}, 401],
    [pedir(refeicao, { origin: 'https://outro.example' }), {}, 403],
    [pedir({ ...refeicao, consent: false }), {}, 400],
    [pedir({ tarefa: 'rotulo', imagem: 'data:abc', tipo: 'image/jpeg', consent: true }), {}, 400],
  ]) {
    const f = preparar(respondeu, env);
    assert.equal((await f.handler(pedido)).status, status);
    assert.ok(!f.chamadas.some(item => item.url.includes('googleapis')));
  }
});

test('função da IA: pede sem guardar, devolve o lido e não registra o conteúdo', async () => {
  const f = preparar(respondeu);
  const resposta = await f.handler(pedir(refeicao));
  assert.deepEqual([resposta.status, (await resposta.json()).lido], [200, { itens: [] }]);
  const enviado = JSON.parse(f.chamadas[1].init.body);
  assert.deepEqual([enviado.store, enviado.model, enviado.response_format.mime_type], [false, 'gemini-3.5-flash-lite', 'application/json']);
  assert.ok(!JSON.stringify(enviado).includes('token-de-teste') && !JSON.stringify(enviado).includes('u1'));
  assert.ok(!JSON.stringify(f.auditoria).includes('secretos'));
  const foto = preparar(respondeu);
  await foto.handler(pedir({ tarefa: 'rotulo', imagem: 'aGVsbG8=', tipo: 'image/jpeg', consent: true }));
  assert.deepEqual(JSON.parse(foto.chamadas[1].init.body).input[1], { type: 'image', mime_type: 'image/jpeg', data: 'aGVsbG8=' });
});

test('função da IA: falha do provedor vira erro curto, e há freio por minuto', async () => {
  const limite = await preparar(() => new Response('segredo', { status: 429 })).handler(pedir(refeicao));
  assert.deepEqual([limite.status, (await limite.json()).code], [429, 'provider_limit']);
  const lixo = await preparar(() => Response.json({ steps: [] })).handler(pedir(refeicao));
  assert.equal(lixo.status, 502);
  const f = preparar(respondeu);
  for (let i = 0; i < 6; i += 1) assert.equal((await f.handler(pedir(refeicao))).status, 200);
  assert.equal((await f.handler(pedir(refeicao))).status, 429);
});

const REFEICOES = c.REFEICOES_PADRAO;
let contador = 0;
const rapido = (dias, refeicaoId, kcal, proteina = 10) =>
  c.lancarRapido({ kcal, proteina }, { id: `e${contador += 1}`, dia: dia(dias), refeicaoId, meta: null, criadoEm: ha(dias).toISOString() });
const diaCheio = (dias, kcal, proteina, ceia = false) =>
  ['cafe', 'almoco', 'jantar', ...(ceia ? ['ceia'] : [])].map(id => rapido(dias, id, kcal, proteina));

test('mês e cruzamentos: só dias registrados, com pelo menos 3 de cada lado', () => {
  const lista = [1, 2, 3].flatMap(d => diaCheio(d, 700, 40, true)).concat([4, 5, 6].flatMap(d => diaCheio(d, 500, 20)), [rapido(7, 'cafe', 9000)]);
  const treinos = new Set([1, 2, 3].map(dia));
  const noites = new Map([0, 1, 2].map(d => [dia(d), 360]).concat([3, 4, 5].map(d => [dia(d), 480])));
  const saida = c.cruzamentosDaMesa(lista, REFEICOES, { treinos, noites, humores: new Map() });
  const treino = saida.find(item => item.id === 'treino');
  assert.deepEqual([treino.com.media, treino.com.dias, treino.sem.media, treino.sem.dias], [160, 3, 60, 3], 'o dia pela metade fica de fora');
  const ceia = saida.find(item => item.id === 'ceia');
  assert.deepEqual([ceia.com.media, ceia.sem.media], [360, 480]);
  assert.ok(!saida.some(item => item.id === 'humor'));
  assert.deepEqual(c.cruzamentosDaMesa(diaCheio(1, 700, 40), REFEICOES, { treinos, noites, humores: new Map() }), []);
  const hoje = new Date();
  const celulas = c.mesDe(lista, REFEICOES, ha(1).getFullYear(), ha(1).getMonth()).flat();
  assert.deepEqual([celulas.length % 7, celulas.find(item => item.dia === dia(1)).kcal], [0, 2800]);
  const semanas = c.pesoPorSemana(lista, REFEICOES, [{ measuredAt: ha(2).toISOString(), weightKg: 70 }], hoje);
  assert.deepEqual([semanas.at(-1).peso, semanas.at(-1).dias], [70, 6]);
});

test('exportar: uma linha por lançamento, sem fórmula em planilha e sem o perfil', () => {
  const lista = [{ ...rapido(1, 'almoco', 500), nome: '=CMD("x")' }];
  const csv = c.paraCsv(lista, REFEICOES);
  assert.ok(csv.includes(`${dia(1)},Almoço,"'=CMD(""x"")",rapido,,,,500,10`));
  const json = JSON.parse(c.paraJson(lista, REFEICOES, [alimento('a', 'Aveia', 380)]));
  assert.deepEqual([json.lancamentos.length, json.despensa.length, 'meta' in json.lancamentos[0], 'nascimento' in json], [1, 1, false, false]);
});
