import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { build } from 'esbuild';

// O Yoga por dentro (ADR-031, seção 37; Matheus, 25/12/2026): os oito passos, a saudação ao Sol, que yoga combina com hoje e os tipos.
const out = await build({ stdin: { contents: `export * from './src/lib/altar/guias/yoga'; export * from './src/components/altar/figura-saudacao'; export * from './src/components/altar/figuras-do-yoga'; export { PROPORCOES, Y_CONTATO } from './src/components/fitness-kit/figura-rig'; export { getPoseById } from './src/constants/yoga-poses'; export { LIMITES } from './src/lib/altar/tipos';`, resolveDir: process.cwd(), loader: 'ts' }, bundle: true, write: false, format: 'cjs', platform: 'node', tsconfig: 'tsconfig.app.json' });
const mod = { exports: {} };
new Function('module', 'exports', 'require', out.outputFiles[0].text)(mod, mod.exports, () => ({}));
const lib = mod.exports, ler = nome => readFileSync(nome, 'utf8'), pagina = ler('src/components/altar/PaginaDoYoga.tsx'), saudacao = ler('src/components/altar/SaudacaoAoSol.tsx'), altar = ler('src/pages/Altar.tsx');
const PASSOS = ['outros', 'comigo', 'postura', 'folego', 'recolher', 'concentrar', 'meditar', 'uniao'], cenas = lib.PASSOS.cenas;

test('são oito passos, na ordem, do pé ao alto da montanha', () => {
  assert.deepEqual(cenas.map(item => item.id), PASSOS); assert.deepEqual(Object.keys(lib.NA_MONTANHA), PASSOS);
  const alturas = PASSOS.map(id => lib.NA_MONTANHA[id][1]); assert.deepEqual(alturas, [...alturas].sort((a, b) => b - a));
  alturas.slice(1).forEach((y, i) => assert.ok(alturas[i] - y >= 7, 'um dedo cabe em cada ponto'));
  for (const item of cenas) { assert.match(item.observe, /\?$/); assert.equal(item.gestos.length, 2); assert.equal(lib.passoDe(item.id), item); for (const gesto of item.gestos) { assert.ok(gesto.length <= Math.min(80, lib.LIMITES.nome), gesto); assert.doesNotMatch(gesto, /yoga|altar|ritual|magia|chakra|samadhi|medita/i); } }
  assert.equal(new Set(cenas.flatMap(item => item.gestos)).size, 16); assert.equal(lib.passoDe('nada'), undefined);
});

test('a saudação tem doze posições de cada lado, e a respiração alterna, menos no peito que desce', () => {
  assert.equal(lib.SAUDACAO.length, 12); assert.equal(lib.PASSOS_DA_VOLTA, 24); assert.equal(lib.POSICOES.length, 12);
  assert.deepEqual(lib.SAUDACAO.map((item, i) => i && item.ar === lib.SAUDACAO[i - 1].ar ? i : 0).filter(Boolean), [5]);
  assert.match(lib.naSaudacao(3).faca, /perna direita/); assert.match(lib.naSaudacao(15).faca, /perna esquerda/); assert.equal(lib.naSaudacao(-4).indice, 0); assert.equal(lib.naSaudacao(99).indice, 11); assert.equal(lib.naSaudacao(NaN).indice, 0);
  for (let i = 0; i < 24; i++) assert.doesNotMatch(lib.naSaudacao(i).faca, /[{}]/);
  assert.match(lib.TEXTOS_DO_YOGA.prender, /Aqui, não/); for (const ritmo of lib.RITMOS_DA_SAUDACAO) assert.ok(ritmo.segundos >= 4, 'nada de respirar correndo');
});

test('a figura não dá salto, e a mão e o pé que ficam no chão não escorregam', () => {
  const P = lib.PROPORCOES, G = Math.PI / 180, ponta = (x, y, a, la, b, lb) => [x + la * Math.sin(a * G) + lb * Math.sin(b * G), y + la * Math.cos(a * G) + lb * Math.cos(b * G)];
  lib.FIGURAS_DA_SAUDACAO.forEach((figura, lado) => {
    const { quadros } = figura, porPasso = (quadros.length - 1) / 11; assert.equal(quadros[0].t, 0); assert.equal(quadros.at(-1).t, 1);
    quadros.forEach(({ pose: { raiz, ang } }, n) => {
      if (n) for (const [junta, valor] of Object.entries(ang)) { assert.ok(Number.isFinite(valor)); assert.ok(Math.abs(valor - quadros[n - 1].pose.ang[junta]) < 32, `${figura.id} ${n} ${junta}`); }
      const i = Math.min(10, Math.floor(n / porPasso)), a = lib.POSICOES[i], b = lib.POSICOES[i + 1];
      for (const [chave, perna] of [['pe', lado ? 'D' : 'E'], ['outro', lado ? 'E' : 'D']]) if (a[chave][0] === b[chave][0] && a[chave][1] === b[chave][1]) { const [x, y] = ponta(raiz.x, raiz.y, ang[`coxa${perna}`], P.coxa, ang[`canela${perna}`], P.canela); assert.ok(Math.hypot(x - a[chave][0], y - a[chave][1]) < 1.6, `${figura.id} ${n} ${chave}: ${x} ${y}`); }
      if (a.maos && b.maos) { const o = P.tronco - P.descidaOmbro, [x, y] = ponta(raiz.x + o * Math.sin(ang.tronco * G), raiz.y - o * Math.cos(ang.tronco * G), ang.bracoE, P.braco, ang.antebracoE, P.antebraco); assert.ok(Math.hypot(x - a.maos[0], y - a.maos[1]) < 1.6, `${figura.id} ${n} mão: ${x} ${y}`); }
    });
  });
});

test('cada estado leva a um tipo e a três posturas que existem nos Treinos e têm figura', () => {
  assert.equal(lib.COMO_ESTOU.length, 5);
  for (const item of lib.COMO_ESTOU) { assert.ok(lib.tipoDe(item.tipo), item.id); assert.equal(new Set(item.posturas).size, 3); assert.ok(item.final.length > 20); assert.equal(lib.estadoDe(item.id), item); }
  for (const id of [...lib.COMO_ESTOU.flatMap(item => item.posturas), ...lib.TIPOS_DE_YOGA.map(item => item.postura)]) { assert.ok(lib.getPoseById(id)?.namePt, id); assert.ok(lib.FIGURAS_DO_YOGA[id], `sem figura: ${id}`); }
  for (const id of ['cansado', 'insone']) assert.ok(lib.tipoDe(lib.estadoDe(id).tipo).esforco === 1, id);
});

test('os oito tipos vão do mais parado ao mais forte', () => {
  const esforcos = lib.TIPOS_DE_YOGA.map(item => item.esforco); assert.equal(esforcos.length, 8); assert.deepEqual(esforcos, [...esforcos].sort()); for (const n of esforcos) assert.ok(lib.NOMES_DO_ESFORCO[n]);
  for (const id of ['kundalini', 'ashtanga']) assert.match(lib.tipoDe(id).cuidado, /abuso/); assert.match(lib.tipoDe('ashtanga').cuidado, /sem pedir/);
});

test('todo atalho existe, e a página abre pelo endereço e aparece onde se procura', () => {
  const links = [...cenas.flatMap(item => item.atalho?.para ?? []), ...[...pagina.matchAll(/to="(\/[^"]*)"/g)].map(achado => achado[1])];
  for (const para of links) { const [rota, resto] = para.split('?'); assert.ok(['/altar', '/treinos', '/chakras'].includes(rota), para); if (rota === '/altar') assert.ok(altar.includes(`params.get('${resto.split('=')[0]}')`), para); }
  assert.match(altar, /yoga !== null/); for (const arquivo of ['lib/altar/explorar.ts', 'components/altar/PaginaDoHinduismo.tsx', 'components/chakras/Praticas.tsx']) assert.match(ler(`src/${arquivo}`), /\/altar\?yoga=/, arquivo);
});

test('os anjos, a Goécia, os planetas e as runas também estão à vista em Explorar', () => {
  const caminhos = ler('src/lib/altar/explorar.ts'), compendio = ler('src/components/altar/Compendio.tsx');
  for (const id of ['espiritos', 'anjos', 'guarda', 'planetas', 'runas']) { assert.ok(caminhos.includes(`para: '/altar?compendio=${id}'`), id); assert.match(compendio, new RegExp(`PAGINAS.*${id}:`)); }
});

test('os desenhos existem e são leves', () => {
  for (const nome of ['montanha', 'saudacao', ...PASSOS]) { const caminho = `public/compendio/yoga/cenas/${nome}.webp`; assert.ok(existsSync(caminho) && statSync(caminho).size > 3_000 && statSync(caminho).size < 130_000, caminho); }
});

test('nada se guarda, nada paga, nada toca sozinho, e o texto não promete', () => {
  assert.doesNotMatch(pagina + saudacao, /localStorage|useAppStore|addTask/); assert.match(saudacao, /\[tocando, setTocando\] = useState\(false\)/); assert.match(saudacao, /prefers-reduced-motion/);
  const textos = JSON.stringify([lib.TEXTOS_DO_YOGA, lib.PASSOS, lib.SAUDACAO, lib.COMO_ESTOU, lib.TIPOS_DE_YOGA]);
  assert.doesNotMatch(textos, /Prana\b|—|garant|\bcura\b/i); assert.match(textos, /não troca tratamento/); assert.match(textos, /não valem pontos/); assert.match(textos, /pressão muito alta, glaucoma/);
  for (const fonte of lib.TEXTOS_DO_YOGA.fontes) assert.match(fonte.url, /^https:\/\//);
});
