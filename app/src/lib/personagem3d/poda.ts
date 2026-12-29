 

import * as T from 'three';
import { VIDA } from './luz';
/* Poda: olha o penteado de muitos lados, com um número por mecha e por fio, e guarda só o que aparece em algum deles.
   Metade do cabelo de dentro nunca é vista; sem ela, tudo o que vem depois (banho de luz, sombra e desenho) fica mais leve. */

const W = 384, H = 480;

const COR = 'gl_FragColor=vec4(mod(vId,256.)/255.,floor(vId/256.)/255.,0.,1.);';

export function podar(r: any, gira: any, fitas: any, fios: any, u: any, VIRA: any, vistas: any, minF = 50, minS = 26) {
  const cena = new T.Scene(),
    cam = new T.PerspectiveCamera(18, W / H, 1, 60),
    alvo = new T.WebGLRenderTarget(W, H, { format: T.RGBAFormat, type: T.UnsignedByteType, minFilter: T.NearestFilter, magFilter: T.NearestFilter }),
    px = new Uint8Array(W * H * 4);

  const nf = fitas.fim.length,
    ns = fios.fim.length,
    conta = new Uint32Array(nf + ns + 1),
    giro0 = gira.rotation.y,
    preto = new T.ShaderMaterial({
      vertexShader: 'void main(){ gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }',
      fragmentShader: 'void main(){ gl_FragColor=vec4(0.,0.,0.,1.); }',
      side: T.DoubleSide
    });

  const g = new T.Group();
  cena.add(g);
  gira.updateMatrixWorld(true);
  gira.traverse((m: any) => {
    if (m.isMesh && !m.material.transparent && !m.userData.semSombra) {
      const c = new T.Mesh(m.geometry, preto);
      c.matrixAutoUpdate = false;
      c.matrix.copy(new T.Matrix4().copy(gira.matrixWorld).invert().multiply(m.matrixWorld));
      c.frustumCulled = false;
      g.add(c);
    }
  });

  const numera = (fim: any, lados: any, base: any) => {
    const a = new Float32Array((fim.at(-1) || 0) * lados);
    let i0 = 0;
    fim.forEach((b: any, k: any) => {
      a.fill(base + k + 1, i0 * lados, b * lados);
      i0 = b;
    });
    return new T.BufferAttribute(a, 1);
  };

  const gF = fitas.geo();
  if (nf) {
    gF.setAttribute('aId', numera(fitas.fim, 1, 0));
    const m = new T.Mesh(gF, new T.ShaderMaterial({
      uniforms: u,
      vertexShader: VIDA + VIRA + ' attribute float aId; varying float vId,vT,vSo; varying vec2 vU; void main(){ vId=aId; vSo=aTan.w; vU=aU.xy; vT=aU.w; gl_Position=projectionMatrix*viewMatrix*lugar(); }',
      fragmentShader: `uniform sampler2D tMecha; varying float vId,vT,vSo; varying vec2 vU; void main(){ if(texture2D(tMecha,vU).a<.35||vSo<.12) discard; ${COR} }`,
      side: T.DoubleSide
    }));
    m.frustumCulled = false;
    g.add(m);
  }

  const gS = ns ? fios.geo() : null;
  if (ns) {
    gS.setAttribute('aId', numera(fios.fim, 2, nf));
    const m = new T.Mesh(gS, new T.ShaderMaterial({
      uniforms: { uPx: { value: 2 * Math.tan(9 * Math.PI / 180) / H } },
      vertexShader: 'attribute vec4 aTan; attribute vec3 aF; attribute float aId; uniform float uPx; varying float vId; void main(){ vId=aId; vec4 w=modelMatrix*vec4(position,1.); vec3 V=cameraPosition-w.xyz; w.xyz+=normalize(cross(mat3(modelMatrix)*aTan.xyz,V))*sign(aTan.w)*max(aF.x,uPx*length(V)*.55); gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `varying float vId; void main(){ ${COR} }`,
      side: T.DoubleSide
    }));
    m.frustumCulled = false;
    g.add(m);
  }

  const cor = new T.Color(), al = r.getClearAlpha();
  r.getClearColor(cor);
  r.setClearColor(0, 1);

  for (const [giro, alto] of vistas) {
    g.rotation.y = giro;
    g.updateMatrixWorld(true);
    cam.position.set(0, -.6 + Math.sin(alto) * 15, Math.cos(alto) * 15);
    cam.lookAt(0, -.6, 0);
    r.setRenderTarget(alvo);
    r.clear();
    r.render(cena, cam);
    r.readRenderTargetPixels(alvo, 0, 0, W, H, px);
    for (let i = 0; i < px.length; i += 4) {
      const k = px[i] + px[i + 1] * 256;
      if (k) conta[k]++;
    }
  }

  r.setRenderTarget(null);
  r.setClearColor(cor, al);
  alvo.dispose();
  gF.dispose();
  gS?.dispose();
  preto.dispose();
  gira.rotation.y = giro0;

  const lF = fitas.leves ?? 1e9,
    lS = fios.leves ?? 1e9,
    kF = (k: any) => conta[k + 1] >= (k < lF ? minF : 8),
    kS = (k: any) => conta[nf + k + 1] >= (k < lS ? minS : 5);
  const a = fitas.filtra(kF), b = fios.filtra(kS);
  return { fitas: [nf, a], fios: [ns, b] };
}

export const VISTAS = Array.from({ length: 24 }, (_, i) => [(i % 12) / 12 * Math.PI * 2 + (i > 11 ? .26 : 0), i > 11 ? .24 : .02]);
