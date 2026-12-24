import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Negócio próprio, fase 1 (ADR-035): da proposta ao pagamento, sem ponto novo e sem contar dinheiro duas vezes.
const out = await build({ stdin: { contents: `export * from './src/lib/negocio/regras'; export { metasAbertas } from './src/lib/carreira/regras'; export { papelEmTexto } from './src/lib/bestiario/papel'; export { recordsFaithfully } from './src/lib/sync/records'; export { encodeCore, decodeCore } from './src/lib/domain/format2'; export { dailyDateKey } from './src/lib/cycles/daily-tracking';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, plain = valor => JSON.parse(JSON.stringify(valor)), HOJE = lib.dailyDateKey(new Date());
const loja = () => { const f = fixture(); return { f, s: () => f.core.getState() }; };
const pontos = s => { const u = s().user; return [u.xp_earth, u.xp_water, u.xp_fire, u.xp_air, u.totalXP, u.pranaLevel]; };
const ver = (s, id) => plain(lib.trabalhosDoNegocio(s().listasItens).find(item => item.id === id));
const espaco = texto => texto.replace(/\u00a0/g, ' ');

test('trabalho: linhas, total e etapas; preço do serviço não muda o que foi combinado', () => {
  const { s } = loja(), antes = pontos(s), aula = s().guardarServico({ nome: 'Aula', preco: 8000, por: 'hora' }), bia = s().guardarCliente({ nome: ' Bia  Lima ', falar: 'zap' });
  assert.equal(espaco(lib.precoFalado(aula)), 'R$ 80,00 por hora'); assert.equal(lib.precoFalado(s().guardarServico({ nome: 'Outro' })), 'Preço a combinar');
  const { id } = s().guardarTrabalhoDoNegocio({ nome: 'Curso', clienteId: bia.id, validade: '2099-01-10', nota: 'segredo', texto: 'Quatro encontros.' });
  s().guardarLinhaDoTrabalho(id, { texto: 'Aula', quantidade: 1.5, valor: 8000, servicoId: aula.id }); s().guardarLinhaDoTrabalho(id, { texto: 'Apostila', valor: 3333 });
  assert.equal(lib.totalDo(ver(s, id)), 15333); s().guardarServico({ nome: 'Aula', preco: 9900 }, aula.id); assert.equal(lib.totalDo(ver(s, id)), 15333);
  for (const [entrada, falha] of [[{ texto: '', valor: 1 }, /incluído/], [{ texto: 'x' }, /valor/], [{ texto: 'x', valor: null }, /valor/], [{ texto: 'x', valor: -1 }, /valor/], [{ texto: 'x', valor: 1, quantidade: 0 }, /quantidade/], [{ texto: 'x', valor: 1, quantidade: null }, /quantidade/]]) assert.throws(() => s().guardarLinhaDoTrabalho(id, entrada), falha);
  assert.throws(() => s().guardarTrabalhoDoNegocio({ nome: ' ' }), /nome/); assert.throws(() => s().guardarTrabalhoDoNegocio({ nome: 'x', clienteId: 'sumiu' }), /cliente/); assert.throws(() => s().guardarServico({ nome: 'x', preco: null }), /preço/);
  assert.throws(() => s().mudarEtapaDoTrabalho(id, 'xis'), /etapa/); s().mudarEtapaDoTrabalho(id, 'enviada'); assert.equal(ver(s, id).negocio.mudou, HOJE);
  s().pararServico(aula.id, true); s().guardarServico({ nome: 'Aula boa' }, aula.id); assert.equal(lib.servicosDe(s().listasItens).find(item => item.id === aula.id).negocio.parado, true, 'ajustar não volta a oferecer');
  assert.deepEqual(pontos(s), antes);
});

test('proposta: só o que é do cliente', () => {
  const { s } = loja(), bia = s().guardarCliente({ nome: 'Bia', falar: '99999-0000', nota: 'paga atrasado' }), { id } = s().guardarTrabalhoDoNegocio({ nome: 'Site', clienteId: bia.id, entrega: '2099-02-01', validade: '2099-01-10', nota: 'cobrar mais', texto: 'Três páginas.\nMetade no começo.' });
  s().guardarLinhaDoTrabalho(id, { texto: 'Página', quantidade: 3, valor: 50000 }); s().guardarLinhaDoTrabalho(id, { texto: 'Logo', valor: 20000 }); s().mudarEtapaDoTrabalho(id, 'andamento'); s().receberDoTrabalho(id, { valor: 7700, dia: HOJE, noCofre: false });
  s().guardarDadosDoNegocio({ nome: 'Ateliê da Ana', contato: 'ana@exemplo.com' });
  const texto = espaco(lib.papelEmTexto(lib.papelDaProposta(ver(s, id), s().listasItens, [])));
  assert.equal(texto, ['Proposta: Site\nAteliê da Ana · ana@exemplo.com', 'Para:\n• Bia', 'Sobre o trabalho:\n• Três páginas.\n• Metade no começo.', 'O que está incluído:\n• Página, 3 × R$ 500,00: R$ 1.500,00\n• Logo: R$ 200,00', 'Total:\n• R$ 1.700,00', 'Prazos:\n• Entrega: 01/02/2099\n• Proposta válida até 10/01/2099'].join('\n\n'));
  for (const segredo of ['cobrar', 'atrasado', '99999', '77,00']) assert.ok(!texto.includes(segredo));
});

test('pagamentos: vão ao Cofre se a pessoa quiser, acompanham o que muda lá e não dão pontos', () => {
  const { s } = loja(), antes = pontos(s), { id } = s().guardarTrabalhoDoNegocio({ nome: 'Bolo' }), quadro = () => { const q = lib.quadroDoNegocio(s().listasItens, s().cofreLancamentos, HOJE); return [q.conversa.length, q.andamento.length, q.esperando.length, q.encerrados.length, q.aReceber, q.noMes]; };
  s().guardarLinhaDoTrabalho(id, { texto: 'Bolo', valor: 30000 }); assert.deepEqual(quadro(), [1, 0, 0, 0, 0, 0], 'proposta não é dinheiro a receber');
  s().mudarEtapaDoTrabalho(id, 'andamento'); assert.deepEqual(quadro(), [0, 1, 0, 0, 30000, 0]);
  assert.throws(() => s().receberDoTrabalho(id, { dia: HOJE, noCofre: true }), /valor/); assert.throws(() => s().receberDoTrabalho(id, { valor: 0, dia: HOJE, noCofre: true }), /valor/); assert.throws(() => s().receberDoTrabalho(id, { valor: 1, dia: '2099-01-01', noCofre: true }), /futuro/); assert.equal(s().cofreLancamentos.length, 0);
  s().receberDoTrabalho(id, { valor: 10000, dia: HOJE, noCofre: true }); s().receberDoTrabalho(id, { valor: 5000, dia: HOJE, noCofre: false });
  const [lancamento] = s().cofreLancamentos; assert.deepEqual([s().cofreLancamentos.length, lancamento.kind, lancamento.valor, lancamento.descricao], [1, 'in', 10000, 'Bolo']);
  s().mudarEtapaDoTrabalho(id, 'entregue'); assert.deepEqual(quadro(), [0, 0, 1, 0, 15000, 15000]);
  s().mudarLancamento(lancamento.id, { valor: 25000, dia: HOJE }); assert.deepEqual(quadro(), [0, 0, 0, 1, 0, 30000], 'ajuste no Cofre vale aqui');
  s().removeLancamento(lancamento.id); assert.deepEqual(quadro(), [0, 0, 1, 0, 15000, 15000], 'apagado lá, fica o que foi anotado');
  for (const item of ver(s, id).negocio.recebidos) s().tirarRecebido(id, item.id); s().receberDoTrabalho(id, { valor: 30000, dia: HOJE, noCofre: true }); s().tirarRecebido(id, ver(s, id).negocio.recebidos[0].id); assert.equal(s().cofreLancamentos.length, 0, 'tirar daqui tira do Cofre');
  s().receberDoTrabalho(id, { valor: 30000, dia: HOJE, noCofre: true }); s().removerDoNegocio(id); assert.equal(s().cofreLancamentos.length, 1, 'apagar o trabalho não mexe no dinheiro'); assert.deepEqual(pontos(s), antes);
});

test('cliente apagado deixa o nome; entrega vira encargo comum e acompanha a data', () => {
  const { s } = loja(), bia = s().guardarCliente({ nome: 'Bia' }), { id } = s().guardarTrabalhoDoNegocio({ nome: 'Site', clienteId: bia.id, entrega: '2099-02-01' });
  const tarefa = s().entregaNosEncargos(id), nela = () => s().tasks.find(item => item.id === tarefa.id);
  assert.deepEqual([nela().title, nela().dueDate, nela().areaId, nela().subareaId, nela().elementId, nela().sourceModule, nela().sourceRefId], ['Entregar Site', '2099-02-01', 'area-empreendedorismo', 'sub-empreendedorismo-produto', 'fogo', 'modulo_negocio', id]); assert.throws(() => s().entregaNosEncargos(id), /já está/);
  s().guardarTrabalhoDoNegocio({ nome: 'Site', clienteId: bia.id, entrega: '2099-03-01' }, id); assert.equal(nela().dueDate, '2099-03-01'); assert.equal(ver(s, id).negocio.tarefaId, tarefa.id);
  s().removerDoNegocio(bia.id); assert.equal(lib.paraQuem(ver(s, id), s().listasItens, []), 'Bia'); assert.equal(ver(s, id).negocio.clienteId, undefined);
  s().guardarTrabalhoDoNegocio({ nome: 'Site 2' }, id); assert.equal(ver(s, id).negocio.para, 'Bia'); const leo = s().guardarCliente({ nome: 'Léo' }); s().guardarTrabalhoDoNegocio({ nome: 'Site 2', clienteId: leo.id }, id); assert.equal(ver(s, id).negocio.para, undefined);
  assert.equal(lib.paraQuem(ver(s, id), s().listasItens, [{ id: 'p', kind: 'pessoa', apelido: 'Leo' }]), 'Léo'); s().removerDoNegocio(id); assert.ok(nela());
});

test('metas do negócio não se misturam com as da Carreira, e o passo vai para Empreendedorismo', () => {
  const { s } = loja(), daqui = s().guardarMetaDeCarreira({ nome: 'Abrir a loja', negocio: true }), dela = s().guardarMetaDeCarreira({ nome: 'Coordenar' });
  assert.deepEqual([lib.metasAbertas(s().listasItens).map(item => item.id), lib.metasAbertas(s().listasItens, true).map(item => item.id)].map(plain), [[dela.id], [daqui.id]]);
  s().guardarMetaDeCarreira({ nome: 'Abrir a loja nova' }, daqui.id); assert.equal(lib.metasAbertas(s().listasItens, true).length, 1, 'ajustar não muda de casa');
  s().acrescentarPasso(daqui.id, 'Nome'); const passo = lib.metasAbertas(s().listasItens, true)[0].carreira.passos[0], tarefa = s().passoNosEncargos(daqui.id, passo.id), nela = s().tasks.find(item => item.id === tarefa.id);
  assert.deepEqual([nela.areaId, nela.subareaId, nela.sourceModule], ['area-empreendedorismo', 'sub-empreendedorismo-estrategia', 'modulo_negocio']);
});

test('viaja inteiro para a conta', () => {
  const { f, s } = loja(); s().guardarDadosDoNegocio({ nome: 'A' }); s().guardarDadosDoNegocio({ nome: 'B' }); assert.equal(s().listasItens.filter(item => item.negocio?.tipo === 'dados').length, 1);
  const { id } = s().guardarTrabalhoDoNegocio({ nome: 'Bolo', clienteId: s().guardarCliente({ nome: 'Bia' }).id }); s().guardarServico({ nome: 'Bolo', preco: 100 }); s().guardarLinhaDoTrabalho(id, { texto: 'Bolo', valor: 100 }); s().receberDoTrabalho(id, { valor: 100, dia: HOJE, noCofre: true });
  const estado = plain(f.core.persist.getOptions().partialize(s())), core = plain(lib.encodeCore(estado));
  assert.deepEqual(plain(lib.decodeCore(core).listasItens), estado.listasItens); assert.ok(lib.recordsFaithfully({ core, fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) }));
});
