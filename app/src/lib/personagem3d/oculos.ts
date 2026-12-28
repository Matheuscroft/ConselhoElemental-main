/* eslint-disable @typescript-eslint/no-unused-vars */

import * as T from 'three';
import { Malha, materia } from './materia';
import { RUIDO, LUZ_F, VIDA } from './luz';
import { curva } from './mechas';
/* Óculos redondos de aro fino: aro, ponte, hastes que entram no cabelo e param atrás da orelha, e lentes quase invisíveis. */

export function oculosRedondos(ctx: any) {
  const { cab, u, gira, pecas, op, linear } = ctx,
    o = { r: .218, fio: .0074, cy: -.010, dx: .014, cor: '#6b6a68', ...(op.oculos || {}) };
  const e = cab.info.olhos,
    cx = (Math.abs(e[0].c[0]) + Math.abs(e[1].c[0])) / 2 + o.dx,
    cy = o.cy,
    nariz = cab.zPele(0, .03);
  let zl = nariz + .035;
  for (const s of [-1, 1]) for (let a = 0; a < 24; a++) {
    const g = a / 24 * 6.283;
    zl = Math.max(zl, cab.zPele(s * cx + Math.cos(g) * o.r, cy + Math.sin(g) * o.r) + .018 - Math.abs(Math.cos(g) * o.r) * .02);
  }
  zl = Math.max(zl, e[0].c[2] + e[0].r * 1.09 + .075);

  const incl = .09,
    volta = .07,
    pos = (s: any, x: any, y: any) => {
      const X = s * cx + x;
      return [X, cy + y, zl + y * incl - Math.abs(X) * volta * .9 - .35 * X * X * volta];
    };
  const anel = (s: any, r: any) => Array.from({ length: 64 }, (_, k) => {
    const g = k / 64 * Math.PI * 2;
    return pos(s, Math.cos(g) * r, Math.sin(g) * r);
  });
  /* k: grossura. A sombra usa uma armação mais grossa que a vista: fio fino demais deixa a sombra pontilhada */

  const arma = (k: any, sombra?: any) => {
    const M = new Malha();

    for (const s of [-1, 1]) { /* o alto do aro não faz sombra: ela cairia em cima da pálpebra e da sobrancelha */
      if (sombra) M.tubo(Array.from({ length: 44 }, (_, i) => {
        const g = (152 + 236 * i / 43) / 57.2958;
        return pos(s, Math.cos(g) * o.r, Math.sin(g) * o.r);
      }), o.fio * .95 * k, o.fio * 1.15 * k, 8); else M.tubo(anel(s, o.r), o.fio * .95 * k, o.fio * 1.15 * k, 10, [0, 1, 0, 1], [0, 0, 1], true);
      // ponta de fora, dobradiça e haste

      const a = pos(s, s * o.r, .045),
        b = [s * (cx + o.r + .085), cy + .05, a[2] - .022],
        or = [s * .795, .075, -.70],
        tras = [s * .775, -.10, -.90];
      M.tubo(curva([a, [(a[0] + b[0]) / 2, cy + .049, a[2] - .006], b], 8), .0072 * k, .0125 * k, 8);
      M.tubo(curva([b, [b[0] + s * .012, cy + .052, b[2] - .05], [s * .70, .052, -.12], [s * .765, .065, -.42], or, [s * .80, .045, -.79], tras], 40), (t: any) => (.0066 + .002 * t) * k, (t: any) => (.0135 - .002 * t) * k, 8);

      M.tubo([[b[0] + s * .002, b[1] - .021, b[2] - .004], [b[0] + s * .002, b[1] - .019, b[2] - .004], [b[0] + s * .002, b[1] + .019, b[2] - .004], [b[0] + s * .002, b[1] + .021, b[2] - .004]], (t: any) => t < .1 || t > .9 ? .004 : .0112, (t: any) => t < .1 || t > .9 ? .004 : .0112, 10); // dobradiça
      // plaquinha do nariz

      const pn = [s * .098, cy - .035, zl - .062];
      M.tubo(curva([pos(s, -s * o.r * .93, -.03), [s * .112, cy - .03, zl - .03], pn], 8), .0045, .0045, 6);
      M.tubo([[pn[0], pn[1] + .035, pn[2] + .004], [pn[0] + s * .004, pn[1], pn[2]], [pn[0] + s * .012, pn[1] - .035, pn[2] - .002]], (_t: any) => .006, (t: any) => .016 * Math.sin(.5 + t * 2.1), 8);
    }

    M.tubo(curva([pos(-1, o.r * .985, .05), [-.055, cy + .082, zl + .018], [0, cy + .094, zl + .024], [.055, cy + .082, zl + .018], pos(1, -o.r * .985, .05)], 18), .0082 * k, .0092 * k, 8);
    return M.geo();
  };

  const g = arma(1), m = new T.Mesh(g, materia(u, { cor: linear(o.cor), rug: .56, metal: 1 }));
  m.userData.geoSombra = arma(1.25, true);
  m.frustumCulled = false;
  gira.add(m);
  pecas.push({ m, p: g.attributes.position.array, n: g.attributes.normal.array });
  // lentes: só o reflexo e um véu de borda

  const L = new Malha();
  for (const s of [-1, 1]) L.grade(40, 9, (a: any, v: any) => {
    const q = a * Math.PI * 2, r = o.r * .97 * v, p = pos(s, Math.cos(q) * r, Math.sin(q) * r);
    p[2] += .022 * (1 - v * v);
    return p;
  }, { fecha: true, uv: (a, v) => [a, v] });
  const gl = L.geo(),
    ml = new T.Mesh(gl, new T.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthWrite: false,
      vertexShader: `${VIDA} varying vec3 vN,vW,vS; varying vec2 vUv; uniform mat4 uSombraM; void main(){ vec4 w=modelMatrix*vec4(vivo(position),1.); vW=w.xyz; vN=normalize(mat3(modelMatrix)*vivoN(normal,position.y)); vUv=uv; vS=vec3(0.); gl_Position=projectionMatrix*viewMatrix*w; }`,
      fragmentShader: `precision highp float; varying vec3 vN,vW,vS; varying vec2 vUv; ${RUIDO} ${LUZ_F} void main(){ vec3 V=normalize(cameraPosition-vW),N=normalize(vN); if(dot(N,V)<0.) N=-N; vec3 R=reflect(-V,N); float F=.04+.96*pow(1.-max(dot(N,V),0.),5.); vec3 lx=normalize(cross(vec3(0,1,0),uKey)),ly=cross(uKey,lx); vec2 j=vec2(dot(R,lx),dot(R,ly)); float jan=smoothstep(.62,.35,abs(j.x))*smoothstep(.60,.30,abs(j.y))*step(0.,dot(R,uKey)); vec3 c=uKeyC*jan*F*2.2+vec3(.10,.135,.16)*F*1.6*smoothstep(-.3,.8,R.y); c+=vec3(.05,.07,.075)*smoothstep(.86,1.,vUv.y)*.5; vec3 veu=c-uKeyC*jan*F*2.2; gl_FragColor=vec4(sai(c)-sai(veu)+(sai(veu)-sai(vec3(0.)))*.22,.035+.055*smoothstep(.84,1.,vUv.y)); gl_FragColor.rgb/=max(gl_FragColor.a,.001); gl_FragColor.rgb=min(gl_FragColor.rgb,vec3(6.)); }`,
      side: T.DoubleSide,
      blending: T.CustomBlending,
      blendSrc: T.SrcAlphaFactor,
      blendDst: T.OneMinusSrcAlphaFactor
    }));
  ml.userData = { semSombra: true };
  ml.renderOrder = 5;
  ml.frustumCulled = false;
  gira.add(ml);
}
