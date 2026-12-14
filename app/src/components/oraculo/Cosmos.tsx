import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useMotionPreference } from '@/components/motion/useMotionPreference';

/** O céu do Oráculo: estrelas girando devagar em volta de um centro. Só existe enquanto o módulo está na tela. */
export function Cosmos() {
  const tela = useRef<HTMLCanvasElement>(null), parado = useMotionPreference();

  useEffect(() => {
    const canvas = tela.current, ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const entre = (a: number, b: number) => a + Math.random() * (b - a);
    // O expoente menor que 1 empurra as estrelas para longe do centro, onde ficam os textos.
    const estrelas = Array.from({ length: 220 }, () => ({
      raio: Math.random() ** .4, angulo: entre(0, Math.PI * 2), giro: entre(.004, .03), fase: entre(0, Math.PI * 2), pisca: entre(.3, 1.5),
      tamanho: entre(.4, 1.5), rastro: Math.random() < .04 ? entre(.04, .12) : 0,
    }));
    let largura = 0, altura = 0, quadro = 0, antes = 0;
    const desenhar = (passo: number) => {
      const cx = largura / 2, cy = altura * .52, maximo = Math.hypot(cx, cy);
      ctx.clearRect(0, 0, largura, altura);
      ctx.lineCap = 'round';
      for (const estrela of estrelas) {
        estrela.angulo += estrela.giro * passo; estrela.fase += estrela.pisca * passo;
        const raio = estrela.raio * maximo, brilho = (Math.sin(estrela.fase) + 1) / 2;
        const x = cx + Math.cos(estrela.angulo) * raio, y = cy + Math.sin(estrela.angulo) * raio;
        if (estrela.rastro && estrela.raio > .65) {
          ctx.strokeStyle = `rgb(255 244 222 / ${brilho * .3})`; ctx.lineWidth = estrela.tamanho * 1.4;
          ctx.beginPath(); ctx.arc(cx, cy, raio, estrela.angulo - estrela.rastro, estrela.angulo); ctx.stroke();
        }
        ctx.fillStyle = `rgb(255 244 222 / ${.15 + brilho * .75})`;
        ctx.beginPath(); ctx.arc(x, y, estrela.tamanho, 0, Math.PI * 2); ctx.fill();
      }
    };
    const medir = () => {
      const escala = Math.min(window.devicePixelRatio || 1, 2);
      largura = canvas.clientWidth; altura = canvas.clientHeight;
      canvas.width = largura * escala; canvas.height = altura * escala;
      ctx.setTransform(escala, 0, 0, escala, 0, 0);
      desenhar(0);
    };
    const andar = (agora: number) => {
      desenhar(antes ? Math.min((agora - antes) / 1000, .1) : 0);
      antes = agora; quadro = requestAnimationFrame(andar);
    };
    medir();
    window.addEventListener('resize', medir);
    if (!parado) quadro = requestAnimationFrame(andar);
    return () => { cancelAnimationFrame(quadro); window.removeEventListener('resize', medir); };
  }, [parado]);

  return createPortal(<div className="orac-cosmos" aria-hidden="true"><canvas ref={tela} /></div>, document.body);
}
