import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';

// Idiomas (ADR-012): perguntas do nivelamento. Aqui se confere a forma; se o conteúdo está certo, quem domina o idioma é que diz.
const out = await build({ stdin: { contents: `export * from './src/lib/idiomas/nivelamento-ingles'; export * from './src/lib/idiomas/nivelamento-espanhol'; export * from './src/lib/idiomas/nivelamento-italiano'; export * from './src/lib/idiomas/nivelamento-frances'; export * from './src/lib/idiomas/nivelamento-alemao'; export { MAPA_ALEMAO } from './src/lib/idiomas/mapa-alemao'; export { MAPA_FRANCES } from './src/lib/idiomas/mapa-frances'; export { MAPA_ITALIANO } from './src/lib/idiomas/mapa-italiano'; export { MAPA_INGLES } from './src/lib/idiomas/mapa-ingles'; export { MAPA_ESPANHOL } from './src/lib/idiomas/mapa-espanhol'; export * from './src/lib/idiomas/nivelamento-japones'; export * from './src/lib/idiomas/nivelamento-chines'; export * from './src/lib/idiomas/nivelamento-coreano'; export { MAPA_COREANO } from './src/lib/idiomas/mapa-coreano'; export { MAPA_CHINES } from './src/lib/idiomas/mapa-chines'; export { MAPA_JAPONES } from './src/lib/idiomas/mapa-japones'; export { ESCALAS } from './src/lib/idiomas/mapa'; export { PERGUNTAS_POR_NIVEL_NO_BANCO } from './src/lib/idiomas/nivelamento-banco';`, resolveDir: process.cwd(), loader: 'ts' },
  bundle: true, platform: 'node', format: 'cjs', write: false, logLevel: 'silent' });
const mod = { exports: {} };
new Function('module', 'exports', out.outputFiles[0].text)(mod, mod.exports);
const { PERGUNTAS_DE_NIVEL_INGLES, PERGUNTAS_DE_NIVEL_ESPANHOL, PERGUNTAS_DE_NIVEL_ITALIANO, PERGUNTAS_DE_NIVEL_FRANCES, PERGUNTAS_DE_NIVEL_ALEMAO, PERGUNTAS_DE_NIVEL_JAPONES, PERGUNTAS_DE_NIVEL_CHINES, PERGUNTAS_DE_NIVEL_COREANO, MAPA_COREANO, MAPA_CHINES, MAPA_JAPONES, ESCALAS, MAPA_ALEMAO, MAPA_FRANCES, MAPA_ITALIANO, MAPA_INGLES, MAPA_ESPANHOL, PERGUNTAS_POR_NIVEL_NO_BANCO: POR_NIVEL } = mod.exports;

const BANCOS = [
  { codigo: 'en', nome: 'inglês', perguntas: PERGUNTAS_DE_NIVEL_INGLES, mapa: MAPA_INGLES },
  { codigo: 'es', nome: 'espanhol', perguntas: PERGUNTAS_DE_NIVEL_ESPANHOL, mapa: MAPA_ESPANHOL },
  { codigo: 'it', nome: 'italiano', perguntas: PERGUNTAS_DE_NIVEL_ITALIANO, mapa: MAPA_ITALIANO },
  { codigo: 'fr', nome: 'francês', perguntas: PERGUNTAS_DE_NIVEL_FRANCES, mapa: MAPA_FRANCES },
  { codigo: 'de', nome: 'alemão', perguntas: PERGUNTAS_DE_NIVEL_ALEMAO, mapa: MAPA_ALEMAO },
  { codigo: 'ja', nome: 'japonês', perguntas: PERGUNTAS_DE_NIVEL_JAPONES, mapa: MAPA_JAPONES },
  { codigo: 'zh', nome: 'chinês', perguntas: PERGUNTAS_DE_NIVEL_CHINES, mapa: MAPA_CHINES },
  { codigo: 'ko', nome: 'coreano', perguntas: PERGUNTAS_DE_NIVEL_COREANO, mapa: MAPA_COREANO },
];

for (const { codigo, nome, perguntas, mapa } of BANCOS) {
  const NIVEIS = ESCALAS[mapa.escala];
  const TOTAL = POR_NIVEL * NIVEIS.length;
  // Nos idiomas de escrita própria, ler os caracteres também cabe em múltipla escolha.
  const MEDIDAS = mapa.escala === 'cefr' ? ['gramatica', 'vocabulario'] : ['gramatica', 'vocabulario', 'escrita'];
  test(`${nome}: são doze perguntas por nível, de A1 a C2, com ids únicos`, () => {
    assert.equal(perguntas.length, TOTAL);
    for (const nivel of NIVEIS) assert.equal(perguntas.filter(item => item.nivel === nivel).length, POR_NIVEL, nivel);
    assert.equal(new Set(perguntas.map(item => item.id)).size, TOTAL);
    assert.ok(perguntas.every(item => item.id.startsWith(`${codigo}-nivel-`)));
    assert.deepEqual([...new Set(perguntas.map(item => item.nivel))], NIVEIS, 'em ordem, do mais fácil ao mais difícil');
  });

  test(`${nome}: cada pergunta confere um tópico do mapa, do mesmo nível, e os tópicos se repartem o mais parelho possível`, () => {
    const topicos = new Map(mapa.topicos.map(item => [item.id, item]));
    const medidos = nivel => mapa.topicos.filter(item => item.nivel === nivel && MEDIDAS.includes(item.trilha)).length;
    const vezes = new Map();
    for (const pergunta of perguntas) {
      const topico = topicos.get(pergunta.topicoId);
      assert.ok(topico, `${pergunta.id}: o tópico ${pergunta.topicoId} não existe no mapa`);
      assert.equal(topico.nivel, pergunta.nivel, `${pergunta.id}: o tópico é do nível ${topico.nivel}`);
      assert.ok(MEDIDAS.includes(topico.trilha), `${pergunta.id}: a trilha ${topico.trilha} não cabe em múltipla escolha neste idioma`);
      vezes.set(pergunta.topicoId, (vezes.get(pergunta.topicoId) ?? 0) + 1);
    }
    // Nível com poucos tópicos repete alguns; nunca mais do que o necessário para fechar as doze.
    for (const [topico, quantas] of vezes) {
      const limite = Math.ceil(POR_NIVEL / medidos(topicos.get(topico).nivel));
      assert.ok(quantas <= limite, `${topico} aparece ${quantas} vezes e o limite é ${limite}`);
    }
  });

  test(`${nome}: quatro alternativas diferentes, uma certa dentro delas, com enunciado e explicação`, () => {
    for (const pergunta of perguntas) {
      assert.equal(pergunta.opcoes.length, 4, pergunta.id);
      assert.equal(new Set(pergunta.opcoes.map(item => item.toLowerCase())).size, 4, `${pergunta.id}: alternativas repetidas`);
      assert.ok(pergunta.opcoes.every(item => item.trim() && item === item.trim()), `${pergunta.id}: alternativa vazia ou com espaço sobrando`);
      assert.ok([0, 1, 2, 3].includes(pergunta.certa), pergunta.id);
      assert.ok(pergunta.enunciado.trim().length > 10 && pergunta.explicacao.trim().length > 20, pergunta.id);
      assert.ok(pergunta.enunciado.includes('___') || /\?|？|means|completes|significa|quiere decir/.test(pergunta.enunciado), `${pergunta.id}: o enunciado não pede nada`);
      assert.ok(pergunta.enunciado !== pergunta.opcoes[pergunta.certa] && !pergunta.explicacao.includes('undefined'), pergunta.id);
    }
    const enunciados = perguntas.map(item => `${item.enunciado}|${item.opcoes[item.certa]}`);
    assert.equal(new Set(enunciados).size, TOTAL, 'pergunta repetida');
  });

  test(`${nome}: a certa não fica sempre no mesmo lugar: cada letra é a certa o mesmo tanto de vezes, e nunca três seguidas`, () => {
    for (const lugar of [0, 1, 2, 3]) assert.equal(perguntas.filter(item => item.certa === lugar).length, TOTAL / 4, `letra ${lugar}`);
    for (let i = 2; i < perguntas.length; i++) assert.ok(!(perguntas[i].certa === perguntas[i - 1].certa && perguntas[i].certa === perguntas[i - 2].certa), `três seguidas em ${perguntas[i].id}`);
  });
}
