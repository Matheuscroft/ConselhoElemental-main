import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';
import { createAccountDatabase, userQuery } from '../backup/load-account-db.mjs';
import { rpcSql } from '../support/account-rpc.mjs';

// Idiomas (ADR-012), fase 1: o mapa da pessoa, o ciclo do idioma da vez, a cópia de segurança e a sincronização.
const out = await build({ stdin: { contents: `export * from './src/lib/idiomas/idiomas'; export * from './src/lib/sync/record-sync'; export * from './src/lib/sync/sync-transport'; export { toRecords } from './src/lib/sync/records'; export { canonicalJson } from './src/lib/domain/format2'; export * from './src/lib/idiomas/conveniencia';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { carregarMapa, topicosDe, contar, estadoDe, paraConfirmar, bandeiraDe, avisoDeFoco, palavrasParaRevisar, provasEmOrdem, exportarIdioma, palavrasEmCsv, somarDias, createRecordSync, createSyncTransport, memoryBase, toRecords, canonicalJson } = mod.exports;

await Promise.all(['en', 'es', 'it', 'fr', 'de', 'ja', 'ko', 'zh'].map(carregarMapa));

let db;
before(async () => { db = await createAccountDatabase(); });
after(async () => { await db?.close(); });

const plano = (extra = {}) => ({ recurrenceType: 'DAILY', recurrenceConfig: {}, minutos: 30, ...extra });
// Os mapas chegam sob demanda: quem mexe em tópicos pelo store pede antes, como a tela faz.
const loja = () => { const { core, carregarMapa } = fixture(); const s = () => core.getState(); s.carregar = codigos => Promise.all(codigos.map(carregarMapa)); return s; };

test('o cadastro confere o idioma: o catálogo dá nome e escala, não repete, e nível de fora da escala não entra', () => {
  const s = loja();
  const ingles = s().addIdioma({ codigo: 'en', motivo: 'viagem', nivelDesejado: 'B2' });
  assert.deepEqual([ingles.nome, ingles.escala, ingles.nivelDesejado, ingles.motivo], ['Inglês', 'cefr', 'B2', 'viagem']);
  assert.throws(() => s().addIdioma({ codigo: 'en' }), /já está na lista/);
  assert.equal(s().addIdioma({ codigo: 'ja', nivelDesejado: 'B2' }).nivelDesejado, null);
  assert.throws(() => s().addIdioma({ codigo: null, nome: ' ' }), /nome/);
  const outro = s().addIdioma({ codigo: null, nome: 'Latim' });
  assert.deepEqual([outro.codigo, outro.escala, topicosDe(outro).length], [null, 'cefr', 0]);
  assert.equal(s().updateIdioma(ingles.id, { codigo: 'es', nivelDesejado: 'C1' }).codigo, 'en', 'o idioma não troca depois');
});

test('marcar um nível inteiro, corrigir a exceção e voltar ao "não vi"; marcar não dá pontos', () => {
  const s = loja();
  const { id } = s().addIdioma({ codigo: 'en' });
  const eu = () => s().idiomas[0];
  const a1 = topicosDe(eu()).filter(item => item.nivel === 'A1').map(item => item.id);
  const antes = { ...s().user };
  s().marcarTopicos(id, a1, 'domino');
  assert.equal(contar(eu(), topicosDe(eu()).filter(item => item.nivel === 'A1')).domino, a1.length);
  s().marcarTopicos(id, [a1[0]], 'revisar');
  assert.equal(estadoDe(eu(), a1[0]), 'revisar');
  s().marcarTopicos(id, [a1[0]], 'nao-vi');
  assert.equal(a1[0] in eu().marcas, false);
  assert.deepEqual([s().user.xp_air, s().user.xp_fire, s().user.totalScore], [antes.xp_air, antes.xp_fire, antes.totalScore]);
});

test('tópicos próprios: acrescentar, reordenar, esconder; só o próprio sai de vez', async () => {
  const s = loja();
  await s.carregar(['en']);
  const { id } = s().addIdioma({ codigo: 'en' });
  const eu = () => s().idiomas[0];
  const grupo = () => topicosDe(eu()).filter(item => item.nivel === 'B1' && item.trilha === 'gramatica');
  const [primeiro, segundo] = grupo().map(item => item.id);
  s().addTopico(id, { nome: 'Meu tópico', trilha: 'gramatica', nivel: 'B1' });
  const meu = grupo().at(-1);
  assert.deepEqual([meu.nome, meu.proprio], ['Meu tópico', true]);
  s().moverTopico(id, segundo, -1);
  assert.deepEqual(grupo().slice(0, 2).map(item => item.id), [segundo, primeiro]);
  s().ocultarTopico(id, primeiro, true);
  assert.equal(grupo().find(item => item.id === primeiro).oculto, true);
  assert.equal(contar(eu(), grupo()).total, grupo().length - 1);
  s().removeTopico(id, primeiro);
  assert.ok(grupo().some(item => item.id === primeiro), 'tópico do mapa não se remove');
  s().removeTopico(id, meu.id);
  assert.equal(grupo().some(item => item.id === meu.id), false);
  assert.throws(() => s().addTopico(id, { nome: 'x', trilha: 'gramatica', nivel: 'N5' }), /nível/);
});

test('o idioma da vez vira um ciclo só: base 5 em Ar, Faísca, uma sessão por dia; o registro não muda os pontos', () => {
  const s = loja();
  const ingles = s().addIdioma({ codigo: 'en' }), latim = s().addIdioma({ codigo: null, nome: 'Latim' });
  assert.throws(() => s().salvarCiclo([ingles.id], plano({ minutos: 0 })), /minutos/);
  s().salvarCiclo([ingles.id], plano());
  const ciclos = () => s().habits.filter(habit => habit.sourceModule === 'modulo_idiomas');
  const [ciclo] = ciclos();
  assert.deepEqual([ciclo.title, ciclo.areaId, ciclo.subareaId, ciclo.elementId, ciclo.baseValue, ciclo.plannedTimeMinutes],
    ['Estudar Inglês', 'area-comunicacao', 'sub-comunicacao-idiomas', 'ar', 5, 30]);
  const hoje = new Date();
  assert.throws(() => s().registrarEstudo(hoje, { fonte: 'aula' }), /Marque o estudo/);
  s().completeHabit(ciclo.id, 30, hoje);
  const [feita] = ciclos()[0].completions;
  assert.deepEqual(feita.estudo, { idiomaId: ingles.id });
  assert.ok(feita.xpAwarded > 0 && feita.fireSpark > 0 && feita.xpElementId === 'ar');
  const pontos = [s().user.xp_air, s().user.xp_fire];

  s().trocarIdiomaDaVez(latim.id);
  assert.equal(ciclos().length, 1, 'trocar de idioma não cria outro ciclo');
  assert.deepEqual([ciclos()[0].title, ciclos()[0].sourceRefId], ['Estudar Latim', latim.id]);
  s().registrarEstudo(hoje, { topicoId: 'en-to-be', habilidades: ['falar', 'ouvir', 'voar'], fonte: 'duolingo' });
  assert.deepEqual(ciclos()[0].completions[0].estudo, { idiomaId: ingles.id, topicoId: 'en-to-be', habilidades: ['ouvir', 'falar'], fonte: 'duolingo' });
  assert.deepEqual([s().user.xp_air, s().user.xp_fire], pontos);

  s().removeIdioma(latim.id);
  assert.equal(ciclos()[0].sourceRefId, ingles.id, 'o idioma de fora sai e a vez volta ao do ciclo');
  assert.equal(ciclos()[0].recurrenceConfig.until, undefined);
  s().removeIdioma(ingles.id);
  assert.ok(ciclos()[0].recurrenceConfig.until, 'remover o último idioma do ciclo tira o ciclo da rotina');
  assert.equal(ciclos()[0].completions.length, 1);
  const volta = s().addIdioma({ codigo: 'en' });
  s().salvarCiclo([volta.id], plano());
  assert.equal(ciclos()[0].recurrenceConfig.until, undefined);
});

test('vários idiomas no ciclo se revezam em sequência; um só estuda sozinho; desfazer devolve a vez', () => {
  const s = loja();
  const [en, es, it] = ['en', 'es', 'it'].map(codigo => s().addIdioma({ codigo }));
  assert.throws(() => s().salvarCiclo([], plano()), /ao menos um/);
  assert.throws(() => s().salvarCiclo(['nao-existe'], plano()), /não encontrado/);
  s().salvarCiclo([es.id, en.id, it.id], plano());
  const ciclo = () => s().habits.filter(habit => habit.sourceModule === 'modulo_idiomas');
  assert.equal(ciclo().length, 1);
  assert.deepEqual(s().idiomas.map(item => [item.codigo, item.ciclo]), [['en', 2], ['es', 1], ['it', 3]]);
  assert.equal(ciclo()[0].sourceRefId, es.id, 'começa pelo primeiro da sequência');
  assert.equal(ciclo()[0].title, 'Estudar idiomas', 'em sequência o título não leva o nome de um idioma só');

  const dia = n => { const data = new Date(); data.setDate(data.getDate() - n); return data; };
  s().completeHabit(ciclo()[0].id, 30, dia(2));
  assert.equal(ciclo()[0].sourceRefId, en.id, 'depois de estudar um, o próximo fica sugerido');
  s().completeHabit(ciclo()[0].id, 30, dia(1));
  assert.equal(ciclo()[0].sourceRefId, it.id);
  assert.deepEqual(ciclo()[0].completions.map(item => item.estudo.idiomaId), [es.id, en.id]);

  s().uncompleteHabitChild(ciclo()[0].id, dia(1));
  assert.equal(ciclo()[0].sourceRefId, en.id, 'desfazer a sessão devolve a vez');

  // Escolher outro idioma no dia vale; a sequência segue depois dele.
  s().trocarIdiomaDaVez(it.id);
  s().completeHabit(ciclo()[0].id, 30, dia(1));
  assert.equal(ciclo()[0].completions.at(-1).estudo.idiomaId, it.id);
  assert.equal(ciclo()[0].sourceRefId, es.id, 'depois do último da sequência, volta ao primeiro');

  // Quem sai passa a vez adiante; com um só, o ciclo sai da rotina; com um idioma só nada gira.
  s().removeIdioma(es.id);
  assert.equal(ciclo()[0].sourceRefId, en.id);
  assert.equal(ciclo()[0].title, 'Estudar idiomas', 'ainda há dois na sequência');
  s().removeIdioma(en.id);
  assert.equal(ciclo()[0].sourceRefId, it.id);
  assert.equal(ciclo()[0].title, 'Estudar Italiano', 'sobrou um só: o título volta a levar o nome dele');
  s().removeIdioma(it.id);
  assert.ok(ciclo()[0].recurrenceConfig.until, 'sem idioma no ciclo, ele sai da rotina');

  const solo = loja(), um = solo().addIdioma({ codigo: 'en' });
  solo().addIdioma({ codigo: 'es' });
  solo().salvarCiclo([um.id], plano());
  assert.deepEqual(solo().idiomas.map(item => item.ciclo), [1, null]);
  solo().completeHabit(solo().habits.find(habit => habit.sourceModule === 'modulo_idiomas').id, 30, new Date());
  assert.equal(solo().habits.find(habit => habit.sourceModule === 'modulo_idiomas').sourceRefId, um.id);
});

test('a bandeira é uma das do idioma; sem escolha vale a primeira; idioma de fora não tem', () => {
  const s = loja();
  const ingles = s().addIdioma({ codigo: 'en', bandeira: 'us' }), espanhol = s().addIdioma({ codigo: 'es', bandeira: 'us' }), latim = s().addIdioma({ codigo: null, nome: 'Latim', bandeira: 'it' });
  assert.deepEqual([bandeiraDe(ingles), bandeiraDe(espanhol), bandeiraDe(latim)], ['us', 'es', null]);
  assert.equal(s().updateIdioma(ingles.id, { bandeira: 'ca' }).bandeira, 'ca');
  assert.equal(s().updateIdioma(ingles.id, { motivo: 'viagem' }).bandeira, 'ca', 'editar outra coisa mantém a bandeira');
  assert.equal(bandeiraDe({ codigo: 'en' }), 'gb', 'idioma de antes, sem o campo, usa a primeira');
});

test('"continua firme?": domino há 30 dias ou mais volta a perguntar; firme recomeça a contagem; não muda pontos', () => {
  const s = loja(), ingles = s().addIdioma({ codigo: 'en' });
  const pontos = [s().user.xp_air, s().user.xp_fire];
  s().restaurarMarcas(ingles.id, { 'en-to-be': { estado: 'domino', desde: '2026-11-11' }, 'en-plurals': { estado: 'domino', desde: '2026-11-12' }, 'en-there-is': { estado: 'estudando', desde: '2026-01-01' } });
  const agora = () => s().idiomas[0];
  const ids = hoje => paraConfirmar(agora(), topicosDe(agora()), hoje).map(item => item.id);
  assert.deepEqual(ids('2026-12-11'), ['en-to-be'], 'só o domínio de 30 dias ou mais; "estudando" não entra');
  assert.deepEqual(ids('2026-12-12'), ['en-to-be', 'en-plurals']);
  s().confirmarFirmeza(ingles.id, 'en-to-be');
  assert.deepEqual(ids('2026-12-12'), ['en-plurals'], 'firme tira da fila');
  assert.equal(agora().marcas['en-to-be'].estado, 'domino');
  s().confirmarFirmeza(ingles.id, 'en-there-is');
  assert.equal(agora().marcas['en-there-is'].estado, 'estudando', 'só vale para quem está dominado');
  assert.deepEqual([s().user.xp_air, s().user.xp_fire], pontos);
});

test('aviso de foco: só fala com 5 sessões em 28 dias e quando menos de um quarto tocou o foco; o foco é conferido', () => {
  const s = loja();
  const ingles = s().addIdioma({ codigo: 'en', foco: ['conversar', 'falar', 'voar', 'conversar'] });
  assert.deepEqual(ingles.foco, ['conversar', 'falar'], 'só habilidades conhecidas, sem repetir, na ordem da lista');
  assert.deepEqual(s().updateIdioma(ingles.id, { motivo: 'viagem' }).foco, ['conversar', 'falar'], 'editar outra coisa mantém o foco');
  assert.deepEqual(s().updateIdioma(ingles.id, { foco: [] }).foco, []);
  const dia = (n, habilidades) => ({ dia: `2026-12-${String(11 - n).padStart(2, '0')}`, habilidades });
  const lendo = [0, 1, 2, 3, 4, 5].map(n => dia(n, ['ler']));
  const com = foco => ({ foco });
  assert.equal(avisoDeFoco(com([]), lendo, '2026-12-11'), null, 'sem foco, nada a avisar');
  assert.equal(avisoDeFoco(com(['conversar']), lendo.slice(0, 4), '2026-12-11'), null, 'poucas sessões não bastam');
  assert.deepEqual(avisoDeFoco(com(['conversar']), lendo, '2026-12-11'), { foco: ['conversar'], sessoes: 6, noFoco: 0, maisPraticada: 'ler' });
  assert.equal(avisoDeFoco(com(['conversar']), [...lendo, dia(0, ['conversar']), dia(1, ['conversar']), dia(2, ['falar', 'conversar'])], '2026-12-11'), null, 'um quarto ou mais no foco: tudo bem');
  assert.equal(avisoDeFoco(com(['conversar']), [...lendo, dia(0, undefined), dia(1, [])], '2026-12-11')?.sessoes, 6, 'sessão sem habilidade informada não conta');
  assert.equal(avisoDeFoco(com(['conversar']), lendo.map(item => ({ ...item, dia: '2026-10-01' })), '2026-12-11'), null, 'sessões antigas (mais de 28 dias) não contam');
});

test('fase 3: nível por habilidade, palavras com revisão espaçada, provas, livros e exportação; nada disso dá pontos', () => {
  const s = loja(), ingles = s().addIdioma({ codigo: 'en' });
  const pontos = [s().user.xp_air, s().user.xp_fire];
  const agora = () => s().idiomas[0];
  const d = new Date(), hoje = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  s().definirNivelHabilidade(ingles.id, 'ouvir', 'B1');
  assert.equal(agora().nivelPorHabilidade.ouvir, 'B1');
  assert.throws(() => s().definirNivelHabilidade(ingles.id, 'ouvir', 'N5'), /fora da escala/);
  assert.throws(() => s().definirNivelHabilidade(ingles.id, 'voar', 'B1'), /desconhecida/);
  s().definirNivelHabilidade(ingles.id, 'ouvir', '');
  assert.deepEqual(agora().nivelPorHabilidade, {});

  assert.throws(() => s().addPalavra(ingles.id, { termo: '   ' }), /Escreva/);
  s().addPalavra(ingles.id, { termo: 'serendipity', traducao: 'acaso feliz', exemplo: 'A pure serendipity.' });
  assert.throws(() => s().addPalavra(ingles.id, { termo: 'Serendipity' }), /já está/);
  const [palavra] = agora().palavras;
  assert.deepEqual([palavra.caixa, palavra.proxima, palavrasParaRevisar(agora(), hoje).length], [0, hoje, 1], 'palavra nova vence hoje');
  s().revisarPalavra(ingles.id, palavra.id, true);
  assert.deepEqual([agora().palavras[0].caixa, agora().palavras[0].proxima, agora().palavras[0].acertos], [1, somarDias(hoje, 1), 1]);
  s().revisarPalavra(ingles.id, palavra.id, true);
  assert.deepEqual([agora().palavras[0].caixa, agora().palavras[0].proxima], [2, somarDias(hoje, 3)], 'cada acerto espaça mais');
  for (let i = 0; i < 10; i++) s().revisarPalavra(ingles.id, palavra.id, true);
  assert.deepEqual([agora().palavras[0].caixa, agora().palavras[0].proxima], [6, somarDias(hoje, 60)], 'o teto é 60 dias');
  s().revisarPalavra(ingles.id, palavra.id, false);
  assert.deepEqual([agora().palavras[0].caixa, agora().palavras[0].proxima, agora().palavras[0].erros], [0, somarDias(hoje, 1), 1], 'esquecer volta amanhã');
  assert.equal(palavrasParaRevisar(agora(), hoje).length, 0);
  assert.equal(palavrasParaRevisar(agora(), somarDias(hoje, 1)).length, 1);

  assert.throws(() => s().addProva(ingles.id, { nome: '', data: '2027-03-10' }), /nome/);
  assert.throws(() => s().addProva(ingles.id, { nome: 'TOEFL', data: '2027-02-30' }), /data/);
  s().addProva(ingles.id, { nome: 'TOEFL', data: somarDias(hoje, 20) });
  s().addProva(ingles.id, { nome: 'Cambridge B2', data: somarDias(hoje, 5) });
  s().addProva(ingles.id, { nome: 'Teste de nivelamento', data: somarDias(hoje, -30), resultado: 'B1', feita: true });
  assert.deepEqual(provasEmOrdem(agora(), hoje).map(item => item.nome), ['Cambridge B2', 'TOEFL', 'Teste de nivelamento']);
  const toefl = agora().provas.find(item => item.nome === 'TOEFL');
  s().updateProva(ingles.id, toefl.id, { nome: 'TOEFL', data: toefl.data, resultado: '92', feita: true });
  assert.deepEqual(provasEmOrdem(agora(), hoje).map(item => item.nome), ['Cambridge B2', 'TOEFL', 'Teste de nivelamento'], 'feitas depois das que vêm, da mais recente à mais antiga');
  assert.equal(agora().provas.find(item => item.id === toefl.id).resultado, '92');
  assert.throws(() => s().updateProva(ingles.id, 'nao-existe', { nome: 'X', data: hoje }), /não encontrada/);
  s().removeProva(ingles.id, toefl.id);
  assert.equal(agora().provas.length, 2);

  const [livro1, livro2] = [s().addBook({ titulo: 'Grammar', paginas: 100, genero: 'ficcao' }), s().addBook({ titulo: 'Grammar in Use', paginas: 100, genero: 'ficcao' })];
  s().ligarLivroAoIdioma(ingles.id, livro1.id, true); s().ligarLivroAoIdioma(ingles.id, livro1.id, true); s().ligarLivroAoIdioma(ingles.id, livro2.id, true, false);
  assert.deepEqual(agora().livros, [livro1.id, livro2.id], 'ligar duas vezes não repete');
  s().ligarLivroAoIdioma(ingles.id, livro1.id, false);
  assert.deepEqual(agora().livros, [livro2.id]);

  s().addPalavra(ingles.id, { termo: '=SOMA(A1)', traducao: 'diz "oi"; e segue' });
  const csv = palavrasEmCsv(agora());
  assert.ok(csv.startsWith('\uFEFFpalavra;traducao;exemplo;entrou_em;proxima_revisao;acertos;erros\r\n'), 'marca de UTF-8 e ponto e vírgula, para o Excel em português');
  assert.ok(csv.includes(`'=SOMA(A1);"diz ""oi""; e segue"`), 'texto com cara de fórmula ganha aspa; ponto e vírgula e aspas são protegidos');
  const arquivo = exportarIdioma(agora(), topicosDe(agora()), [{ id: livro2.id, titulo: 'Grammar in Use' }], hoje);
  assert.deepEqual([arquivo.idioma, arquivo.palavras.length, arquivo.provas.length, arquivo.livros], ['Inglês', 2, 2, ['Grammar in Use']]);
  assert.ok(arquivo.topicos.length > 100 && arquivo.topicos[0].estado === 'nao-vi' && !('id' in arquivo.topicos[0]));

  assert.deepEqual([s().user.xp_air, s().user.xp_fire], pontos);
});

test('nivelamento: o store guarda o teste em andamento, o resumo no histórico e nada disso dá pontos', () => {
  const s = loja(), { id } = s().addIdioma({ codigo: 'en' });
  const agora = () => s().idiomas[0];
  const pontosAntes = JSON.stringify(s().habits);
  const curso = { id: 't1', comecouEm: '2026-12-15', sorteio: Array.from({ length: 36 }, (_, i) => `q${i}`).join(','), respostas: { q0: 1 } };
  s().guardarNivelamentoEmCurso(id, curso);
  assert.deepEqual(agora().nivelamentoEmCurso, curso);
  const feito = { id: 't1', dia: '2026-12-15', nivel: 'A2', blocos: { A1: { acertos: 4, respondidas: 4, passou: true } }, erradas: [] };
  s().registrarNivelamento(id, feito);
  assert.equal(agora().nivelamentoEmCurso, undefined, 'terminado, não fica em andamento');
  assert.deepEqual(agora().nivelamentos, [feito]);
  s().registrarNivelamento(id, { ...feito, id: 't2', dia: '2026-12-16', nivel: 'B1' });
  assert.deepEqual(agora().nivelamentos.map(item => item.id), ['t2', 't1']);
  s().guardarNivelamentoEmCurso(id, curso);
  s().guardarNivelamentoEmCurso(id, null);
  assert.equal(agora().nivelamentoEmCurso, undefined, 'descartar apaga');
  assert.equal(agora().nivelamentos.length, 2);
  assert.equal(JSON.stringify(s().habits), pontosAntes, 'nenhum ciclo nem ponto mudou');
});

test('livro ligado ao idioma divide os pontos da leitura 70/30 com Idiomas; desligar devolve a área do gênero; o total não muda', () => {
  const s = loja(), [ingles, espanhol] = ['en', 'es'].map(codigo => s().addIdioma({ codigo }));
  const gramatica = s().addBook({ titulo: 'Grammar', paginas: 300, genero: 'ficcao' });
  const magia = s().addBook({ titulo: 'Magia', paginas: 200, genero: 'espiritualidade' });
  const area = id => { const livro = s().books.find(item => item.id === id); return [livro.areaSecundariaId, livro.subareaSecundariaId]; };
  const plano = { meta: { porDia: 20 }, recurrenceType: 'DAILY', recurrenceConfig: {}, minutos: 30 };
  const ciclo = () => s().habits.find(habit => habit.sourceModule === 'modulo_leitura');

  assert.throws(() => s().ligarLivroAoIdioma(ingles.id, 'nao-existe', true), /Livro não encontrado/);
  s().ligarLivroAoIdioma(ingles.id, gramatica.id, true);
  assert.deepEqual(area(gramatica.id), ['area-comunicacao', 'sub-comunicacao-idiomas']);
  s().startReading(gramatica.id, plano);
  assert.equal(ciclo().areaSecondaryId1, 'area-comunicacao', 'o ciclo da Leitura herda a área do livro');
  s().completeHabit(ciclo().id, 30);
  const [feita] = ciclo().completions;
  assert.deepEqual(feita.xpShares.map(item => item.areaId), ['area-leitura', 'area-comunicacao']);
  assert.ok(Math.abs(feita.xpShares[0].xp / feita.xpAwarded - .7) < .01 && Math.abs(feita.xpShares[1].xp / feita.xpAwarded - .3) < .01, '70/30');
  assert.ok(Math.abs(feita.xpShares[0].xp + feita.xpShares[1].xp - feita.xpAwarded) < .01, 'a Leitura paga uma vez só: o total é o mesmo');

  // Sem dividir: o livro só fica ligado e guarda a área que tinha.
  s().ligarLivroAoIdioma(ingles.id, magia.id, true, false);
  assert.equal(area(magia.id)[0], 'area-espiritualidade');
  assert.deepEqual(s().idiomas[0].livros, [gramatica.id, magia.id]);
  // Dividir um livro que já tinha outra área troca por Idiomas, e desligar volta à do gênero.
  s().ligarLivroAoIdioma(espanhol.id, magia.id, true);
  assert.deepEqual(area(magia.id), ['area-comunicacao', 'sub-comunicacao-idiomas']);
  s().ligarLivroAoIdioma(ingles.id, magia.id, false);
  assert.equal(area(magia.id)[0], 'area-comunicacao', 'outro idioma ainda usa o livro: a divisão fica');
  s().ligarLivroAoIdioma(espanhol.id, magia.id, false);
  assert.equal(area(magia.id)[0], 'area-espiritualidade', 'ninguém mais usa: volta à área do gênero');

  // Remover o idioma solta o livro e devolve a área; a sessão já feita não muda.
  s().removeIdioma(ingles.id);
  assert.equal(area(gramatica.id)[0], null);
  assert.deepEqual(ciclo().completions[0].xpShares, feita.xpShares);
});

async function copiaCom(prepare) {
  const f = fixture(); prepare(f.core.getState);
  const text = await f.createProgressBackup(f.captureProgress('http://fixture.test'));
  const archive = JSON.parse(text);
  return { core: archive.stores.core.state, fitness: archive.stores.fitness.state };
}

const clientFor = userId => ({
  auth: { getUser: async () => ({ data: { user: { id: userId } }, error: null }) },
  rpc: async (name, args) => {
    const { sql, params } = rpcSql(name, args);
    try { return { data: (await userQuery(db, userId, sql, params)).rows[0].value, error: null }; }
    catch (error) { return { data: null, error: { message: error.message } }; }
  },
});
function aparelho(userId, start) {
  let state = structuredClone(start);
  const rec = createRecordSync({ transport: createSyncTransport(clientFor(userId), userId), base: memoryBase(), readSaved: () => structuredClone(state), writeSaved: next => { state = structuredClone(next); } });
  return { sync: () => rec.sync(), edit: fn => fn(state.core), get state() { return state; } };
}

test('a cópia de segurança leva uma linha por idioma em languages; sem idioma, fica como antes', async () => {
  const sem = await copiaCom(() => {});
  assert.equal('idiomas' in sem.core, false);
  const com = await copiaCom(s => { s().addIdioma({ codigo: 'en' }); });
  const linhas = toRecords(com).filter(row => row.table === 'languages');
  assert.equal(linhas.length, 1);
  assert.equal(linhas[0].id, linhas[0].data.id);
});

test('dois aparelhos marcam tópicos diferentes do mesmo idioma e ficam com os dois; a tabela fica fechada', async () => {
  const userId = randomUUID();
  await db.query('insert into auth.users(id) values($1)', [userId]);
  const comIngles = await copiaCom(s => { s().addIdioma({ codigo: 'en' }); });
  const celular = aparelho(userId, comIngles), notebook = aparelho(userId, comIngles);
  await celular.sync(); await notebook.sync();
  const marca = { estado: 'domino', desde: '2026-12-10' };
  celular.edit(core => { core.idiomas[0].marcas['en-to-be'] = marca; });
  notebook.edit(core => { core.idiomas[0].marcas['en-pronouns'] = marca; core.idiomas[0].ocultos.push('en-articles-basic'); });
  await celular.sync(); await notebook.sync(); await celular.sync();
  assert.deepEqual(Object.keys(celular.state.core.idiomas[0].marcas).sort(), ['en-pronouns', 'en-to-be']);
  assert.deepEqual(celular.state.core.idiomas[0].ocultos, ['en-articles-basic']);
  assert.equal(canonicalJson(celular.state), canonicalJson(notebook.state));
  celular.edit(core => { delete core.idiomas; });
  await celular.sync(); await notebook.sync();
  assert.equal(notebook.state.core.idiomas?.length ?? 0, 0);
  const aberta = await db.query(`select has_table_privilege('authenticated', 'progress_sync.languages', 'select') as ler, relrowsecurity as rls from pg_class where oid = 'progress_sync.languages'::regclass`);
  assert.deepEqual([aberta.rows[0].ler, aberta.rows[0].rls], [false, true]);
});
