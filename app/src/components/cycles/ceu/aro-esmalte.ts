/** O aro dos instrumentos do céu: esmalte azul com ouro incrustado. O trecho aceso (os dias que passaram, a estação de agora) brilha por dentro. */
import { BufferAttribute, BufferGeometry, CanvasTexture, Color, DoubleSide, MeshPhysicalMaterial, RepeatWrapping, SRGBColorSpace, type IUniform } from 'three';

const VOLTA = Math.PI * 2;

/** Uma coroa com a volta inteira na textura: `u` corre no sentido do relógio a partir do fundo e `v` vai de dentro para fora. Com `y0` diferente de `y1`, ela se inclina como a borda de um prato. */
export function coroa(de: number, ate: number, y0: number, y1: number, passos = 220): BufferGeometry {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], indice: number[] = [], largo = Math.hypot(ate - de, y1 - y0), ny = (ate - de) / largo, nr = -(y1 - y0) / largo;
  for (let i = 0; i <= passos; i++) { const a = i / passos * VOLTA; for (const [r, y, v] of [[de, y0, 0], [ate, y1, 1]]) { pos.push(Math.sin(a) * r, y, -Math.cos(a) * r); nor.push(Math.sin(a) * nr, ny, -Math.cos(a) * nr); uv.push(i / passos, v); } if (i < passos) { const k = i * 2; indice.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); } }
  const g = new BufferGeometry(); g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('normal', new BufferAttribute(new Float32Array(nor), 3)); g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2)); g.setIndex(indice); return g;
}

/** `gravar` desenha só o ouro, na tinta que já vem posta; chame `pintar` de novo quando a fonte chegar ou o hemisfério mudar. */
export function criarEsmalte(alto: number, gravar: (c: CanvasRenderingContext2D, w: number, h: number, sul: boolean) => void) {
  // Duas pinturas do mesmo desenho: a cor, e onde é ouro (azul) e quanto brilha (verde).
  const camadas = ([['#101b3c', '#dcc490'], ['rgb(0 70 0)', 'rgb(0 96 255)']] as const).map(([fundo, tinta]) => { const tela = document.createElement('canvas'); tela.width = 4096; tela.height = alto; const textura = new CanvasTexture(tela); textura.wrapS = RepeatWrapping; textura.anisotropy = 16; return { tela, textura, fundo, tinta }; });
  const [cor, metal] = camadas.map(camada => camada.textura); cor.colorSpace = SRGBColorSpace;
  const u: Record<string, IUniform> = { uDe: { value: 0 }, uAte: { value: 0 }, uSul: { value: 1 } };
  const material = new MeshPhysicalMaterial({ map: cor, metalness: 1, metalnessMap: metal, roughness: 1, roughnessMap: metal, clearcoat: .7, clearcoatRoughness: .16, emissive: new Color('#ffbe63'), emissiveMap: metal, side: DoubleSide });
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, u);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uDe,uAte,uSul;')
      .replace('#include <emissivemap_fragment>', `{ float f=mix(vEmissiveMapUv.x,1.-vEmissiveMapUv.x,uSul), g=fract(f-uDe), vao=uAte-uDe, foi=step(g,vao)*smoothstep(0.,.003,vao-g); totalEmissiveRadiance*=texture2D(emissiveMap,vEmissiveMapUv).b*foi*(.16+.5*exp(-(vao-g)*9.)); }`);
  };
  return {
    material,
    pintar(sul: boolean) { u.uSul.value = sul ? 1 : 0; for (const { tela, textura, fundo, tinta } of camadas) { const c = tela.getContext('2d')!; c.fillStyle = fundo; c.fillRect(0, 0, tela.width, tela.height); c.fillStyle = c.strokeStyle = tinta; gravar(c, tela.width, tela.height, sul); textura.needsUpdate = true; } },
    /** Acende da fração `de` até `ate` da volta, com mais luz perto do fim. */
    acender(de: number, ate: number) { u.uDe.value = de; u.uAte.value = ate; },
    dispose() { material.dispose(); camadas.forEach(({ textura }) => textura.dispose()); },
  };
}
