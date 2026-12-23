/** O que os céus da Arcádia (a ilha e o balão) têm em comum: a chapa que cobre o palco e o ruído das nuvens. */
export const CEU_V = `varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,.9999,1.); }`;
export const NUVEM = `float h(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float rd(vec2 x){ vec2 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
float fb(vec2 p){ return rd(p)*.5+rd(p*2.03+7.)*.27+rd(p*4.1+3.)*.15+rd(p*8.3)*.08; }`;
