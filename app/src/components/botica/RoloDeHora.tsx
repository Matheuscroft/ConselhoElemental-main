import { useCallback, useEffect, useRef } from 'react';
import './rolo-de-hora.css';

const ALTURA = 44;
const HORAS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTOS = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

function Coluna({ rotulo, unidade, itens, indice, aoEscolher }: { rotulo: string; unidade: string; itens: readonly string[]; indice: number; aoEscolher: (indice: number) => void }) {
  const trilho = useRef<HTMLDivElement>(null), pausa = useRef<ReturnType<typeof setTimeout>>(undefined), primeira = useRef(true);
  const arrasto = useRef<{ y: number; topo: number } | null>(null);
  const reduzido = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const atual = useRef(indice);
  useEffect(() => {
    atual.current = indice;
    const caixa = trilho.current;
    if (!caixa) return;
    if (Math.round(caixa.scrollTop / ALTURA) !== indice) caixa.scrollTo({ top: indice * ALTURA, behavior: primeira.current || reduzido() ? 'auto' : 'smooth' });
    primeira.current = false;
  }, [indice]);
  useEffect(() => () => clearTimeout(pausa.current), []);
  // Quando o rolo para, o cartão que ficou na faixa passa a valer.
  const assentar = useCallback(() => {
    const caixa = trilho.current;
    if (!caixa) return;
    const perto = Math.max(0, Math.min(itens.length - 1, Math.round(caixa.scrollTop / ALTURA)));
    if (perto !== atual.current) aoEscolher(perto);
  }, [itens.length, aoEscolher]);
  const aoRolar = () => { clearTimeout(pausa.current); if (!arrasto.current) pausa.current = setTimeout(assentar, 140); };
  const ir = (novo: number) => aoEscolher(Math.max(0, Math.min(itens.length - 1, novo)));
  const aoTecla = (event: React.KeyboardEvent) => {
    const passos: Record<string, () => number> = {
      ArrowUp: () => indice - 1, ArrowDown: () => indice + 1, PageUp: () => indice - 5, PageDown: () => indice + 5, Home: () => 0, End: () => itens.length - 1,
    };
    const passo = passos[event.key];
    if (!passo) return;
    event.preventDefault();
    ir(passo());
  };
  // Mouse: arrastar o rolo. No toque, a rolagem nativa já cuida.
  const aoPressionar = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || !trilho.current) return;
    arrasto.current = { y: event.clientY, topo: trilho.current.scrollTop };
    trilho.current.setPointerCapture(event.pointerId);
    trilho.current.dataset.arrastando = '';
  };
  const aoArrastar = (event: React.PointerEvent<HTMLDivElement>) => {
    if (arrasto.current && trilho.current) trilho.current.scrollTop = arrasto.current.topo - (event.clientY - arrasto.current.y);
  };
  const aoSoltar = () => {
    if (!arrasto.current || !trilho.current) return;
    arrasto.current = null;
    delete trilho.current.dataset.arrastando;
    assentar();
    trilho.current.scrollTo({ top: Math.round(trilho.current.scrollTop / ALTURA) * ALTURA, behavior: reduzido() ? 'auto' : 'smooth' });
  };
  return <div className="rolo-hora-coluna">
    <small aria-hidden="true">{unidade}</small>
    <div ref={trilho} className="rolo-hora-trilho" role="spinbutton" tabIndex={0} aria-label={rotulo} aria-orientation="vertical"
      aria-valuemin={0} aria-valuemax={itens.length - 1} aria-valuenow={indice} aria-valuetext={`${Number(itens[indice])} ${unidade}`}
      onScroll={aoRolar} onKeyDown={aoTecla} onPointerDown={aoPressionar} onPointerMove={aoArrastar} onPointerUp={aoSoltar} onPointerCancel={aoSoltar}>
      {itens.map((item, i) => <span key={item} className="rolo-hora-cartao" aria-hidden="true" data-atual={i === indice || undefined} onClick={() => ir(i)}>{item}</span>)}
    </div>
  </div>;
}

/**
 * Hora do dia num rolo vertical de cartões (horas e minutos) com encaixe.
 * Arraste, role, toque num cartão ou use as setas. `value` e `onChange` usam "HH:MM", como o campo de antes.
 */
export function RoloDeHora({ value, onChange, rotulo }: { value: string; onChange: (value: string) => void; rotulo: string }) {
  const valido = /^([01]\d|2[0-3]):([0-5]\d)$/.test(value);
  const [hora, minuto] = (valido ? value : '08:00').split(':');
  return <div className="rolo-hora" role="group" aria-label={`${rotulo}: ${valido ? value : 'sem horário'}`}>
    <Coluna rotulo={`${rotulo}, hora`} unidade="horas" itens={HORAS} indice={Number(hora)} aoEscolher={i => onChange(`${HORAS[i]}:${minuto}`)} />
    <b className="rolo-hora-ponto" aria-hidden="true">:</b>
    <Coluna rotulo={`${rotulo}, minuto`} unidade="minutos" itens={MINUTOS} indice={Number(minuto)} aoEscolher={i => onChange(`${hora}:${MINUTOS[i]}`)} />
  </div>;
}
