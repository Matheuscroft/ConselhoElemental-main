/**
 * A flor d'água da Maré, desenhada num só shader: lâminas de água umas sobre as outras, sob a luz de 135°.
 * Um único número a move, de −3 a +3, sem saltos: no difícil as lâminas giram e quebram como ondas num redemoinho;
 * no neutro é um lago parado, só anéis; no agradável elas se abrem em pétalas de lótus com miolo dourado.
 * A energia muda o tamanho, o ritmo e as gotas. Sem biblioteca: WebGL puro, um triângulo.
 */
export interface EstadoDaFlor {
  /** Do humor, de −3 a +3, com casas decimais enquanto o dedo arrasta. */
  valor: number;
  /** De −3 a +3; zero quando não foi informada. */
  energia: number;
  cor: readonly [number, number, number]; brilho: readonly [number, number, number];
  /** 0 é água em repouso (apagada, sem registro); 1 é acesa. */
  acesa: number;
  /** 0 inteira; 1 desfeita em luz, no fim do registro. */
  desfeita: number;
}
export interface FlorEmCena { desenhar: (segundos: number, estado: EstadoDaFlor) => void; medir: (px: number) => void; soltar: () => void }

const VERTICE = 'attribute vec2 a;varying vec2 p;void main(){p=a;gl_Position=vec4(a,0.,1.);}';
const FRAGMENTO = `
precision highp float;
varying vec2 p;
uniform float uV,uE,uT,uAcesa,uDesfeita,uPx;
uniform vec3 uCor,uBrilho;
const float PI=3.14159265;
const vec2 LUZ=vec2(-.7071,.7071);

float acaso(float n){return fract(sin(n*91.345)*47453.5453);}

// Quanto o contorno avança ou recua neste ângulo, para a lâmina f (0 fora, 1 dentro).
float contorno(float ang,float longe,float f,float neg,float pos,float par){
  // Redemoinho: oito cristas que sobem devagar e tombam para a frente, como onda quebrando.
  float giro=ang+neg*(f*1.25+longe*1.15)+uT*neg*(.10+.10*f);
  float x=giro*8.;
  float lisa=.5+.5*sin(x+.35*cos(x));
  float cusp=1.-pow(sqrt(pow(sin(x*.5-.785),2.)+.006),.85);
  float crista=mix(lisa,cusp,smoothstep(.2,.8,neg));
  float onda=(crista-.44)*(.07+.36*neg)*smoothstep(0.,.30,neg);
  // Lótus: seis pétalas redondas de ponta leve, cada lâmina no vão da outra.
  float q=ang+par*PI/6.+sin(uT*.35+f*2.)*.035*pos;
  float c=sqrt(pow(cos(q*3.),2.)+.006);
  float petala=pow(c,.62);
  onda+=(petala-.80)*(.12+.40*pos)*smoothstep(0.,.5,pos)+pow(c,16.)*.055*pos;
  return onda;
}

void main(){
  vec2 q=p*1.16;
  float s=clamp(uV/3.,-1.,1.);
  float neg=max(-s,0.),pos=max(s,0.);
  float ritmo=1.+uE*.16;
  float escala=1.+uE*.028+.012*sin(uT*1.1*ritmo);
  q/=escala*(1.+uDesfeita*.20);
  float len=length(q),ang=atan(q.y,q.x);
  vec2 dir=len>.0001?q/len:vec2(0.,1.);
  float aa=2.6/uPx;
  float borrao=uDesfeita*(.22+.30*uDesfeita);

  vec3 ouro=vec3(1.,.80,.42);
  vec3 cor=mix(uCor,vec3(.17,.26,.36),1.-uAcesa);
  vec3 brilho=mix(uBrilho,vec3(.44,.56,.66),1.-uAcesa);
  vec3 rgb=vec3(0.);float a=0.;

  // O halo e os anéis na água em volta.
  float halo=exp(-len*len*2.3)*(.30+.16*pos+.06*uE/3.)*uAcesa;
  rgb+=cor*halo;a+=halo*.75;
  float fora=smoothstep(.74,.86,len)*smoothstep(1.13,.90,len);
  float anel=pow(.5+.5*cos((len*15.-uT*.9*ritmo)),14.);
  rgb+=brilho*anel*fora*.16*(1.-pos*.5);a+=anel*fora*.12;

  for(int i=0;i<6;i++){
    float fi=float(i),f=fi/5.;
    float par=mod(fi,2.);
    // De fora para dentro; no lótus as lâminas de dentro ficam mais juntas.
    float R=mix(.80,.15,pow(f,.88));
    R*=1.+.022*sin(uT*1.05*ritmo-f*3.4)+.010*uE*.33*sin(uT*2.3*ritmo+f*5.);
    float forca=mix(1.,.72,f*neg);
    float longe=clamp(len/R-1.,-.6,.6);
    float r=R*(1.+contorno(ang,longe,f,neg,pos,par)*forca);
    float r2=R*(1.+contorno(ang+.012,longe,f,neg,pos,par)*forca);
    float incl=(r2-r)/(.012*max(r,.02))*(1.-.8*uDesfeita);
    float d=(len-r)/sqrt(1.+incl*incl);
    // Para onde a borda olha: raio mais a inclinação do contorno.
    vec2 tang=vec2(-dir.y,dir.x);
    vec2 nrm=normalize(dir-tang*incl);
    float luz=dot(nrm,LUZ);
    float macio=aa+borrao*(.4+f);

    // Sombra da lâmina na de baixo, caindo para longe da luz.
    float sombra=smoothstep(.085,0.,d+luz*.026)*smoothstep(-.004,.004,d)*.34*(1.-uDesfeita);
    rgb*=1.-sombra;
    a=max(a,sombra*.35);

    float m=smoothstep(macio,-macio,d);
    float dentro=max(-d,0.);
    float fundo=clamp(len/max(r,.001),0.,1.);
    // Corpo: água mais funda perto do miolo, mais clara perto da borda.
    // No alto da escala a água de fora é turquesa e a de dentro, dourada.
    vec3 agua=mix(cor,mix(vec3(.16,.60,.70),mix(vec3(.90,.86,.68),cor,smoothstep(.3,.8,f)),smoothstep(.0,.40,f)),smoothstep(.70,1.,pos));
    vec3 corpo=mix(agua*(.62-.10*neg),mix(brilho,agua,smoothstep(.7,1.,pos)*.6),pow(fundo,2.2)*(.46+.20*f)+f*.16);
    // Vincos que saem do miolo: nas pétalas seguem o eixo, no redemoinho se torcem com ele.
    float eixo=pos>neg?abs(cos((ang+par*PI/6.)*3.)):.5+.5*cos((ang+neg*(f*1.25+ (1.-fundo)*1.4))*8.);
    corpo*=.86+.26*pow(eixo,2.);
    float fibra=sin((ang+par*PI/6.+neg*(1.-fundo)*1.6)*54.+sin(fundo*9.)*1.2);
    corpo+=brilho*fibra*.022*smoothstep(.15,.6,fundo)*(pos+neg);
    // A luz correndo por dentro da água.
    float c1=sin(q.x*9.+uT*.7+sin(q.y*7.-uT*.5)*1.6)+sin(q.y*8.-uT*.6+sin(q.x*8.+uT*.4)*1.5);
    corpo+=brilho*pow(max(c1*.5,0.),4.)*.13;
    // Volume: a face virada para a luz clareia, a outra escurece.
    corpo*=1.+mix(.16,.36,max(neg,pos))*luz*exp(-dentro*8.);
    // O miolo esquenta no lótus.
    corpo=mix(corpo,ouro*(.80+.24*fundo),pos*pos*smoothstep(.1,1.,f)*.78);
    // Luz que atravessa a lâmina, do lado oposto ao da lâmpada.
    corpo+=brilho*pow(max(dot(dir,-LUZ),0.),2.)*fundo*(.16+.10*(1.-f));
    float alfa=mix(.40,.82,f)+neg*.08+pos*.06;
    alfa=mix(alfa*.82,alfa,uAcesa);

    // A borda de vidro: um fio claro onde a luz bate, um reflexo mais fraco do outro lado.
    float fio=exp(-abs(d+.006)*(uPx*.16+40.))*(1.-uDesfeita);
    float gume=(.20+.80*pow(max(luz,0.),1.5)+.28*pow(max(-luz,0.),3.));
    vec3 claro=mix(brilho,vec3(.96,.97,.93),.45);
    claro=mix(claro,ouro,pos*.30);
    float gordo=exp(-dentro*26.)*.22*(.5+.5*luz);

    vec3 folha=corpo+claro*gordo;
    rgb=mix(rgb,folha*1.,m*alfa);
    a=a+(1.-a)*m*alfa;
    float linha=fio*gume*mix(.95,.60,f)*mix(.55,1.,uAcesa);
    rgb=mix(rgb,claro,linha*.82);
    a=a+(1.-a)*linha*.82;
  }

  // O miolo: olho escuro do redemoinho, gota do lago, coroa de estames do lótus.
  float olho=smoothstep(.115,.02,len)*neg;
  rgb=mix(rgb,cor*.22,olho*.85);
  float gota=smoothstep(.06,.0,length(q-LUZ*.030))*(1.-neg);
  rgb+=mix(brilho,ouro,pos)*gota*.34*uAcesa;
  if(pos>.02){
    float e=pow(.5+.5*cos(ang*13.+uT*.2),5.)*smoothstep(.15,.11,len)*smoothstep(.045,.085,len);
    rgb=mix(rgb,vec3(1.,.90,.60),e*pos*.75);
    float ponta=pow(.5+.5*cos(ang*13.+uT*.2),18.)*exp(-pow((len-.142)*90.,2.));
    rgb=mix(rgb,vec3(1.,.93,.70),ponta*pos);
  }

  // Gotas: no redemoinho são arremessadas; no lótus sobem como pólen de luz.
  for(int i=0;i<9;i++){
    float n=float(i)+1.;
    float vive=fract(uT*(.07+.05*acaso(n))*(ritmo+.4*neg)+acaso(n*3.));
    float an=acaso(n*7.)*2.*PI+vive*(1.5*neg+.35*pos);
    float ra=mix(.52,1.08,vive);
    vec2 c=vec2(cos(an),sin(an))*ra+vec2(0.,pos*vive*.10);
    float tam=mix(.010,.019,acaso(n*5.))*(1.-vive*.4);
    float g=smoothstep(tam,tam*.25,length(q-c));
    float gl=exp(-length(q-c)*length(q-c)/(tam*tam*9.));
    float ha=smoothstep(0.,.15,vive)*smoothstep(1.,.6,vive)*smoothstep(.22,.75,max(neg,pos))*step(n,5.+uE*1.4)*uAcesa;
    vec3 cg=mix(brilho,ouro,pos*.8);
    rgb+=cg*(g*.7+gl*.30*pos)*ha;a=max(a,(g*.8+gl*.22*pos)*ha);
  }

  // Desfazer-se em luz.
  float nevoa=exp(-len*len*3.2)*uDesfeita;
  rgb=mix(rgb,mix(brilho,ouro,pos*.5)*.85,nevoa*.55);
  a*=1.-smoothstep(.40,1.,uDesfeita);

  rgb=min(rgb,vec3(1.));
  // Nada estoura no branco: o alto da curva assenta em 0,93.
  rgb=rgb*(1.-.07*smoothstep(.6,1.,rgb));
  a*=smoothstep(1.16,1.02,length(p*1.16));
  gl_FragColor=vec4(rgb*a,a);
}`;

/** Prepara a flor num canvas. Nulo quando o aparelho não tem WebGL: quem chama mostra a imagem. */
export function montarFlor(canvas: HTMLCanvasElement, guardar = false): FlorEmCena | null {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'low-power', preserveDrawingBuffer: guardar });
  if (!gl) return null;
  const compilar = (tipo: number, fonte: string) => {
    const shader = gl.createShader(tipo);
    if (!shader) return null;
    gl.shaderSource(shader, fonte); gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    if (import.meta.env?.DEV) console.error(gl.getShaderInfoLog(shader));
    return null;
  };
  const vertice = compilar(gl.VERTEX_SHADER, VERTICE), fragmento = compilar(gl.FRAGMENT_SHADER, FRAGMENTO), programa = gl.createProgram();
  if (!vertice || !fragmento || !programa) return null;
  gl.attachShader(programa, vertice); gl.attachShader(programa, fragmento); gl.linkProgram(programa);
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) return null;
  gl.useProgram(programa);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const a = gl.getAttribLocation(programa, 'a');
  gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
  const u = (nome: string) => gl.getUniformLocation(programa, nome);
  const onde = { v: u('uV'), e: u('uE'), t: u('uT'), acesa: u('uAcesa'), desfeita: u('uDesfeita'), px: u('uPx'), cor: u('uCor'), brilho: u('uBrilho') };
  return {
    medir: px => { if (canvas.width !== px) { canvas.width = px; canvas.height = px; gl.viewport(0, 0, px, px); } },
    desenhar: (segundos, estado) => {
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(onde.v, estado.valor); gl.uniform1f(onde.e, estado.energia); gl.uniform1f(onde.t, segundos);
      gl.uniform1f(onde.acesa, estado.acesa); gl.uniform1f(onde.desfeita, estado.desfeita); gl.uniform1f(onde.px, canvas.width);
      gl.uniform3f(onde.cor, ...estado.cor); gl.uniform3f(onde.brilho, ...estado.brilho);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    soltar: () => { gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
