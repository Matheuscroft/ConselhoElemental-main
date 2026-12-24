import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase } from '../backup/load-account-db.mjs';

// Documentos (ADR-033, fase 1): o número não sai da tela, o que já estava em "Para vencer" vale sem mudar, renovar guarda o anterior e nada paga.
const out = await build({ stdin: { contents: `export * from './src/lib/documentos/regras'; export * from './src/lib/documentos/arquivos';
  export { recadosDosDocumentos } from './src/lib/recados/fontes/documentos'; export { recadosDasListas } from './src/lib/recados/fontes/listas'; export { MODULOS_DE_RECADO } from './src/lib/recados/tipos';
  export { FONTES } from './src/lib/recados/fontes'; export { listasDe } from './src/lib/listas/tipos'; export { recordsFaithfully, toRecords } from './src/lib/sync/records'; export { encodeCore, decodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, plain = value => JSON.parse(JSON.stringify(value)), HOJE = '2026-12-24', agora = new Date(2026, 11, 24, 12);
const loja = () => { const f = fixture(); return { f, s: () => f.core.getState() }; };
const pontos = s => { const u = s().user; return [u.xp_earth, u.xp_water, u.xp_fire, u.xp_air, u.totalXP, u.pranaLevel, s().tasks.length, s().habits.length]; };
/** Como a versão anterior gravava. */
const antigo = (id, nome, vence, avisar = 30) => ({ id, kind: 'item', paiId: 'documentos', nome, documento: { vence, avisar }, cadastro: HOJE });

test('só o nome é obrigatório; datas e tipo são conferidos; vazio não é gravado', () => {
  const conferir = entrada => plain(lib.conferirDocumento({ nome: 'Passaporte', ...entrada }, HOJE));
  assert.deepEqual(conferir({ nome: '  Passaporte  ', numero: ' ', orgao: '', emissao: '', vence: '', nota: ' ' }), { nome: 'Passaporte', ficha: {} });
  for (const [entrada, erro] of [[{ nome: ' ' }, /qual é/], [{ emissao: '2027-01-01' }, /futuro/], [{ vence: '2026-02-30' }, /validade de novo/], [{ emissao: '2026-05-01', vence: '2026-04-01' }, /antes da emissão/],
    [{ vence: '2030-01-01', avisar: 5 }, /quando avisar/], [{ tipo: 'inventado' }, /tipo/]]) assert.throws(() => conferir(entrada), erro);
  assert.deepEqual(conferir({ tipo: 'passaporte', numero: ' FX 123 ', vence: '2030-01-10', avisar: 180, dono: 'Lia', nota: 'gaveta' }),
    { nome: 'Passaporte', nota: 'gaveta', documento: { vence: '2030-01-10', avisar: 180 }, ficha: { tipo: 'passaporte', numero: 'FX 123', dono: 'Lia' } });
});

test('o que estava em "Para vencer" já é documento daqui, com o tipo pelo nome', () => {
  const registros = [antigo('a', 'Passaporte', '2030-01-10', 180), antigo('b', 'Minha CNH', '2027-01-10'), antigo('c', 'Coisa sem tipo', '2028-01-01')];
  assert.deepEqual(plain(lib.documentosDe(registros)), registros, 'nada muda no registro');
  assert.deepEqual(registros.map(lib.tipoDoDocumento), ['passaporte', 'cnh', 'outro']);
  assert.deepEqual(plain(lib.porGrupo(registros).map(grupo => [grupo.id, grupo.documentos.map(item => item.id)])), [['identidade', ['b']], ['viagem', ['a']], ['outros', ['c']]]);
  assert.deepEqual(lib.comValidade(registros).map(item => item.id), ['b', 'c', 'a']);
  assert.deepEqual(lib.listasDe(registros), []);
});

test('loja: guardar, ajustar sem perder arquivos, renovar e apagar; nada paga', () => {
  const { s } = loja(), antes = pontos(s), ver = id => plain(s().listasItens.find(item => item.id === id));
  const { id } = s().guardarDocumento({ nome: 'Passaporte', tipo: 'passaporte', numero: 'AA111222', emissao: '2017-01-10', vence: '2027-01-09', avisar: 180 });
  s().juntarArquivoNoDocumento(id, 'documentos:u/frente.jpg'); s().juntarArquivoNoDocumento(id, 'documentos:u/copia.pdf');
  s().guardarDocumento({ nome: 'Passaporte', tipo: 'passaporte', numero: 'AA111222', emissao: '2017-01-10', vence: '2027-01-09', avisar: 90, orgao: 'PF' }, id);
  assert.deepEqual(ver(id).ficha.arquivos, ['documentos:u/frente.jpg', 'documentos:u/copia.pdf']);
  assert.throws(() => s().renovarDocumento(id, {}), /nova validade/); assert.throws(() => s().renovarDocumento(id, { vence: '2026-01-01' }), /depois da atual/);
  s().renovarDocumento(id, { vence: '2037-01-09', numero: 'BB333444' });
  const novo = ver(id), [velho] = novo.ficha.anteriores;
  assert.deepEqual([novo.documento, novo.ficha.numero, novo.ficha.emissao, novo.ficha.arquivos, novo.ficha.orgao], [{ vence: '2037-01-09', avisar: 90 }, 'BB333444', undefined, undefined, 'PF']);
  assert.deepEqual([velho.numero, velho.vence, velho.emissao, velho.arquivos.length], ['AA111222', '2027-01-09', '2017-01-10', 2]);
  s().juntarArquivoNoDocumento(id, 'documentos:u/nova.jpg');
  assert.deepEqual(lib.arquivosDoDocumento(ver(id)), ['documentos:u/nova.jpg', 'documentos:u/frente.jpg', 'documentos:u/copia.pdf'], 'apagar leva os dos anteriores também');
  s().tirarArquivoDoDocumento(id, 'documentos:u/nova.jpg');
  assert.equal('arquivos' in ver(id).ficha, false);
  s().removerAnteriorDoDocumento(id, velho.id);
  assert.equal('anteriores' in ver(id).ficha, false);
  for (let i = 0; i < lib.ARQUIVOS_POR_DOCUMENTO; i++) s().juntarArquivoNoDocumento(id, `documentos:u/${i}.jpg`);
  assert.throws(() => s().juntarArquivoNoDocumento(id, 'documentos:u/x.jpg'), /até 6/);
  s().removerDocumento(id);
  assert.equal(s().listasItens.length, 0); assert.throws(() => s().guardarDocumento({ nome: 'x' }, id), /não está mais/);
  assert.deepEqual(pontos(s), antes);
});

test('renovar um que veio de "Para vencer", só com a data: a antecedência fica', () => {
  const novo = plain(lib.renovar(antigo('a', 'Visto', '2026-12-01', 90), { vence: '2027-12-01' }, HOJE, 'v'));
  assert.deepEqual([novo.documento, novo.ficha], [{ vence: '2027-12-01', avisar: 90 }, { anteriores: [{ id: 'v', trocado: HOJE, vence: '2026-12-01' }] }]);
});

test('o número escondido mostra só o fim, e nada quando é curto', () => {
  assert.deepEqual(['123.456.789-09', 'FX123456', '12345', ''].map(lib.numeroEscondido), ['•••• 909', '•••• 456', '••••', '••••']);
});

test('de quem é: o nome de hoje no Laços, ou o escrito; o filtro separa os meus', () => {
  const lacos = [{ id: 'p1', kind: 'pessoa', apelido: 'Lia', guardada: false }], doc = (id, ficha) => ({ id, kind: 'item', paiId: 'documentos', nome: `Documento ${id}`, ficha, cadastro: HOJE });
  const todos = [doc('a'), doc('b', { pessoaId: 'p1', dono: 'Lili' }), doc('c', { pessoaId: 'saiu', dono: 'Rui' }), doc('d', { numero: '998877665' })];
  assert.deepEqual(todos.map(item => lib.donoDo(item, lacos)), ['', 'Lia', 'Rui', '']);
  assert.deepEqual(plain(lib.donosDos(todos, lacos)), ['Lia', 'Rui']);
  const ids = filtro => lib.filtrar(todos, filtro, lacos).map(item => item.id);
  assert.deepEqual([ids({}), ids({ dono: '' }), ids({ dono: 'Lia' }), ids({ busca: 'líA documento' }), ids({ busca: '998877665' })], [['a', 'b', 'c', 'd'], ['a', 'd'], ['b'], ['b'], []], 'a busca não acha pelo número');
});

test('validade falada', () => {
  assert.deepEqual(['2026-12-20', HOJE, '2026-12-25', '2027-01-10', '2030-01-10'].map(vence => lib.validadeFalada({ vence }, HOJE)), ['Venceu em 20/12/2026', 'Vence hoje', 'Vence amanhã', 'Vence em 17 dias, 10/01/2027', 'Vale até 10/01/2030']);
  assert.equal(lib.validadeFalada(undefined, HOJE), 'Sem validade'); assert.equal(lib.pedeAtencao(undefined, HOJE), false);
});

test('recado: um cartão só, sem dizer qual, de quem nem o número, mesmo com os nomes ligados', () => {
  const recado = itens => plain(lib.recadosDosDocumentos({ tasks: [], habits: [], listasItens: itens }, agora, { nomes: true }));
  assert.ok(lib.MODULOS_DE_RECADO.some(item => item.id === 'documentos') && lib.FONTES.includes(lib.recadosDosDocumentos));
  assert.deepEqual(recado([antigo('a', 'Visto', '2027-02-10'), { ...antigo('b', 'CPF', ''), documento: undefined }]), []);
  const [um] = recado([{ ...antigo('a', 'Visto', '2027-01-10'), ficha: { numero: '556677', dono: 'Lia' } }]);
  assert.match(um.titulo, /^Um documento vence/); assert.equal(um.acao.rota, '/documentos'); assert.deepEqual(um.dispensar, { ate: '2027-01-11' });
  assert.doesNotMatch(JSON.stringify(um), /Visto|556677|Lia/);
  assert.equal(recado([antigo('a', 'Visto', '2026-12-01')])[0].titulo, 'Um documento venceu');
  assert.equal(recado([antigo('a', 'Visto', '2026-12-01'), antigo('b', 'RG', '2026-12-30')])[0].titulo, '2 documentos para renovar');
  assert.deepEqual(plain(lib.recadosDasListas({ tasks: [], habits: [], listasItens: [antigo('a', 'Visto', '2026-12-01')] }, agora, { nomes: true })), [], 'as Listas não avisam de novo');
});

test('viaja inteiro para a conta; a cópia baixada vai sem número nenhum, e só isso muda', () => {
  const { f, s } = loja();
  const { id } = s().guardarDocumento({ nome: 'Passaporte', numero: 'AA111222', vence: '2027-01-09', avisar: 30, dono: 'Lia' });
  s().juntarArquivoNoDocumento(id, 'documentos:u/a.jpg'); s().renovarDocumento(id, { vence: '2037-01-09', numero: 'BB333444' }); s().addEmprestado({ sentido: 'emprestei', nome: 'Livro', quem: 'Rui', desde: HOJE });
  const estado = plain(f.core.persist.getOptions().partialize(s())), core = plain(lib.encodeCore(estado)), progresso = { core, fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) };
  assert.deepEqual(plain(lib.decodeCore(core).listasItens), estado.listasItens); assert.ok(lib.recordsFaithfully(progresso));
  assert.ok(JSON.stringify(plain(lib.toRecords(progresso)).filter(linha => linha.table === 'list_items')).includes('BB333444'));
  const copia = plain(lib.semNumeros(estado)), [doc, emprestado] = copia.listasItens;
  assert.doesNotMatch(JSON.stringify(copia), /AA111222|BB333444/);
  assert.deepEqual([doc.nome, doc.documento.vence, doc.ficha.dono, doc.ficha.anteriores[0].vence, doc.ficha.anteriores[0].arquivos.length], ['Passaporte', '2037-01-09', 'Lia', '2027-01-09', 1]);
  assert.deepEqual(emprestado, estado.listasItens[1]); assert.deepEqual({ ...copia, listasItens: 0 }, { ...estado, listasItens: 0 });
  assert.doesNotMatch(JSON.stringify(lib.copiaSemNumeros({ criado: 1, stores: { core: { state: estado, version: 2 }, fitness: {} } })), /BB333444/);
  assert.ok(JSON.stringify(estado).includes('BB333444'), 'o progresso de verdade não muda'); assert.deepEqual(lib.semNumeros({ a: 1 }), { a: 1 });
});

test('arquivos: pasta da conta, nome sorteado, só mexe no que é daqui', async () => {
  const chamadas = [], balde = nome => ({
    upload: async (caminho, _conteudo, opcoes) => { chamadas.push(['upload', nome, caminho, opcoes.contentType]); return { error: null }; },
    createSignedUrl: async (caminho, segundos) => { chamadas.push(['url', nome, caminho, segundos]); return { data: { signedUrl: `https://x/${caminho}` } }; },
    remove: async caminhos => { chamadas.push(['remove', nome, caminhos]); return { data: caminhos.map(name => ({ name })), error: null }; },
    list: async () => ({ data: [], error: null }),
  }), cliente = { storage: { from: balde } };
  const foto = await lib.enviarArquivo(cliente, 'u1', new Blob(['x']), 'foto'), pdf = await lib.enviarArquivo(cliente, 'u1', new Blob(['x']), 'pdf');
  assert.match(foto, /^documentos:u1\/[0-9a-f-]{36}\.jpg$/); assert.match(pdf, /\.pdf$/); assert.deepEqual([lib.tipoDoArquivo(foto), lib.tipoDoArquivo(pdf)], ['foto', 'pdf']);
  assert.deepEqual([chamadas[0][1], chamadas[1][3]], ['documentos', 'application/pdf']);
  assert.equal(await lib.urlDoArquivo(cliente, 'morada:u1/x.jpg'), null); assert.equal(await lib.urlDoArquivo(cliente, foto), `https://x/${foto.slice(11)}`);
  assert.equal(chamadas.at(-1)[3], 600, 'o endereço dura 10 minutos');
  await lib.apagarArquivosDeDocumento(cliente, [foto, 'arquivo:u1/da-saude.jpg']); assert.deepEqual(chamadas.at(-1), ['remove', 'documentos', [foto.slice(11)]]);
  await assert.rejects(() => lib.enviarArquivo({ storage: { from: () => ({ upload: async () => ({ error: new Error('x') }) }) } }, 'u1', new Blob(['x']), 'foto'), /Não foi possível guardar/);
  await lib.apagarArquivosDosDocumentosDaConta(cliente, 'u1');
  await assert.rejects(() => lib.apagarArquivosDosDocumentosDaConta({ storage: { from: () => ({ list: async () => ({ data: null, error: new Error('x') }) }) } }, 'u1'), /conta não foi excluída/);
  await assert.rejects(() => lib.prepararArquivo(new File([new Uint8Array(6 * 1024 * 1024)], 'rg.pdf', { type: 'application/pdf' })), /5 MB/);
  await assert.rejects(() => lib.prepararArquivo(new File(['x'], 'a.txt', { type: 'text/plain' })), /foto ou um PDF/);
});

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });

test('o servidor: espaço privado "documentos", só na pasta da própria conta', async () => {
  const { rows: [balde] } = await db.query(`select public, file_size_limit, allowed_mime_types from storage.buckets where id = 'documentos'`);
  assert.deepEqual([balde.public, Number(balde.file_size_limit), balde.allowed_mime_types], [false, 5 * 1024 * 1024, ['image/jpeg', 'application/pdf']]);
  const { rows } = await db.query(`select polname, polcmd, coalesce(pg_get_expr(polqual, polrelid), pg_get_expr(polwithcheck, polrelid)) as regra from pg_policy where polname like 'documentos_%' order by polname`);
  assert.deepEqual(rows.map(linha => [linha.polname, linha.polcmd]), [['documentos_apagar_as_proprias', 'd'], ['documentos_enviar_as_proprias', 'a'], ['documentos_ver_as_proprias', 'r']]);
  for (const { regra } of rows) { assert.match(regra, /'documentos'/); assert.match(regra, /uid\(\)/); }
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  await db.query(`insert into progress_sync.list_items(user_id, id, kind, parent_id, rev, data) values($1, 'd', 'item', 'documentos', 1, $2::jsonb)`, [userId, JSON.stringify({ ficha: { numero: 'x', arquivos: ['documentos:u/a.jpg'] } })]);
});
