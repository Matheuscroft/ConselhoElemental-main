 

import * as T from 'three';
import { RUIDO, LUZ_F, SOMBRA_LONGE } from './luz';
import { dado } from './base';
import { faiscas } from './faiscas';
/* O portal de tamanho fixo atrás de quem está sendo criado: arco de pedra, filete de ouro, piso e o céu do outro lado.
   As medidas são em decímetros reais; quem muda de tamanho é a pessoa. */

export const VAO = { meio: 6.3, nasce: 17.4, fundo: -7.6 };
/** névoa petróleo atrás de tudo; `u` vai de 0 a 1 na tela */

export const NEVOA = `uniform float uR,uT; vec3 nevoa(vec2 u){ vec2 p=vec2((u.x-.5)*uR,u.y); float n=ruido(vec3(p*2.1,1.))*.62+ruido(vec3(p*5.,4.))*.38,y=u.y+.13*(n-.5);
 vec3 c=mix(vec3(.196,.282,.322),vec3(.128,.187,.218),smoothstep(.02,.50,y)); c=mix(c,vec3(.078,.112,.138),smoothstep(.42,1.02,y)); float f=dot(p-vec2(.5*uR,1.),vec2(.80,.60)); c+=vec3(.030,.034,.034)*smoothstep(.34,.0,abs(f+.10))*smoothstep(.15,.95,u.y)*(.6+.8*n); return c*(1.-.36*smoothstep(.36,.90,length((u-vec2(.5,.44))*vec2(min(uR,1.)*1.30,1.)))); }`;

const paraLinear = 'vec3 lin(vec3 c){ return pow(max(c,vec3(0.)),vec3(2.2)); }';
/** bloco de cantos gastos: caixa de lado 2 com a quina arredondada, levada ao lugar por `f` */

function bloco(G: any, f: any, e: any, tom: any) {
  const s = [-1, -1 + e, 1 - e, 1], b0 = G.p.length / 3;
  let k = b0;
  for (let eixo = 0; eixo < 3; eixo++) for (const l of [-1, 1]) {
    for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) {
      const q = [0, 0, 0];
      q[eixo] = l;
      q[(eixo + 1) % 3] = s[i] * l;
      q[(eixo + 2) % 3] = s[j];
      const c = q.map(v => Math.max(-1 + e, Math.min(1 - e, v))), d = q.map((v, t) => v - c[t]), t = Math.hypot(...d) || 1;
      G.p.push(...f(c.map((v, z) => v + d[z] / t * e)));
      G.t.push(tom);
    }
    for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) {
      const a = k + j * 4 + i;
      G.i.push(a, a + 1, a + 4, a + 1, a + 5, a + 4);
    }
    k += 16;
  }
}

export function portal(u: any) {
  const g = new T.Group(),
    rnd = dado(41),
    G = { p: [], i: [], t: [] },
    { meio: R, nasce: Y, fundo: Z } = VAO,
    L = 1.75,
    F = 1.15;

  const N = 13;
  for (let k = 0; k < N; k++) {
    const a0 = Math.PI * k / N,
      a1 = Math.PI * (k + 1) / N,
      m = (a0 + a1) / 2,
      h = (a1 - a0) / 2 * .985,
      chave = k === (N - 1) / 2,
      ext = chave ? .55 : rnd() * .10;
    bloco(G, ([x, y, z]: any) => {
      const a = m + x * h * (chave ? 1.12 : 1), r = R + (y + 1) / 2 * (L + ext) - (chave && y < 0 ? .25 : 0);
      return [Math.cos(a) * r, Y + Math.sin(a) * r, Z + z * (F + (chave ? .22 : rnd() * 0))];
    }, .13, rnd());
  }

  for (const s of [-1, 1]) {
    let y = 0;
    const alt = [1.5, ...Array.from({ length: 7 }, (_, i) => 1.95 + .35 * ((i * 5 % 3) / 2)), 0];
    alt[8] = Y - .9 - alt.reduce((a, b) => a + b, 0);
    for (let k = 0; k < 9; k++) {
      const h = alt[k], w = k === 0 ? .38 : 0;
      bloco(G, ([x, v, z]: any) => [s * (R + L / 2) + x * (L / 2 + w), y + (v + 1) / 2 * (h - .04), Z + z * (F + w)], .13, rnd());
      y += h;
    }
    bloco(G, ([x, v, z]: any) => [s * (R + L / 2) + x * (L / 2 + .32), y + (v + 1) / 2 * .42, Z + z * (F + .30)], .3, rnd());
    bloco(G, ([x, v, z]: any) => [s * (R + L / 2) + x * (L / 2 + .14), y + .44 + (v + 1) / 2 * .44, Z + z * (F + .12)], .3, rnd());
  }

  const comum = { uR: u.uR, uT: u.uT, uPortal: u.uPortal, uTela: u.uTela, uKey: u.uKey, uKeyC: u.uKeyC, uExpo: u.uExpo, uNeutro: u.uNeutro, uElo: u.uElo, uClima: u.uClima },
    geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(G.p, 3));
  geo.setAttribute('aTom', new T.Float32BufferAttribute(G.t, 1));
  geo.setIndex(G.i);
  geo.computeVertexNormals();

  const V = 'attribute float aTom; varying vec3 vP,vN; varying float vT; void main(){ vP=position; vN=normalize(normal); vT=aTom; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    CAB = `precision highp float; uniform float uPortal,uClima; uniform vec2 uTela; uniform vec3 uElo; varying vec3 vP; ${RUIDO} ${LUZ_F} ${NEVOA} ${paraLinear} vec4 poe(vec3 c,float a){ return vec4(mix(nevoa(gl_FragCoord.xy/uTela),c,a*uPortal)+(ign(gl_FragCoord.xy)-.5)/255.,1.); }`;

  const pedra = new T.Mesh(geo, new T.ShaderMaterial({
    uniforms: comum,
    vertexShader: V,
    fragmentShader: `${CAB} varying vec3 vN; varying float vT; void main(){ vec3 N=normalize(vN); float a=ruido(vP*1.6+vT*9.),b=ruido(vP*6.3+vT*5.),c=ruido(vP*19.); float h=a*.05+b*.035+c*.012; vec3 dx=dFdx(vP),dy=dFdy(vP),r1=cross(dy,N),r2=cross(N,dx); float d=dot(dx,r1); N=normalize(abs(d)*N-sign(d)*(dFdx(h)*r1+dFdy(h)*r2)*1.5);
    vec3 cor=mix(vec3(.085,.105,.115),vec3(.165,.180,.180),a*.6+b*.4)*(.78+.44*vT)*(.80+.35*c); cor=mix(cor,vec3(.055,.090,.080),smoothstep(.55,.85,ruido(vP*vec3(.9,.45,.9)+3.))*smoothstep(9.,0.,vP.y)*.7);
    float borda=length(vec2(vP.x,max(vP.y-${Y.toFixed(1)},0.)))-${R.toFixed(1)}, dentro=smoothstep(1.3,-.1,borda); vec3 alv=vec3(0.,min(max(vP.y,7.),18.),${(Z - 1.2).toFixed(1)})-vP; float tr=max(dot(N,normalize(alv)),0.);
    float nl=max(dot(N,uKey),0.); vec3 l=uKeyC*nl*.42+vec3(.10,.135,.155)*(.55+.45*N.y)+mix(vec3(.30,.62,.70),mix(vec3(.55),uElo,.7),uClima*.8)*tr*(.35+1.15*dentro)*1.1; l*=mix(.30,1.,smoothstep(-.2,3.2,vP.y)); vec3 k=tela(cor*l); gl_FragColor=poe(k,mix(.72,1.,smoothstep(0.,7.,vP.y))); }`
  }));
  g.add(pedra);
  // filete de ouro na quina de dentro e a pedra do elemento na chave do arco

  {
    const pts = [];
    for (let i = 0; i <= 24; i++) pts.push(new T.Vector3(R - .02, Y * i / 24, Z + F + .02));
    for (let i = 1; i < 48; i++) {
      const a = Math.PI * i / 48;
      pts.push(new T.Vector3(Math.cos(a) * (R - .02), Y + Math.sin(a) * (R - .02), Z + F + .02));
    }
    for (let i = 24; i >= 0; i--) pts.push(new T.Vector3(-R + .02, Y * i / 24, Z + F + .02));
    const t = new T.TubeGeometry(new T.CatmullRomCurve3(pts), 150, .10, 7);
    t.setAttribute('aTom', new T.Float32BufferAttribute(new Float32Array(t.attributes.position.count), 1));
    g.add(new T.Mesh(t, new T.ShaderMaterial({
      uniforms: comum,
      vertexShader: V,
      fragmentShader: `${CAB} varying vec3 vN; void main(){ vec3 N=normalize(vN); float nl=max(dot(N,uKey),0.),b=pow(max(dot(reflect(vec3(0.,0.,-1.),N),uKey),0.),10.); vec3 k=tela(vec3(.60,.38,.13)*(nl*.55+.10+b*1.6+.25*max(-N.z,0.))); gl_FragColor=poe(k,1.); }`
    })));

    const j = new T.OctahedronGeometry(.62, 3);
    j.scale(.72, 1, .5);
    j.setAttribute('aTom', new T.Float32BufferAttribute(new Float32Array(j.attributes.position.count), 1));
    const m = new T.Mesh(j, new T.ShaderMaterial({
      uniforms: comum,
      vertexShader: V.replace('vP=position', 'vP=position+vec3(0.,30.,0.)'),
      fragmentShader: `${CAB} varying vec3 vN; void main(){ vec3 N=normalize(vN); float f=pow(1.-abs(N.z),1.6),b=pow(max(dot(reflect(vec3(0.,0.,-1.),N),uKey),0.),24.); vec3 k=tela(uElo*(.45+.9*f+.12*sin(uT*.9))+vec3(b)); gl_FragColor=poe(k,1.); }`
    }));
    m.position.set(0, Y + R + L * .52, Z + F + .30);
    g.add(m);
  }
  // o céu do outro lado

  {
    const q = new T.Mesh(new T.PlaneGeometry(2 * R + 1.4, Y + R + 1.2), new T.ShaderMaterial({
      uniforms: comum,
      vertexShader: `varying vec3 vP; void main(){ vP=position+vec3(0.,${((Y + R + 1.2) / 2).toFixed(2)},0.); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
      fragmentShader: `${CAB} void main(){ float bo=length(vec2(vP.x,max(vP.y-${Y.toFixed(1)},0.)))-${R.toFixed(1)}; if(bo>.6) discard; vec2 p=vP.xy; float n=ruido(vec3(p*.16+vec2(uT*.010,0.),uT*.016))*.55+ruido(vec3(p*.42-vec2(0.,uT*.013),4.))*.30+ruido(vec3(p*1.1,uT*.02))*.15;
      vec3 c=mix(vec3(.30,.50,.545),vec3(.100,.205,.270),smoothstep(5.,20.,p.y+5.*(n-.5))); c=mix(c,vec3(.150,.255,.285),smoothstep(6.,-.5,p.y+2.*(n-.5))); float luz=exp(-pow(length((p-vec2(0.,9.))*vec2(1.,.62))/6.2,2.)); c+=vec3(.15,.20,.19)*luz*(.7+.6*n); c=mix(c,c*vec3(.62,.72,.80),smoothstep(.45,.72,n)*.55);
      { float L=dot(c,vec3(.25,.55,.20)); float forte=max(uElo.r,max(uElo.g,uElo.b)); vec3 e=uElo/max(dot(uElo,vec3(.25,.55,.20)),.62*forte); /* cor muito viva não estoura: o vermelho engolia o traje de fogo */ float quente=smoothstep(.10,.55,(uElo.r-uElo.b)/max(forte,.05)); e*=mix(1.,.66,quente); /* o miolo aceso, a beira e o alto fundos: a cor vem da névoa, não de uma chapa */ float fu=(.62+.38*smoothstep(22.,9.,p.y))*(.62+.55*luz)*(.60+.80*n); c=mix(c,L*mix(vec3(.62,.80,.92),e,.40+.10*luz+.46*quente)*fu*1.05,uClima*.88); } vec2 g1=p*1.35,ce=floor(g1); float s=h31(vec3(ce,3.)); vec2 o=vec2(h31(vec3(ce,7.)),h31(vec3(ce,9.)))*.7+.15; float es=smoothstep(.085*(.4+s),0.,length(g1-ce-o))*step(.72,s)*(.65+.35*sin(uT*(.7+s*2.)+s*40.)); c+=es*vec3(.75,.88,.92)*smoothstep(9.,17.,p.y); c*=mix(.52,1.,smoothstep(.2,-2.2,bo)); gl_FragColor=poe(c,1.); }`
    }));
    q.position.set(0, (Y + R + 1.2) / 2, Z - 1.4);
    g.add(q);
  }
  // piso: lajes em anéis com filete de ouro; recebe a sombra e o reflexo do céu

  {
    const p = new T.CircleGeometry(19, 64);
    p.rotateX(-Math.PI / 2);
    g.add(new T.Mesh(p, new T.ShaderMaterial({
      uniforms: { ...comum, uDaLuz2: u.uDaLuz2, tSombra2: u.tSombra2, tSombraZ2: u.tSombraZ2, uPes: u.uPes },
      vertexShader: 'uniform mat4 uDaLuz2; varying vec3 vP,vS2; void main(){ vP=position; vec4 w=modelMatrix*vec4(position,1.); vS2=(uDaLuz2*w).xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
      fragmentShader: `${CAB} uniform vec4 uPes[2]; varying vec3 vS2; ${SOMBRA_LONGE} void main(){ vec2 p=vP.xz-vec2(0.,-.9); float r=length(p),a=atan(p.y,p.x),px=max(fwidth(r),.004); float an=r<3.4?0.:r<7.2?1.:r<11.6?2.:3., nq=an<.5?1.:an<1.5?8.:an<2.5?14.:22., ang=(a/6.28318+.5)*nq+an*.37, id=floor(ang)+an*31., fr=abs(fract(ang)-.5); float jr=min(min(abs(r-3.4),abs(r-7.2)),abs(r-11.6)), ja=an<.5?9.:(.5-fr)*6.28318*r/nq; float junta=1.-smoothstep(.05,.05+px*2.,min(jr,ja)); float t=h31(vec3(id,2.,5.)),n=ruido(vec3(p*1.3,t*9.))*.6+ruido(vec3(p*5.,t))*.4;
      vec3 cor=mix(vec3(.060,.080,.090),vec3(.125,.145,.150),n)*(.75+.5*t); cor*=1.-.65*junta; float ou=1.-smoothstep(.055,.055+px*1.5,abs(r-3.05)); ou=max(ou,1.-smoothstep(.03,.03+px*1.5,abs(r-2.82))); cor=mix(cor,vec3(.42,.27,.10),ou);
      float sh=sombraLonge(vS2,.2),oc=1.; for(int i=0;i<2;i++){ vec2 q=(vP.xz-uPes[i].xy)/uPes[i].zw; oc*=1.-.78*exp(-dot(q,q)*1.1); } vec3 l=uKeyC*uKey.y*.62*sh+vec3(.075,.10,.115); float ce=exp(-abs(p.x)*.17)*smoothstep(9.,-7.,p.y); vec3 c=cor*l*oc+mix(vec3(.050,.105,.120),uElo*.17,uClima*.75)*ce*(.55+.7*n)*mix(.5,1.,sh)*oc*(1.-.6*junta); gl_FragColor=poe(tela(c),smoothstep(17.,8.5,r)); }`
    })));
  }

  g.add(faiscas(u));
  g.traverse((m: any) => {
    if (m.isMesh) {
      m.frustumCulled = false;
      m.renderOrder = -5;
    }
  });
  return g;
}
