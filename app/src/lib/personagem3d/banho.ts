 

import * as T from 'three';
import { esferaDeFibonacci } from './luz';
// Banho de luz: para cada direção do céu, vê o que tapa cada ponto (pele, roupa e linhas de fio) e soma em 4 harmônicos.
// Roda no aparelho quando o rosto ou o corte muda; depois disso a luz ambiente custa uma leitura de textura.

const L = 512;

export class Banho {
  [chave: string]: any;

  constructor(r: any) {
    this.r = r;
    this.n = 0;
    this.meio = new T.Vector3(0, -.75, -.72);
    this.raio = 2.75;
    this.longe = { meio: new T.Vector3(0, -7.9, -.8), raio: 10.2 };

    this.prof = new T.WebGLRenderTarget(512, 512, { format: T.RedFormat, type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: true });

    this.cam = new T.OrthographicCamera(-this.raio, this.raio, this.raio, -this.raio, .1, 12);

    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), new T.RawShaderMaterial({
      glslVersion: T.GLSL3,
      depthTest: false,
      depthWrite: false,
      transparent: true,
      blending: T.CustomBlending,
      blendEquation: T.AddEquation,
      blendSrc: T.OneFactor,
      blendDst: T.OneFactor,
      blendSrcAlpha: T.OneFactor,
      blendDstAlpha: T.OneFactor,

      uniforms: {
        tP: { value: null },
        tN: { value: null },
        tZ: { value: this.prof.texture },
        uM: { value: new T.Matrix4() },
        uD: { value: new T.Vector3() },
        uK: { value: 15 },
        uPeso: { value: 1 },
        uLonge: { value: 0 }
      },

      vertexShader: 'in vec3 position; void main(){ gl_Position=vec4(position.xy,0.,1.); }',

      fragmentShader: `precision highp float; precision highp sampler2D; uniform sampler2D tP,tN,tZ; uniform mat4 uM; uniform vec3 uD; uniform float uK,uPeso,uLonge; out vec4 o;
      void main(){ ivec2 q=ivec2(gl_FragCoord.xy); vec4 p=texelFetch(tP,q,0); float parte=uLonge>.5?p.w-1.:2.-p.w; if(p.w<.5||parte<=0.){ o=vec4(0.); return; } vec4 n=texelFetch(tN,q,0); float c=n.w>.5?max(dot(n.xyz,uD),0.)*4.:1.; if(c<=0.){ o=vec4(0.); return; }
        vec3 P=p.xyz+(n.w>.5?n.xyz*.02:vec3(0.)); vec4 s=uM*vec4(P,1.); vec2 u=s.xy*.5+.5; float z=s.z, v=0.; for(int i=0;i<4;i++){ vec2 e=vec2(float(i&1)-.5,float(i>>1)-.5)*2.6/512.; v+=exp(-uK*max(0.,z-texture(tZ,u+e).r-.03*(1.+2.*uLonge))); } v*=.25;
        o=vec4(.282095,.488603*uD.yzx)*v*c*uPeso*parte; }`
    }));
    this.quad.frustumCulled = false;
    this.cq = new T.Scene();
    this.cq.add(this.quad);
    this.cc = new T.Camera();
  }
  /** pontos: lista de {p:Float32Array xyz, n:Float32Array xyz|null}; devolve o começo de cada um */

  receber(listas: any) {
    this.temLonge = false;
    let t = 0;
    const ini = listas.map((l: any) => {
      const a = t;
      t += l.p.length / 3;
      return a;
    }),
      H = Math.max(1, Math.ceil(t / L)),
      P = new Float32Array(L * H * 4),
      N = new Float32Array(L * H * 4);
    listas.forEach((l: any, k: any) => {
      const q = l.p.length / 3;
      for (let i = 0; i < q; i++) {
        const j = (ini[k] + i) * 4;
        P[j] = l.p[i * 3];
        P[j + 1] = l.p[i * 3 + 1];
        P[j + 2] = l.p[i * 3 + 2]; /* 1 = câmera de perto, 2 = de corpo inteiro; no peito uma vira a outra */
        P[j + 3] = l.corpo ? 1 + Math.min(1, Math.max(0, (-2.55 - P[j + 1]) / .55)) : 1;
        if (P[j + 3] > 1) this.temLonge = true;
        if (l.n) {
          N[j] = l.n[i * 3];
          N[j + 1] = l.n[i * 3 + 1];
          N[j + 2] = l.n[i * 3 + 2];
          N[j + 3] = 1;
        }
      }
    });

    const tx = (a: any) => {
      const x = new T.DataTexture(a, L, H, T.RGBAFormat, T.FloatType);
      x.needsUpdate = true;
      return x;
    };
    const u = this.quad.material.uniforms;
    u.tP.value?.dispose();
    u.tN.value?.dispose();
    u.tP.value = tx(P);
    u.tN.value = tx(N);
    this.saida?.dispose();
    this.saida = new T.WebGLRenderTarget(L, H, { format: T.RGBAFormat, type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false });
    this.total = t;
    return ini;
  }

  fim() {
    const u = this.quad.material.uniforms;
    u.tP.value?.dispose();
    u.tN.value?.dispose();
    this.prof.dispose();
    this.saida?.dispose();
    this.quad.geometry.dispose();
    this.quad.material.dispose();
  }
  /** cena: só o que tapa, com os materiais de profundidade já postos (escrevem o z da câmera em r) */

  correr(cena: any, N = 72) {
    this.passada(cena, N, this.meio, this.raio, 0);
    if (this.temLonge) this.passada(cena, N, this.longe.meio, this.longe.raio, 1);
    return this.saida.texture;
  }

  passada(cena: any, N: any, meio: any, raio: any, longe: any) {
    const r = this.r,
      u = this.quad.material.uniforms,
      ds = esferaDeFibonacci(N),
      auto = r.autoClear,
      cor = new T.Color(),
      al = r.getClearAlpha();
    r.getClearColor(cor);
    r.autoClear = false;
    u.uPeso.value = 1 / N;
    u.uLonge.value = longe;
    const af = longe ? 14 : 6;
    this.cam.left = this.cam.bottom = -raio;
    this.cam.right = this.cam.top = raio;
    this.cam.far = longe ? 28 : 12;
    this.cam.updateProjectionMatrix();
    r.setRenderTarget(this.saida);
    r.setClearColor(0, 0);
    if (!longe) r.clear();

    for (const d of ds) {
      const D = new T.Vector3(...d);
      this.cam.position.copy(meio).addScaledVector(D, af);
      this.cam.up.set(Math.abs(d[1]) > .95 ? 1 : 0, Math.abs(d[1]) > .95 ? 0 : 1, 0);
      this.cam.lookAt(meio);
      this.cam.updateMatrixWorld(true);
      r.setRenderTarget(this.prof);
      r.setClearColor(new T.Color(50, 50, 50), 1);
      r.clear();
      r.render(cena, this.cam);
      // z em decímetros ao longo do olhar; x,y em −1..1

      const vi = this.cam.matrixWorldInverse,
        m = new T.Matrix4().set(1 / raio, 0, 0, 0, 0, 1 / raio, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1).multiply(vi);
      u.uM.value.copy(m);
      u.uD.value.copy(D);
      r.setRenderTarget(this.saida);
      r.render(this.cq, this.cc);
    }

    r.setRenderTarget(null);
    r.setClearColor(cor, al);
    r.autoClear = auto;
  }

}
