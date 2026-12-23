/** O retrato vivo da aba Fotos: antes da primeira foto, a moldura mostra como se encaixar, com o rosto do personagem no enquadramento do assunto. */
import { PerspectiveCamera, SRGBColorSpace, Scene, WebGLRenderer } from 'three';
import type { AmpulhetaEmCena } from '@/components/foco/cena-comum';
import { enquadrar } from '@/lib/espelho/rosto';
import type { Forma } from '@/lib/personagem/personagem';
import { criarRosto } from './rosto-vivo';

export function montarRetrato(canvas: HTMLCanvasElement, foto: HTMLCanvasElement, forma: Forma): AmpulhetaEmCena | null {
  let renderer: WebGLRenderer; try { renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' }); } catch { return null; }
  renderer.setClearColor(0, 0); renderer.outputColorSpace = SRGBColorSpace;
  const cena = new Scene(), camera = new PerspectiveCamera(20, .75, .5, 60), rosto = criarRosto(foto, forma), longe = 1 / Math.tan(camera.fov * Math.PI / 360); cena.add(rosto.grupo); rosto.iluminar(.75);
  let perto = -1, x = 0, y = 0;
  return {
    medir: (largura, altura, densidade) => { renderer.setPixelRatio(densidade); renderer.setSize(largura, altura, false); camera.aspect = largura / altura; camera.updateProjectionMatrix(); },
    virar: () => {}, rajada: () => {},
    desenhar: (dt, giro, estado) => {
      const alvo = enquadrar(forma, estado.objeto ?? 'rosto'), ir = (de: number, para: number) => perto < 0 || !dt ? para : de + (para - de) * (1 - Math.exp(-dt * 4.5));
      x = ir(x, alvo.x); y = ir(y, alvo.y); perto = ir(perto, alvo.meia); const toque = estado.toque?.current;
      rosto.mover(dt, { x: Math.max(-1, Math.min(1, giro + (toque?.x ?? 0))), y: -(toque?.y ?? 0) }); camera.position.set(x, y, perto * longe + .5); camera.lookAt(x, y, 0); renderer.render(cena, camera);
    },
    soltar: () => { rosto.soltar(); renderer.dispose(); renderer.forceContextLoss(); },
  };
}
