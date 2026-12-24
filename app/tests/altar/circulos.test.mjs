import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// ADR-038, o lado do app: o que sobe, o que se aceita do servidor e quanto paga.
const out = await build({ stdin: { contents: "export * from './src/lib/altar/circulos'; export { dailyDateKey } from './src/lib/cycles/daily-tracking';", resolveDir: process.cwd(), loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, plain = valor => JSON.parse(JSON.stringify(valor));
const AGORA = Date.parse('2027-01-10T20:00:00Z'), em = horas => new Date(AGORA + horas * 3_600_000).toISOString();
const ID = '11111111-1111-4111-8111-111111111111', passos = [{ tipo: 'silencio', texto: 'Silêncio.' }];
const encontro = (id, horas, presencas = [], ritual = { id: ID, nome: 'Roda', passos }) => ({ id, quando: em(horas), ritual, presencas });
const circulo = (encontros, extra = {}) => lib.lerCirculos([{ id: 'c', nome: 'Lua', cuido: false, pessoas: [{ id: 'a', nome: 'Ana', cuida: true, eu: true }, { id: 'b', nome: 'Bia', cuida: false, eu: false }], encontros, ...extra }])[0];

test('para o grupo só vão nome, intenção e passos: o que é da pessoa fica no aparelho', () => {
  const ritual = { id: ID, kind: 'ritual', nome: 'Manhã', intencao: 'Calma', caminhoId: 'caminho:umbanda', plantaIds: ['p'], associacoes: ['santo'], marca: 'm', modelo: 'x', guardado: true, cadastro: '2027-01-01', passos: [{ id: 'z', tipo: 'gesto', texto: 'Faça.', elemento: 'fogo', minutos: 3, vezes: 7, cicloId: 'meu-ciclo' }] };
  assert.deepEqual(plain(lib.ritualParaOGrupo(ritual)), { id: ID, nome: 'Manhã', intencao: 'Calma', passos: [{ tipo: 'gesto', texto: 'Faça.', elemento: 'fogo', minutos: 3, vezes: 7 }] });
});

test('o que chega de outra pessoa só passa se tiver a forma certa', () => {
  for (const ruim of [null, 'x', {}, [null, 3, {}, { id: 'c' }]]) assert.deepEqual(plain(lib.lerCirculos(ruim)), []);
  const lido = circulo([
    encontro('e1', 1, [{ pessoa: 'b', palavra: 'a'.repeat(500) }, {}, 7], { id: 'altar-dia', nome: 'N'.repeat(300), cicloId: 'x', passos: [{ tipo: 'silencio', texto: 'Ok.', elemento: 'plasma', minutos: 9999, vezes: 1, cicloId: 'alheio' }, { tipo: 'invadir', texto: 'x' }, { tipo: 'gesto' }, 5] }),
    encontro('e2', 1, [], { nome: 'Sem passos', passos: [] }), { id: 'e3', quando: 'ontem', ritual: { nome: 'x', passos } },
  ]);
  assert.deepEqual(lido.encontros.map(item => item.id), ['e1']);
  const [{ ritual, presencas }] = lido.encontros;
  assert.equal(ritual.id, 'e1', 'identidade estranha dá lugar à do encontro');
  assert.equal(ritual.nome.length, 80);
  assert.deepEqual(plain(ritual.passos), [{ id: 'passo-0', tipo: 'silencio', texto: 'Ok.' }]);
  assert.deepEqual(presencas.map(item => [item.pessoa, item.palavra.length]), [['b', 140]]);
});

test('o encontro abre uma hora antes e fecha sete dias depois; o que espera por mim vem primeiro', () => {
  const estado = horas => lib.estadoDoEncontro({ quando: em(horas) }, AGORA);
  assert.deepEqual([2, 1, 0, -24 * 7, -24 * 7 - 1].map(estado), ['marcado', 'aberto', 'aberto', 'aberto', 'passou']);
  const { aVir, passados } = lib.encontrosEmOrdem(circulo([encontro('longe', 48), encontro('velho', -400), encontro('perto', 3), encontro('devo', -5), encontro('fiz', -2, [{ pessoa: 'a' }]), encontro('sobdela', -3, [{ pessoa: 'b' }])]), AGORA);
  assert.deepEqual(aVir.map(item => item.id), ['devo', 'sobdela', 'perto', 'longe']);
  assert.deepEqual(passados.map(item => item.id), ['fiz', 'velho']);
});

test('egrégora: soma quatro semanas do grupo, enche com duas presenças por pessoa e não diz quem faltou', () => {
  const ler = encontros => plain(lib.egregora(circulo(encontros), AGORA));
  assert.deepEqual(ler([]), { presencas: 0, pessoas: 0, luz: 0 });
  assert.deepEqual(ler([encontro('x', -1, [{ pessoa: 'b' }]), encontro('y', -24 * 29, [{ pessoa: 'a' }])]), { presencas: 1, pessoas: 1, luz: .25 });
  assert.equal(ler(Array.from({ length: 9 }, (_, i) => encontro(`e${i}`, -i, [{ pessoa: 'a' }]))).luz, 1);
});

test('o ritual do círculo paga como qualquer ritual, uma vez no dia mesmo feito também sozinho, e não entra na lista', () => {
  const { core } = fixture(), s = () => core.getState(), hoje = lib.dailyDateKey(new Date());
  const pago = () => s().habits.find(item => item.id === 'altar-dia')?.completions.find(item => item.dateKey === hoje)?.xpAwarded;
  const meu = s().addRitual({ nome: 'Meu', passos });
  const doGrupo = { ...lib.lerCirculos([{ id: 'c', nome: 'Lua', encontros: [encontro('e', 0, [], lib.ritualParaOGrupo(meu))] }])[0].encontros[0].ritual };
  const feito = s().registrarRitualDoCirculo(doGrupo, { nota: 'Só minha' });
  assert.equal(pago(), 5);
  assert.equal(feito.nota, 'Só minha');
  s().registrarRitual(meu.id);
  assert.equal(pago(), 5, 'o mesmo ritual, sozinho e em grupo, paga uma vez');
  s().registrarRitualDoCirculo({ ...doGrupo, id: ID });
  assert.equal(pago(), 10, 'outro ritual paga o dele');
  assert.equal(s().altarItens.filter(item => item.kind === 'ritual').length, 1);
});

test('erro do servidor vira frase para a pessoa; sem rede, também', async () => {
  const conta = resposta => async () => ({ userId: 'u', client: { rpc: async (nome, dados) => resposta(nome, dados) } });
  await assert.rejects(lib.entrarNoCirculo(conta(() => ({ data: null, error: { message: 'circulo_cheio' } })), 'A', 'Eu'), /já tem 30 pessoas/);
  await assert.rejects(lib.buscarCirculos(conta(() => ({ data: null, error: { message: 'relation x' } }))), /Não deu certo agora/);
  await assert.rejects(lib.buscarCirculos(async () => { throw new Error('offline'); }), /Sem conexão/);
  let visto;
  await lib.marcarEncontro(conta((nome, dados) => { visto = { nome, dados }; return { data: null, error: null }; }), 'c', { id: ID, nome: 'R', passos, caminhoId: 'segredo' }, new Date(AGORA));
  assert.equal(visto.nome, 'circulo_marcar');
  assert.ok(!JSON.stringify(visto.dados).includes('segredo'));
  assert.equal(lib.codigoLegivel('ABCDEF123456'), 'ABCD-EF12-3456');
});
