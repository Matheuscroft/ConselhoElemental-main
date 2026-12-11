import { useState, type ReactNode } from 'react';
import type { ArcanoMenor, Carta, NaipeId } from '@/lib/oraculo/cartas';
import { imagemDaCarta } from './imagem';
import './carta.css';

/** Os sinais dos quatro naipes, em caixa de 24. */
const SINAIS: Record<NaipeId, ReactNode> = {
  paus: <><path d="M12 22V3.5" /><path d="M12 9c-2.6 0-4.2-1.4-4.4-4 2.6.1 4.2 1.500 4.400 4Z" /><path d="M12 14.500c2.600 0 4.200-1.400 4.400-4-2.600.1-4.200 1.500-4.400 4Z" /></>,
  copas: <><path d="M5.500 3.500h13c0 5.500-2.400 9-6.500 9s-6.500-3.500-6.500-9Z" /><path d="M12 12.500v6.500" /><path d="M7.500 21c1-1.400 2.500-2 4.500-2s3.500.6 4.500 2Z" /></>,
  espadas: <><path d="M12 2l1.800 2.600V15h-3.600V4.600Z" /><path d="M7 15h10" /><path d="M12 15v5" /><circle cx="12" cy="21" r="1" /></>,
  ouros: <><circle cx="12" cy="12" r="9.500" /><path d="M12 4.800l4.230 13.020L5.150 9.780h13.700L7.770 17.820Z" /></>,
};
export function SinalDoNaipe({ naipe, tamanho = 24 }: { naipe: NaipeId; tamanho?: number }) {
  return <svg className="orac-sinal" data-naipe={naipe} width={tamanho} height={tamanho} viewBox="0 0 24 24" aria-hidden="true">{SINAIS[naipe]}</svg>;
}

const ROMANOS: ReadonlyArray<readonly [number, string]> = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
const romano = (numero: number): string => {
  if (!numero) return '0';
  let resto = numero, texto = '';
  for (const [valor, letra] of ROMANOS) while (resto >= valor) { texto += letra; resto -= valor; }
  return texto;
};

/** Os sinais de 1 a 10 na disposição dos baralhos antigos: colunas 1, 2 e 3, altura de 0 a 1. */
const E = 22, M = 42, D = 62;
const PIPS: ReadonlyArray<ReadonlyArray<readonly [number, number]>> = [
  [[M, .5]],
  [[M, .2], [M, .8]],
  [[M, .1], [M, .5], [M, .9]],
  [[E, .15], [D, .15], [E, .85], [D, .85]],
  [[E, .1], [D, .1], [M, .5], [E, .9], [D, .9]],
  [[E, .1], [D, .1], [E, .5], [D, .5], [E, .9], [D, .9]],
  [[E, .1], [D, .1], [M, .3], [E, .5], [D, .5], [E, .9], [D, .9]],
  [[E, .05], [D, .05], [E, .35], [D, .35], [E, .65], [D, .65], [E, .95], [D, .95]],
  [[E, .05], [D, .05], [E, .35], [D, .35], [M, .5], [E, .65], [D, .65], [E, .95], [D, .95]],
  [[E, .05], [D, .05], [M, .2], [E, .35], [D, .35], [E, .65], [D, .65], [M, .8], [E, .95], [D, .95]],
];

/** Em unidades do desenho (84 de largura), não em pixels da página: a letra cresce e encolhe com a carta. */
const LETRA = { numero: 25, figura: 11, nome: 7.5 } as const;

function Menor({ carta }: { carta: ArcanoMenor }) {
  if (carta.figura) return <>
    <g transform="translate(20 34) scale(1.830)">{SINAIS[carta.naipe]}</g>
    <text className="orac-face-figura" fontSize={LETRA.figura} x="42" y="104">{carta.nome.split(' ')[0]}</text>
  </>;
  const pips = PIPS[carta.numero - 1], lado = carta.numero === 1 ? 46 : carta.numero < 4 ? 26 : 18;
  return <>{pips.map(([x, altura]) => {
    const y = 26 + altura * 84;
    return <g key={`${x}-${altura}`} transform={`translate(${x - lado / 2} ${y - lado / 2 + (carta.numero === 1 ? 4 : 0)}) scale(${lado / 24})`}>{SINAIS[carta.naipe]}</g>;
  })}</>;
}

/** A carta desenhada pelo app: aparece quando a imagem não carrega, como na primeira vez sem internet. */
function FaceDesenhada({ carta, invertida }: { carta: Carta; invertida: boolean }) {
  return <svg className="orac-face" data-naipe={carta.tipo === 'menor' ? carta.naipe : 'maior'} data-invertida={invertida ? '' : undefined} viewBox="0 0 84 144" aria-hidden="true">
    <rect className="orac-face-papel" x=".75" y=".75" width="82.500" height="142.500" rx="7" />
    <rect className="orac-face-fio" x="5" y="5" width="74" height="134" rx="4" />
    {carta.tipo === 'maior' ? <>
      <path className="orac-face-arco" d="M14 110V48a28 28 0 0 1 56 0v62" />
      <text className="orac-face-numero" fontSize={LETRA.numero} x="42" y="82" textLength={romano(carta.numero).length > 3 ? 44 : undefined} lengthAdjust="spacingAndGlyphs">{romano(carta.numero)}</text>
    </> : <Menor carta={carta} />}
    <path className="orac-face-fio" d="M5 121h74" />
    <text className="orac-face-nome" fontSize={LETRA.nome} x="42" y="133" textLength={carta.nome.length > 13 ? 68 : undefined} lengthAdjust="spacingAndGlyphs">{carta.nome}</text>
  </svg>;
}

/**
 * A face da carta: a arte de 1909 (ADR-014), em `public/oraculo`, com o ID da carta como nome do arquivo. É decorativa:
 * o nome em português está sempre em texto ao lado ou no rótulo do botão. `grande` é a da ficha.
 */
export function FrenteDaCarta({ carta, invertida = false, grande = false }: { carta: Carta; invertida?: boolean; grande?: boolean }) {
  const [falhou, setFalhou] = useState('');
  if (falhou === carta.id) return <FaceDesenhada carta={carta} invertida={invertida} />;
  return <img className="orac-foto" src={imagemDaCarta(carta.id, grande)} data-invertida={invertida ? '' : undefined} alt="" width={grande ? 490 : 210} height={grande ? 840 : 360}
    loading="lazy" decoding="async" draggable={false} onError={() => setFalhou(carta.id)} />;
}

/** O verso, igual para todas: o que está fechado não dá pista nenhuma. O desenho vem do CSS, para o leque ser leve. */
export function VersoDaCarta() {
  return <span className="orac-verso" aria-hidden="true" />;
}
