import { useState, type CSSProperties, type PointerEvent } from 'react';
import { dataCurta } from '@/components/liceu/comum';
import { pesoFalado } from '@/lib/bestiario/saude';
import type { Peso } from '@/lib/bestiario/tipos';
import { diasEntre } from '@/lib/temporal/ultima-vez';

const LARGURA = 300, ALTURA = 96, FOLGA = 10;

/**
 * O peso ao longo do tempo. A distância entre os pontos é a do calendário, e a escala vai do menor ao maior peso anotado. Só mostra:
 * não há faixa ideal, meta nem cor de alerta. A lista embaixo traz os mesmos números para quem não vê o traço.
 */
export function GraficoDoPeso({ pesos }: { /** O mais novo primeiro, como na ficha. */ pesos: readonly Peso[] }) {
  const [foco, setFoco] = useState<number | null>(null), dias = [...pesos].reverse();
  if (dias.length < 2) return null;
  const primeiro = dias[0], ultimo = dias[dias.length - 1], total = diasEntre(primeiro.dia, ultimo.dia) || 1, gramas = dias.map(item => item.gramas), menor = Math.min(...gramas), maior = Math.max(...gramas);
  const pontos = dias.map(item => ({
    x: diasEntre(primeiro.dia, item.dia) / total * LARGURA,
    y: maior === menor ? ALTURA / 2 : FOLGA + (maior - item.gramas) / (maior - menor) * (ALTURA - 2 * FOLGA),
  }));
  const atual = dias[foco ?? dias.length - 1], ponto = pontos[foco ?? dias.length - 1];
  const ler = (evento: PointerEvent<HTMLDivElement>) => {
    const caixa = evento.currentTarget.getBoundingClientRect();
    if (caixa.width <= 0) return;
    const x = (evento.clientX - caixa.left) / caixa.width * LARGURA;
    setFoco(pontos.reduce((perto, item, indice) => Math.abs(item.x - x) < Math.abs(pontos[perto].x - x) ? indice : perto, 0));
  };
  const soltar = () => setFoco(null);
  return <div className="bestiario-grafico">
    <div className="bestiario-grafico-cabeca"><strong>{pesoFalado(atual.gramas)}</strong><small>{dataCurta(atual.dia)}</small></div>
    <div className="bestiario-grafico-area" onPointerMove={ler} onPointerDown={ler} onPointerLeave={soltar} onPointerCancel={soltar} style={{ '--x': `${ponto.x / LARGURA * 100}%`, '--y': `${ponto.y / ALTURA * 100}%` } as CSSProperties}>
      <svg viewBox={`0 0 ${LARGURA} ${ALTURA}`} role="img" aria-label={`Peso de ${dataCurta(primeiro.dia)} a ${dataCurta(ultimo.dia)}: começou em ${pesoFalado(primeiro.gramas)} e o último é ${pesoFalado(ultimo.gramas)}. Entre ${pesoFalado(menor)} e ${pesoFalado(maior)}.`} focusable="false">
        <polyline points={pontos.map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ')} />
        {dias.length <= 24 && pontos.map(({ x, y }, indice) => <circle key={dias[indice].id} cx={x} cy={y} r="3" />)}
      </svg>
      <i aria-hidden="true" data-foco={foco !== null || undefined} />
    </div>
    <div className="bestiario-grafico-pe" aria-hidden="true"><span>{dataCurta(primeiro.dia)}<b>{pesoFalado(primeiro.gramas)}</b></span><span>{dataCurta(ultimo.dia)}<b>{pesoFalado(ultimo.gramas)}</b></span></div>
  </div>;
}
