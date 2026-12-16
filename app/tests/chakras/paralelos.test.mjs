import { test } from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// Chakras (ADR-017), fase 3: o que os módulos anotaram nas mesmas duas semanas e o que o Santuário pode mostrar.
const out = await build({ stdin: { contents: ['paralelos', 'santuario', 'leitura', 'frases', 'chakras'].map(m => `export * from './src/lib/chakras/${m}';`).join('\n'), resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, alias: { '@': `${process.cwd()}/src` }, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const { CHAKRAS, FRASES, GESTOS, concluirLeitura, janelaDe, noSantuario, paralelosDoChakra } = mod.exports;

const vazio = { sleepEntries: [], cofreLancamentos: [], foodEntries: [], mares: [], habits: [], tasks: [], workShifts: [], idiomas: [], leiturasDoOraculo: [], diarioDoCeu: [] };
const janela = janelaDe('2026-12-16');

test('a janela são os 14 dias que terminam na leitura', () => assert.deepEqual(janela, { de: '2026-12-03', ate: '2026-12-16' }));

test('quem não usa um módulo não ouve falar dele', () => {
  for (const chakra of CHAKRAS) assert.deepEqual(paralelosDoChakra(chakra.id, vazio, janela), []);
});

test('raiz: noites, lançamentos sem valor em dinheiro e dias com comida, só dentro da janela', () => {
  const dados = { ...vazio,
    sleepEntries: [{ tipo: 'noite', dia: '2026-12-10', minutos: 400 }, { tipo: 'noite', dia: '2026-12-11', minutos: 440 }, { tipo: 'cochilo', dia: '2026-12-11', minutos: 30 }, { tipo: 'noite', dia: '2026-12-02', minutos: 100 }],
    cofreLancamentos: [{ kind: 'out', dia: '2026-12-16', valor: 987654 }, { kind: 'balance', dia: '2026-12-16', valor: 1 }],
    foodEntries: [{ dia: '2026-12-03' }, { dia: '2026-12-03' }],
  };
  assert.deepEqual(paralelosDoChakra('raiz', dados, janela), [
    'Repouso: 2 noites anotadas, média de 7 h 00 min.', 'Cofre: 1 lançamento anotado.', 'Caldeirão: comida anotada em 1 dia.']);
  assert.doesNotMatch(paralelosDoChakra('raiz', dados, janela).join(' '), /987|R\$/);
});

test('Maré só resume o humor com o mínimo de dias; as áreas somam encargos e ciclos', () => {
  const mare = dia => ({ id: dia, dia, registradoEm: `${dia}T12:00:00.000Z`, tipo: 'dia', valor: 0 });
  assert.equal(paralelosDoChakra('sacral', { ...vazio, mares: [mare('2026-12-15'), mare('2026-12-16')] }, janela)[0], 'Maré: 2 dias registrados.');
  assert.match(paralelosDoChakra('sacral', { ...vazio, mares: ['2026-12-14', '2026-12-15', '2026-12-16'].map(mare) }, janela)[0], /^Maré: 3 dias registrados, humor em torno de “.+”\.$/);
  const dados = { ...vazio,
    tasks: [{ areaId: 'area-familia', completedAt: '2026-12-10T12:00:00.000Z' }, { areaId: 'area-estudos', completedAt: '2026-12-10T12:00:00.000Z' }],
    habits: [{ areaId: 'area-relacionamentos', completions: [{ completionDate: '2026-12-12T12:00:00.000Z', dateKey: '2026-12-12' }, { completionDate: '2026-11-12T12:00:00.000Z', dateKey: '2026-11-12' }] }],
  };
  assert.deepEqual(paralelosDoChakra('cardiaco', dados, janela), ['Relacionamentos e Família: 2 conclusões.']);
});

test('o Santuário recebe o gesto do foco ou um convite, sem nome de chakra nem estado', () => {
  assert.equal(noSantuario([]).titulo, 'Conhecer os sete');
  const ler = valores => concluirLeitura({ respostas: Object.fromEntries(FRASES.map(f => [f.id, valores(f.id)])), nota: 'segredo' }, { id: 'a', dia: '2026-12-16', feitaEm: '2026-12-16T12:00:00.000Z' });
  const recolhida = ler(id => (id === 'raiz-falta' ? 4 : id.endsWith('equilibrio') ? 3 : 0));
  assert.deepEqual(noSantuario([recolhida]), { titulo: 'Gesto do foco', detalhe: GESTOS.raiz.recolhido });
  const oscilando = ler(id => (id === 'raiz-falta' || id === 'raiz-excesso' ? 4 : id.endsWith('equilibrio') ? 3 : 0));
  assert.equal(noSantuario([oscilando]).titulo, 'Seu foco');
  const calma = ler(id => (id.endsWith('equilibrio') ? 3 : 0));
  assert.equal(noSantuario([calma]).titulo, 'Observar os sete');
  for (const leitura of [recolhida, oscilando, calma]) assert.doesNotMatch(JSON.stringify(noSantuario([leitura])), /Raiz|Recolhido|Intenso|Oscilando|segredo/);
});
