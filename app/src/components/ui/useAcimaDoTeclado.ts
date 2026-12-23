import { useEffect, useState, type CSSProperties } from 'react';

/** Menos do que isso é a barra do navegador indo e vindo, não o teclado. */
const TECLADO = 120;

/**
 * No iPhone o teclado cobre a parte de baixo da tela sem mudar o tamanho da página, e uma folha presa embaixo some atrás dele. Com o
 * teclado aberto, isto devolve o estilo que encosta a folha no topo dele; sem teclado, nada muda.
 */
export function useAcimaDoTeclado(): CSSProperties | undefined {
  const [area, setArea] = useState<{ fim: number; altura: number } | null>(null);
  useEffect(() => {
    const visivel = window.visualViewport;
    if (!visivel) return;
    const cheia = { altura: visivel.height, largura: visivel.width };
    const medir = () => {
      // Virar o aparelho muda a tela toda: a medida cheia recomeça.
      if (visivel.width !== cheia.largura) { cheia.largura = visivel.width; cheia.altura = visivel.height; }
      cheia.altura = Math.max(cheia.altura, visivel.height);
      const aberto = visivel.scale < 1.05 && cheia.altura - visivel.height > TECLADO, fim = visivel.offsetTop + visivel.height;
      setArea(antes => !aberto ? null : antes?.fim === fim && antes.altura === visivel.height ? antes : { fim, altura: visivel.height });
    };
    visivel.addEventListener('resize', medir); visivel.addEventListener('scroll', medir);
    return () => { visivel.removeEventListener('resize', medir); visivel.removeEventListener('scroll', medir); };
  }, []);
  return area ? { top: area.fim, bottom: 'auto', translate: '0 -100%', maxHeight: area.altura * .97, transition: 'none' } : undefined;
}
