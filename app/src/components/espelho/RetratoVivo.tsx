import { useRef, type PointerEvent } from 'react';
import { PecaViva, type Montar } from '@/components/foco/PecaViva';
import { RETRATOS, RETRATOS_3D, enquadrar } from '@/lib/espelho/rosto';
import type { AssuntoDaFoto } from '@/lib/espelho/progresso';
import type { ComDetalhes } from '@/lib/personagem/retrato';
import type { Dedo } from './vidro';
import { useRetrato } from '@/components/personagem/useRetrato';
import { RostoParado } from './RostoParado';
import { chaveDoRosto, useMeuRosto } from './useMeuRosto';
import '@/components/foco/palco-do-tempo.css';

const CARREGAR = new Map<string, () => Promise<Montar>>();
function carregarCom(mago: ComDetalhes) {
  const chave = chaveDoRosto(mago), ja = CARREGAR.get(chave); if (ja) return ja;
  const novo = (): Promise<Montar> => Promise.all([import('./retrato-cena'), import('./rosto-vivo')]).then(([cena, { trazerRosto }]) => canvas => cena.montarRetrato(canvas, trazerRosto(mago)));
  CARREGAR.set(chave, novo); return novo;
}
/** Sem a pessoa em 3D, o exemplo da barba é o do retrato pronto com barba, seja quem for. */
const COM_BARBA: ComDetalhes = { forma: 'masculino', elemento: 'fogo', chapeu: false, barba: true };

/** O exemplo de como se encaixar na moldura: o rosto do personagem, vivo, no enquadramento do assunto. O olhar segue o dedo. */
export function RetratoVivo({ assunto }: { assunto: AssuntoDaFoto }) {
  const meu = useMeuRosto(), palco = useRef<HTMLDivElement>(null), toque = useRef<Dedo | null>(null);
  const quem = assunto.id === 'barba' && !meu.detalhes ? COM_BARBA : meu, retrato = useRetrato(quem, 'perto'), { cx, cy, rx, ry } = assunto.moldura;
  const q = enquadrar((retrato ? RETRATOS_3D : RETRATOS)[quem.forma], assunto.id);
  const seguir = (e: PointerEvent<HTMLElement>) => { const r = e.currentTarget.getBoundingClientRect(); toque.current = { x: (e.clientX - r.left) / r.width * 2 - 1, y: 1 - (e.clientY - r.top) / r.height * 2 }; }, soltar = () => { toque.current = null; };
  return <div ref={palco} className="espelho-quadro ft-vazia" onPointerDown={seguir} onPointerMove={seguir} onPointerUp={soltar} onPointerLeave={soltar} onPointerCancel={soltar}>
    <PecaViva key={chaveDoRosto(quem)} carregar={carregarCom(quem)} elemento="terra" fracao={0} correndo objeto={assunto.id} toque={toque} palco={palco}
      simples={<span className="ft-parado" style={{ blockSize: `${200 / q.meia}%`, insetInlineStart: `${50 - q.x / q.meia / 1.5 * 100}%`, insetBlockStart: `${50 + q.y / q.meia * 50}%` }}><RostoParado mago={quem} /></span>} />
    <svg viewBox="0 0 300 400" aria-hidden="true"><path className="ft-fora" fillRule="evenodd" d={`M0 0h300v400H0Z M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`} /><ellipse cx={cx} cy={cy} rx={rx} ry={ry} /></svg>
    <span className="ft-rotulo" data-lado="meio">Exemplo</span>
  </div>;
}
