/** O vime trançado, desenhado num azulejo pequeno: a barquinha do balão e a cesta da feira. */
import { CanvasTexture, DoubleSide, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from 'three';

/** `voltas` e `andares` são quantas vezes a trama se repete em volta e na altura. O que ele cria entra em `usados`. */
export function criarVime(voltas: number, andares: number, usados: { dispose(): void }[]): MeshStandardMaterial {
  const trama = document.createElement('canvas'); trama.width = trama.height = 64; const t2 = trama.getContext('2d');
  if (t2) { t2.fillStyle = '#4a2c12'; t2.fillRect(0, 0, 64, 64); for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) { const g = (i + k) % 2 ? t2.createLinearGradient(i * 32, 0, i * 32 + 32, 0) : t2.createLinearGradient(0, k * 32, 0, k * 32 + 32); g.addColorStop(0, '#7a4d22'); g.addColorStop(.5, '#e0ab64'); g.addColorStop(1, '#7a4d22'); t2.fillStyle = g; if ((i + k) % 2) t2.fillRect(i * 32 + 4, k * 32, 24, 32); else t2.fillRect(i * 32, k * 32 + 4, 32, 24); } }
  const vime = new CanvasTexture(trama); vime.colorSpace = SRGBColorSpace; vime.wrapS = vime.wrapT = RepeatWrapping; vime.repeat.set(voltas, andares); vime.anisotropy = 4;
  const palha = new MeshStandardMaterial({ map: vime, bumpMap: vime, bumpScale: 2.4, roughness: .82, side: DoubleSide }); usados.push(vime, palha); return palha;
}
