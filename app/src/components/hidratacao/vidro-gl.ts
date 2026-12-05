/**
 * Raymarched glass for the water logger: a surface of revolution with refraction, thick base, liquid with a
 * sloshing surface, pouring stream and a tinted shadow. One full-screen triangle; the caller draws only while
 * something moves, so a resting glass costs nothing.
 */
import type { Liquido } from '@/lib/hidratacao/bebidas';
import type { Forma } from '@/lib/hidratacao/brim';

const VERTICES = 12;
const PAREDE = .045;
const FUNDO = .17;
const INCLINACAO = 10 * Math.PI / 180;
const DISTANCIA = 14;

export interface Cena { r: number[]; altura: number; raioBoca: number; asa: boolean; tampa: boolean; escala: number }

/** Scales a vessel to the stage and pads its outline to a fixed number of vertices (the shader loop is constant). */
export function cenaDe(forma: Forma): Cena {
  const topo = forma.perfil[forma.perfil.length - 1][0];
  const largo = Math.max(...forma.perfil.map(([, r]) => r));
  const escala = Math.min(2.25 / topo, (forma.asa ? .68 : .82) / largo);
  const pontos: [number, number][] = [[-1, 0], ...forma.perfil.map(([y, r]) => [r * escala, y * escala] as [number, number]), [-1, topo * escala]];
  while (pontos.length < VERTICES) {
    let maior = 1;
    let comprimento = -1;
    for (let i = 1; i < pontos.length - 2; i++) {
      const c = Math.hypot(pontos[i + 1][0] - pontos[i][0], pontos[i + 1][1] - pontos[i][1]);
      if (c > comprimento) { comprimento = c; maior = i; }
    }
    pontos.splice(maior + 1, 0, [(pontos[maior][0] + pontos[maior + 1][0]) / 2, (pontos[maior][1] + pontos[maior + 1][1]) / 2]);
  }
  return {
    r: pontos.slice(0, VERTICES).flat(), altura: topo * escala, escala,
    raioBoca: forma.perfil[forma.perfil.length - 1][1] * escala, asa: !!forma.asa, tampa: !!forma.tampa,
  };
}

/** Water height in scene units for a height given in profile units; the floor of the cavity sits above the base. */
export const alturaNaCena = (cena: Cena, alturaPerfil: number) => FUNDO + alturaPerfil * cena.escala * (cena.altura - FUNDO) / cena.altura;

const camera = (aspecto: number) => {
  const meiaAltura = Math.max(1.36, 1.08 / aspecto);
  return { meiaAltura, alvoY: 1.14 };
};

/** Screen position (0 = top, 1 = bottom) of a point on the vessel's axis, so the ruler lines up with the water. */
export function alturaNaTela(y: number, aspecto: number): number {
  const { meiaAltura, alvoY } = camera(aspecto);
  const dy = y - alvoY;
  const frente = DISTANCIA - dy * Math.sin(INCLINACAO);
  const cima = dy * Math.cos(INCLINACAO);
  return (1 - cima / frente * DISTANCIA / meiaAltura) / 2;
}

const VERTICE = 'attribute vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }';

const FRAGMENTO = `
precision highp float;
uniform vec2 uTela; uniform vec2 uP[${VERTICES}];
uniform float uAlt, uBoca, uNivel, uOnda, uJato, uTempo, uAsa, uTampa, uMeia, uAlvo, uCheio;
uniform vec3 uClaro, uFundo, uCamada; uniform float uCorpo, uAte, uBolhas, uSache, uGelo;
const float PAREDE=${PAREDE}; const float FUNDO=${FUNDO};

float contorno(vec2 q){
  float d = dot(q-uP[0], q-uP[0]); float s = 1.0;
  vec2 b = uP[${VERTICES - 1}];
  for(int i=0;i<${VERTICES};i++){
    vec2 a = uP[i];
    vec2 e = b-a; vec2 w = q-a;
    vec2 v = w - e*clamp(dot(w,e)/max(dot(e,e),1e-6), 0.0, 1.0);
    d = min(d, dot(v,v));
    bvec3 c = bvec3(q.y>=a.y, q.y<b.y, e.x*w.y>e.y*w.x);
    if(all(c) || all(not(c))) s = -s;
    b = a;
  }
  return s*sqrt(d);
}
float corpo(vec3 p){ return contorno(vec2(length(p.xz), p.y)+vec2(.018,0.)) - .018; }
float alca(vec3 p){
  if(uAsa<.5) return 9.;
  vec2 c = p.xy - vec2(uBoca+.04, uAlt*.52);
  vec2 h = vec2(.4, uAlt*.3); float rr = .25;
  vec2 q = abs(c)-h+rr;
  float anel = abs(length(max(q,0.)) + min(max(q.x,q.y),0.) - rr);
  float d = length(vec2(anel, p.z*.8)) - .075;
  return max(d, uBoca - .03 - p.x);
}
float vidro(vec3 p){ return min(corpo(p), alca(p)); }
float cavidade(vec3 p){ return max(corpo(p)+PAREDE, FUNDO-p.y); }
float superficie(vec3 p){
  return uNivel + p.x*uOnda + sin(p.x*7.+uTempo*9.)*cos(p.z*6.+uTempo*7.)*abs(uOnda)*.09;
}
float liquido(vec3 p){
  float d = max(cavidade(p), p.y - superficie(p));
  if(uJato>0.){
    float fio = max(length(p.xz-vec2(sin(p.y*9.+uTempo*20.)*.006,0.))-.045*uJato, max(p.y-uAlt-.1, FUNDO-p.y));
    d = min(d, fio);
  }
  return d;
}
vec3 normalVidro(vec3 p){
  vec2 e = vec2(.004,-.004);
  return normalize(e.xyy*vidro(p+e.xyy)+e.yyx*vidro(p+e.yyx)+e.yxy*vidro(p+e.yxy)+e.xxx*vidro(p+e.xxx));
}
vec3 normalLiquido(vec3 p){
  vec2 e = vec2(.004,-.004);
  return normalize(e.xyy*liquido(p+e.xyy)+e.yyx*liquido(p+e.yyx)+e.yxy*liquido(p+e.yxy)+e.xxx*liquido(p+e.xxx));
}
float acaso(vec2 c){ return fract(sin(dot(c,vec2(127.1,311.7)))*43758.5453); }
float caixa(vec3 p, vec3 h, float r){ vec3 q = abs(p)-h+r; return length(max(q,0.)) + min(max(q.x,max(q.y,q.z)),0.) - r; }
vec3 girar(vec3 p, float a, float b){
  p.xy = mat2(cos(a),sin(a),-sin(a),cos(a))*p.xy; p.xz = mat2(cos(b),sin(b),-sin(b),cos(b))*p.xz; return p;
}
/* Three ice cubes riding the surface, or a tea bag resting in the cup. */
float solidos(vec3 p){
  float d = 9.; float y = uNivel-.07; float l = uBoca*.45; float t = min(uBoca*.27,.15);
  if(uGelo>.5 && uNivel>FUNDO+.2){
    d = min(d, caixa(girar(p-vec3(-l,y+p.x*uOnda,.12), .35, .6), vec3(t), .04));
    d = min(d, caixa(girar(p-vec3(l*.9,y-.05+p.x*uOnda,-.05), -.5, .2), vec3(t*.92), .04));
    d = min(d, caixa(girar(p-vec3(.02,y-.2,.2), .8, -.7), vec3(t*.85), .04));
  }
  if(uSache>.5) d = min(d, caixa(girar(p-vec3(-uBoca*.2,FUNDO+uAlt*.2,.1), .5, .3), vec3(.13,.17,.035), .02));
  return d;
}
/* A photo studio: two tall soft boxes and a pale floor. */
float estudio(vec3 r){
  float a = smoothstep(.16,.02,abs(r.x+.62))*.95;
  float b = smoothstep(.09,.0,abs(r.x-.74))*.55;
  float c = smoothstep(.55,.95,r.y)*.35;
  return (a+b)*smoothstep(-.7,.1,r.y)+c;
}

void main(){
  float asp = uTela.x/uTela.y;
  vec2 uv = gl_FragCoord.xy/uTela*2.-1.;
  float ang = ${INCLINACAO.toFixed(6)};
  vec3 alvo = vec3(uAsa*.24,uAlvo,0.);
  vec3 olho = alvo + ${DISTANCIA}.*vec3(0.,sin(ang),cos(ang));
  vec3 cima = vec3(0.,cos(ang),-sin(ang));
  vec3 rd = normalize(alvo + vec3(1.,0.,0.)*uv.x*uMeia*asp + cima*uv.y*uMeia - olho);
  float px = 2.*uMeia/uTela.y;

  float t = ${DISTANCIA}.-2.2; float perto = 9.; float tp = t; bool tocou = false;
  for(int i=0;i<72;i++){
    float d = vidro(olho+rd*t);
    if(d<perto){ perto = d; tp = t; }
    if(d<.0015){ tocou = true; break; }
    t += d*.92;
    if(t>${DISTANCIA}.+2.6) break;
  }

  vec4 saida = vec4(0.);
  /* Shadow on the table, cast to the right and tinted by the water. */
  if(rd.y<0.){
    vec3 s = olho + rd*(-olho.y/rd.y);
    float base = abs(uP[1].x);
    vec2 e = (s.xz - vec2(base*.55, -.12)) / vec2(base*1.65, base*.85);
    float sombra = smoothstep(1.15,.25,length(e))*.2;
    float luz = smoothstep(.75,.1,length((s.xz-vec2(base*.95,.05))/vec2(base*.8,base*.42)))*uCheio;
    float contato = smoothstep(base*1.18, base*.8, length(s.xz))*.16;
    vec3 cor = mix(vec3(.22,.2,.17), mix(uFundo,uClaro,.18), clamp(luz*1.4,0.,1.));
    float a = clamp(sombra + contato + luz*.34, 0., .6);
    saida = vec4(cor*a, a);
  }

  /* Cap of bottles. */
  if(uTampa>.5){
    float tc = ${DISTANCIA}.-2.2;
    for(int i=0;i<40;i++){
      vec3 p = olho+rd*tc;
      vec2 q = vec2(length(p.xz)-(uBoca+.02), abs(p.y-(uAlt+.1))-.085);
      float d = length(max(q,0.)) + min(max(q.x,q.y),0.) - .02;
      if(d<.0015){
        if(!tocou || tc<t){
          float lado = p.x/(uBoca+.04);
          vec3 cor = mix(vec3(.55,.42,.2), vec3(.93,.8,.5), smoothstep(.9,-.5,lado)) + smoothstep(.2,0.,abs(lado+.45))*.18;
          gl_FragColor = vec4(cor,1.); return;
        }
        break;
      }
      tc += d; if(tc>${DISTANCIA}.+2.) break;
    }
  }

  float cobertura = tocou ? 1. : clamp(1. - perto/(px*1.2), 0., 1.);
  if(cobertura<=0.){ gl_FragColor = saida; return; }
  vec3 p = olho + rd*(tocou ? t : tp);
  vec3 n = normalVidro(p);
  float incid = clamp(1.-abs(dot(n,rd)),0.,1.);
  float fres = pow(incid,2.6);
  bool boca = p.y>uAlt-.035 && n.y>.6 && length(p.xz)<uBoca-PAREDE*.8;
  vec3 rr = boca ? rd : normalize(mix(rd, refract(rd,n,.67), .22));

  /* Walk into the vessel looking for water. */
  float u = .004; bool agua = false; vec3 q = p;
  if(uNivel>FUNDO+.004 || uJato>0.){
    for(int i=0;i<56;i++){
      q = p + rr*u;
      float d = liquido(q);
      if(d<.0025){ agua = true; break; }
      u += max(d*.9,.006);
      if(u>2.6) break;
    }
  }

  vec3 cor = vec3(0.); float alfa = 0.;
  if(agua){
    vec3 nl = normalLiquido(q);
    float frente = clamp(-dot(nl,rd),0.,1.);
    float alt = clamp((q.y-FUNDO)/max(uNivel-FUNDO,.05),0.,1.);
    float camada = uAte>0. ? 1.-smoothstep(uAte-.07, uAte+.07, (q.y-FUNDO)/max(uAlt-FUNDO,.1)/max(uCheio,.2)) : 0.;
    if(nl.y>.72){
      vec3 raso = mix(uClaro, vec3(1.), uAte>0. ? .22 : .12);
      cor = mix(raso, mix(uClaro,uFundo,.32), smoothstep(0.,uBoca,length(q.xz))) + estudio(reflect(rd,nl))*.3*(1.2-uCorpo*.6);
      alfa = mix(.6, 1., uCorpo);
    } else {
      cor = mix(uClaro, uFundo, clamp(.28 + frente*.34 + (1.-alt)*.18, 0., 1.));
      cor = mix(cor, uCamada*(.84+.16*frente), camada);
      cor += smoothstep(.55,0.,frente)*vec3(-.1,-.06,-.03);
      cor += smoothstep(.2,0.,abs(q.x/uBoca+.28))*.11 + smoothstep(.035,0.,abs(superficie(q)-q.y))*.22;
      alfa = uCorpo;
      if(uBolhas>.5){
        vec2 g = vec2(atan(q.x,q.z)*9., q.y*15.); vec2 c = floor(g); vec2 f = fract(g)-.5-(vec2(acaso(c),acaso(c+7.))-.5)*.6;
        float b = step(.72,acaso(c+3.)) * smoothstep(.16,.07,length(f));
        cor = mix(cor, vec3(1.), b*.85); alfa = max(alfa, b*.9);
      }
    }
  } else {
    /* Empty glass: only a faint body and the far wall. */
    cor = vec3(.84,.9,.9); alfa = .09;
  }

  if(uGelo>.5 || uSache>.5){
    float w = .004;
    for(int i=0;i<44;i++){
      vec3 s = p + rr*w;
      float d = solidos(s);
      if(d<.003){
        if(cavidade(s)<.02){
          vec2 e = vec2(.005,-.005);
          vec3 ns = normalize(e.xyy*solidos(s+e.xyy)+e.yyx*solidos(s+e.yyx)+e.yxy*solidos(s+e.yxy)+e.xxx*solidos(s+e.xxx));
          float borda = pow(1.-abs(dot(ns,rd)),1.6);
          bool dentro = s.y<superficie(s);
          if(uSache>.5){ cor = mix(cor, vec3(.55,.4,.2)*(.75+.25*abs(ns.z)), dentro ? .62 : .95); alfa = max(alfa,.95); }
          else {
            vec3 gelo = mix(vec3(.82,.93,.97), vec3(1.), borda) + estudio(reflect(rd,ns))*.4;
            float q2 = (.34 + borda*.5) * (dentro ? 1.-uCorpo*.45 : 1.);
            cor = mix(cor, gelo, q2); alfa = max(alfa, q2);
          }
        }
        break;
      }
      w += max(d*.85,.008);
      if(w>2.4) break;
    }
  }

  /* Thick base. */
  if(p.y<FUNDO+.01){
    float faixa = smoothstep(.012,.0,abs(p.y-FUNDO*.86)) + smoothstep(.016,.0,abs(p.y-FUNDO*.24));
    vec3 verde = mix(vec3(.66,.83,.82), vec3(.9,.97,.96), smoothstep(.45,0.,abs(p.x/uBoca+.35)));
    cor = mix(agua ? cor : verde, verde, .62) - faixa*.14;
    alfa = max(alfa, .82);
  }

  float brilho = boca ? 0. : estudio(reflect(rd,n));
  vec3 borda = vec3(.47,.66,.66);
  float b = boca ? 0. : fres;
  cor = mix(cor, borda, b*.85);
  alfa = max(alfa, b*.92);
  cor = cor + (1.-cor)*clamp(brilho*.7,0.,.85);
  alfa = clamp(alfa + brilho*.55, 0., 1.);

  /* The handle is solid glass: it needs a body to read against the pale table. */
  if(alca(p) < corpo(p)){
    cor = mix(vec3(.82,.91,.9), vec3(.5,.68,.68), smoothstep(.1,.85,incid)) + estudio(reflect(rd,n))*.35;
    alfa = max(alfa, .5 + .45*fres);
  }

  /* The rim catches the light. */
  float aro = smoothstep(.03,.008,abs(p.y-(uAlt-.016))) * step(uBoca-PAREDE*1.6, length(p.xz));
  cor = mix(cor, vec3(.56,.76,.75) + estudio(n)*.5, aro*.85);
  alfa = max(alfa, aro*.9);

  /* Cold drinks sweat. */
  if(uGelo>.5 && !boca && p.y<uNivel && p.y>FUNDO){
    vec2 g = vec2(atan(p.x,p.z)*9., p.y*14.); vec2 c = floor(g); vec2 f = fract(g)-.5-(vec2(acaso(c),acaso(c+5.))-.5)*.5;
    float r = .08+.15*acaso(c+9.);
    float gota = step(.72,acaso(c+2.)) * smoothstep(r,r-.08,length(f));
    float luz = gota * smoothstep(.12,.0,length(f-vec2(-.07,.08)));
    cor = mix(cor, vec3(.9,.97,1.), gota*.28 + luz*.7); alfa = max(alfa, gota*.35 + luz*.8);
  }

  vec4 frontal = vec4(cor*alfa, alfa)*cobertura;
  gl_FragColor = frontal + saida*(1.-frontal.a);
}`;

export interface Quadro { nivel: number; onda: number; jato: number; tempo: number; cheio: number; liquido: Liquido; gelo: boolean }

export function criarVidro(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false, preserveDrawingBuffer: true });
  if (!gl) return null;
  const compilar = (tipo: number, fonte: string) => {
    const sombra = gl.createShader(tipo)!;
    gl.shaderSource(sombra, fonte);
    gl.compileShader(sombra);
    if (!gl.getShaderParameter(sombra, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(sombra)); return null; }
    return sombra;
  };
  const v = compilar(gl.VERTEX_SHADER, VERTICE);
  const f = compilar(gl.FRAGMENT_SHADER, FRAGMENTO);
  const programa = gl.createProgram();
  if (!v || !f || !programa) return null;
  gl.attachShader(programa, v);
  gl.attachShader(programa, f);
  gl.linkProgram(programa);
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) { console.warn(gl.getProgramInfoLog(programa)); return null; }
  gl.useProgram(programa);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const p = gl.getAttribLocation(programa, 'p');
  gl.enableVertexAttribArray(p);
  gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
  const u = (nome: string) => gl.getUniformLocation(programa, nome);
  const uni = Object.fromEntries(['uTela', 'uP', 'uAlt', 'uBoca', 'uNivel', 'uOnda', 'uJato', 'uTempo', 'uAsa', 'uTampa', 'uMeia', 'uAlvo', 'uCheio', 'uClaro', 'uFundo', 'uCamada', 'uCorpo', 'uAte', 'uBolhas', 'uSache', 'uGelo'].map(nome => [nome, u(nome)]));

  return {
    desenhar(cena: Cena, quadro: Quadro) {
      const { width, height } = canvas;
      if (!width || !height) return;
      const { meiaAltura, alvoY } = camera(width / height);
      gl.viewport(0, 0, width, height);
      gl.uniform2f(uni.uTela, width, height);
      gl.uniform2fv(uni.uP, new Float32Array(cena.r));
      gl.uniform1f(uni.uAlt, cena.altura);
      gl.uniform1f(uni.uBoca, cena.raioBoca);
      gl.uniform1f(uni.uNivel, quadro.nivel);
      gl.uniform1f(uni.uOnda, quadro.onda);
      gl.uniform1f(uni.uJato, quadro.jato);
      gl.uniform1f(uni.uTempo, quadro.tempo);
      gl.uniform1f(uni.uCheio, quadro.cheio);
      gl.uniform1f(uni.uAsa, cena.asa ? 1 : 0);
      gl.uniform1f(uni.uTampa, cena.tampa ? 1 : 0);
      const { claro, fundo, corpo, camada, bolhas, sache } = quadro.liquido;
      gl.uniform3f(uni.uClaro, ...claro as [number, number, number]);
      gl.uniform3f(uni.uFundo, ...fundo as [number, number, number]);
      gl.uniform3f(uni.uCamada, ...(camada?.cor ?? claro) as [number, number, number]);
      gl.uniform1f(uni.uCorpo, corpo);
      gl.uniform1f(uni.uAte, camada?.ate ?? 0);
      gl.uniform1f(uni.uBolhas, bolhas ? 1 : 0);
      gl.uniform1f(uni.uSache, sache ? 1 : 0);
      gl.uniform1f(uni.uGelo, quadro.gelo ? 1 : 0);
      gl.uniform1f(uni.uMeia, meiaAltura);
      gl.uniform1f(uni.uAlvo, alvoY);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    soltar() { gl.deleteBuffer(buffer); gl.deleteProgram(programa); gl.deleteShader(v); gl.deleteShader(f); },
  };
}
