/** O talismã que a pessoa está montando: a forma vem do material, com a cor e o sinal que ela escolheu. Só desenho. */
import type { CSSProperties, ReactNode } from 'react';
import { CORES_DO_TALISMA, QUADRADO_DE_NUMEROS } from '@/lib/altar/guias/talismas';

const FORMAS: Record<string, ReactNode> = {
  papel: <><path className="talisma-corpo" d="M52 74h136v112H52z" /><path className="talisma-dobra" d="M52 74l68 44 68-44M52 186l50-52M188 186l-50-52" /><path className="talisma-linha" d="M120 74v112M52 172h136" /></>,
  pano: <><path className="talisma-cor" d="M90 78c-34 26-52 58-46 90 6 30 146 30 152 0 6-32-12-64-46-90z" /><path className="talisma-cor" d="M84 40c14 12 22 8 36 0 14 8 22 12 36 0l-14 38H98z" /><path className="talisma-linha" d="M94 78h52M94 85h52" /></>,
  barro: <><path className="talisma-linha" d="M120 52C96 20 70 14 60 8M120 52c24-32 50-38 60-44" /><circle className="talisma-barro" cx={120} cy={126} r={78} /><circle className="talisma-furo" cx={120} cy={62} r={7} /></>,
  madeira: <><circle className="talisma-casca" cx={120} cy={122} r={82} /><circle className="talisma-madeira" cx={120} cy={122} r={72} /><circle className="talisma-anel" cx={120} cy={122} r={63} /><circle className="talisma-anel" cx={120} cy={122} r={56} /></>,
  metal: <><path className="talisma-linha" d="M120 44C96 18 74 12 62 6M120 44c24-26 46-32 58-38" /><circle className="talisma-argola" cx={120} cy={48} r={12} /><circle className="talisma-metal" cx={120} cy={130} r={74} /><circle className="talisma-anel" cx={120} cy={130} r={64} /></>,
  pedra: <path className="talisma-pedra" d="M58 92c22-40 96-46 126-8 24 32 18 84-20 104-40 20-98 10-116-24-10-20-4-48 10-72z" />,
  fio: <><path className="talisma-tranca" d="M20 60c60-34 140-34 200 0" /><circle className="talisma-no" cx={62} cy={42} r={12} /><circle className="talisma-no" cx={120} cy={34} r={12} /><circle className="talisma-no" cx={178} cy={42} r={12} /><path className="talisma-corpo" d="M66 82h108v108H66z" /></>,
};
/** Onde o sinal cai em cada forma: centro e tamanho. */
const LUGAR: Record<string, readonly [number, number, number]> = { papel: [120, 130, 38], pano: [120, 138, 38], barro: [120, 134, 44], madeira: [120, 122, 42], metal: [120, 130, 44], pedra: [120, 132, 42], fio: [120, 136, 40] };

const ESPIRAL = Array.from({ length: 61 }, (_, i) => { const a = i / 60 * Math.PI * 5, r = 4 + i / 60 * 40; return `${i ? 'L' : 'M'}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`; }).join('');
function Sinal({ id, letras }: { id: string; letras: string }) {
  if (id === 'circulo') return <><circle r={40} /><circle className="talisma-ponto" r={5} /></>;
  if (id === 'espiral') return <path d={ESPIRAL} />;
  if (id === 'sol') return <><circle r={18} />{Array.from({ length: 8 }, (_, i) => <path key={i} d="M0-27V-42" transform={`rotate(${i * 45})`} />)}</>;
  if (id === 'lua') return <path d="M14-38A40 40 0 1 0 38 14 32 32 0 0 1 14-38z" />;
  if (id === 'numeros') return <><path d="M-42-42H42V42H-42zM-14-42V42M14-42V42M-42-14H42M-42 14H42" />{QUADRADO_DE_NUMEROS.flatMap((linha, y) => linha.map((n, x) => <text key={n} x={(x - 1) * 28} y={(y - 1) * 28 + 7} fontSize={20}>{n}</text>))}</>;
  if (id === 'letras') return <text y={16} fontSize={letras.length > 2 ? 36 : 48}>{letras || 'A B'}</text>;
  return <path strokeDasharray="7 9" d="M-34-26C-14-52 24-46 36-20 46 8 20 40-6 36-36 34-50 4-34-26z" />;
}

export function DesenhoDoTalisma({ material, cor, sinal, letras, rotulo }: { material: string; cor: string; sinal: string; letras: string; rotulo: string }) {
  const [x, y, r] = LUGAR[material] ?? LUGAR.papel, tinta = CORES_DO_TALISMA.find(item => item.id === cor)?.cor ?? CORES_DO_TALISMA[0].cor;
  return <svg className="talisma-desenho" data-material={material} viewBox="0 0 240 240" role="img" aria-label={rotulo} style={{ '--tinta': tinta } as CSSProperties}>
    {FORMAS[material] ?? FORMAS.papel}
    <g className="talisma-sinal" transform={`translate(${x} ${y}) scale(${r / 44})`}><Sinal id={sinal} letras={letras} /></g>
  </svg>;
}
