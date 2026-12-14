import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import ts from 'typescript';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const saida = ts.transpileModule(readFileSync(root + 'src/components/sanctuary/orbes-medidor.ts', 'utf8'), {
  compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS },
}).outputText;
const modulo = { exports: {} };
new Function('module', 'exports', saida)(modulo, modulo.exports);
const m = modulo.exports;

function rodar(passoMs, duracaoS) {
  const medidor = m.criarMedidor();
  let disparos = 0;
  let primeiro = -1;
  for (let t = 0; t <= duracaoS; t += passoMs / 1000) {
    if (medidor.amostrar(t)) {
      disparos += 1;
      if (primeiro < 0) primeiro = t;
    }
  }
  return { disparos, primeiro };
}

test('60 fps nunca degrada', () => {
  assert.equal(rodar(16.7, 30).disparos, 0);
});

test('30 fps degrada uma única vez, só depois do aquecimento e de duas janelas', () => {
  const { disparos, primeiro } = rodar(33.3, 30);
  assert.equal(disparos, 1);
  assert.ok(primeiro >= m.AQUECIMENTO_S + m.JANELA_S * 2, `disparou cedo demais: ${primeiro}`);
});

test('quadros lentos dentro do aquecimento não contam', () => {
  assert.equal(rodar(80, m.AQUECIMENTO_S - 0.1).disparos, 0);
});

test('uma janela lenta isolada não basta', () => {
  const medidor = m.criarMedidor();
  let t = 0;
  let disparos = 0;
  const passo = (ms, ate) => {
    while (t < ate) {
      t += ms / 1000;
      if (medidor.amostrar(t)) disparos += 1;
    }
  };
  passo(16.7, 3);
  passo(50, 4.8);
  passo(16.7, 20);
  assert.equal(disparos, 0);
});

test('uma pausa longa (aba oculta) não é lentidão e reinicia o aquecimento', () => {
  const medidor = m.criarMedidor();
  let t = 0;
  let disparos = 0;
  for (; t < 5; t += 0.0167) if (medidor.amostrar(t)) disparos += 1;
  t += 30;
  for (let fim = t + 5; t < fim; t += 0.0167) if (medidor.amostrar(t)) disparos += 1;
  assert.equal(disparos, 0);
});

test('as de trás são desenhadas primeiro, sem alocar', () => {
  const ordem = new Int8Array([0, 1, 2, 3]);
  m.ordenarPorProfundidade(ordem, [0.5, -1, 1, -0.2], 4);
  assert.deepEqual(Array.from(ordem), [1, 3, 0, 2]);
});

test('pixel ratio: no máximo 2, e 1,5 em tela estreita', () => {
  assert.equal(m.pixelRatioDasOrbes(390, 3), 1.5);
  assert.equal(m.pixelRatioDasOrbes(1024, 3), 2);
  assert.equal(m.pixelRatioDasOrbes(390, 1), 1);
});

test('o foco aumenta a escala em até 8%', () => {
  assert.equal(m.escalaVisual(1, 0), 1);
  assert.ok(Math.abs(m.escalaVisual(1, 1) - 1.08) < 1e-9);
  assert.ok(Math.abs(m.escalaVisual(1, 9) - 1.08) < 1e-9);
});

test('camadaDaOrbe parte a orbita em tras (< 0) e frente (>= 0)', () => {
  assert.equal(m.camadaDaOrbe(-1), 'tras');
  assert.equal(m.camadaDaOrbe(-0.0001), 'tras');
  assert.equal(m.camadaDaOrbe(0), 'frente');
  assert.equal(m.camadaDaOrbe(1), 'frente');
});

test('as camadas tras e frente juntas cobrem cada esfera exatamente uma vez', () => {
  for (let p = -1; p <= 1.0001; p += 0.05) {
    const tras = m.pertenceACamada('tras', p);
    const frente = m.pertenceACamada('frente', p);
    assert.equal(Number(tras) + Number(frente), 1, `profundidade ${p}`);
    assert.equal(m.pertenceACamada('todas', p), true);
  }
});

test('as sementes das particulas sao deterministicas e iguais nas duas camadas', () => {
  const a = m.sementeDeterministica(42);
  const b = m.sementeDeterministica(42);
  for (let i = 0; i < 20; i += 1) {
    const v = a();
    assert.equal(v, b());
    assert.ok(v >= 0 && v < 1);
  }
});

// ——— Governador: qualidade em degraus ———

function governar(g, trechos, t0 = 0) {
  const vereditos = [];
  let t = t0;
  for (const [passoMs, duracaoS] of trechos) {
    const fim = t + duracaoS;
    for (; t < fim; t += passoMs / 1000) {
      const v = g.amostrar(t);
      if (v !== 'manter') vereditos.push({ v, t, nivel: g.nivel() });
    }
  }
  return { vereditos, t };
}

test('governador: 60 fps fica no degrau mais alto', () => {
  const g = m.criarGovernador(3);
  assert.deepEqual(governar(g, [[16.7, 60]]).vereditos, []);
  assert.equal(g.nivel(), 3);
});

test('governador: abaixo de 45 fps desce um degrau por vez e, no último, desiste para a arte 2D', () => {
  const g = m.criarGovernador(3);
  const { vereditos } = governar(g, [[30, 40]]);
  assert.deepEqual(vereditos.map((x) => x.v), ['baixar', 'baixar', 'desistir']);
  assert.ok(vereditos[0].t >= m.AQUECIMENTO_S + m.JANELA_S * m.JANELAS_LENTAS, 'só depois do aquecimento e de duas janelas');
  assert.deepEqual(vereditos.map((x) => x.nivel), [2, 1, 1]);
  assert.deepEqual(governar(g, [[30, 20]], 41).vereditos, [], 'depois de desistir não volta a mexer');
});

test('governador: depois de uma queda, uma calma longa sobe de novo; caindo duas vezes, não tenta mais', () => {
  const g = m.criarGovernador(3);
  let r = governar(g, [[22, 6], [16.7, 30]]);
  assert.deepEqual(r.vereditos.map((x) => x.v), ['baixar', 'subir']);
  assert.equal(g.nivel(), 3);
  r = governar(g, [[22, 6], [16.7, 60]], r.t);
  assert.deepEqual(r.vereditos.map((x) => x.v), ['baixar'], 'o degrau de que caiu duas vezes fica fechado');
  assert.equal(g.nivel(), 2);
});

test('governador: uma pausa (aba oculta) não é lentidão', () => {
  const g = m.criarGovernador(3);
  let t = 0;
  for (; t < 5; t += 0.0167) g.amostrar(t);
  t += 8;
  const vereditos = [];
  for (const fim = t + 10; t < fim; t += 0.0167) { const v = g.amostrar(t); if (v !== 'manter') vereditos.push(v); }
  assert.deepEqual(vereditos, []);
  assert.equal(g.nivel(), 3);
});

test('governador: cada degrau abaixo pesa menos que o de cima', () => {
  const [q1, q2, q3] = [m.QUALIDADES[1], m.QUALIDADES[2], m.QUALIDADES[3]];
  for (const chave of ['passos', 'fagulhas', 'linguas', 'pixelRatio']) assert.ok(q1[chave] < q2[chave] && q2[chave] < q3[chave], chave);
  assert.ok(m.LIMITE_BAIXAR_MS < 1000 / 45, 'desce antes de chegar a 45 fps');
});
