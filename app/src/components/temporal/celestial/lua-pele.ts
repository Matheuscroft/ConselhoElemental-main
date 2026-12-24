/**
 * A superfície da Lua, num quadrado virado para quem olha: a cor e o relevo são os mapas da NASA de `public/temporal/moon`. A luz vem da
 * direção verdadeira do Sol, então a sombra corre pelas crateras; perto dela, o relevo faz sombra de verdade. Quem usa é a cena da Lua e a
 * folha de fases (`LuaMini`).
 */
import { LinearFilter, LinearMipmapLinearFilter, RepeatWrapping, ShaderMaterial, SRGBColorSpace, TextureLoader, Matrix3, Vector3, type Texture } from 'three';

export const COR_DA_LUA = '/temporal/moon/lroc-color-2k.jpg', RELEVO_DA_LUA = '/temporal/moon/ldem-height-1k.jpg';

const LUA_V = `varying vec2 vP; uniform float uFolga; void main(){ vP=(uv*2.-1.)*uFolga; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
/** `uFace` leva a direção na tela para a direção na Lua; `uVira` gira o disco inteiro (meia volta no hemisfério sul). */
const LUA_F = `uniform sampler2D uCor,uAlto; uniform vec3 uSol; uniform mat3 uFace; uniform float uVira,uTerra,uLimbo,uSurge; varying vec2 vP;
const float PI=3.14159265;
vec2 onde(vec3 q){ return vec2(atan(q.y,q.x)/(2.*PI)+.5,asin(clamp(q.z,-1.,1.))/PI+.5); }
float alto(vec3 q){ return texture2D(uAlto,onde(q)).r; }
void main(){
 float r=length(vP), borda=fwidth(r), a=1.-smoothstep(1.-borda*1.2,1.+borda*.2,r); if(a<.004) discard;
 float c=cos(uVira), s=sin(uVira); vec2 p=mat2(c,-s,s,c)*vP; p*=min(1.,.9995/max(r,.0001)); vec3 n=vec3(p,sqrt(max(0.,1.-dot(p,p)))), q=uFace*n, sol=uFace*uSol;
 vec3 cor=texture2D(uCor,onde(q)).rgb;
 // O relevo inclina a superfície: a diferença de altura para leste e para o norte.
 vec3 leste=normalize(cross(vec3(0.,0.,1.),q)+vec3(1e-5,0.,0.)), norte=cross(q,leste); float d=.0085;
 float h=alto(q), hl=alto(normalize(q+leste*d))-alto(normalize(q-leste*d)), hn=alto(normalize(q+norte*d))-alto(normalize(q-norte*d));
 // De frente para o Sol (Lua Cheia) as sombras ficam atrás das montanhas; na beirada, o relevo se achata.
 float fora=smoothstep(.03,.45,1.-uSol.z), raso=smoothstep(.05,.32,n.z);
 vec3 m=normalize(q-(leste*hl+norte*hn)*(.05/(2.*d))*mix(.3,1.,raso)*mix(.35,1.,fora));
 float liso=dot(q,sol), mu0=mix(liso,dot(m,sol),raso), mu=max(n.z,.02);
 // Perto da linha da sombra, uma montanha pode tapar o Sol de quem está atrás dela.
 float claro=1.; if(liso>-.12&&liso<.34){ float base=1.+h*.022; for(int i=1;i<=9;i++){ float t=.006+.0036*float(i*i); vec3 w=q*base+sol*t; float l=length(w); claro=min(claro,smoothstep(-.0016,.0008,l-1.-alto(w/l)*.022)); } claro=mix(1.,claro,fora*mix(.35,1.,raso)); }
 float dia=smoothstep(-.035,.05,liso)*claro*max(mu0,0.); float luz=dia*(1.+uSurge)/(max(mu0,0.)*.72+mu*.42+.08)*.78;
 // A cor do mapa com mais contraste entre os mares e as terras altas, puxada para o marfim.
 float tom=dot(cor,vec3(.299,.587,.114)); cor=mix(vec3(tom),cor,1.25); cor=pow(cor,vec3(1.38))*1.72*vec3(1.02,.995,.95);
 vec3 noite=cor*vec3(.3,.46,.86)*uTerra*(.45+.55*n.z)+vec3(.0035,.006,.013);
 float beira=pow(1.-n.z,3.2)*smoothstep(-.3,.8,liso+.12); vec3 final=cor*luz+noite+vec3(.6,.76,1.)*beira*uLimbo;
 gl_FragColor=vec4(final,a);
 #include <colorspace_fragment>
}`;

export interface PeleDaLua {
  readonly material: ShaderMaterial;
  /** `sol` na moldura da tela com o norte da Lua para cima; `face` são a latitude e a longitude viradas para nós, em radianos. */
  ajustar(sol: readonly [number, number, number], face: readonly [number, number], vira: number): void;
  soltar(): void;
}

/** `folga` é quanto o quadrado passa do disco, para a borda sair macia. */
export function criarPeleDaLua(aoCarregar: () => void, folga = 1.04): PeleDaLua {
  const leitor = new TextureLoader(), texturas: Texture[] = [];
  let solta = false, faltam = 2;
  const material = new ShaderMaterial({
    vertexShader: LUA_V, fragmentShader: LUA_F, transparent: true,
    uniforms: { uCor: { value: null }, uAlto: { value: null }, uSol: { value: new Vector3(0, 0, 1) }, uFace: { value: new Matrix3() }, uVira: { value: 0 }, uTerra: { value: .1 }, uLimbo: { value: .2 }, uSurge: { value: 0 }, uFolga: { value: folga } },
  });
  const ler = (endereco: string, nome: 'uCor' | 'uAlto') => leitor.load(endereco, textura => {
    if (solta) { textura.dispose(); return; }
    textura.wrapS = RepeatWrapping; textura.minFilter = nome === 'uCor' ? LinearMipmapLinearFilter : LinearFilter; textura.magFilter = LinearFilter; textura.anisotropy = 4; textura.generateMipmaps = nome === 'uCor'; if (nome === 'uCor') textura.colorSpace = SRGBColorSpace;
    texturas.push(textura); material.uniforms[nome].value = textura; faltam -= 1; if (!faltam) aoCarregar();
  });
  ler(COR_DA_LUA, 'uCor'); ler(RELEVO_DA_LUA, 'uAlto');
  return {
    material,
    ajustar: (sol, [lat, lon], vira) => {
      const u = material.uniforms, cl = Math.cos(lat), sl = Math.sin(lat), co = Math.cos(lon), so = Math.sin(lon);
      (u.uSol.value as Vector3).set(...sol).normalize();
      // Colunas: para a direita (leste), para cima (norte) e para quem olha.
      (u.uFace.value as Matrix3).set(-so, -sl * co, cl * co, co, -sl * so, cl * so, 0, cl, sl);
      const cheia = (1 + sol[2]) / 2; u.uVira.value = vira; u.uTerra.value = .16 * (1 - cheia) ** 1.6 + .006; u.uLimbo.value = .04 + .2 * (1 - cheia) ** 2; u.uSurge.value = .16 * Math.max(0, cheia - .8) / .2;
    },
    soltar: () => { solta = true; texturas.forEach(textura => textura.dispose()); material.dispose(); },
  };
}
