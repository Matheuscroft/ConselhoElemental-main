 

import * as T from 'three';
import { RUIDO, LUZ_F, VIDA } from './luz';
import { FIO_LUZ } from './fios';
/* A luz de cada ponto de fio é calculada uma vez numa textura e só refeita quando o corpo gira ou a cor muda.
   Respirar e piscar não refazem nada. Girando, a conta vai para uma segunda textura no fim do quadro e só entra dois quadros depois:
   assim nenhum quadro fica parado esperando por ela. */

const L = 512;

export class LuzDosFios {
  [chave: string]: any;

  constructor(r: any, u: any) {
    this.r = r;
    this.u = u;
    this.saida = null;
    this.cena = new T.Scene();
    this.cam = new T.Camera();
    this.mat = new T.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { ...u, tP: { value: null }, tT: { value: null }, tNo: { value: null }, tK: { value: null }, uMundo: { value: new T.Matrix4() }, uCam: { value: new T.Vector3() } },
      vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }',

      fragmentShader: `#define SEMENTE vec2(3.,5.)
precision highp float; precision highp sampler2D; uniform sampler2D tP,tT,tNo,tK,tBanho; uniform mat4 uMundo,uSombraM; uniform vec4 uVidaS; uniform vec3 uCam,uSobra,uBarbaC; ${VIDA} ${RUIDO} ${LUZ_F} ${FIO_LUZ}
void main(){ ivec2 q=ivec2(gl_FragCoord.xy); vec4 t=texelFetch(tT,q,0); if(t.a<.4){ gl_FragColor=vec4(0.); return; } float mist=max((t.a-.5)*2.,0.); /* .42 = sobrancelha, .46 = barba, .5 a 1 = cabelo até cílio */ bool eSobra=t.a<.44,eBarba=t.a>=.44&&t.a<.48; vec4 k=texelFetch(tK,q,0); mat3 M=mat3(uMundo); vec3 p0=texelFetch(tP,q,0).xyz; vec4 w=uMundo*vec4(vivo(p0),1.); vec3 Tn=normalize(M*vivoN(t.xyz*2.-1.,p0.y)),N=normalize(M*vivoN(texelFetch(tNo,q,0).xyz*2.-1.,p0.y)),V=normalize(uCam-w.xyz);
 float cla=k.g*4.; /* fio mais claro tem menos pigmento: fica mais quente */ vec3 base=eSobra?uSobra:eBarba?mix(uBarbaC,uCabelo,smoothstep(-.62,-.34,p0.y)):uCabelo; float quente=eSobra?mix(1.,.30,smoothstep(.02,.08,dot(base,vec3(.3,.55,.15)))):1.; vec3 cor=mix(base,vec3(.006,.004,.003),mist)*(.72+.56*k.r)*cla*mix(vec3(1.),vec3(1.26,.98,.74),clamp((cla-.55)*.95,0.,1.)*(1.-mist)*quente); gl_FragColor=vec4(tela(fio(cor,Tn,N,V,texelFetch(tBanho,q,0),(uSombraM*vec4(vivoP(p0,uVidaS),1.)).xyz,k.b,(k.r-.5)*.09,k.a*2.)),1.); }`
    });
    const m = new T.Mesh(new T.PlaneGeometry(2, 2), this.mat);
    m.frustumCulled = false;
    this.cena.add(m);
    u.tLuzFio = { value: null };
  }

  receber(pecas: any, ini: any, banho: any) {
    const H = banho.saida.height,
      a = () => new Uint8Array(L * H * 4),
      t = a(),
      n = a(),
      k = a(),
      b = (x: any) => Math.max(0, Math.min(255, Math.round((x * .5 + .5) * 255))),
      c = (x: any) => Math.max(0, Math.min(255, Math.round(x * 255)));
    pecas.forEach((q: any, j: any) => {
      const f = q.f;
      if (!f) return;
      const m = f.P.length / 3;
      for (let i = 0; i < m; i++) {
        const o = (ini[j] + i) * 4;
        for (let e = 0; e < 3; e++) {
          t[o + e] = b(f.G[i * 3 + e]);
          n[o + e] = b(f.N[i * 3 + e]);
        }
        t[o + 3] = c(.5 + .5 * (f.mist || 0));
        k[o] = c(f.K[i * 4]);
        k[o + 1] = c(f.K[i * 4 + 1] / 4);
        k[o + 2] = c(f.K[i * 4 + 2]);
        k[o + 3] = c(f.K[i * 4 + 3] / 2);
      }
    });

    const tx = (d: any) => {
      const x = new T.DataTexture(d, L, H, T.RGBAFormat, T.UnsignedByteType);
      x.needsUpdate = true;
      return x;
    },
      U = this.mat.uniforms;
    for (const x of ['tT', 'tNo', 'tK']) U[x].value?.dispose();
    U.tP.value = banho.quad.material.uniforms.tP.value;
    U.tT.value = tx(t);
    U.tNo.value = tx(n);
    U.tK.value = tx(k);
    const alvo = () => new T.WebGLRenderTarget(L, H, { format: T.RGBAFormat, type: T.UnsignedByteType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false });
    this.saida?.dispose();
    this.outra?.dispose();
    this.saida = alvo();
    this.outra = alvo();
    this.espera = 0;
    this.u.tLuzFio.value = this.saida.texture;
  }

  fim() {
    const U = this.mat.uniforms;
    for (const x of ['tT', 'tNo', 'tK']) U[x].value?.dispose();
    this.saida?.dispose();
    this.outra?.dispose();
    this.mat.dispose();
    this.cena.children[0].geometry.dispose();
  }

  pinta(alvo: any, mundo: any, camera: any) {
    const U = this.mat.uniforms;
    U.uMundo.value.copy(mundo);
    U.uCam.value.copy(camera);
    this.r.setRenderTarget(alvo);
    this.r.render(this.cena, this.cam);
    this.r.setRenderTarget(null);
  }

  acender(mundo: any, camera: any) {
    this.espera = 0;
    this.pinta(this.saida, mundo, camera);
  }

  adiantar(mundo: any, camera: any) {
    if (this.espera) return false;
    this.pinta(this.outra, mundo, camera);
    this.espera = 2;
    return true;
  }
  /** no começo de cada quadro: a luz adiantada entra quando já está pronta */

  vez() {
    if (this.espera && --this.espera === 0) {
      [this.saida, this.outra] = [this.outra, this.saida];
      this.u.tLuzFio.value = this.saida.texture;
    }
  }

}
