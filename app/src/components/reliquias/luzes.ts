import { ACESFilmicToneMapping, Color, DirectionalLight, HemisphereLight, PerspectiveCamera, PointLight, WebGLRenderer, type Scene } from 'three';
import { AURA } from '@/lib/design/palette';
import type { ElementoDoDia } from '@/lib/momentos/elemento-do-dia';
import type { ReliquiaId } from '@/lib/ofensiva/reliquias';
import { criarReflexo } from './oficina';

/** The renderer every relic scene uses. Null when the browser gives no WebGL. */
export function criarRenderer(canvas: HTMLCanvasElement): WebGLRenderer | null {
  try {
    const r = new WebGLRenderer({ canvas, alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'high-performance' });
    r.setClearColor(0x000000, 0);
    r.toneMapping = ACESFilmicToneMapping;
    r.toneMappingExposure = 1.06;
    return r;
  } catch {
    return null;
  }
}

/** One light at 135°, a cool rim from behind and the element's glow from below. */
export function iluminar(cena: Scene, renderer: WebGLRenderer, elemento: ElementoDoDia): { dispose(): void } {
  const reflexo = criarReflexo(renderer, elemento);
  cena.environment = reflexo.textura;
  const chave = new DirectionalLight('#ffe3b4', 2.5); chave.position.set(-4, 5.5, 5);
  const contra = new DirectionalLight('#8fb4ff', 1.7); contra.position.set(4, 3, -5);
  const brilho = new PointLight(new Color(AURA[elemento]).lerp(new Color('#ffe9cc'), 0.45), 4.2, 9, 1.8); brilho.position.set(0.6, -1.6, 2.2);
  cena.add(chave, contra, brilho, new HemisphereLight('#a9c0e6', '#1a1420', 0.35));
  return { dispose: () => reflexo.dispose() };
}

/** The frame of one relic, shared by the live view and by the pictures in `public/reliquias` (made with it). */
export function cameraDaReliquia(): PerspectiveCamera {
  const c = new PerspectiveCamera(26, 1, 0.1, 50);
  c.position.set(0, 0.7, 5.4);
  c.lookAt(0, 0, 0);
  return c;
}
/** How far each relic is turned when it is still. */
export const giroInicial = (id: ReliquiaId): number => (id === 'coroa' || id === 'esfera' ? 0.2 : -0.35);
