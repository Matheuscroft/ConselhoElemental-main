import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Carreira, fase 1 (ADR-034): a trajetória lê o Ofício sem copiar, mudar de cargo não mexe na jornada, e só o encargo paga, como qualquer outro.
const out = await build({ stdin: { contents: `export * from './src/lib/carreira/regras'; export { listasDe } from './src/lib/listas/tipos';
  export { recordsFaithfully, toRecords } from './src/lib/sync/records'; export { encodeCore, decodeCore } from './src/lib/domain/format2';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, plain = valor => JSON.parse(JSON.stringify(valor));
const loja = () => { const f = fixture(); return { f, s: () => f.core.getState() }; };
const dia = (n = 0) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const HOJE = dia(), pontos = s => { const u = s().user; return [u.xp_earth, u.xp_water, u.xp_fire, u.xp_air, u.totalXP, u.pranaLevel]; };
const emprego = (extra = {}) => ({ vinculo: 'clt', profissao: { texto: 'Dev' }, cargo: 'Dev júnior', empresa: 'Acme', modalidade: 'remoto', diasPresenciais: [], naturezas: ['mental'], entrada: '2020-03-10', encerramento: null, semana: Array.from({ length: 7 }, () => [{ inicio: '09:00', fim: '17:00' }]), esforco: 3, ...extra });

test('datas: só o ano ou mês e ano; nada no futuro nem de trás para a frente', () => {
  const ok = (de, ate) => plain(lib.conferirPeriodo(de, ate, '2026-12-24'));
  assert.deepEqual(ok('2019', ''), { de: '2019' }); assert.deepEqual(ok('2020-05', '2020'), { de: '2020-05', ate: '2020' }, 'o mesmo ano, sem o mês, não é contradição');
  for (const [de, ate, erro] of [['19', '', /quatro números/], ['2020-13', '', /quatro números/], ['-05', '', /quatro números/], ['2027', '', /não chegou/], ['2026-12', '2027-01', /não chegou/], ['2021', '2020', /antes da entrada/]]) assert.throws(() => ok(de, ate), erro);
  assert.deepEqual([['2020-01', '2023-03'], ['2020-01', '2020-02'], ['2020-01', '2021-01'], ['2020-05', '2020-05'], ['2018', '2021-04'], ['2020', '2020']].map(par => lib.duracao(...par)), ['3 anos e 2 meses', '1 mês', '1 ano', 'menos de 1 mês', 'cerca de 3 anos', '']);
  assert.deepEqual([{ de: '2020-01', ate: '2021-01' }, { ate: '2015' }, { atual: true }, { de: '2026-10', atual: true }, {}].map(etapa => lib.periodoFalado(etapa, '2026-12-24')), ['jan 2020 a jan 2021 · 1 ano', 'Até 2015', 'Agora', 'Desde out 2026 · 2 meses', 'Sem data']);
});

test('trajetória: o do Ofício entra sozinho, o de agora primeiro e os sem data por último; nada paga', () => {
  const { s } = loja(), antes = pontos(s);
  s().guardarCargo({ cargo: 'Sem data' }); s().guardarCargo({ cargo: 'Estágio', empresa: ' Beta ', de: '2018', ate: '2019-12', nota: 'suporte' });
  s().addOficio(emprego()); s().addOficio(emprego({ cargo: '', profissao: { texto: 'Professor' }, empresa: 'Escola', entrada: null }));
  const etapas = plain(lib.trajetoriaDe(s().listasItens, s().workJobs, HOJE));
  assert.deepEqual(etapas.map(etapa => [etapa.cargo, etapa.empresa, etapa.de, etapa.ate, etapa.atual]), [['Dev júnior', 'Acme', '2020-03', undefined, true], ['Professor', 'Escola', undefined, undefined, true], ['Estágio', 'Beta', '2018', '2019-12', false], ['Sem data', undefined, undefined, undefined, false]]);
  assert.throws(() => s().guardarCargo({ cargo: ' ' }), /qual era o cargo/);
  s().encerrarOficio(s().workJobs[1].id, HOJE);
  assert.equal(lib.trajetoriaDe(s().listasItens, s().workJobs, dia(1)).find(etapa => etapa.cargo === 'Professor').ate, HOJE.slice(0, 7));
  assert.deepEqual(pontos(s), antes); assert.deepEqual(lib.listasDe(s().listasItens), [], 'não vira lista');
});

test('mudar de cargo: o anterior fica com os feitos, o Ofício mostra o novo e a jornada não muda', () => {
  const { s } = loja(), { id } = s().addOficio(emprego()), antes = plain(s().workJobs[0]), valor = plain(s().habits.find(habit => habit.sourceRefId === id));
  const feito = s().guardarFeito(`oficio:${id}`, { texto: 'Migrei o banco\nsem parar o site', quando: '2021' });
  const passado = s().mudarDeCargo(id, { cargo: ' Dev  pleno ', quando: '2022-06' }), depois = plain(s().workJobs[0]);
  assert.deepEqual(depois, { ...antes, cargo: 'Dev pleno' });
  const ciclo = plain(s().habits.find(habit => habit.sourceRefId === id)); assert.deepEqual([ciclo.plannedPoints, ciclo.effortLevel, ciclo.areaId], [valor.plannedPoints, valor.effortLevel, valor.areaId]);
  assert.deepEqual(plain(passado).carreira, { tipo: 'cargo', empresa: 'Acme', de: '2020-03', ate: '2022-06', oficioId: id });
  assert.equal(s().listasItens.find(item => item.id === feito.id).carreira.em, passado.id, 'o feito foi com o cargo em que aconteceu');
  s().mudarDeCargo(id, { cargo: 'Dev sênior', quando: '2024-02' });
  assert.deepEqual(plain(lib.trajetoriaDe(s().listasItens, s().workJobs, HOJE)).map(etapa => [etapa.cargo, etapa.de, etapa.ate]), [['Dev sênior', '2024-02', undefined], ['Dev pleno', '2022-06', '2024-02'], ['Dev júnior', '2020-03', '2022-06']]);
  for (const [entrada, erro] of [[{ cargo: '', quando: '2025' }, /novo cargo/], [{ cargo: 'Dev sênior', quando: '2025' }, /mesmo cargo/], [{ cargo: 'X', quando: '' }, /quando mudou/], [{ cargo: 'X', quando: '2023-01' }, /antes de você entrar/]]) assert.throws(() => s().mudarDeCargo(id, entrada), erro);
  const quantos = s().listasItens.length; assert.throws(() => s().mudarDeCargo('nada', { cargo: 'X', quando: '2025' }), /não está mais no Ofício/); assert.equal(s().listasItens.length, quantos);
  // Ajustar o cargo guardado não o solta do trabalho; apagar o cargo leva os feitos dele e só eles.
  s().guardarCargo({ cargo: 'Dev Jr', empresa: 'Acme', de: '2020-03', ate: '2022-06' }, passado.id);
  assert.equal(s().listasItens.find(item => item.id === passado.id).carreira.oficioId, id);
  s().removerDaCarreira(passado.id); assert.deepEqual(plain(lib.feitosDe(s().listasItens)), []); assert.equal(s().workJobs.length, 1);
});

test('metas: marcar é só marcar; com encargo, quem paga é ele, uma vez, e desfazer devolve', () => {
  const { s } = loja(), antes = pontos(s), { id } = s().guardarMetaDeCarreira({ nome: 'Coordenar uma equipe', porque: 'Quero ensinar', ate: dia(200) });
  assert.throws(() => s().guardarMetaDeCarreira({ nome: '' }), /aonde/); assert.throws(() => s().acrescentarPasso(id, ' '), /passo/);
  s().acrescentarPasso(id, 'Pedir uma conversa'); s().acrescentarPasso(id, 'Fazer o curso');
  const passos = () => s().listasItens.find(item => item.id === id).carreira.passos, feitos = () => passos().map(passo => lib.passoFeito(passo, s().tasks));
  assert.equal(s().marcarPasso(id, passos()[0].id, true), 0); assert.deepEqual(feitos(), [true, false]); assert.deepEqual(pontos(s), antes); assert.equal(s().tasks.length, 0);
  assert.throws(() => s().passoNosEncargos(id, passos()[0].id), /já foi feito/);
  const tarefa = s().passoNosEncargos(id, passos()[1].id), nela = s().tasks.find(item => item.id === tarefa.id);
  assert.deepEqual([nela.title, nela.areaId, nela.subareaId, nela.elementId, nela.sourceModule, nela.sourceRefId], ['Fazer o curso', 'area-carreira', 'sub-carreira-desenvolvimento', 'fogo', 'modulo_carreira', id]);
  assert.throws(() => s().passoNosEncargos(id, passos()[1].id), /já está/);
  // O mesmo valor de um encargo criado à mão na mesma área.
  const outra = loja().s, mao = outra().addTask({ title: 'Fazer o curso', areaId: 'area-carreira', subareaId: 'sub-carreira-desenvolvimento', elementId: 'fogo' });
  assert.equal(s().marcarPasso(id, passos()[1].id, true), outra().completeTask(mao.id));
  assert.equal(s().marcarPasso(id, passos()[1].id, true), 0, 'marcar de novo não paga de novo');
  s().uncompleteTask(tarefa.id); assert.deepEqual(feitos(), [true, false], 'desfazer nos encargos aparece aqui'); assert.deepEqual(pontos(s), antes);
  s().completeTask(tarefa.id); assert.deepEqual(feitos(), [true, true]); s().marcarPasso(id, passos()[1].id, false); assert.deepEqual(pontos(s), antes);
  s().guardarMetaDeCarreira({ nome: 'Liderar', ate: '' }, id); assert.equal(passos().length, 2); assert.equal('ate' in s().listasItens.find(item => item.id === id).carreira, false);
  s().fecharMetaDeCarreira(id, 'cumpri'); assert.deepEqual([lib.metasAbertas(s().listasItens).length, lib.metasFechadas(s().listasItens).length], [0, 1]); s().reabrirMetaDeCarreira(id); assert.equal(lib.metasAbertas(s().listasItens).length, 1);
  const total = s().tasks.length; s().removerDaCarreira(id); assert.equal(s().tasks.length, total, 'o encargo continua'); assert.deepEqual(pontos(s), antes);
});

test('vagas: link conferido, etapa que anda ao marcar conversa, ordem e encargo que acompanha o dia', () => {
  const { s } = loja(), contato = s().guardarContato({ nome: 'Rui' }), ler = id => s().listasItens.find(item => item.id === id);
  for (const link of ['javascript:alert(1)', 'data:text/html,x', 'nada', 'ftp://a.com']) assert.throws(() => s().guardarVaga({ cargo: 'X', link }), /link/);
  const a = s().guardarVaga({ cargo: 'Analista', empresa: 'Beta', link: 'beta.com/vaga?id=1', contatoId: contato.id, nota: 'gostei' }), b = s().guardarVaga({ cargo: 'Dev' });
  assert.deepEqual([ler(a.id).carreira.link, ler(a.id).carreira.etapa, ler(a.id).carreira.mudou], ['https://beta.com/vaga?id=1', 'quero', HOJE]);
  s().mudarEtapaDaVaga(b.id, 'proposta'); assert.deepEqual(lib.vagasAbertas(s().listasItens, HOJE).map(vaga => vaga.nome), ['Dev', 'Analista']);
  s().guardarEncontro(a.id, { nome: 'Entrevista', dia: dia(3), hora: '14:00' }); s().guardarEncontro(b.id, { nome: 'Conversa', dia: dia(-2) });
  assert.equal(ler(a.id).carreira.etapa, 'conversa'); assert.equal(ler(b.id).carreira.etapa, 'proposta', 'quem está adiante não volta');
  assert.deepEqual(lib.vagasAbertas(s().listasItens, HOJE).map(vaga => vaga.nome), ['Analista', 'Dev']);
  const encontro = ler(a.id).carreira.encontros[0], tarefa = s().encontroNosEncargos(a.id, encontro.id), nela = () => s().tasks.find(item => item.id === tarefa.id);
  assert.deepEqual([nela().title, nela().description, nela().subareaId], ['Entrevista · Beta', 'Às 14:00', 'sub-carreira-promocao']);
  assert.throws(() => s().encontroNosEncargos(a.id, encontro.id), /já está/); assert.throws(() => s().encontroNosEncargos(b.id, ler(b.id).carreira.encontros[0].id), /já passou/);
  const prazo = plain(nela().dueDate); s().guardarEncontro(a.id, { nome: 'Entrevista', dia: dia(5), hora: '15:30', nota: 'levar o portfólio' }, encontro.id);
  assert.notDeepEqual(plain(nela().dueDate), prazo); assert.equal(nela().description, 'Às 15:30'); assert.deepEqual([ler(a.id).carreira.encontros.length, ler(a.id).carreira.encontros[0].tarefaId], [1, tarefa.id]);
  for (const [entrada, erro] of [[{ nome: '', dia: HOJE }, /que conversa/], [{ nome: 'x', dia: '' }, /dia/], [{ nome: 'x', dia: '2026-02-30' }, /dia/], [{ nome: 'x', dia: HOJE, hora: '25:00' }, /hora/]]) assert.throws(() => s().guardarEncontro(a.id, entrada), erro);
  s().guardarVaga({ cargo: 'Analista pleno', contatoId: contato.id }, a.id); assert.equal(ler(a.id).carreira.encontros.length, 1, 'ajustar não apaga as conversas');
  s().removerDaCarreira(contato.id); assert.equal('contatoId' in ler(a.id).carreira, false);
  s().mudarEtapaDaVaga(a.id, 'aceita'); assert.deepEqual([lib.vagasAbertas(s().listasItens, HOJE).length, lib.vagasEncerradas(s().listasItens).length], [1, 1]); assert.throws(() => s().mudarEtapaDaVaga(a.id, 'inventada'), /etapa/);
});

test('contatos: o nome de hoje no Laços ou o escrito; "falei hoje" só anota', () => {
  const { s } = loja(), antes = pontos(s), lacos = [{ id: 'p1', kind: 'pessoa', apelido: 'Lia' }];
  const a = s().guardarContato({ nome: 'Lili', pessoaId: 'p1', papel: 'Chefia', falar: 'lia@exemplo.com' }); assert.equal(lib.nomeDoContato(a, lacos), 'Lia'); assert.equal(lib.nomeDoContato(a, []), 'Lili');
  s().faleiComContato(a.id, HOJE); s().guardarContato({ nome: 'Lili', papel: 'Direção' }, a.id);
  assert.deepEqual(plain(s().listasItens[0].carreira), { tipo: 'contato', papel: 'Direção', ultima: HOJE }); s().faleiComContato(a.id, null); assert.equal('ultima' in s().listasItens[0].carreira, false);
  assert.throws(() => s().guardarContato({ nome: ' ' }), /nome/); assert.deepEqual(pontos(s), antes); assert.equal(s().tasks.length, 0);
});

test('viaja inteira para a conta, na tabela das listas', () => {
  const { f, s } = loja(), meta = s().guardarMetaDeCarreira({ nome: 'Meta' }); s().acrescentarPasso(meta.id, 'Um'); const cargo = s().guardarCargo({ cargo: 'Estágio', de: '2018' }); s().guardarFeito(cargo.id, { texto: 'Fiz' });
  const vaga = s().guardarVaga({ cargo: 'Dev' }); s().guardarEncontro(vaga.id, { nome: 'Conversa', dia: HOJE }); s().guardarContato({ nome: 'Rui' });
  const estado = plain(f.core.persist.getOptions().partialize(s())), core = plain(lib.encodeCore(estado)), progresso = { core, fitness: plain(f.fitness.persist.getOptions().partialize(f.fitness.getState())) };
  assert.deepEqual(plain(lib.decodeCore(core).listasItens), estado.listasItens); assert.ok(lib.recordsFaithfully(progresso));
  assert.equal(plain(lib.toRecords(progresso)).filter(linha => linha.table === 'list_items').length, 5);
});
