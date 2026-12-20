import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { beat } from '@/lib/motion/motion';
import { useMotionPreference } from '@/components/motion/useMotionPreference';

const ms = (nome: 'press' | 'conjure') => Math.round(beat(nome).duration * 1000);
/** Cerca de 0,8 s: a corda gira inteira enquanto o dedo segura. */
const SEGURAR = () => ms('conjure') + ms('press');

/**
 * O "Vou dormir" como dar corda: segurar gira a coroa e enche o anel em volta do botão; ao fechar o anel, chama `aoCompletar`.
 * Soltar antes cancela e o anel volta. Teclado e movimento reduzido: o toque simples basta.
 */
export function CordaDeDormir({ aoCompletar }: { aoCompletar: () => void }) {
  const reduzido = useMotionPreference();
  const [segura, setSegura] = useState(false);
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);
  const limpar = () => { if (espera.current) { clearTimeout(espera.current); espera.current = null; } };
  useEffect(() => limpar, []);

  const soltar = () => { limpar(); setSegura(false); };
  const apertar = (evento: React.PointerEvent) => {
    if (reduzido || (evento.pointerType === 'mouse' && evento.button !== 0)) return;
    setSegura(true);
    limpar();
    espera.current = setTimeout(() => { espera.current = null; setSegura(false); navigator.vibrate?.(8); aoCompletar(); }, SEGURAR());
  };
  // Teclado e leitor de tela chegam como clique sem ponteiro (detail 0); o toque do dedo já passou pelo segurar.
  const clicar = (evento: React.MouseEvent) => { if (reduzido || evento.detail === 0) aoCompletar(); };

  const coroa = Array.from({ length: 8 }, (_, i) => <line key={i} x1={5 + i * 3.1} y1="3.4" x2={5 + i * 3.1} y2="8.6" />);
  return <div className="repouso-corda">
    <button type="button" className="repouso-corda-botao" data-segura={segura || undefined} style={{ '--segurar': `${SEGURAR()}ms` } as CSSProperties}
      onPointerDown={apertar} onPointerUp={soltar} onPointerLeave={soltar} onPointerCancel={soltar} onContextMenu={evento => evento.preventDefault()} onClick={clicar}>
      <svg className="repouso-corda-anel" viewBox="0 0 176 56" aria-hidden="true" focusable="false">
        <rect x="3" y="3" width="170" height="50" rx="25" className="repouso-corda-trilho" />
        <rect x="3" y="3" width="170" height="50" rx="25" pathLength="1" className="repouso-corda-fio" />
      </svg>
      <svg className="repouso-corda-coroa" viewBox="0 0 22 12" aria-hidden="true" focusable="false">
        <rect x="3" y="1" width="16" height="10" rx="3" className="repouso-corda-latao" />
        <g>{coroa}</g>
      </svg>
      <span>Vou dormir</span>
    </button>
    <small aria-hidden="true">segure para dar corda</small>
  </div>;
}
