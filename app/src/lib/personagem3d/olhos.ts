/* eslint-disable @typescript-eslint/no-unused-expressions, @typescript-eslint/no-unused-vars */

import * as T from 'three';
import { RUIDO, LUZ_F, LUZ_V, VIDA } from './luz';
import { mis, liso, prende, misv } from './base';
import { ciliosDaBeira } from './palpebra';

const CANTO_V = `attribute vec3 aK; uniform vec3 uCentro; uniform float uRaioO; varying vec3 vO,vN,vW,vS,vL; varying vec3 vK; ${LUZ_V}
void main(){ vK=aK; vL=position; vO=(position-uCentro)/uRaioO; vec4 w=modelMatrix*vec4(vivo(position),1.); vN=mat3(modelMatrix)*vivoN(normalize(mix(normal,normalize(position-uCentro),smoothstep(.30,.80,aK.z))),position.y); vW=w.xyz; vS=sombraDe(position); gl_Position=projectionMatrix*viewMatrix*w; }`;

const OLHO_V = `${VIDA}
uniform mat4 uSombraM,uLocal; uniform vec4 uVidaS; varying vec3 vO,vN,vW,vS,vL;
void main(){ vO=position; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vL=(uLocal*vec4(position,1.)).xyz; vS=(uSombraM*vec4(vivoP(vL,uVidaS),1.)).xyz; gl_Position=projectionMatrix*viewMatrix*w; }`;

const OLHO_F = `
precision highp float; uniform vec3 uOlho; uniform mat3 uInv; uniform vec4 uBanhoOlho; uniform float uPisca,uRaioO,uIris,uVidaO,uBrancoL,uClaraI,uEsc; uniform vec4 uPalp[16]; uniform vec2 uCantos; varying vec3 vO,vN,vW,vS,vL; ${RUIDO} ${LUZ_F}
#ifdef CANTO
uniform mat4 uLocal; uniform vec3 uCentro; uniform float uCarL; varying vec3 vK;
#endif
void main(){ vec3 N=normalize(vN),V=normalize(cameraPosition-vW),v=normalize(uInv*V),n=normalize(uInv*N),p=vO; float R=uIris;
 /* a íris fica atrás da córnea: o raio entorta ao entrar */
 vec3 Rf=refract(-v,n,1./1.36); float z0=.79,t=(z0-p.z)/min(Rf.z,-.08); vec2 q=(p+Rf*max(t,0.)).xy; float r=length(p.xy),ri=length(q)/R,an=atan(q.y,q.x); float na=step(0.,p.z)*smoothstep(R*1.06,R*.90,r+.012*(ruido(vec3(an*3.,1.,2.))-.5));
#ifdef CANTO
 na=0.; N=normalize(N+(vec3(ruido(vL*150.+3.),ruido(vL*150.+11.),.5)-.5)*.20*vK.x+(vec3(ruido(vL*340.+5.),ruido(vL*340.+17.),.5)-.5)*.10*vK.x);
#endif
 float f1=ruido(vec3(cos(an)*7.,sin(an)*7.,ri*1.6)),f2=ruido(vec3(cos(an)*19.,sin(an)*19.,ri*2.6+4.)),f3=ruido(vec3(cos(an)*44.,sin(an)*44.,ri*3.6+9.)); float fib=f1*.35+f2*.35+f3*.3, col=exp(-pow((ri-.50-.05*(f1-.5))/.085,2.));
 vec3 iris=uOlho*mix(1.12,.62,smoothstep(.45,1.,ri)); iris=mix(iris,uOlho*vec3(1.45,1.25,1.)+vec3(.006,.004,.0),col*.40); /* íris clara: miolo âmbar em volta da pupila, fibras mais marcadas e anel escuro na borda */ iris=mix(iris,dot(uOlho,vec3(.3,.55,.15))*vec3(1.75,1.12,.50),uClaraI*.46*exp(-pow((ri-.44-.07*(f1-.5))/.080,2.))); iris*=mix(.52+.58*fib,.24+1.14*fib,uClaraI)*(.88+.24*ruido(vec3(q*26./uRaioO*.14,5.))); iris*=1.-mix(.66,.84,uClaraI)*smoothstep(mix(.82,.70,uClaraI),1.02,ri); iris*=mix(.84,1.06,smoothstep(.55,-.60,q.y/R)); float men=smoothstep(.385,.325,ri+.014*(f2-.5)); iris=mix(iris,vec3(.0025),men);
 float ax=abs(p.x),fv=smoothstep(R*.95,.92,ax),v1=1.-smoothstep(.0,.085,abs(ruido(vec3(p.x*5.,p.y*13.+ruido(p*7.)*2.4,3.))-.5)),v2=1.-smoothstep(.0,.060,abs(ruido(vec3(p.x*11.,p.y*24.+ruido(p*15.)*2.2,8.))-.5)),veia=(v1*.75+v2*.45)*fv; float X=abs(vL.x), dn=(X-uCantos.x)/uRaioO, df=(uCantos.y-X)/uRaioO; vec3 bola=mix(vec3(.345,.306,.282),vec3(.315,.160,.130),clamp(smoothstep(.62,.02,dn)*.72+smoothstep(.36,.02,df)*.62+veia*(.10+.22*smoothstep(1.,.1,dn)),0.,1.))*(.94+.12*ruido(p*4.));
#ifdef CANTO
 bola=mix(bola,mix(vec3(.360,.125,.098),vec3(.400,.165,.130),ruido(vL*120.))*uCarL,smoothstep(.02,.62,vK.x)); bola*=mix(vec3(1.),vec3(.82,.66,.62),vK.y);
#endif
 vec3 cor=mix(bola,iris,na);
 /* sombra das pálpebras: a borda anda junto com a piscada */
 float kk=clamp((X-uCantos.x)/(uCantos.y-uCantos.x),0.,1.)*15.; int ii=int(min(kk,14.)); vec4 pl=mix(uPalp[ii],uPalp[ii+1],clamp(kk-float(ii),0.,1.)); float yc=mix(pl.x,pl.y,uPisca),yb=mix(pl.z,pl.w,uPisca),dc=(yc-vL.y)/uRaioO,db=(vL.y-yb)/uRaioO,dx=min(X-uCantos.x,uCantos.y-X)/uRaioO;
 /* a pálpebra de cima e os cílios fazem uma sombra larga e macia no alto; os cantos fecham em penumbra quente */
 float fc=dc-.030*(ruido(vec3(X*46.,vL.x>0.?2.:9.,1.))-.5), oc=mix(.40,1.,smoothstep(-.10,.52,dc))*mix(.74,1.,smoothstep(-.02,.26,db))*mix(.60,1.,smoothstep(-.02,.50,dx)); vec4 B=uBanhoOlho; vec3 quente=vec3(.86,1.03,1.12), amb=ambiente(vec4(B.x,B.yzw))*pow(vec3(oc),quente)*vec3(1.10,1.,.93)*uBrancoL*(1.-.22*uEsc);
 float sh0=mix(sombraPele(vS,.0016),1.,.34)*mix(.20,1.,smoothstep(-.04,.27,fc))*mix(.78,1.,smoothstep(.0,.42,dx))*mix(.90,1.,smoothstep(.0,.12,db)), sh=mix(sh0,1.,.10); vec3 shc=pow(vec3(sh),mix(quente,vec3(1.),na)); float nl=clamp((dot(N,uKey)+.22)/1.22,0.,1.); vec3 Lo=normalize(uInv*uKey); float nli=clamp(dot(normalize(vec3(-q*.95,1.)),Lo)*1.15,0.,1.); vec3 c=cor*(uKeyC*mix(nl,nli*1.05,na)*shc+amb);
 float b=min(db,min(dc,dx*.9))*2.4;
 /* reflexos: janela macia da luz principal, a fria do outro lado e a linha d'água */
 vec3 rf=reflect(-V,N),lj=normalize(uKey+vec3(.02,-.155,.05)),lx=normalize(cross(vec3(0,1,0),lj)),ly=cross(lj,lx); vec2 j=vec2(dot(rf,lx),dot(rf,ly))/max(dot(rf,lj),.01); j+=(vec2(ruido(vec3(j*9.,2.)),ruido(vec3(j*9.,7.)))-.5)*.06; float jan=smoothstep(.150,.0,length(max(abs(j-vec2(j.y*.18,0.))-vec2(.110,.125),0.)))*step(0.,dot(rf,lj))*(1.-.26*smoothstep(.060,.0,abs(j.x+.030)))*(1.-.20*smoothstep(.055,.0,abs(j.y-.030)))*(.55+.45*smoothstep(-.20,.16,j.y-j.x*.5)); float F=.022+.978*pow(1.-max(dot(N,V),0.),5.), veu=smoothstep(.06,.26,dc); float naC=step(0.,p.z)*smoothstep(R*1.10,R*.90,r); c+=uKeyC*jan*1.45*mix(.45,1.,sh)*mix(.25,1.,veu)*mix(.07,1.,naC);
 /* brilho de vida: um clarão pequeno e alto, do lado da luz, como o do retratista */
 { vec3 lv=normalize(vec3(.225,.300,.927)); vec3 a=normalize(cross(vec3(0,1,0),lv)),bb=cross(lv,a); vec2 k=vec2(dot(rf,a),dot(rf,bb))/max(dot(rf,lv),.01); float br=smoothstep(.092,.050,length(max(abs(k)-vec2(.020,.030),0.)))*step(0.,dot(rf,lv)); c+=vec3(1.25,1.20,1.12)*br*smoothstep(.0,.10,dc)*mix(.07,1.,naC)*uVidaO; vec3 l2=normalize(vec3(-.30,-.20,.93)); float l3=smoothstep(.62,1.,dot(rf,l2)); c+=vec3(.007,.008,.009)*l3*l3*veu; }
 vec3 fr=normalize(vec3(-.62,.30,.72)); c+=ambiente(vec4(B.x,0.,0.,0.))*(smoothstep(.90,1.,dot(rf,fr))*.07+F*1.0*(.5+.5*rf.y))*veu;
 float agua=smoothstep(.15,.03,b)*smoothstep(-.2,-.55,p.y+.2); c+=(uKeyC*.07*sh+ambiente(B)*.18)*agua;
 #ifdef CANTO
 { /* a carne do canto é molhada: dois pontos de luz e um fio na base; onde a íris encosta, ela aparece por baixo */ float bx=X-uCantos.x,by=vL.y-yb; vec2 g1=vec2((bx-.0105)/.0050,(by-.0085)/.0028),g2=vec2((bx-.0265)/.0046,(by-.0080)/.0026); float mo=exp(-dot(g1,g1))*.80+exp(-dot(g2,g2))*.50; c+=uKeyC*vec3(1.,.92,.89)*mo*(.40+.9*ruido(vL*330.+7.))*mix(.45,1.,sh)*smoothstep(.02,.14,dc)*(1.-uPisca); vec3 pe=transpose(mat3(uLocal))*(vL-uCentro)/(uRaioO*uRaioO); float a=smoothstep(uIris*1.00,uIris*1.14,length(pe.xy))*smoothstep(1.,.82,vK.z); gl_FragColor=vec4(sai(c),a); return; }
 #endif
 gl_FragColor=vec4(sai(c),1.); }`;
/** borda das pálpebras em 16 colunas do canto de dentro ao de fora: x = altura da de cima, y = da de baixo; pf = com o olho fechado */

export function palpebras(info: any, l: any) {
  const A = info.cilios,
    F = info.ciliosFechados,
    C = A['cima' + l][0],
    xi = Math.abs(C[0][0]),
    xe = Math.abs(C.at(-1)[0]),
    lim = (L: any, x: any) => {
      if (x <= Math.abs(L[0][0])) return L[0][1];
      for (let i = 1; i < L.length; i++) if (x <= Math.abs(L[i][0])) {
        const a = L[i - 1], b = L[i];
        return mis(a[1], b[1], (x - Math.abs(a[0])) / (Math.abs(b[0]) - Math.abs(a[0]) || 1));
      }
      return L.at(-1)[1];
    },
    em = (Q: any) => Array.from({ length: 16 }, (_, i) => {
      const x = mis(xi, xe, i / 15);
      return new T.Vector4(lim(Q['cima' + l][0], x), lim(Q['baixo' + l][0], x), 0, 0);
    });
  const o = info.bordas?.[l],
    dentro = (f: any) => o ? Array.from({ length: 16 }, (_, i) => lim(o.baixoI[f], mis(xi, xe, i / 15))) : null;
  return { p: em(A), pf: em(F), xi, xe, bi: dentro(0), bf: dentro(1) };
}
/** Dois globos com córnea saltada, a linha d'água e os cílios. */

export function olhos(cab: any, u: any) {

  const LAT = 44, LON = 64, p: any = [], tri: any = [], IR = cab.info.iris || .442, CO = .52 * IR / .442;
  for (let i = 0; i <= LAT; i++) for (let j = 0; j < LON; j++) {
    const a = Math.pow(i / LAT, 1.3) * Math.PI * .6, b = j / LON * Math.PI * 2, s = Math.sin(a), x = a / CO;
    let r = 1;
    if (x < 1) r += .078 * Math.pow(1 - x * x, 1.7);
    p.push(s * Math.cos(b) * r, s * Math.sin(b) * r, Math.cos(a) * r);
  }

  for (let i = 0; i < LAT; i++) for (let j = 0; j < LON; j++) {
    const a = i * LON + j, b = i * LON + (j + 1) % LON, c = a + LON, d = b + LON;
    tri.push(a, c, d, a, d, b);
  }

  const grupo: any = [];
  cab.info.olhos.forEach((o: any, k: any) => {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    g.setIndex(tri);
    g.computeVertexNormals();
    // contorno das pálpebras em 16 colunas: aberto e fechado, em cima e embaixo

    const { p: pv, pf, xi, xe, bi, bf } = palpebras(cab.info, k ? 'D' : 'E'),
      palp = pv.map((v, i) => new T.Vector4(v.x, pf[i].x, bi ? bi[i] : v.y, bf ? bf[i] : pf[i].y)),
      rot = new T.Euler(0, k ? -.03 : .03, 0);

    const un2 = {
      ...u,
      uInv: { value: new T.Matrix3() },
      uLocal: { value: new T.Matrix4() },
      uPalp: { value: palp },
      uCantos: { value: new T.Vector2(xi, xe) },
      uRaioO: { value: o.r },
      uIris: { value: IR },
      uBanhoOlho: { value: new T.Vector4(.2, 0, .2, 0) }
    };
    const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: un2, vertexShader: OLHO_V, fragmentShader: OLHO_F }));
    (m.position as any).set(...o.c);
    m.scale.setScalar(o.r);
    m.rotation.copy(rot);
    m.userData = { rot: rot.y, raio: o.r, c: new T.Vector3(...o.c), olho: true };
    grupo.push(m);
  });

  grupo.carunculas = grupo.map((g: any, k: any) => caruncula(cab, g, k, u));

  return grupo;

}
/** Canto de dentro: a mucosa que liga o branco do olho às pálpebras, com o montinho rosado (carúncula) e a preguinha ao lado. Usa a mesma luz do globo e encosta nele sem emenda. */

function caruncula(cab: any, olho: any, k: any, _u: any) {
  const o = cab.info.olhos[k],
    L = k ? -1 : 1,
    q = olho.material.uniforms,
    bo = cab.info.bordas[k ? 'D' : 'E'],
    cu = o.c,
    R = o.r,
    ab = bo.cimaI[0].map((p: any) => [Math.abs(p[0]), p[1], p[2]]),
    bb = bo.baixoI[0].map((p: any) => [Math.abs(p[0]), p[1], p[2]]),
    lim = (l: any, x: any) => {
      for (let i = 1; i < l.length; i++) if (x <= l[i][0]) {
        const a = l[i - 1], b = l[i], t = prende((x - a[0]) / ((b[0] - a[0]) || 1), 0, 1);
        return [mis(a[1], b[1], t), mis(a[2], b[2], t)];
      }
      return l.at(-1).slice(1);
    };

  const cx = Math.abs(cu[0]),
    x0 = Math.min(ab[0][0], bb[0][0]),
    xt = cx - R * .60,
    xf = cx - R * .36,
    yc = (lim(ab, x0)[0] + lim(bb, x0)[0]) / 2,
    esf = (x: any, y: any) => Math.sqrt(Math.max(1e-4, R * R - (x - cx) ** 2 - (y - cu[1]) ** 2)) + cu[2],
    cai = 1 / (2 * (esf(cx - R * .53, cu[1]) - cu[2])),
    z0 = (lim(ab, x0)[1] + lim(bb, x0)[1]) / 2 - .0015 + cai * (yc - cu[1]) ** 2,
    sai = (x: any, y: any) => {
      if (x >= xt) return esf(x, y) + .0007;
      const t = (x - x0) / (xt - x0),
        h = xt - x0,
        za = z0 - cai * (y - cu[1]) ** 2,
        zb = esf(xt, y) + .0007,
        mb = (cx - xt) / (zb - cu[2]),
        ma = (zb - za) / h * .7,
        t2 = t * t,
        t3 = t2 * t;
      return t <= 0 ? za + ma * (x - x0) : (2 * t3 - 3 * t2 + 1) * za + (t3 - 2 * t2 + t) * h * ma + (3 * t2 - 2 * t3) * zb + (t3 - t2) * h * mb;
    },
    p = [],
    ak = [],
    tri = [],
    NU = 42,
    NV = 18,
    G = (a: any, b: any, s: any, t: any) => Math.exp(-((a / s) ** 2) - ((b / t) ** 2));

  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) {
    const a = i / NU,
      x = mis(x0 - .004, xf, a),
      [ya] = lim(ab, x),
      [yb] = lim(bb, x),
      v = j / NV,
      y = mis(yb - .0075, ya + .0075, v),
      ym = mis(yb, ya, .36),
      beira = Math.pow(Math.abs(v * 2 - 1), 6);
    const car = G(x - x0 - .0175, y - ym + .0005, .0150, .0120),
      pr = x0 + .040 + .9 * (y - ym) ** 2 / .03,
      pre = Math.exp(-(((x - pr) / .0042) ** 2)) * liso(1, .7, Math.abs(v * 2 - 1));
    const fo = liso(xt, xt - .018, x),
      z = sai(x, y) - .0022 * beira * fo + .0040 * car + .0011 * pre - .0011 * Math.exp(-(((x - pr + .0085) / .0040) ** 2));
    p.push(L * x, y, z);
    ak.push(car, Math.exp(-(((x - pr + .0080) / .0045) ** 2)) * .55, x < xt ? .8 * prende((x - x0) / (xt - x0), 0, 1) : .8 + .2 * (x - xt) / (xf - xt));
  }

  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
    const a = i * (NV + 1) + j, b = a + NV + 1, c = b + 1, d = a + 1;
    L > 0 ? tri.push(a, b, c, a, c, d) : tri.push(a, c, b, a, d, c);
  }

  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  g.setAttribute('aK', new T.Float32BufferAttribute(ak, 3));
  g.setIndex(tri);
  g.computeVertexNormals();

  const m = new T.Mesh(g, new T.ShaderMaterial({
    defines: { CANTO: 1 },
    uniforms: { ...q, uCentro: { value: new T.Vector3(...cu) } },
    vertexShader: CANTO_V,
    fragmentShader: OLHO_F,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide
  }));
  m.userData = { semSombra: true };
  m.renderOrder = 1;
  m.frustumCulled = false;
  return m;
}
/** Cílios: raiz, meio e ponta com o olho aberto e, em `f`, com o olho fechado. As raízes formam uma fileira cerrada; as pontas se juntam em feixes desiguais, uns longos, outros curtos, com falhas entre eles. */

export function cilios(cab: any, r: any, dens = 1, comp = 1, grosso = 1, baixo = 1, grossoB = 1, tufo = 1, sobe = 1, leque = 0) {
  if (cab.info.bordas) return ciliosDaBeira(cab.info.bordas, r, { n: dens, l: comp, g: grosso, b: baixo, gb: grossoB, tufo, sobe, leque });
  const out: any = [],
    am = (L: any, t: any) => { /* depois do fim, segue reto */
      const x = t * (L.length - 1), i = Math.min(L.length - 2, Math.floor(x));
      return misv(L[i], L[i + 1], x - i);
    };

  const poe = (k: any, t: any, t2: any, t3: any, f: any, g: any, c: any) => {
    t = prende(t, .012, .992);
    t2 = prende(t2, 0, 1.06);
    t3 = prende(t3, 0, 1.13);
    const faz = (I: any) => {
      const L = I[k], raiz = am(L[0], t);
      return { raiz, meio: misv(raiz, am(L[2], t2), f), ponta: misv(raiz, am(L[4], t3), f) };
    };
    out.push({ ...faz(cab.info.cilios), f: faz(cab.info.ciliosFechados), grosso: g * grosso, cima: c });
  };

  for (const k of ['cimaE', 'cimaD', 'baixoE', 'baixoD']) {
    const c = k.startsWith('cima'), feixes = Math.round((c ? 23 : 25) * (c ? dens : mis(1, dens, .5))), passo = 1 / feixes;
    let falha = 0;

    for (let q = 0; q < feixes; q++) {
      const t0 = (q + .5 + (r() - .5) * (c ? .62 : .85)) * passo, sorte = r();
      if (c && t0 < .085) continue;
      if (!c) {
        if (t0 < .09 || (falha < 1 && r() < .12)) {
          falha++;
          continue;
        }
        falha = 0;
      }

      const env = c ? mis(.30, 1.10, liso(.06, .80, t0)) * mis(1, .74, liso(.88, 1, t0)) : mis(.34, 1, liso(.14, .70, t0)) * mis(1, .74, liso(.90, 1, t0)) * baixo * 1.02,
        comprido = c ? mis(.66, 1.16, Math.pow(sorte, .8)) : mis(.50, 1.38, Math.pow(sorte, 1.25)),
        pende = (r() - .5) * passo * (c ? 1.5 : 1.9) + (c ? .052 * liso(.15, 1, t0) - .012 : .075 * liso(.25, 1, t0) - .012),
        n = c ? 3 + Math.floor(r() * 4) : 1 + Math.floor(r() * 2.9),
        aberto = c ? mis(.10, .42, r()) : mis(-.10, .40, r());

      for (let i = 0; i < n; i++) {
        const u = n > 1 ? i / (n - 1) * 2 - 1 : 0,
          t = t0 + (u * .82 + (r() - .5) * .34) * passo * (c ? 1 : .70),
          f = env * comprido * (1 - .30 * Math.pow(Math.abs(u), 1.4)) * mis(c ? .74 : .58, 1, r()) * comp;
        poe(k, t, mis(t, t0 + pende * (c ? .45 : .25), .42), t0 + pende + u * passo * aberto, f, (c ? .00125 : .00125 * grossoB) * mis(.7, 1.15, r()), c);
      }

      if (c) for (let i = 0; i < 4; i++) {
        const t = t0 + (r() - .5) * 1.1 * passo;
        poe(k, t, t + (r() - .5) * .02, t + pende * .8 + (r() - .5) * .05, env * mis(.22, .52, r()) * comp, .00105, c);
      }
    }
  }

  return out;
}
