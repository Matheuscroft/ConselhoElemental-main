import { useRef } from 'react';

/**
 * A linha sob o nome do período. No período de agora ela diz isso ("Esta semana"); fora dele, leva de volta. A altura é a
 * mesma nos dois casos: as setas não saem de baixo do dedo, e o foco fica na linha quando o botão some.
 */
export function VoltaAoAgora({ agora, texto, antes, aoVoltar }: {
  agora: boolean; texto: string; /** O que continua à vista longe de agora, como o ano da semana. */ antes?: string; aoVoltar: () => void;
}) {
  const linha = useRef<HTMLSpanElement>(null);
  return <span ref={linha} tabIndex={-1} className="temporal-agora">
    {agora ? texto : <>
      {antes && <span>{antes}</span>}
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { aoVoltar(); linha.current?.focus({ preventScroll: true }); }}>Ir para hoje</button>
    </>}
  </span>;
}
