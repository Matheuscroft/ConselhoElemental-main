/** O talismã que a pessoa está montando: a forma vem do material, com a cor e o sinal que ela escolheu. Só desenho. */
import { useId, type CSSProperties, type ReactNode } from 'react';
import { CORES_DO_TALISMA, QUADRADO_DE_NUMEROS } from '@/lib/altar/guias/talismas';

/** O contorno de cada peça: o mesmo caminho recebe a cor e, por cima, a luz. */
const CORPO: Record<string, string> = {
  papel: 'M34 52h172v136H34z', pano: 'M88 82c-38 26-58 58-52 92 8 36 160 36 168 0 6-34-14-66-52-92l16-44c-16 14-24 8-48 0-24 8-32 14-48 0z', barro: 'M120 44a84 84 0 1 0 .1 0z',
  madeira: 'M120 34a88 88 0 1 0 .1 0z', metal: 'M120 54a80 80 0 1 0 .1 0z', pedra: 'M46 90c24-46 108-52 142-8 28 36 20 94-24 116-46 22-112 12-130-26-12-24-4-54 12-82z', fio: 'M62 88h116v116H62z',
};
const FORMAS: Record<string, { classe: string; antes?: ReactNode; depois?: ReactNode }> = {
  papel: { classe: 'talisma-papel', depois: <><path className="talisma-dobra" d="M34 52l86 58 86-58M34 188l62-62M206 188l-62-62" /><path className="talisma-linha" d="M34 172q86 8 172 0" /><circle className="talisma-no" cx={172} cy={175} r={8} /></> },
  pano: { classe: 'talisma-cor', depois: <><path className="talisma-prega" d="M104 92l-10-34M120 92V54M136 92l10-34M100 100q-22 20-30 44M140 100q22 20 30 44" /><path className="talisma-linha" d="M88 82q32 10 64 0M88 90q32 10 64 0" /><circle className="talisma-no" cx={128} cy={90} r={8} /></> },
  barro: { classe: 'talisma-barro', antes: <path className="talisma-linha" d="M120 60C96 24 70 16 60 8M120 60c24-36 50-44 60-52" />, depois: <circle className="talisma-furo" cx={120} cy={62} r={7} /> },
  madeira: { classe: 'talisma-casca', depois: <><circle className="talisma-madeira" cx={120} cy={122} r={78} />{[70, 61, 52].map(r => <circle key={r} className="talisma-anel" cx={120} cy={122} r={r} />)}</> },
  metal: { classe: 'talisma-metal', antes: <><path className="talisma-linha" d="M120 44C96 18 74 12 62 6M120 44c24-26 46-32 58-38" /><circle className="talisma-argola" cx={120} cy={48} r={12} /></>, depois: <circle className="talisma-anel" cx={120} cy={134} r={68} /> },
  pedra: { classe: 'talisma-pedra' },
  fio: { classe: 'talisma-papel', antes: <><path className="talisma-tranca" d="M14 62c64-36 148-36 212 0" /><path className="talisma-fios" d="M14 62c64-36 148-36 212 0" />{[[62, 42], [120, 35], [178, 42]].map(([cx, cy]) => <circle key={cx} className="talisma-no" cx={cx} cy={cy} r={13} />)}</> },
};
/** Onde o sinal cai em cada forma: centro e tamanho. */
const LUGAR: Record<string, readonly [number, number, number]> = { papel: [120, 116, 40], pano: [120, 146, 38], barro: [120, 134, 46], madeira: [120, 122, 44], metal: [120, 134, 46], pedra: [118, 134, 46], fio: [120, 146, 42] };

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
  const [x, y, r] = LUGAR[material] ?? LUGAR.papel, tinta = CORES_DO_TALISMA.find(item => item.id === cor)?.cor ?? CORES_DO_TALISMA[0].cor, forma = FORMAS[material] ?? FORMAS.papel, corpo = CORPO[material] ?? CORPO.papel, id = useId();
  return <svg className="talisma-desenho" data-material={material} viewBox="0 0 240 224" role="img" aria-label={rotulo} style={{ '--tinta': tinta } as CSSProperties}>
    <defs><linearGradient id={`${id}l`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fff" stopOpacity=".5" /><stop offset=".45" stopColor="#fff" stopOpacity="0" /><stop offset="1" stopColor="#2a0c40" stopOpacity=".42" /></linearGradient></defs>
    <g className="talisma-peca">{forma.antes}<path className={forma.classe} d={corpo} />{forma.depois}<path fill={`url(#${id}l)`} d={corpo} /></g>
    <g className="talisma-sinal" transform={`translate(${x} ${y}) scale(${r / 44})`}><Sinal id={sinal} letras={letras} /></g>
  </svg>;
}
