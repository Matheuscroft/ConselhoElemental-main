import { useEffect, useRef } from 'react';
import { camadasDoMago, type Escolhas } from '@/lib/personagem/personagem';
import { vidaDoMago } from '@/lib/personagem/vida';
import './mago.css';

/** Every render is 864×1152 with the mage in the same place; each framing is a window on it. `santuario` is the bust with its whole sleeves. */
const QUADROS = { corpo: '116 26 632 1100', busto: '257 40 350 467', santuario: '194 40 476 467' } as const;

interface Props { escolhas: Escolhas; quadro?: keyof typeof QUADROS; rotulo: string; className?: string; giro?: 'amplo' }

export function Mago({ escolhas, quadro = 'corpo', rotulo, className, giro }: Props) {
  const alvo = useRef<HTMLDivElement>(null);
  const camadas = camadasDoMago(escolhas);
  const chave = camadas.join('|');
  const pontos = vidaDoMago(escolhas);
  const vive = pontos !== null;

  // Where there are points, the figure comes alive on top of the still image; without WebGL the still image stays.
  useEffect(() => {
    const no = alvo.current, medidas = vidaDoMago(escolhas);
    if (!no || !medidas) return;
    let montado = true;
    let desmontar = () => {};
    import('./cena-do-mago')
      .then(({ montarMago }) => montarMago(no, chave.split('|'), QUADROS[quadro].split(' ').map(Number), medidas, () => montado))
      .then((fim) => { if (montado) desmontar = fim; else fim(); })
      .catch(() => {});
    return () => { montado = false; desmontar(); };
    // `chave` covers the form, element, hat and beard: a new figure only when the images change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chave, quadro, vive]);

  const desenho = (
    <svg viewBox={QUADROS[quadro]} aria-hidden="true">
      {camadas.map((url) => <image key={url} href={url} width={864} height={1152} />)}
    </svg>
  );
  return (
    <div ref={alvo} className={`mago ${className ?? ''}`} data-quadro={quadro} data-giro={giro} {...(rotulo ? { role: 'img', 'aria-label': rotulo } : { 'aria-hidden': true })}>
      {desenho}
    </div>
  );
}
