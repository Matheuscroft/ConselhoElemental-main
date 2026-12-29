/** O que as peças do tempo (a ampulheta, o lampião) têm em comum: o contrato com a tela, o ruído, os pontos de luz e a poeira. */
import { sorte } from '@/components/reliquias/oficina';
import type { Tinta } from '@/lib/atelie/tintas';

/** Uma segunda cor misturada na primeira, e quanto dela. */
export interface Veio { cor: string; parte: number }

export interface EstadoDaAmpulheta { fracao: number; correndo: boolean; cumprido: boolean; /** Quanto do gesto de concluir já foi segurado, 0 a 1. */ segurar: number; /** Quanto do trabalho já foi feito, 0 a 1, para as peças que mostram isso. */ forca?: number; /** As camadas de tinta, de baixo para cima, para o relógio do Ateliê. */ tintas?: readonly Tinta[]; veio?: Veio; /** O instante que os ponteiros mostram na pausa, em ms, para o relógio do Ofício. */ hora?: number;
  /** Para o Espelho: o que aparece no vidro, o que está escrito na névoa e o dedo que limpa. */ objeto?: string; escrito?: string; toque?: { readonly current: { x: number; y: number } | null };
  /** A névoa do vidro, quando ela não acompanha a fração (nas Rotinas, as contas contam os passos feitos). */ nevoa?: number;
  /** Para a Prateleira: os frascos, qual está na frente e onde o dedo levou a prateleira (em frascos, com casas decimais). */ prateleira?: { frascos: readonly FrascoEmCena[]; onde: { readonly current: number } };
  /** Para o Guarda-roupa: as peças no varão, ou os looks montados, e onde o dedo levou a fila. */ guarda?: { pecas?: readonly RoupaEmCena[]; looks?: readonly LookEmCena[]; onde: { readonly current: number } };
  /** Para a ilha da Arcádia. */ ilha?: IlhaEmCena; /** Para a banca das Listas. */ feira?: FeiraEmCena; /** Para o pote de estrelas dos Desejos. */ pote?: PoteEmCena; /** Para a Lua e para as Estações. */ ceu?: CeuEmCena; /** Para a estufa do Jardim. */ estufa?: EstufaEmCena }
/** Um vaso na bancada. `sede`: pede água hoje; `molhada`: já regada hoje; `vazio`: canteiro descansando; `broto`: o jardim que ainda vai começar. `tipo` é um `TipoDePlanta`. */
export interface VasoEmCena { id: string; tipo: 'folhagem' | 'suculenta' | 'erva' | 'flor' | 'horta' | 'arvore' | 'outra'; sede: boolean; molhada: boolean; vazio: boolean; broto?: boolean }
export interface EstufaEmCena { vasos: readonly VasoEmCena[]; /** Onde o dedo levou a fila, em vasos, com casas decimais. */ onde: { readonly current: number }; hora: number }
/** Os itens de uma lista na banca: cada um é uma peça no caixote do corredor dele ou, marcado, na cesta. A cena escreve em `lugares` onde está cada caixote, a cesta e a placa. */
export interface FeiraEmCena { caixotes: readonly { id: string; itens: readonly { id: string; /** Um `Retrato`. */ retrato: string; naCesta: boolean }[] }[]; /** O que está escrito na lousa: o alto e o dia. */ placa: readonly [string, string]; hora: number; /** De perto, só a cesta: para o modo de compras. */ perto?: boolean; /** O caixote tocado; mudou o número, as peças dele pulam. */ salto?: { id: string; n: number }; lugares: { readonly current: Record<string, { x: number; y: number }> } }
/** Os desejos abertos, cada um uma estrela no vidro. `querer` vai de 0 (um dia) a 2 (muito). */
export interface PoteEmCena { estrelas: readonly { id: string; querer: number }[]; escolhida?: string; lugares: { readonly current: Record<string, { x: number; y: number }> } }
/** A semana e o canto escolhido; a cena escreve em `lugares` onde cada canto está no palco, para o toque. */
export interface IlhaEmCena { dias: readonly boolean[]; /** De 0 (segunda) a 6. */ hoje: number; /** Um `LugarDaIlha`. */ escolhido?: string; hora: number; lugares: { readonly current: Record<string, { x: number; y: number; frente: number }> } }
/** Viajar no tempo pelo céu: `alvo` é o instante pedido e `agora`, o que a cena já mostra, os dois em ms. */
export interface ViagemNoTempo { alvo: number; agora: number; puxando: boolean }
/** Os instrumentos do céu (a Lua e as Estações). A cena escreve em `lugares` onde estão o Sol e as quatro joias, e leva a `alca` (o controle) para o lugar dela. */
export interface CeuEmCena { viagem: { readonly current: ViagemNoTempo }; sul: boolean; lugares: { readonly current: Record<string, { x: number; y: number }> }; alca: { readonly current: HTMLElement | null };
  /** A luz da ilha: quanto é dia e quanto é nascer ou pôr do Sol (0 a 1), e se a Lua está no céu. Sem ela, cada estação vem na hora mais bonita dela. */ luz?: { readonly dia: number; readonly poente: number; readonly lua: boolean };
  /** O que foi tocado na cena; mudou o número, ele responde. */ toque?: { readonly n: number; readonly onde: string };
  /** A Lua de perto, com os nomes dela: a cena diz a cada `[data-id]` de `nomes` onde ele cai no disco. */ perto?: boolean; nomes?: { readonly current: HTMLElement | null } }
/** Uma peça no guarda-roupa vivo. `tipo` é um `TipoDeRoupa`. */
export interface RoupaEmCena { id: string; tipo: string; cor: string; /** Meio ano sem uso. */ parada: boolean; hoje: boolean; /** Na costureira, na lavanderia ou no sapateiro. */ cuidando: boolean }
export interface LookEmCena { id: string; hoje: boolean; pecas: readonly Pick<RoupaEmCena, 'id' | 'tipo' | 'cor'>[] }
/** Um produto na prateleira viva. */
export interface FrascoEmCena { id: string; tipo: string; /** De 0 (vazio) a 1 (cheio). */ nivel: number; vencido: boolean; naLista: boolean }
export interface Palco { x: number; y: number; largura: number; altura: number }
export interface AmpulhetaEmCena {
  /** O canvas ocupa a tela; `palco` diz onde, dentro dele, a ampulheta fica. */
  medir(largura: number, altura: number, densidade: number, palco: Palco): void;
  virar(aoChegar?: () => void): void;
  rajada(forca: number): void;
  /** Avança `dt` segundos. Com 0, só desenha o estado pedido, sem movimento. */
  desenhar(dt: number, giro: number, estado: EstadoDaAmpulheta): void;
  soltar(): void;
  /** Algo que chega depois de a cena nascer: quem só desenha a pedido desenha de novo. */
  depois?: Promise<unknown>;
}

export const RUIDO = `float h31(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float ruido(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+1.),f.x),f.y),f.z); }
float nuvem(vec3 p){ return ruido(p)*.55+ruido(p*2.1+7.)*.3+ruido(p*4.3+3.)*.15; }`;

export const PONTO_F = `uniform vec3 uC,uD; varying float vF; varying float vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=exp(-d*d*3.4)*(1.-smoothstep(.8,1.,d)); gl_FragColor=vec4(mix(uC,uD,vC*vC*.6)*.85,a*vF);
 #include <colorspace_fragment>
}`;
export const POEIRA_V = `attribute vec4 aG; uniform float uT,uPx,uOuro,uEnergia; varying float vF; varying float vC;
void main(){ float s=.5+aG.w; vec3 p=vec3(cos(aG.y+uT*.05*s)*(1.5+aG.z*2.4),mod(aG.x*7.+uT*.09*s*uEnergia,7.)-3.5,sin(aG.y+uT*.05*s)*(1.2+aG.z*1.2)); p.x+=sin(uT*.4*s+aG.x*30.)*.12;
 vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; vC=aG.w; vF=(.12+.5*aG.w)*(.55+.45*sin(uT*(.7+aG.w)+aG.y*12.))*smoothstep(3.5,2.2,abs(p.y))*(1.+uOuro*.8); gl_PointSize=uPx*(.02+.05*aG.w*aG.w)/-m.z; }`;
export const FAISCA_V = `attribute vec4 aG; uniform float uIdade,uForca,uPx; varying float vF; varying float vC;
void main(){ float i=clamp(uIdade/(.8+aG.w*.9),0.,1.); float s=aG.z*2.-1., q=sqrt(1.-s*s); vec3 d=vec3(cos(aG.y)*q,s,sin(aG.y)*q); vec3 p=d*(.5+(1.-pow(1.-i,3.))*1.9*uForca*(.5+aG.x)); p.y-=i*i*.5;
 vec4 m=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; vC=aG.w; vF=(1.-i)*smoothstep(0.,.06,i); gl_PointSize=uPx*(.03+.05*aG.w)*(1.-i*.6)/-m.z; }`;
export const LUZ_V = `varying vec2 vP; void main(){ vP=position.xy*2.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`;
export const LUZ_F = `uniform vec3 uC; uniform float uEnergia; varying vec2 vP; void main(){ float d=length(vP); gl_FragColor=vec4(uC,exp(-d*d*4.)*(1.-smoothstep(.7,1.,d))*.2*uEnergia); }`;

/** O vidro soprado: borda acesa, a janela refletida e uma fita de luz do lado. */
export const VIDRO_V = `varying vec3 vN; varying vec3 vV; varying float vH; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-m.xyz); vH=position.y; gl_Position=projectionMatrix*m; }`;
export const VIDRO_F = `uniform vec3 uCor; uniform float uForca; varying vec3 vN; varying vec3 vV; varying float vH;
float caixa(float x,float m,float b){ return smoothstep(b,0.,abs(x)-m); }
void main(){ vec3 n=normalize(vN); n*=sign(dot(n,vV)+1e-4); float f=pow(1.-clamp(dot(n,vV),0.,1.),2.4); vec3 r=reflect(-vV,n);
 float janela=caixa(r.x+.6,.17,.04)*caixa(r.y-.42,.26,.05); janela*=1.-.75*caixa(r.x+.6,.008,.02); janela*=1.-.75*caixa(r.y-.42,.008,.02);
 float fita=caixa(n.x-.8,.02,.07)*caixa(n.y,.3,.4)*uForca; float borda=smoothstep(.55,1.,f);
 vec3 c=mix(vec3(.62,.75,1.),uCor,.4)*(f*.5+borda*.5)+vec3(1.,.95,.86)*janela*.62+vec3(.7,.82,1.)*fita*.34; c*=uForca;
 float a=clamp(f*.26+janela*.4+fita*.16,0.,.9)*uForca; gl_FragColor=vec4(c,a);
 #include <colorspace_fragment>
}`;

export const sorteados = (quantos: number, semente: number) => { const dados = new Float32Array(quantos * 4); for (let i = 0; i < quantos; i++) { dados[i * 4] = sorte(i + semente); dados[i * 4 + 1] = sorte(i + semente + 911) * Math.PI * 2; dados[i * 4 + 2] = sorte(i + semente + 1777); dados[i * 4 + 3] = sorte(i + semente + 2551); } return dados; };
export const suave = (t: number) => { const x = Math.min(1, Math.max(0, t)); return x * x * (3 - 2 * x); };
