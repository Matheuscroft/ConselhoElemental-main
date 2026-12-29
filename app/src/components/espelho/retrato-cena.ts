/** O retrato vivo da aba Fotos: antes da primeira foto, a moldura mostra como se encaixar, com o rosto do personagem no enquadramento do assunto. */
import { PerspectiveCamera, SRGBColorSpace, Scene, WebGLRenderer } from 'three';
import type { AmpulhetaEmCena } from '@/components/foco/cena-comum';
import { enquadrar, type MedidasDoRosto } from '@/lib/espelho/rosto';
import { criarRosto, type RostoEmCena, type RostoPronto } from './rosto-vivo';

export function montarRetrato(canvas: HTMLCanvasElement, chegada: Promise<RostoPronto | null>): AmpulhetaEmCena | null {
  let renderer: WebGLRenderer; try { renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' }); } catch { return null; }
  renderer.setClearColor(0, 0); renderer.outputColorSpace = SRGBColorSpace;
  const cena = new Scene(), camera = new PerspectiveCamera(20, .75, .5, 60), longe = 1 / Math.tan(camera.fov * Math.PI / 360);
  let perto = -1, x = 0, y = 0, rosto: RostoEmCena | null = null, medidas: MedidasDoRosto | null = null, solto = false;
  const depois = chegada.then(pronto => { if (!pronto || solto) return; rosto = criarRosto(pronto); medidas = pronto.medidas; rosto.iluminar(.75); cena.add(rosto.grupo); });
  return {
    medir: (largura, altura, densidade) => { renderer.setPixelRatio(densidade); renderer.setSize(largura, altura, false); camera.aspect = largura / altura; camera.updateProjectionMatrix(); },
    virar: () => {}, rajada: () => {},
    depois,
    desenhar: (dt, giro, estado) => {
      if (!rosto || !medidas) return;
      const alvo = enquadrar(medidas, estado.objeto ?? 'rosto'), ir = (de: number, para: number) => perto < 0 || !dt ? para : de + (para - de) * (1 - Math.exp(-dt * 4.5));
      x = ir(x, alvo.x); y = ir(y, alvo.y); perto = ir(perto, alvo.meia); const toque = estado.toque?.current;
      rosto.mover(dt, { x: Math.max(-1, Math.min(1, giro + (toque?.x ?? 0))), y: -(toque?.y ?? 0) }); camera.position.set(x, y, perto * longe + .5); camera.lookAt(x, y, 0); renderer.render(cena, camera);
    },
    soltar: () => { solto = true; rosto?.soltar(); renderer.dispose(); renderer.forceContextLoss(); },
  };
}
