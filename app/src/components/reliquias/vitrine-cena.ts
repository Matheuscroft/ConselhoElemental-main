import { Group, Scene } from 'three';
import { pixelRatioMaximo } from '@/lib/cerimonia/nivel';
import type { Reliquia } from '@/lib/ofensiva/reliquias';
import { cameraDaReliquia, criarRenderer, giroInicial, iluminar } from './luzes';
import { criarMateriais, soltar } from './oficina';
import { criarReliquia } from './pecas';

/** One relic to look at up close: it turns by itself, follows the finger and keeps the push it was given. */
export interface Vitrine { readonly pronta: Promise<void>; desenhar(agora: number): void; dispose(): void }

const PASSEIO = 0.42;

export function criarVitrine(palco: HTMLElement, reliquia: Reliquia, aoPerder: () => void): Vitrine | null {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none';
  const renderer = criarRenderer(canvas);
  if (!renderer) return null;
  const perdeu = (e: Event) => { e.preventDefault(); aoPerder(); };
  canvas.addEventListener('webglcontextlost', perdeu);
  const cena = new Scene(), camera = cameraDaReliquia(), luzes = iluminar(cena, renderer, reliquia.elemento);
  const materiais = criarMateriais(reliquia.elemento), peca = criarReliquia(reliquia.id, materiais), no = new Group();
  no.add(peca.grupo); cena.add(no);
  let giro = giroInicial(reliquia.id), tomba = 0, forca = 0, presa: number | null = null, x0 = 0, y0 = 0, antes = performance.now();
  no.rotation.y = giro;

  const medir = () => {
    const lado = Math.max(1, Math.min(palco.clientWidth, palco.clientHeight));
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, pixelRatioMaximo(window.innerWidth) + 0.5));
    renderer.setSize(lado, lado, false);
  };
  medir();
  const observador = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(medir);
  observador?.observe(palco);

  const desce = (e: PointerEvent) => { if (presa !== null) return; presa = e.pointerId; x0 = e.clientX; y0 = e.clientY; forca = 0; palco.setPointerCapture?.(e.pointerId); };
  const move = (e: PointerEvent) => {
    if (e.pointerId !== presa) return;
    const dx = (e.clientX - x0) * 0.011;
    x0 = e.clientX; giro += dx; forca = dx * 60 * 0.5 + forca * 0.5;
    tomba = Math.max(-0.5, Math.min(0.6, tomba + (e.clientY - y0) * 0.006)); y0 = e.clientY;
  };
  const solta = (e: PointerEvent) => { if (e.pointerId === presa) presa = null; };
  palco.addEventListener('pointerdown', desce);
  palco.addEventListener('pointermove', move);
  palco.addEventListener('pointerup', solta);
  palco.addEventListener('pointercancel', solta);

  let viva = true;
  const pronta = (renderer.compileAsync(cena, camera) as Promise<unknown>).catch(() => undefined).then(() => {
    if (!viva) return;
    renderer.render(cena, camera);
    palco.appendChild(canvas);
    antes = performance.now();
  });

  return {
    pronta,
    desenhar(agora) {
      const passo = Math.min(0.1, Math.max(0, (agora - antes) / 1000));
      antes = agora;
      if (presa === null) {
        // The push fades into the slow walk it has by itself.
        forca += (PASSEIO - forca) * (1 - Math.exp(-1.6 * passo));
        giro += forca * passo; tomba *= Math.exp(-1.8 * passo);
      } else forca *= Math.exp(-6 * passo);
      no.rotation.set(tomba, giro, 0);
      for (const p of peca.gira) p.no.rotation[p.eixo] += passo * p.passo;
      renderer.render(cena, camera);
    },
    dispose() {
      viva = false;
      observador?.disconnect();
      palco.removeEventListener('pointerdown', desce);
      palco.removeEventListener('pointermove', move);
      palco.removeEventListener('pointerup', solta);
      palco.removeEventListener('pointercancel', solta);
      canvas.removeEventListener('webglcontextlost', perdeu);
      soltar(peca.grupo); materiais.dispose(); luzes.dispose();
      renderer.dispose(); renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
