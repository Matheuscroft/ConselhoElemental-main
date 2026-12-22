/*
 * Gera o corpo humano da Enfermaria em `public/enfermaria/`: três corpos com a mesma malha (neutro, feminino e masculino), a
 * parte do corpo de cada vértice (os ids de `src/lib/enfermaria/corpo.ts`), a sombra de contato e as máscaras de lábio e unha.
 *
 * Fonte: malha hm08, formas e pesos do MakeHuman, licença CC0 (http://www.makehumancommunity.org), do complemento MPFB 2.0.18.
 * O crédito não é exigido; fica em `public/enfermaria/LICENCA-MakeHuman.txt`.
 *
 * Uso: node scripts/gerar-corpo.mjs <pasta mpfb/data>
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

const DADOS = process.argv[2]; if (!DADOS || !existsSync(join(DADOS, '3dobjs/base.obj'))) throw new Error('Informe a pasta mpfb/data.');
const SAIDA = join(dirname(fileURLToPath(import.meta.url)), '../public/enfermaria');

// ---------- A malha ----------
const base = [], uvs = [], faces = [], uvDo = new Map(); let grupo = '';
for (const linha of readFileSync(join(DADOS, '3dobjs/base.obj'), 'utf8').split('\n')) {
  const [tipo, ...p] = linha.trim().split(/\s+/);
  if (tipo === 'v') base.push(p.map(Number)); else if (tipo === 'vt') uvs.push(p.map(Number)); else if (tipo === 'g') grupo = p[0];
  else if (tipo === 'f' && (['body', 'helper-l-eye', 'helper-r-eye'].includes(grupo) || grupo.includes('eyelashes'))) { const c = p.map(x => x.split('/').map(n => Number(n) - 1)); c.forEach(([v, t]) => { if (!uvDo.has(v)) uvDo.set(v, t); }); faces.push({ v: c.map(x => x[0]), olho: grupo !== 'body' }); }
}
const forma = caminho => gunzipSync(readFileSync(join(DADOS, 'targets', `${caminho}.target.gz`))).toString().split('\n').filter(l => l && !l.startsWith('#')).map(l => l.trim().split(/\s+/).map(Number)).filter(l => l.length === 4);
const formas = new Map(), pegar = caminho => formas.get(caminho) ?? formas.set(caminho, forma(caminho)).get(caminho);
function corpo(homem) {
  const v = base.map(p => [...p]), somar = (caminho, quanto) => { if (quanto) for (const [i, x, y, z] of pegar(caminho)) { v[i][0] += x * quanto; v[i][1] += y * quanto; v[i][2] += z * quanto; } };
  for (const [sexo, s] of [['male', homem], ['female', 1 - homem]]) {
    for (const origem of ['african', 'asian', 'caucasian']) somar(`macrodetails/${origem}-${sexo}-young`, s / 3);
    const firme = sexo === 'male' ? .55 : .34;
    somar(`macrodetails/universal-${sexo}-young-averagemuscle-averageweight`, s * (1 - firme)); somar(`macrodetails/universal-${sexo}-young-maxmuscle-averageweight`, s * firme);
    somar(`macrodetails/proportions/${sexo}-young-averagemuscle-averageweight-idealproportions`, s * .5);
  }
  // Um rosto sereno: pálpebras um pouco mais baixas, sem a cara de susto da malha-base.
  for (const l of ['l', 'r']) for (const n of [1, 2, 3]) somar(`eyes/${l}-eye-height${n}-decr`, .26);
  somar('mouth/mouth-angles-up', .4); somar('head/head-oval', .45); somar('breast/nipple-point-decr', 1);
  // Sob a roupa de exame, a virilha é lisa: o pano cobre, não desenha.
  const virilha = new Set(usadosDoCorpo.filter(i => Math.abs(base[i][0]) < .55 && base[i][1] > -.95 && base[i][1] < .45));
  const mamilo = mexidos('breast/nipple-point-decr', .02);
  let emVolta = mamilo; for (let anel = 0; anel < 3; anel++) emVolta = new Set([...emVolta].flatMap(i => [i, ...vizinhos[i]]));
  return alisar(alisar(relevo(alisar(v, mamilo, 14)), emVolta, 40), virilha, 24);
}

const mexidos = (caminho, limite) => { const t = pegar(caminho), m = Math.max(...t.map(l => Math.hypot(...l.slice(1)))); return new Set(t.filter(l => Math.hypot(...l.slice(1)) > m * limite).map(l => l[0])); };
const vizinhos = base.map(() => new Set()); for (const { v } of faces) v.forEach((a, k) => { const b = v[(k + 1) % v.length]; vizinhos[a].add(b); vizinhos[b].add(a); });
// Mãos e pés já são cheios de dobras: ficam de fora do relevo.
const usadosDoCorpo = [...new Set(faces.filter(f => f.v.every(i => i < 13380)).flatMap(f => f.v))], meioDoCorpo = new Set(usadosDoCorpo.filter(i => Math.abs(base[i][0]) < 3.9 && base[i][1] > -7.2));
const alisar = (v, quais, voltas) => { for (let volta = 0; volta < voltas; volta++) { const novos = [...quais].map(i => [i, [0, 1, 2].map(k => [...vizinhos[i]].reduce((s, o) => s + v[o][k], 0) / vizinhos[i].size)]); for (const [i, p] of novos) v[i] = p; } return v; };

/** Um pouco mais de músculo e osso à vista: afasta cada ponto do tronco e dos membros da versão alisada do corpo. */
function relevo(v) {
  const quais = usadosDoCorpo.filter(i => v[i][1] < 5.6), liso = alisar(v.map(p => [...p]), new Set(quais), 9);
  return v.map((p, i) => { if (!meioDoCorpo.has(i) || p[1] > 5.9) return p; const cheio = .5 * Math.min(1, Math.max(0, (5.9 - p[1]) / .5)); return p.map((x, k) => x + Math.max(-.05, Math.min(.05, (x - liso[i][k]) * cheio))); });
}

// ---------- Mais pontos onde a malha é larga ----------
// A malha-base gasta os pontos nas mãos, nos pés e nas orelhas; o tronco, os membros e o crânio são grossos. Cada aresta longa
// ganha um ponto no meio, com a regra de Catmull-Clark, e a superfície fica lisa sem pesar nas partes que já são finas.
const LONGA = .125, comprimento = (a, b) => Math.hypot(...base[a].map((x, k) => x - base[b][k])), nomeDaAresta = (a, b) => a < b ? `${a}_${b}` : `${b}_${a}`;
const arestas = new Map(), novos = []; for (const f of faces) f.v.forEach((a, k) => { const b = f.v[(k + 1) % f.v.length], nome = nomeDaAresta(a, b), e = arestas.get(nome) ?? { a, b, faces: [] }; e.faces.push(f); arestas.set(nome, e); });
const nasceu = receita => novos.push(receita) + base.length - 1, meioDe = f => ({ de: f.v, peso: f.v.map(() => 1 / f.v.length) });
for (const e of arestas.values()) if (e.a < 13380 && comprimento(e.a, e.b) > LONGA) { e.corta = true; const p = new Map([[e.a, .5], [e.b, .5]]); if (e.faces.length === 2) { p.set(e.a, .25); p.set(e.b, .25); for (const f of e.faces) f.v.forEach(i => p.set(i, (p.get(i) ?? 0) + .25 / f.v.length)); } e.novo = nasceu({ de: [...p.keys()], peso: [...p.values()], pais: [e.a, e.b] }); }
const finas = faces.flatMap(f => {
  const lados = f.v.map((a, k) => arestas.get(nomeDaAresta(a, f.v[(k + 1) % f.v.length]))), cortes = lados.filter(e => e.corta).length; if (!cortes) return [f.v];
  if (cortes === f.v.length) { const meio = nasceu({ ...meioDe(f), pais: f.v }); return f.v.map((a, k) => [a, lados[k].novo, meio, lados[(k + f.v.length - 1) % f.v.length].novo]); }
  const volta = f.v.flatMap((a, k) => lados[k].corta ? [a, lados[k].novo] : [a]), meio = nasceu({ ...meioDe(f), pais: f.v }); return volta.map((a, k) => [a, volta[(k + 1) % volta.length], meio]);
});
const emVolta = new Map(); for (const e of arestas.values()) for (const i of [e.a, e.b]) emVolta.set(i, [...(emVolta.get(i) ?? []), e]);
const puxados = [...emVolta].filter(([, es]) => es.every(e => e.corta && e.faces.length === 2)).map(([i, es]) => { const fs = [...new Set(es.flatMap(e => e.faces))], n = es.length, p = new Map([[i, (n - 3) / n]]), soma = (k, q) => p.set(k, (p.get(k) ?? 0) + q); for (const f of fs) f.v.forEach(k => soma(k, 1 / fs.length / f.v.length / n)); for (const e of es) { soma(e.a, 1 / n / n); soma(e.b, 1 / n / n); } return [i, [...p]]; });
/** As posições na malha fina: os pontos novos e os antigos que a regra puxa. */
const afinar = v => { const p = v.map(x => x); for (const [i, r] of puxados) p[i] = [0, 1, 2].map(k => r.reduce((s, [o, q]) => s + v[o][k] * q, 0)); return [...p, ...novos.map(({ de, peso }) => [0, 1, 2].map(k => de.reduce((s, o, j) => s + v[o][k] * peso[j], 0)))]; };
const afinarPeso = w => Float32Array.from([...w, ...novos.map(({ pais }) => pais.reduce((s, o) => s + w[o], 0) / pais.length)]);
const afinarGrupo = g => { const f = new Set(g); novos.forEach(({ pais }, k) => { if (pais.every(o => g.has(o))) f.add(base.length + k); }); return f; };
const OLHO = i => i >= 14598 && i < 14742, CILIO = i => i >= 14742 && i < 14992, orelhas = afinarGrupo(new Set([...mexidos('ears/l-ear-scale-incr', .12), ...mexidos('ears/r-ear-scale-incr', .12)]));

// ---------- Os pesos dos ossos ----------
const pesos = JSON.parse(readFileSync(join(DADOS, 'rigs/standard/weights.default.json'), 'utf8')).weights;
const pesoDe = (padrao, fator = 1) => { const w = new Float32Array(base.length); for (const [osso, lista] of Object.entries(pesos)) if (padrao.test(osso)) for (const [i, p] of lista) w[i] += p * fator; return afinarPeso(w); };
const MAO = 'wrist|metacarpal\\d|finger\\d-\\d', LADOS = ['L', 'R'];
const ossos = Object.fromEntries(LADOS.map(l => [l, {
  braco: pesoDe(new RegExp(`^(upperarm0\\d|lowerarm0\\d|${MAO})\\.${l}$`)), ombro: pesoDe(new RegExp(`^shoulder01\\.${l}$`)), ante: pesoDe(new RegExp(`^(lowerarm0\\d|${MAO})\\.${l}$`)), mao: pesoDe(new RegExp(`^(${MAO})\\.${l}$`)),
  dedos: [1, 2, 3].map(n => pesoDe(new RegExp(`^finger[2-5]-[${n}-3]\\.${l}$`))), perna: pesoDe(new RegExp(`^(upperleg0\\d|lowerleg0\\d|foot|toe\\d-\\d)\\.${l}$`)), pe: pesoDe(new RegExp(`^(foot|toe\\d-\\d)\\.${l}$`)),
}]));

// ---------- Vetores ----------
const menos = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], ponto = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cruz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], tamanho = a => Math.hypot(...a), unir = a => { const t = tamanho(a) || 1; return a.map(x => x / t); };
const girar = (p, centro, eixo, angulo) => { const d = menos(p, centro), c = Math.cos(angulo), s = Math.sin(angulo), k = cruz(eixo, d), e = ponto(eixo, d) * (1 - c); return d.map((x, i) => centro[i] + x * c + k[i] * s + eixo[i] * e); };
const centro = (v, de) => { const c = [0, 0, 0]; for (let i = de; i < de + 8; i++) for (let k = 0; k < 3; k++) c[k] += v[i][k] / 8; return c; };
const JUNTA = { L: { ombro: 14046, cotovelo: 14038, punho: 14030, quadril: 13846, joelho: 13838, tornozelo: 13830, olho: 13606 }, R: { ombro: 14486, cotovelo: 14478, punho: 14470, quadril: 14286, joelho: 14278, tornozelo: 14270, olho: 13614 } };
const juntas = v => ({ ...Object.fromEntries(LADOS.map(l => [l, Object.fromEntries(Object.entries(JUNTA[l]).map(([n, i]) => [n, centro(v, i)]))])), pescoco: centro(v, 14534), cabeca: centro(v, 14070) });
/** Gira `v` em volta da junta, cada vértice na medida do peso dele: assim o volume da dobra se mantém. */
const levar = (v, onde, de, para, peso) => { const a = unir(de), b = unir(para), eixo = unir(cruz(a, b)), angulo = Math.acos(Math.min(1, Math.max(-1, ponto(a, b)))); return v.map((p, i) => peso[i] > .001 ? girar(p, onde, eixo, angulo * Math.min(1, peso[i])) : p); };
function relaxar(v) {
  for (const l of LADOS) {
    const x = l === 'L' ? 1 : -1, o = ossos[l]; let j = juntas(v)[l];
    v = levar(v, j.cotovelo, menos(j.punho, j.cotovelo), [x * .62, -.8, .2], o.ante); j = juntas(v)[l];
    const todo = o.braco.map((p, i) => p + o.ombro[i] * .3);
    v = levar(v, j.ombro, menos(j.cotovelo, j.ombro), [x * .2, -1, -.02], todo);
    // As pernas vêm para baixo do quadril, e o pé volta a pisar plano.
    j = juntas(v)[l]; const perna = menos(j.tornozelo, j.quadril), junta = [perna[0] * .42, perna[1], perna[2]];
    v = levar(v, j.quadril, perna, junta, o.perna); j = juntas(v)[l]; v = levar(v, j.tornozelo, junta, perna, o.pe);
  }
  return v;
}

// ---------- As partes ----------
export const PARTES = ['cabeca', 'olhos', 'ouvidos', 'nariz-garganta', 'boca-dentes', 'pescoco', 'peito', 'barriga', 'pelve', 'coluna-cervical', 'coluna-toracica', 'coluna-lombar', 'costas', 'gluteos', 'ombro', 'braco', 'cotovelo', 'antebraco', 'punho-mao', 'quadril', 'coxa', 'joelho', 'perna', 'tornozelo-pe'];
function partes(v, normais) {
  const j = juntas(v), olhoY = (j.L.olho[1] + j.R.olho[1]) / 2, olhoZ = j.L.olho[2];
  const quadril = (j.L.quadril[1] + j.R.quadril[1]) / 2, ombros = (j.L.ombro[1] + j.R.ombro[1]) / 2, meia = Math.abs(j.L.quadril[0]), alto = ombros - quadril;
  const cintura = quadril + alto * .2, costela = quadril + alto * .5, fim = quadril - alto * .24, nuca = j.pescoco[1] + alto * .02;
  const ao = (p, a, b) => { const d = menos(b, a); return ponto(menos(p, a), d) / ponto(d, d); };
  return v.map((p, i) => {
    const parte = (nome, l) => PARTES.indexOf(nome) + (l === 'L' ? 32 : l === 'R' ? 64 : 0), l = p[0] >= 0 ? 'L' : 'R', q = j[l], o = ossos[l], costas = normais[i][2] < -.05 || (normais[i][2] < .25 && p[2] < j.pescoco[2] - .1);
    if (OLHO(i) || CILIO(i)) return parte('olhos');
    const braco = o.braco[i];
    if (braco > .5 || (o.ombro[i] > .3 && Math.abs(p[0]) > Math.abs(q.ombro[0]) * .86)) {
      if (o.mao[i] > .4) return parte('punho-mao', l);
      const t = ao(p, q.ombro, q.cotovelo), u = ao(p, q.cotovelo, q.punho);
      if (Math.abs((t - 1) * 1.1) < .13 && u < .13) return parte('cotovelo', l);
      return t < .32 ? parte('ombro', l) : u > .06 ? parte('antebraco', l) : parte('braco', l);
    }
    if (p[1] > j.cabeca[1] - .55 || (p[1] > nuca && !costas && p[2] > j.cabeca[2] + .75)) {
      if (orelhas.has(i)) return parte('ouvidos');
      if (Math.hypot((p[0] - q.olho[0]) * .8, (p[1] - q.olho[1]) * 1.25, p[2] - q.olho[2]) < .3 && p[2] > q.olho[2]) return parte('olhos');
      const y = p[1] - olhoY, x = Math.abs(p[0]);
      if (p[2] > olhoZ - .1 && y > -.5 && y < .1 && x < .11 + .17 * Math.min(1, (.1 - y) / .5)) return parte('nariz-garganta');
      if (p[2] > olhoZ - .3 && y <= -.5 && y > -.92 && x < .38) return parte('boca-dentes');
      return parte('cabeca');
    }
    if (p[1] > nuca - (costas ? .25 : .05) && Math.abs(p[0]) < Math.abs(q.ombro[0]) * .62) return parte(costas ? 'coluna-cervical' : 'pescoco');
    const t = ao(p, q.quadril, q.joelho), u = ao(p, q.joelho, q.tornozelo);
    if (p[1] < fim && u > -.6) { if (u > .86) return parte('tornozelo-pe', l); if (u > .13) return parte('perna', l); if (t > .87) return parte('joelho', l); if (!(costas && p[1] > fim - .75)) return parte('coxa', l); }
    if (costas) {
      if (p[1] < cintura) return parte('gluteos');
      if (p[1] < costela - alto * .06) return parte('coluna-lombar');
      return Math.abs(p[0]) < meia * .34 ? parte('coluna-toracica') : parte('costas');
    }
    if (p[1] < cintura) return Math.abs(p[0]) > meia * .78 ? parte('quadril', l) : parte('pelve');
    return parte(p[1] < costela ? 'barriga' : 'peito');
  });
}

// ---------- Roupa de exame e cabelo ----------
const limitar = d => Math.round(Math.min(1, Math.max(0, .5 + d * .5)) * 255), rampa = (x, pontos) => { for (let i = 1; i < pontos.length; i++) if (x <= pontos[i][0]) { const [a, b] = [pontos[i - 1], pontos[i]]; return b[1] + (a[1] - b[1]) * Math.min(1, Math.max(0, (b[0] - x) / (b[0] - a[0]))); } return pontos.at(-1)[1]; };
/** Distância até a barra da roupa e a linha do cabelo: maior que zero é dentro. A cena pinta pela distância, com a borda limpa. */
function vestir(v) {
  const j = juntas(v), quadril = (j.L.quadril[1] + j.R.quadril[1]) / 2, ombros = (j.L.ombro[1] + j.R.ombro[1]) / 2, alto = ombros - quadril, X = Math.abs(j.L.ombro[0]), olho = j.L.olho;
  return v.map((p, i) => {
    if (OLHO(i) || CILIO(i)) return [255, 255, 0]; // Os dois no máximo só no globo do olho: é assim que a cena o reconhece.
    const l = p[0] >= 0 ? 'L' : 'R', q = j[l], x = Math.abs(p[0]), coxa = menos(q.joelho, q.quadril), braco = ossos[l].braco[i];
    const t = ponto(menos(p, q.quadril), coxa) / ponto(coxa, coxa), calcao = braco > .5 ? -1 : Math.min(quadril + alto * .17 - p[1], (.42 - t) * tamanho(coxa));
    const frente = p[2] > j.pescoco[2] + .1, gola = Math.log(Math.exp((x - X * .4) * 7) + Math.exp((ombros - alto * (frente ? .11 : .01) - p[1]) * 7)) / 7, cava = X * rampa(p[1], [[ombros - alto * .34, .95], [ombros - alto * .1, .7], [ombros + alto * .12, .66]]) - x;
    const faixa = braco > .5 ? -1 : Math.min(p[1] - (quadril + alto * .53), gola, cava, ombros + alto * .26 - p[1]);
    const cabelo = orelhas.has(i) || p[1] < olho[1] - 1.4 ? -1 : p[1] - olho[1] - rampa(p[2] - olho[2], [[-1.5, -.8], [-1.05, -.55], [-.78, .0], [-.55, .1], [-.4, .42], [-.2, .64], [.05, .74], [.4, .78]]);
    return [limitar(calcao), limitar(faixa), limitar(cabelo * 1.3)];
  });
}

// ---------- Normais e sombra de contato ----------
const triangulos = finas.flatMap(v => v.length === 4 ? [[v[0], v[1], v[2]], [v[0], v[2], v[3]]] : [v]);
const normaisDe = v => { const n = v.map(() => [0, 0, 0]); for (const t of triangulos) { const c = cruz(menos(v[t[1]], v[t[0]]), menos(v[t[2]], v[t[0]])); for (const i of t) for (let k = 0; k < 3; k++) n[i][k] += c[k]; } return n.map(unir); };
/** Vista de muitos lados, com um mapa de profundidade por lado: o vértice coberto fica mais escuro. */
function sombra(v, normais) {
  const LADO = 320, RAIOS = 160, soma = new Float32Array(v.length), total = new Float32Array(v.length);
  for (let r = 0; r < RAIOS; r++) {
    const y = 1 - 2 * (r + .5) / RAIOS, a = r * 2.399963, h = Math.sqrt(1 - y * y), d = [h * Math.cos(a), y, h * Math.sin(a)], s = unir(cruz(Math.abs(y) > .9 ? [1, 0, 0] : [0, 1, 0], d)), c = cruz(d, s);
    const p = v.map(q => [ponto(q, s), ponto(q, c), ponto(q, d)]), mapa = new Float32Array(LADO * LADO).fill(-1e9), k = LADO / 19, m = LADO / 2;
    for (const t of triangulos) {
      const [A, B, C] = t.map(i => [p[i][0] * k + m, p[i][1] * k + m, p[i][2]]), area = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]); if (Math.abs(area) < 1e-9) continue;
      for (let Y = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))); Y <= Math.min(LADO - 1, Math.ceil(Math.max(A[1], B[1], C[1]))); Y++) for (let X = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))); X <= Math.min(LADO - 1, Math.ceil(Math.max(A[0], B[0], C[0]))); X++) {
        const u = ((B[0] - X) * (C[1] - Y) - (B[1] - Y) * (C[0] - X)) / area, w = ((C[0] - X) * (A[1] - Y) - (C[1] - Y) * (A[0] - X)) / area, z = 1 - u - w; if (u < -.01 || w < -.01 || z < -.01) continue;
        const f = u * A[2] + w * B[2] + z * C[2], onde = Y * LADO + X; if (f > mapa[onde]) mapa[onde] = f;
      }
    }
    p.forEach((q, i) => { const luz = ponto(normais[i], d); if (luz <= .05) return; total[i] += luz; const X = Math.round(q[0] * k + m), Y = Math.round(q[1] * k + m); if (q[2] + .12 + .05 / luz >= (mapa[Y * LADO + X] ?? -1e9)) soma[i] += luz; });
  }
  let ao = soma.map((x, i) => total[i] ? x / total[i] : 0);
  for (let volta = 0; volta < 2; volta++) { const s = ao.map(x => x * 2), n = new Float32Array(v.length).fill(2); for (const t of triangulos) for (let k = 0; k < 3; k++) { s[t[k]] += ao[t[(k + 1) % 3]]; n[t[k]]++; } ao = s.map((x, i) => x / n[i]); }
  return ao;
}
/** O quanto a pele é funda (0) ou saltada (1) em cada ponto, medido em duas escalas; .5 é plano. */
function relevoDaPele(v, normais) {
  const vizinhos = v.map(() => new Set()); for (const t of triangulos) t.forEach((a, k) => { vizinhos[a].add(t[(k + 1) % 3]); vizinhos[t[(k + 1) % 3]].add(a); });
  const curva = v.map((p, i) => { const o = [...vizinhos[i]]; if (!o.length) return 0; return -o.reduce((s, k) => { const d = menos(v[k], p); return s + ponto(normais[i], d) / (tamanho(d) || 1); }, 0) / o.length; });
  const media = (c, voltas) => { for (let t = 0; t < voltas; t++) c = c.map((x, i) => vizinhos[i].size ? (x + [...vizinhos[i]].reduce((s, k) => s + c[k], 0)) / (1 + vizinhos[i].size) : x); return c; };
  const fina = media(curva, 1), larga = media(curva, 5); return fina.map((x, i) => Math.min(1, Math.max(0, .5 + x * 1.1 + larga[i] * 2.2)));
}

// ---------- Máscaras de lábio e unha ----------
const pasta = mkdtempSync(join(tmpdir(), 'corpo-'));
const mascara = nome => { const bmp = join(pasta, `${nome}.bmp`); execFileSync('sips', ['-s', 'format', 'bmp', join(DADOS, 'textures', `mpfb_${nome}.jpg`), '--out', bmp], { stdio: 'ignore' }); const b = readFileSync(bmp), de = b.readUInt32LE(10), w = b.readInt32LE(18), h = b.readInt32LE(22), bytes = b.readUInt16LE(28) / 8, linha = Math.ceil(w * bytes / 4) * 4;
  return i => { const [x, y] = uvs[uvDo.get(i)], X = Math.min(w - 1, Math.floor(x * w)), Y = Math.min(Math.abs(h) - 1, Math.floor(y * Math.abs(h))); return b[de + (h > 0 ? Y : -h - 1 - Y) * linha + X * bytes] / 255; }; };
const labios = mascara('lips'), unhas = [mascara('fingernails'), mascara('toenails')]; rmSync(pasta, { recursive: true });

// ---------- Escrever ----------
const usados = [...new Set(triangulos.flat())].sort((a, b) => a - b), novo = new Map(usados.map((v, i) => [v, i])), N = usados.length, T = triangulos.length;
mkdirSync(SAIDA, { recursive: true });
// Cílio: de fora a fora do olho (0 a 1) e da raiz à ponta (0 a 1). A raiz é a borda encostada no olho.
const cilio = new Map(); { const ids = usados.filter(CILIO); for (const x of [-1, 1]) for (const alto of [0, 1]) { const g = ids.filter(i => base[i][0] * x > 0 && (base[i][1] > 7.28) === !!alto), xs = g.map(i => Math.abs(base[i][0])), zs = g.map(i => { const c = base[x > 0 ? 13606 : 13614]; return Math.hypot(...menos(base[i], c)); }), a = Math.min(...xs), b = Math.max(...xs), c = Math.min(...zs), d = Math.max(...zs); g.forEach((i, k) => cilio.set(i, [(xs[k] - a) / (b - a), (zs[k] - c) / (d - c)])); } }
const ESCALA = 3200, neutro = relaxar(afinar(corpo(.5))), regioes = partes(neutro, normaisDe(neutro)), roupa = vestir(neutro);
{
  const b = Buffer.alloc(8 + T * 6 + N * 6); b.writeUInt32LE(N, 0); b.writeUInt32LE(T, 4); let em = 8;
  for (const t of triangulos) for (const i of t) { b.writeUInt16LE(novo.get(i), em); em += 2; }
  for (const i of usados) b[em++] = regioes[i];
  for (const i of usados) b[em++] = CILIO(i) ? 255 : i >= 13380 ? 0 : Math.round(labios(i) * 255);
  for (const i of usados) b[em++] = CILIO(i) ? Math.round(cilio.get(i)[1] * 255) : i >= 13380 ? 0 : Math.round(Math.max(unhas[0](i), unhas[1](i)) * 255);
  for (let k = 0; k < 3; k++) for (const i of usados) b[em++] = CILIO(i) && k === 2 ? Math.round(cilio.get(i)[0] * 255) : roupa[i][k];
  writeFileSync(join(SAIDA, 'malha.bin'), b);
}
for (const [nome, homem] of [['neutro', .5], ['feminino', 0], ['masculino', 1]]) {
  let v = nome === 'neutro' ? neutro : relaxar(afinar(corpo(homem))); const chao = Math.min(...usados.map(i => v[i][1])); v = v.map(p => [p[0], p[1] - chao, p[2]]);
  const normais = normaisDe(v), ao = sombra(v, normais), pele = relevoDaPele(v, normais), j = juntas(v), b = Buffer.alloc(N * 8 + 24); let em = 0;
  for (const i of usados) for (let k = 0; k < 3; k++) { b.writeInt16LE(Math.round((v[i][k] - (k === 1 ? 8 : 0)) * ESCALA), em); em += 2; }
  for (const i of usados) b[em++] = Math.round(ao[i] * 255);
  for (const i of usados) b[em++] = Math.round(pele[i] * 255);
  [...j.L.olho, ...j.R.olho].forEach(x => { b.writeFloatLE(x, em); em += 4; });
  writeFileSync(join(SAIDA, `${nome}.bin`), b);
  console.log(nome, 'altura', Math.max(...usados.map(i => v[i][1])).toFixed(2), 'ombro', j.L.ombro.map(x => x.toFixed(2)).join(' '), 'punho', j.L.punho.map(x => x.toFixed(2)).join(' '), 'quadril', j.L.quadril.map(x => x.toFixed(2)).join(' '), 'joelho', j.L.joelho.map(x => x.toFixed(2)).join(' '));
}
const conta = {}; for (const i of usados) { const n = PARTES[regioes[i] & 31] + (regioes[i] & 32 ? ':L' : regioes[i] & 64 ? ':R' : ''); conta[n] = (conta[n] ?? 0) + 1; } console.log(N, T, conta);
