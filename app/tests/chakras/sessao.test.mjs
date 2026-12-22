import test from 'node:test';
import assert from 'node:assert/strict';
import { loadComponent } from '../elemental/load-component.mjs';

const S = loadComponent('src/lib/chakras/sessao.ts'), T = loadComponent('src/components/chakras/trilha.ts'), D = loadComponent('src/components/chakras/desenho.ts');
const T0 = 1_800_000_000_000, s = n => T0 + n * 1000;
const meditar = { chakra: 'cardiaco', pratica: 'meditacao', minutos: 3, ritmo: 'suave' }, respirar = { chakra: 'raiz', pratica: 'respiracao', minutos: 2, ritmo: 'longo' };

test('pausar, fechar o app e voltar não perde o tempo nem conta o que ficou parado', () => {
  const parada = S.pausarSessao(S.comecarSessao(meditar, T0), s(70));
  const lida = S.abrirSessao(JSON.stringify(parada), s(3600));
  assert.equal(S.segundosDaSessao(lida, s(9999)), 70);
  const volta = S.continuarSessao(lida, s(3600));
  assert.equal(S.segundosDaSessao(volta, s(3630)), 100);
  assert.equal(S.segundosDaSessao(volta, s(9999)), 180, 'não passa do fim');
  assert.equal(S.terminou(volta, s(3710)), true);
  assert.equal(S.pausarSessao(volta, s(3800)), volta, 'terminada não volta atrás');
});

test('a respiração pausada volta sempre inspirando', () => {
  const parada = S.pausarSessao(S.comecarSessao(respirar, T0), s(37));
  assert.equal(parada.antes, 30);
  assert.equal(S.totalDaSessao(parada) % 10, 0);
});

test('o que foi guardado estragado ou esquecido não volta', () => {
  const boa = S.comecarSessao(meditar, T0), abrir = (muda, agora = s(10)) => S.abrirSessao(JSON.stringify({ ...boa, ...muda }), agora);
  assert.deepEqual(abrir({}), boa);
  for (const muda of [{ chakra: 'x' }, { pratica: 'yoga' }, { pratica: 'toString' }, { minutos: 4 }, { ritmo: 'rápido' }, { antes: -1 }, { desde: 'ontem' }, { quando: null }]) assert.equal(abrir(muda), null, JSON.stringify(muda));
  assert.equal(abrir({}, s(13 * 3600)), null);
  assert.equal(S.abrirSessao('{', T0), null);
  assert.equal(S.abrirSessao(null, T0), null);
});

test('a trilha de cada chakra é um traço só, fecha todas as pétalas e termina no centro', () => {
  for (const [chakra, quantas] of Object.entries(D.PETALAS)) {
    const trilha = T.trilhaDe(chakra), passos = T.emPassos(trilha, 900);
    assert.equal(trilha.petalas.length, quantas === 1000 ? 30 : quantas, chakra);
    const fins = trilha.petalas.map(p => p.fim);
    assert.deepEqual(fins, [...fins].sort((a, b) => a - b));
    assert.ok(fins[0] > 0 && fins.at(-1) < 1);
    const saltos = trilha.pontos.slice(1).map((p, i) => Math.hypot(p[0] - trilha.pontos[i][0], p[1] - trilha.pontos[i][1]));
    // O coronário tem uma ponte reta entre as duas voltas de pétalas.
    assert.ok(Math.max(...saltos) < (chakra === 'coronario' ? 17 : 9), `${chakra} salta ${Math.max(...saltos)}`);
    assert.ok(Math.hypot(...passos.at(-1)) < 1);
    assert.ok(passos.every(p => p.every(Number.isFinite)) && passos.every(p => Math.hypot(...p) < 50));
  }
});
