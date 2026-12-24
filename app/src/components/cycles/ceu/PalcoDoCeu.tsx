import { useState, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject } from 'react';
import { RotateCcw } from 'lucide-react';
import { DicaDeGesto, useDicaDeGesto } from '@/components/ui/DicaDeGesto';
import { PecaViva, type Montar } from '@/components/foco/PecaViva';
import type { CeuEmCena } from '@/components/foco/cena-comum';

export type Ponto = { x: number; y: number };
type Mao = (e: PointerEvent<HTMLElement>) => void;
export interface Maos { onPointerDown: Mao; onPointerMove: Mao; onPointerUp: Mao; onPointerCancel: Mao }

/**
 * O palco dos instrumentos do céu: a cena, a superfície do dedo, o controle deslizante preso ao Sol, o botão que volta para agora e, do outro lado,
 * o que muda o jeito de ver (`modo`). A cena é irmã do palco para o céu dela subir por trás do cabeçalho. Quem chama decide o que arrastar, tocar e teclar significam.
 */
export function PalcoDoCeu({ carregar, simples, ceu, palco, alca, vista, rajada, maos, teclas, rotulo, ate, valor, dito, dicas, viajando, aoVoltar, modo, children }: {
  readonly carregar: () => Promise<Montar>; readonly simples: ReactNode; readonly ceu: CeuEmCena; readonly palco: RefObject<HTMLDivElement | null>; readonly alca: RefObject<HTMLDivElement | null>; /** O palco inteiro, para a página rolar até ele. */ readonly vista?: RefObject<HTMLDivElement | null>; readonly rajada?: { n: number; forca: number };
  /** `noControle` diz se o dedo pegou o Sol. */ readonly maos: (noControle: boolean) => Maos; readonly teclas: (e: KeyboardEvent) => void;
  /** O controle, para quem ouve a tela: o nome, o maior valor, o de agora e o que ele quer dizer. */ readonly rotulo: string; readonly ate: number; readonly valor: number; readonly dito: string;
  /** Os convites dos gestos, um de cada vez e uma vez por abertura do app: "arraste para girar o ano" e, feito esse, "toque na ilha". */ readonly dicas: readonly [string, string];
  readonly viajando: boolean; readonly aoVoltar: () => void;
  /** Um botão redondo no canto: o ícone, o que ele faz e se está ligado. */ readonly modo: { readonly icone: ReactNode; readonly nome: string; readonly ligado: boolean; readonly aoTocar: () => void }; readonly children?: ReactNode;
}) {
  const [mexeu, setMexeu] = useState(false), primeira = useDicaDeGesto(dicas[0]), segunda = useDicaDeGesto(dicas[1], mexeu);
  const pegar = () => { if (primeira.visivel) { primeira.esconder(); setMexeu(true); } else if (segunda.visivel) segunda.esconder(); };
  return <>
    <div className="lv-peca"><PecaViva carregar={carregar} simples={simples} elemento="agua" fracao={0} correndo palco={palco} ceu={ceu} rajada={rajada} /></div>
    <div ref={vista} className="lv-palco" data-viajando={viajando || undefined} onPointerDown={pegar}>
      <div ref={palco} className="lv-lugar" aria-hidden="true" {...maos(false)} />
      <div ref={alca} className="lv-alca" role="slider" tabIndex={0} aria-label={rotulo} aria-valuemin={1} aria-valuemax={ate} aria-valuenow={valor} aria-valuetext={dito} onKeyDown={teclas} {...maos(true)}><i /></div>
      {children}
      {primeira.visivel && !viajando ? <DicaDeGesto texto={dicas[0]} className="lv-dica" /> : segunda.visivel ? <DicaDeGesto key="segunda" texto={dicas[1]} className="lv-dica" /> : null}
      <button type="button" className="lv-modo" aria-pressed={modo.ligado} aria-label={modo.nome} title={modo.nome} onClick={modo.aoTocar}>{modo.icone}</button>
      <button type="button" className="lv-agora" onClick={aoVoltar} disabled={!viajando} aria-hidden={!viajando || undefined}><RotateCcw size={16} aria-hidden="true" />Agora</button>
    </div>
  </>;
}
