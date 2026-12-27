import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { fixture } from '../backup/load-progress.mjs';

// Sopro, fase 2 (ADR-039; Matheus, 27/12/2026): as ligações com o Altar e com os outros módulos. Nenhum ponto novo, e nada se marca sozinho.
const out = await build({ stdin: { contents: `export * from './src/lib/sopro/ligacoes'; export * from './src/lib/sopro/praticas'; export * from './src/lib/sopro/sessao'; export { PRATICAS_DO_ALTAR } from './src/lib/altar/praticas'; export { MODELOS } from './src/lib/altar/modelos';
  export { FEITICOS } from './src/lib/altar/feiticos'; export { ritualParaOGrupo } from './src/lib/altar/circulos'; export { pontePorId } from './src/lib/altar/explorar'; export { painelPadrao, cartoesAusentes, lerPainel } from './src/lib/santuario/painel';
  export { encodeCore, decodeCore } from './src/lib/domain/format2'; export { dailyDateKey } from './src/lib/cycles/daily-tracking';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, ler = arquivo => readFileSync(arquivo, 'utf8');
const HOJE = lib.dailyDateKey(new Date()), dia = n => { const d = new Date(`${HOJE}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - n); return d.toISOString().slice(0, 10); };
const novo = () => { const f = fixture(); return () => f.core.getState(); };
/** O endereço existe mesmo no Sopro. */
const abre = para => {
  const [caminho, resto = ''] = para.split('?'), pedidos = new URLSearchParams(resto); assert.equal(caminho, '/sopro', para);
  if (pedidos.get('pratica')) assert.ok(lib.praticaDoSopro(pedidos.get('pratica')), para);
  if (pedidos.get('porta')) assert.ok(lib.portaDoSopro(pedidos.get('porta')), para);
  if (pedidos.get('momento')) assert.ok(lib.MOMENTOS.some(item => item.id === pedidos.get('momento')), para);
  if (pedidos.get('grupo')) assert.equal(pedidos.get('grupo'), 'noite', para);
};

test('cada módulo convida para um lugar que existe, cabe na tela e não promete efeito', () => {
  for (const [id, ligacao] of Object.entries(lib.LIGACOES)) { abre(ligacao.para); assert.ok(ligacao.nome.length <= 32 && ligacao.texto.length <= 44, id); assert.deepEqual(lib.lerDeOnde(ligacao.de), ligacao.de, id); }
  assert.doesNotMatch(JSON.stringify(lib.LIGACOES), /—|cura|trata |melhora|garant|pontos/i);
  for (const [id, arquivo] of [['repouso', 'pages/Repouso'], ['sonhos', 'pages/Repouso'], ['chakras', 'components/chakras/Praticas'], ['mare', 'pages/Mare'], ['treino', 'pages/fitness/WorkoutSummary'], ['oficio', 'components/oficio/PontoDoOficio'], ['liceu', 'components/liceu/EstudarAgora']])
    assert.ok(ler(`src/${arquivo}.tsx`).includes(`<ConviteDoSopro id="${id}"`), id);
  // O foco só manda embora quem guarda o tempo em pausa.
  assert.match(ler('src/components/foco/FocoTimer.tsx'), /!running && pausaCom \?/); for (const tela of ['Ciclos', 'Rituais']) assert.ok(ler(`src/pages/${tela}.tsx`).includes('pausaCom='), tela);
  assert.doesNotMatch(ler('src/components/altar/PoderDoObjeto.tsx'), /pausaCom/, 'ali, fechar zera o tempo');
});

test('a volta leva ao módulo de onde a pessoa veio, e só a endereço de dentro do app', () => {
  const oficio = { para: '/oficio', nome: 'Ofício' }, momento = { para: '/sopro?momento=pausar', nome: 'Só uma pausa', antes: oficio };
  assert.deepEqual(lib.lerDeOnde(momento), momento); assert.deepEqual(lib.origemDe(momento), oficio); assert.equal(lib.origemDe({ para: '/sopro', nome: 'Sopro' }), undefined); assert.equal(lib.origemDe(undefined), undefined);
  for (const ruim of [null, 3, {}, { para: 'https://x.com', nome: 'x' }, { para: '//x.com', nome: 'x' }, { para: '/altar' }, { para: '/altar', nome: 5 }]) assert.equal(lib.lerDeOnde(ruim), undefined, JSON.stringify(ruim));
  const volta = { para: '/mare', nome: 'Maré' }; volta.antes = volta; assert.ok(lib.lerDeOnde(volta), 'uma corrente sem fim não trava');
});

test('toda prática do Altar que tem guia chega a ele, e as que pedem objeto ou rito ficam no Altar', () => {
  const com = lib.PRATICAS_DO_ALTAR.filter(item => lib.guiaDaPratica(item.id)); for (const item of com) abre(lib.guiaDaPratica(item.id));
  assert.deepEqual(com.map(item => item.id).sort(), [...new Set(lib.PRATICAS_DO_SOPRO.map(item => item.vale))].sort());
  assert.deepEqual(['respiracao', 'meditacao', 'visualizacao', 'mantra', 'nidra', 'aterramento'].map(lib.guiaDaPratica), ['/sopro?porta=respirar', '/sopro?porta=meditar', '/sopro?porta=imaginar', '/sopro?pratica=mantra', '/sopro?pratica=nidra', '/sopro?pratica=raizes']);
  for (const id of ['trataka', 'vela', 'nada', undefined]) assert.equal(lib.guiaDaPratica(id), undefined);
  assert.equal(lib.guiaDoCiclo({ sourceModule: 'modulo_altar', sourceRefId: 'pratica:mantra' }), '/sopro?pratica=mantra');
  for (const habit of [{ sourceModule: 'modulo_altar', sourceRefId: 'ritual:x' }, { sourceModule: 'modulo_mare' }, {}]) assert.equal(lib.guiaDoCiclo(habit), undefined);
  assert.match(ler('src/components/altar/FolhaDaPratica.tsx'), /Fazer com o guia/); assert.match(ler('src/pages/Ciclos.tsx'), /<GuiaDoCiclo/);
});

test('a prática que está nos Ciclos se conclui pelo guia, uma vez, com os mesmos pontos', () => {
  const pago = usar => {
    const s = novo(); s().repetirNoAltar('pratica:respiracao', { nome: 'Respirar', agenda: { type: 'DAILY', config: {} } });
    usar(s); return s().habits.filter(habit => habit.sourceModule === 'modulo_altar').flatMap(habit => habit.completions.map(feita => [habit.sourceRefId, feita.xpAwarded]));
  };
  const guia = pago(s => { s().registrarSopro('longa', { minutos: 3 }); s().registrarSopro('zumbido', { minutos: 2 }); }), mao = pago(s => { s().registrarPratica('respiracao', { minutos: 3 }); s().registrarPratica('respiracao', { minutos: 2 }); });
  assert.deepEqual(guia, mao); assert.equal(guia.length, 1); assert.equal(guia[0][0], 'pratica:respiracao');
});

test('o preparo do sonho só faz a pergunta: vale a noite daquele dia, e nunca marca o selo', () => {
  const feito = (guia, quando, extra = {}) => ({ kind: 'feito', guia, dia: quando, ...extra }), ver = (registros, pendente = null) => lib.preparoDaNoite(registros, pendente, HOJE)?.id;
  assert.equal(ver([feito('lucido', dia(1))]), 'lucido'); assert.equal(ver([feito('projecao', HOJE)]), 'projecao'); assert.equal(ver([], { pratica: 'lucido', dia: dia(1) }), 'lucido');
  for (const registros of [[], [feito('lucido', dia(2))], [feito('nidra', dia(1))], [feito('lucido', dia(1), { apagado: true })], [{ kind: 'palpite', dia: HOJE }]]) assert.equal(ver(registros), undefined);
  assert.equal(ver([feito('lucido', dia(1)), feito('projecao', HOJE)]), 'projecao', 'a mais recente');
  const folha = ler('src/components/repouso/RegistroDeSonho.tsx'); assert.match(folha, /useState\(dados\?\.lucido \?\? false\)/); assert.match(folha, /useState\(dados\?\.projecao \?\? false\)/);
});

test('o guia do passo: só o que combina com o tipo, guardado com o ritual e levado ao círculo, sem mudar os pontos', () => {
  for (const [tipo, guias] of Object.entries(lib.GUIAS_DO_PASSO)) { assert.ok(guias.length >= 3, tipo); for (const guia of guias) assert.ok(guia.porta !== 'noite' && !guia.mudo && !guia.hz && (guia.ritmo || guia.falas?.length || guia.elemento), `${tipo}: ${guia.id}`); }
  assert.equal(lib.guiaDoPasso({ tipo: 'respiracao', guia: 'longa' }).id, 'longa'); for (const passo of [{ tipo: 'gesto', guia: 'longa' }, { tipo: 'respiracao', guia: 'projecao' }, { tipo: 'respiracao' }]) assert.equal(lib.guiaDoPasso(passo), undefined);
  const s = novo(), passo = { tipo: 'respiracao', texto: 'Solte o ar.', minutos: 2 }, base = s().addRitual({ nome: 'Sem guia', passos: [passo] }), com = s().addRitual({ nome: 'Com guia', passos: [{ ...passo, guia: 'longa' }, { tipo: 'gesto', texto: 'Pare.', guia: 'longa' }] });
  assert.deepEqual([base.passos[0].guia, com.passos[0].guia, com.passos[1].guia], [undefined, 'longa', undefined]);
  const volta = lib.decodeCore(lib.encodeCore(JSON.parse(JSON.stringify(s())))), itens = (volta.state ?? volta).altarItens; assert.equal(itens.find(item => item.id === com.id).passos[0].guia, 'longa');
  assert.equal(lib.ritualParaOGrupo(com).passos[0].guia, 'longa');
  const pago = guia => { const loja = novo(), ritual = loja().addRitual({ nome: 'R', passos: [{ ...passo, guia }] }); loja().registrarRitual(ritual.id, { minutos: 2 }); return loja().habits.flatMap(habit => habit.completions.map(feita => feita.xpAwarded)); };
  assert.deepEqual(pago('longa'), pago(undefined));
});

test('o Ritual do Ar: do ar da janela ao ar da voz, com guias que existem', () => {
  const ritual = lib.MODELOS.find(item => item.id === 'ritual-do-ar'); assert.ok(ritual);
  assert.deepEqual(ritual.passos.flatMap(passo => passo.guia ?? []), ['longa', 'redor', 'elemento']); assert.ok(ritual.passos.filter(passo => passo.elemento === 'ar').length >= 5); assert.ok(ritual.passos.some(passo => passo.tipo === 'palavra'));
  for (const modelo of [...lib.MODELOS, ...lib.FEITICOS]) for (const passo of modelo.passos) if (passo.guia) assert.ok(lib.guiaDoPasso(passo), `${modelo.id}: ${passo.guia}`);
  // Dentro do ritual, a respiração guiada também termina soltando o ar.
  for (const guia of lib.GUIAS_DO_PASSO.respiracao) { const total = lib.totalDe(2, guia.ritmo); assert.equal(total % lib.cicloDe(guia.ritmo), 0, guia.id); assert.equal(guia.ritmo.at(-1).ar, 0, guia.id); }
  assert.match(ler('src/pages/altar.css'), /reduced-motion: reduce\) \{ \.altar-sopro, \.altar-sopro\[data-guia\]/);
});

test('a ponte "O sopro da vida" junta portas diferentes e leva a praticar', () => {
  const ponte = lib.pontePorId('sopro'); assert.ok(new Set(ponte.vozes.map(voz => voz.porta)).size >= 5); abre(ponte.fazer.para); assert.match(ler('src/components/altar/CeuDasPontes.tsx'), /ponte\.fazer/);
});

test('o cartão do Santuário existe, mas ninguém o recebe sem pedir', () => {
  const padrao = lib.painelPadrao(); assert.ok(!padrao.cartoes.some(cartao => cartao.id === 'sopro'));
  assert.ok(!lib.lerPainel({ cartoes: [{ id: 'botica', tamanho: '2x1', col: 0, linha: 0 }], conhecidos: ['botica'] }).cartoes.some(cartao => cartao.id === 'sopro'), 'cartão novo não entra sozinho');
  assert.ok(lib.cartoesAusentes(padrao, ['sopro']).some(cartao => cartao.id === 'sopro')); assert.ok(lib.lerPainel({ cartoes: [{ id: 'sopro', tamanho: '1x1', col: 0, linha: 0 }] }).cartoes.some(cartao => cartao.id === 'sopro'), 'quem põe, fica com ele');
});
