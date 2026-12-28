 

import * as T from 'three';
import { texturaDeMechas, materiaisDeFita, cabelo, VIRA } from './mechas';
import { podar, VISTAS } from './poda';
import { dado } from './base';
import { CORTES } from './cortes';
import { Fios } from './fios';
import { Ordem } from './ordem';

import { SOBRANCELHAS, BARBAS, sobrancelhas, barba, densidadeSobrancelha, densidadeBarba, densidadeCosteleta, densidadeCosteletaSuave, COSTELETA, COSTELETA_SUAVE } from './pelos';
import { oculosRedondos } from './oculos';
import { vestirRoupa, cobrePele } from './roupa';
/* pentear é a parte demorada; o penteado pronto fica guardado e serve enquanto rosto, corte e gola forem os mesmos */

const PENTEADOS = new Map(), LIMITE = 4;

export async function vestir(ctx: any, conta: any, folga = () => null) {
  const { op, cab, u, gira, pecas, matFio }: any = ctx;
  const suave = op.corte && CORTES[op.corte].casca && !CORTES[op.corte].casca.costeleta,
    CO = suave ? COSTELETA_SUAVE : { ...COSTELETA, zo: cab.zOrelha },
    dCO = suave ? densidadeCosteletaSuave : densidadeCosteleta;

  { // base pintada de sobrancelha e barba, por vértice

    const P = cab.geo.attributes.position.array,
      M = cab.geo.attributes.aMas.array,
      n = cab.n,
      a = new Float32Array(n * 2),
      S = op.sobrancelha && (SOBRANCELHAS as any)[op.sobrancelha.tipo || 'cheia'],
      B = op.barba && (BARBAS as any)[op.barba.tipo || 'curta'];
    for (let i = 0; i < n; i++) {
      const p = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
      if (S) a[i * 2] = densidadeSobrancelha(S, p, { ...op.sobrancelha, pinta: 1 }) * S.base;
      if (op.corte) a[i * 2 + 1] = dCO(CO, cab.noMolde(p), [M[i * 4] / 255, M[i * 4 + 1] / 255, M[i * 4 + 2] / 255]) * CO.base;
      if (B && !cab.noNariz(p)) a[i * 2 + 1] = Math.max(a[i * 2 + 1], densidadeBarba(B, cab.noMolde(p), [M[i * 4] / 255, M[i * 4 + 1] / 255, M[i * 4 + 2] / 255]) * B.base);
    }
    cab.geo.setAttribute('aPelo', new T.BufferAttribute(a, 2));

    const poe = (f: any, nome: any) => {
      if (!f.P.length) return;
      f.mist = nome === 'sobrancelha' ? -.16 : nome === 'barba' ? -.08 : 0; /* a cor sai daqui: ver luzfio.js */
      const m = new T.Mesh(f.geo(), matFio());
      m.userData = { semSombra: true };
      m.frustumCulled = false;
      m.renderOrder = 2;
      gira.add(m);
      pecas.push({ m, p: f.linhas(), n: null, f });
      conta[nome] = f.tri;
    };

    if (S) poe(sobrancelhas(cab, S, op.sobrancelha, dado(31)), 'sobrancelha');
    if (B) poe(barba(cab, B, op.barba, dado(77)), 'barba');
    if (op.corte) poe(barba(cab, CO, null, dado(78), dCO), 'costeleta');
  }

  await folga();
  if (op.oculos) oculosRedondos(ctx);
  if (op.roupa) vestirRoupa(ctx, conta); else cobrePele(cab, -1.75);
  await folga();

  if (op.corte) {
    const t0 = performance.now();
    u.tMecha = { value: texturaDeMechas() };
    const t1 = performance.now();
    u.uCouro.value = 1;
    {
      const E = CORTES[op.corte];
      u.uRaizL.value = E.raizL ?? 1;
      u.uFundo.value = E.fundo ?? .60;
      if (E.casca?.orelhaB) {
        const [o, R] = E.casca.orelhaB;
        u.uOrelha.value[0].set(o[0] + .015, o[1] - .03, o[2], 1);
        u.uOrelha.value[1].set(R[0], R[1] * .86, R[2] * .92, 1);
      }
      u.uRaizS.value = E.casca ? .42 : 1;
      if (E.casca) E.risca.forEach((q: any, i: any) => u.uRiscaA.value[i]?.set(q[0], q[1]));
    }
    const chave = [op.rosto, op.corte, op.semente, op.roupa?.modelo, !!op.roupa?.manto, op.poda, op.enxuga].join('|'),
      ja = PENTEADOS.get(chave),
      k = ja || cabelo(cab, op.corte, op, dado(op.semente || 7)),
      M = materiaisDeFita(u);
    if (ja) PENTEADOS.delete(chave);
    PENTEADOS.set(chave, k);
    if (PENTEADOS.size > LIMITE) PENTEADOS.delete(PENTEADOS.keys().next().value);
    await folga();
    if (!ja && op.poda !== 0) {
      const t = performance.now();
      conta.poda = podar(ctx.r, gira, k.fitas, k.fios, u, VIRA, VISTAS, op.minF, op.minS);
      conta.podaMs = Math.round(performance.now() - t);
    }
    if (!ja && op.enxuga !== 0) {
      const t = performance.now(), antes = [k.fitas.i.length / 3, k.fios.tri];
      if (op.epsF) k.fitas.enxuga(op.epsF);
      k.fios.enxuga(op.epsS);
      conta.enxuga = [...antes, k.fitas.i.length / 3, k.fios.tri, Math.round(performance.now() - t)];
    }
    if (k.fitas.i.length && op.fitas !== 0) {
      const base = k.fitas.geo(),
        p = k.fitas.linhas(),
        fim = k.fitas.fim.map((b: any) => b / 2),
        K = u.uKey.value,
        daCamera = new Ordem(base, fim, p, (a: any) => [-Math.sin(a), 0, Math.cos(a)]),
        daLuz = new Ordem(base, fim, p, (a: any) => [K.x * Math.cos(a) - K.z * Math.sin(a), K.y, K.z * Math.cos(a) + K.x * Math.sin(a)], 2);
      const m = new T.Mesh(daCamera.g, M.cor);
      m.userData = { prof: M.prof, sombra: M.sombra, geoSombra: daLuz.g, daCamera, daLuz };
      m.frustumCulled = false;
      m.renderOrder = 1.5;
      gira.add(m);
      gira.userData.fitas = m;
      pecas.push({ m, p, n: null });
      conta.fitas = k.fitas.i.length / 3;
    }

    if (k.fios.P.length && op.fiosSoltos !== 0) {
      const m = new T.Mesh(k.fios.geo(), matFio());
      m.userData = { semSombra: true };
      m.renderOrder = 3;
      m.frustumCulled = false;
      gira.add(m);
      pecas.push({ m, p: k.fios.linhas(), n: null, f: k.fios });
      conta.fios = k.fios.tri;
    }
    conta.mechas = k.mechas;
    conta.tufos = k.tufos;
    if (k.marcas) {
      const f: any = new Fios();
      k.marcas.forEach((c: any) => f.por(c, .012, [0, 0, 1], .5));
      const m = new T.Mesh(f.geo(), new T.ShaderMaterial({
        uniforms: u,
        vertexShader: 'attribute vec4 aTan; attribute vec3 aF; varying float t; void main(){ vec4 w=modelMatrix*vec4(position,1.); vec3 V=cameraPosition-w.xyz; w.xyz+=normalize(cross(normalize(mat3(modelMatrix)*aTan.xyz),V))*sign(aTan.w)*aF.x; t=aF.y; gl_Position=projectionMatrix*viewMatrix*w; gl_Position.z-=.02*gl_Position.w; }',
        fragmentShader: 'varying float t; void main(){ gl_FragColor=vec4(mix(vec3(0.,.9,.4),vec3(1.,.25,.1),t),1.); }',
        side: T.DoubleSide
      }));
      m.userData = { semSombra: true };
      m.frustumCulled = false;
      m.renderOrder = 9;
      gira.add(m);
    }
    conta.textura = Math.round(t1 - t0);
    conta.penteia = Math.round(performance.now() - t1);
  }

}
