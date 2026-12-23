import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase } from '../backup/load-account-db.mjs';

// Bestiário (ADR-030), fases 2 e 3: fotos e carteirinha, o valor no Cofre, o pedido às Listas e a linha do tempo. Nada disto paga.
const out = await build({ stdin: { contents: `export * from './src/lib/bestiario/tipos'; export * from './src/lib/bestiario/memoria'; export * from './src/lib/bestiario/foto';
  export { recordsFaithfully } from './src/lib/sync/records'; export { encodeCore, decodeCore } from './src/lib/domain/format2'; export { dailyDateKey } from './src/lib/cycles/daily-tracking';
  export { seloDaOrigem, corredorDaOrigem } from './src/lib/listas/origens'; export { retratoDoItem } from './src/lib/listas/retratos';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports;
const plain = value => JSON.parse(JSON.stringify(value));

const HOJE = lib.dailyDateKey(new Date());
const mais = dias => { const d = new Date(`${HOJE}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + dias); return d.toISOString().slice(0, 10); };
const FOTO = n => `foto:conta/${n}.jpg`;
const bestiario = (f = fixture()) => { const s = () => f.core.getState(); return { f, s, nina: s().addBicho({ apelido: 'Nina', especie: 'gato' }) }; };
const deVerdade = (s, id) => lib.bichosDe(s().lacosItens, s().bestiarioItens).find(bicho => bicho.id === id);
const pontos = s => [s().user.totalScore, s().user.xp_water];

test('fotos: a mais nova do bicho é o retrato, a carteirinha fica separada e nada paga', () => {
  const { s, nina } = bestiario(), antes = pontos(s);
  assert.throws(() => s().addFotoDoBicho(nina, { foto: 'https://x/a.jpg', de: 'bicho' }), /inválida/);
  assert.throws(() => s().addFotoDoBicho(nina, { foto: FOTO(1), de: 'bicho', dia: mais(1) }), /futuro/);
  assert.throws(() => s().addFotoDoBicho('nao-existe', { foto: FOTO(1), de: 'bicho' }), /não encontrado/);
  s().addFotoDoBicho(nina, { foto: FOTO(2), de: 'bicho' });
  const velha = s().addFotoDoBicho(nina, { foto: FOTO(1), de: 'bicho', dia: mais(-90), nota: ' filhote ' });
  s().addFotoDoBicho(nina, { foto: FOTO(3), de: 'carteirinha' });
  assert.deepEqual(lib.fotosDoBicho(s().bestiarioRegistros, nina, 'bicho').map(item => [item.foto, item.nota]), [[FOTO(1), 'filhote'], [FOTO(2), undefined]]);
  assert.equal(lib.retratoDoBicho(s().bestiarioRegistros, nina), FOTO(2));
  s().updateFotoDoBicho(velha.id, { dia: mais(-80), nota: '' });
  const [agora] = lib.fotosDoBicho(s().bestiarioRegistros, nina, 'bicho');
  assert.deepEqual([agora.dia, agora.foto, 'nota' in agora], [mais(-80), FOTO(1), false]);
  assert.deepEqual(plain(s().removerFotoDoBicho(velha.id)), [FOTO(1)]);
  assert.deepEqual(plain(lib.arquivosDosBichos(s().bestiarioRegistros, nina)).sort(), [FOTO(2), FOTO(3)]);
  assert.deepEqual(pontos(s), antes);
});

test('o bicho guardado ainda recebe fotos; apagar o bicho leva os registros delas, e só os dele', () => {
  const { s, nina } = bestiario(), rex = s().addBicho({ apelido: 'Rex' });
  s().guardarBicho(nina, true);
  s().addFotoDoBicho(nina, { foto: FOTO(1), de: 'bicho' });
  s().addFotoDoBicho(rex, { foto: FOTO(2), de: 'bicho' });
  s().removerBicho(nina);
  assert.deepEqual(plain(lib.arquivosDosBichos(s().bestiarioRegistros)), [FOTO(2)]);
});

test('Cofre: vacina e consulta vão uma vez só, com o dia delas; depois o valor se acerta lá', () => {
  const { s, nina } = bestiario(), antes = pontos(s);
  s().addVacina(nina, { nome: 'V4', dia: mais(-2), valor: 9000, proxima: mais(300) });
  const marcada = s().addConsulta(nina, { dia: mais(3), motivo: 'Retorno', aconteceu: false, valor: 15000 });
  const [vacina] = s().bestiarioRegistros;
  assert.throws(() => s().lancarDaSaudeNoCofre(marcada.id), /acontecido/);
  const id = s().lancarDaSaudeNoCofre(vacina.id), gasto = s().cofreLancamentos.find(item => item.id === id);
  assert.deepEqual([gasto.kind, gasto.valor, gasto.dia, gasto.descricao], ['out', 9000, mais(-2), 'Vacina V4 · Nina']);
  assert.throws(() => s().lancarDaSaudeNoCofre(vacina.id), /já está/);
  assert.throws(() => s().updateVacina(vacina.id, { nome: 'V4', dia: mais(-2), valor: 100, proxima: mais(300) }), /acerte lá/);
  s().updateVacina(vacina.id, { nome: 'V4', dia: mais(-2), valor: 9000, lote: 'A1', proxima: mais(300) });
  assert.deepEqual([s().bestiarioRegistros[0].noCofre, s().bestiarioRegistros[0].lote], [id, 'A1'], 'editar o resto não solta o lançamento');
  s().addVacina(nina, { nome: 'Raiva', dia: HOJE });
  assert.throws(() => s().lancarDaSaudeNoCofre(s().bestiarioRegistros.find(item => item.nome === 'Raiva').id), /não tem valor/);
  assert.equal(s().cofreLancamentos.length, 1);
  assert.deepEqual(pontos(s), antes);
});

test('Cofre: o gasto do cuidado vai direto, sem cópia aqui', () => {
  const { s, nina } = bestiario(), [banho] = s().addCuidadoDoBicho([nina], { titulo: 'Banho', cadaDias: 30 });
  assert.throws(() => s().lancarCuidadoNoCofre(banho.id, 0), /válido/);
  assert.throws(() => s().lancarCuidadoNoCofre(banho.id, Number.NaN), /válido/);
  s().lancarCuidadoNoCofre(banho.id, 6500, mais(-1));
  assert.deepEqual(s().cofreLancamentos.map(item => [item.valor, item.dia, item.descricao]), [[6500, mais(-1), 'Banho · Nina']]);
  assert.deepEqual(plain(s().bestiarioItens.find(item => item.id === banho.id)), plain(banho));
});

test('Listas: o pedido é escrito, vai para o corredor Pet e não se repete', () => {
  const { s } = bestiario(), origem = { modulo: 'bestiario' };
  assert.throws(() => s().pedirNaLista(origem, ' '), /Escreva/);
  assert.equal(s().pedirNaLista(origem, 'Ração de frango').jaEstava, false);
  assert.equal(s().pedirNaLista(origem, 'ração de frango').jaEstava, true);
  s().pedirNaLista(origem, 'Shampoo do Rex');
  const itens = s().listasItens.filter(item => item.kind === 'item');
  assert.deepEqual(itens.map(item => [item.nome, item.corredor]), [['Ração de frango', 'pet'], ['Shampoo do Rex', 'pet']]);
  assert.equal(lib.seloDaOrigem({ moradaItens: [] }, itens[0]), 'Do Bestiário');
});

test('a linha do tempo junta fotos, saúde e as lembranças do Laços, só com o que já aconteceu', () => {
  const { s, nina } = bestiario();
  s().updateBicho(nina, { apelido: 'Nina', nascimento: { dia: 3, mes: 5, ano: 2021 }, chegada: { dia: 1, mes: 8 } });
  s().addFotoDoBicho(nina, { foto: FOTO(1), de: 'bicho', dia: mais(-10), nota: 'Na janela' });
  s().addFotoDoBicho(nina, { foto: FOTO(2), de: 'carteirinha', dia: mais(-10) });
  s().addVacina(nina, { nome: 'V4', dia: mais(-20), proxima: mais(300) });
  s().addVacina(nina, { nome: 'Raiva', proxima: mais(5) });
  s().addConsulta(nina, { dia: mais(4), motivo: 'Retorno', aconteceu: false });
  s().addConsulta(nina, { dia: mais(-30), motivo: 'Dor de ouvido', aconteceu: true, nota: 'Passou' });
  for (const [dia, gramas] of [[-40, 4000], [-35, 4000], [-5, 4300]]) s().registrarPeso(nina, gramas, mais(dia));
  const momento = (id, dia, extra) => ({ id, kind: 'momento', tipo: 'viagem', situacao: 'aconteceu', dia: mais(dia), pessoas: [nina], ...extra });
  const momentos = [momento('praia', -3, { lugar: 'Praia' }), momento('plano', -1, { situacao: 'combinado' }), momento('outro', -2, { pessoas: ['ana'] })];
  const historia = lib.linhaDoTempo(deVerdade(s, nina), s().bestiarioRegistros, momentos, HOJE);
  assert.deepEqual(plain(historia.map(item => item.titulo)), ['Viagem', 'Peso: 4,3 kg', 'Na janela', 'Vacina V4', 'Dor de ouvido', 'Peso: 4 kg', 'Nasceu']);
  assert.deepEqual([historia[0].momentoId, historia[0].detalhe, historia[2].foto], ['praia', 'Praia', FOTO(1)]);
  assert.equal(historia.at(-1).dia, '2021-05-03');
});

test('cópias e sincronização levam o registro da foto', () => {
  const { f, s, nina } = bestiario();
  s().addFotoDoBicho(nina, { foto: FOTO(1), de: 'carteirinha' });
  const core = lib.encodeCore(plain(f.core.persist.getOptions().partialize(s()))), fitness = plain(f.fitness.persist.getOptions().partialize(f.fitness.getState()));
  assert.deepEqual(plain(lib.decodeCore(plain(core)).bestiarioRegistros), plain(s().bestiarioRegistros));
  assert.deepEqual(lib.recordsFaithfully({ core, fitness }).filter(linha => linha.table === 'pet_records').map(linha => [linha.kind, linha.parentId]), [['foto', nina]]);
});

test('arquivos: pasta da conta, nome sorteado, endereço guardado por um tempo, e só apaga foto', async () => {
  const chamadas = [];
  const cliente = { storage: { from: nome => ({
    upload: async (_caminho, _foto, opcoes) => { chamadas.push(['upload', nome, opcoes.contentType]); return { error: null }; },
    createSignedUrl: async caminho => { chamadas.push(['url', nome]); return { data: { signedUrl: `https://x/${caminho}` } }; },
    remove: async caminhos => { chamadas.push(['remove', nome, caminhos]); return { data: caminhos, error: null }; },
    list: async () => ({ data: [], error: null }),
  }) } };
  const foto = await lib.enviarFotoDoBicho(cliente, 'u1', new Blob(['x']));
  assert.match(foto, /^foto:u1\/[0-9a-f-]{36}\.jpg$/);
  assert.equal(await lib.urlDaFotoDoBicho(cliente, foto, 0), `https://x/${foto.slice(5)}`);
  await lib.urlDaFotoDoBicho(cliente, foto, 1000);
  assert.equal(chamadas.filter(([oque]) => oque === 'url').length, 1, 'não pede de novo');
  await lib.urlDaFotoDoBicho(cliente, foto, 3_600_000);
  assert.equal(chamadas.filter(([oque]) => oque === 'url').length, 2, 'vencido, renova');
  await lib.apagarFotosDosBichos(cliente, [foto, 'morada:u1/nota.pdf']);
  assert.deepEqual(chamadas.at(-1), ['remove', 'bichos', [foto.slice(5)]]);
  await lib.apagarFotosDosBichosDaConta(cliente, 'u1');
});

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });
test('o servidor: espaço privado `bichos` só da própria conta, e `pet_records` aceita `foto` além dos tipos que já tinha', async () => {
  const { rows: [balde] } = await db.query(`select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'bichos'`);
  assert.deepEqual([balde.public, Number(balde.file_size_limit), balde.allowed_mime_types], [false, 1048576, ['image/jpeg']]);
  const { rows } = await db.query(`select polname from pg_policy where polname like 'bichos_%' order by polname`);
  assert.deepEqual(rows.map(linha => linha.polname), ['bichos_apagar_as_proprias', 'bichos_enviar_as_proprias', 'bichos_ver_as_proprias']);
  const { rows: [regra] } = await db.query(`select pg_get_constraintdef(oid) as texto from pg_constraint where conname = 'pet_records_kind_check'`);
  for (const kind of ['feito', 'vacina', 'consulta', 'peso', 'foto']) assert.match(regra.texto, new RegExp(`'${kind}'`));
});
