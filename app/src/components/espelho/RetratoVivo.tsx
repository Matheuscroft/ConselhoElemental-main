import { useRef, type PointerEvent } from 'react';
import { PecaViva, type Montar } from '@/components/foco/PecaViva';
import { enderecoDoRosto, enquadrar } from '@/lib/espelho/rosto';
import type { AssuntoDaFoto } from '@/lib/espelho/progresso';
import type { Forma } from '@/lib/personagem/personagem';
import type { Dedo } from './vidro';
import { useMeuRosto } from './useMeuRosto';
import '@/components/foco/palco-do-tempo.css';

const trazer = (forma: Forma, barba: boolean): (() => Promise<Montar>) => () => Promise.all([import('./retrato-cena'), import('./rosto-vivo').then(modulo => modulo.trazerRosto(forma, barba))]).then(([cena, foto]) => canvas => foto && cena.montarRetrato(canvas, foto, forma));
const CARREGAR = { feminino: trazer('feminino', false), masculino: trazer('masculino', false), barba: trazer('masculino', true) };

/** O exemplo de como se encaixar na moldura: o rosto do personagem, vivo, no enquadramento do assunto. O olhar segue o dedo. */
export function RetratoVivo({ assunto }: { assunto: AssuntoDaFoto }) {
  const meu = useMeuRosto(), palco = useRef<HTMLDivElement>(null), toque = useRef<Dedo | null>(null);
  const comBarba = assunto.id === 'barba' || (meu.barba && meu.forma === 'masculino'), forma = comBarba ? 'masculino' : meu.forma, { cx, cy, rx, ry } = assunto.moldura, q = enquadrar(forma, assunto.id);
  const seguir = (e: PointerEvent<HTMLElement>) => { const r = e.currentTarget.getBoundingClientRect(); toque.current = { x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2 }; }, soltar = () => { toque.current = null; };
  return <div ref={palco} className="espelho-quadro ft-vazia" onPointerDown={seguir} onPointerMove={seguir} onPointerUp={soltar} onPointerLeave={soltar} onPointerCancel={soltar}>
    <PecaViva key={comBarba ? 'barba' : forma} carregar={CARREGAR[comBarba ? 'barba' : forma]} elemento="terra" fracao={0} correndo objeto={assunto.id} toque={toque} palco={palco}
      simples={<span className="ft-parado" style={{ blockSize: `${200 / q.meia}%`, insetInlineStart: `${50 - q.x / q.meia / 1.5 * 100}%`, insetBlockStart: `${50 + q.y / q.meia * 50}%` }}><img src={enderecoDoRosto(forma)} alt="" />{comBarba && <img src={enderecoDoRosto('barba')} alt="" />}</span>} />
    <svg viewBox="0 0 300 400" aria-hidden="true"><path className="ft-fora" fillRule="evenodd" d={`M0 0h300v400H0Z M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`} /><ellipse cx={cx} cy={cy} rx={rx} ry={ry} /></svg>
    <span className="ft-rotulo" data-lado="meio">Exemplo</span>
  </div>;
}
