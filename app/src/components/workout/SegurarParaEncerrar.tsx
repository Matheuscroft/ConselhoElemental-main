import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { beat } from '@/lib/motion/motion';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import './segurar-para-encerrar.css';

const ms = (nome: 'press' | 'conjure') => Math.round(beat(nome).duration * 1000);
/** Cerca de 0,8 s: a fogueira acende inteira enquanto o dedo segura. */
const SEGURAR = () => ms('conjure') + ms('press');
/** O "puf" curto da fogueira antes de chamar o handler. */
const PUF = () => ms('press');

type Props = {
  children: ReactNode;
  disabled?: boolean;
  /** O mesmo handler que o botão sempre teve. */
  aoCompletar: () => void;
};

/**
 * O "Concluir/Finalizar treino" como fogueira: segurar acende a chama e enche a brasa; ao fechar, chama `aoCompletar`.
 * Soltar antes apaga e volta. Teclado, leitor de tela e movimento reduzido: o clique simples basta.
 */
export function SegurarParaEncerrar({ children, disabled, aoCompletar }: Props) {
  const reduzido = useMotionPreference();
  const [segura, setSegura] = useState(false);
  const [puf, setPuf] = useState(false);
  const espera = useRef<ReturnType<typeof setTimeout> | null>(null);
  const limpar = () => { if (espera.current) { clearTimeout(espera.current); espera.current = null; } };
  useEffect(() => limpar, []);

  const soltar = () => { if (puf) return; limpar(); setSegura(false); };
  const apertar = (evento: React.PointerEvent) => {
    if (disabled || reduzido || (evento.pointerType === 'mouse' && evento.button !== 0)) return;
    setSegura(true);
    limpar();
    espera.current = setTimeout(() => {
      navigator.vibrate?.(8); setPuf(true);
      espera.current = setTimeout(() => { espera.current = null; setSegura(false); setPuf(false); aoCompletar(); }, PUF());
    }, SEGURAR());
  };
  // Teclado e leitor de tela chegam como clique sem ponteiro (detail 0); o toque do dedo já passou pelo segurar.
  const clicar = (evento: React.MouseEvent) => { if (reduzido || evento.detail === 0) aoCompletar(); };

  return <div className="trr-fogueira-caixa">
    <button type="button" disabled={disabled} className="ds-botao trr-fogueira" data-tipo="primario" data-alto="" data-element="fogo" data-segura={(segura && !disabled) || undefined} data-puf={puf || undefined}
      style={{ '--segurar': `${SEGURAR()}ms`, touchAction: 'none' } as CSSProperties}
      onPointerDown={apertar} onPointerUp={soltar} onPointerLeave={soltar} onPointerCancel={soltar}
      onContextMenu={evento => evento.preventDefault()} onClick={clicar}>
      <span className="ds-botao-brasa" aria-hidden="true"><span className="trr-brasa" /></span>
      <svg className="trr-chama" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
        <g className="trr-lenha">
          <rect x="3" y="31" width="34" height="5.500" rx="2.700" transform="rotate(-14 20 34)" />
          <rect x="3" y="31" width="34" height="5.500" rx="2.700" transform="rotate(14 20 34)" />
          <rect x="6" y="33.500" width="28" height="5" rx="2.500" />
        </g>
        <g className="trr-chama-grupo">
          <path className="trr-chama-fora" d="M20 2 C23.500 9 31 13 29.500 22 C28.800 28 25 32 20 32 C15 32 11.200 28 10.500 22 C9.800 16 15 14 15.500 8.500 C17.500 10.500 18 12 18 14 C19.500 10.500 20 6.500 20 2 Z" />
          <path className="trr-chama-dentro" d="M20 17 C22.500 20.500 25 22.500 24.500 26.500 C24.100 29.500 22.300 31 20 31 C17.700 31 15.900 29.500 15.500 26.500 C15 22.500 18 21 20 17 Z" />
        </g>
      </svg>
      <span className="trr-puf" aria-hidden="true" />
      <span className="trr-fogueira-texto"><span>{children}</span><small aria-hidden="true">segure para encerrar</small></span>
    </button>
  </div>;
}
