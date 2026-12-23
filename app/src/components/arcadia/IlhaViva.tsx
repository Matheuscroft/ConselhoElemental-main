import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react';
import { PecaViva, useGiro } from '@/components/foco/PecaViva';
import { LUGARES, PASSO, giroAte, lugarDaSubarea, lugarNaFrente, type LugarDaIlha } from '@/lib/arcadia/lugares';
import type { SubareaDoLazer } from '@/lib/arcadia/tipos';
import { useSemana } from './Semana';
import '@/components/foco/palco-do-tempo.css';
import './ilha-viva.css';

const ILHA = () => import('./ilha-cena').then(modulo => modulo.montarIlha);
/** O dedo acerta um canto a até esta distância, em pixels. */
const ALCANCE = 62;
const agora = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };

/**
 * A ilha da Arcádia em 3D. Arrastar gira; tocar num canto escolhe o que foi, e ele vem para a frente. As lanternas de cima acendem nos
 * dias da semana com lazer. Decorativa para leitores de tela: os seis botões e a semana da página dizem tudo.
 */
export function IlhaViva({ escolhido, aoEscolher, rajadas }: { escolhido?: SubareaDoLazer; aoEscolher: (subarea?: SubareaDoLazer) => void; /** Mudou o número, os vaga-lumes sobem. */ rajadas: number }) {
  const palco = useRef<HTMLDivElement>(null), lugares = useRef<Record<string, { x: number; y: number; frente: number }>>({});
  const semana = useSemana(), chave = semana.dias.map(dia => dia.lazer ? 1 : 0).join(''), [hora, setHora] = useState(agora);
  useEffect(() => { const relogio = setInterval(() => setHora(agora()), 5 * 60_000); return () => clearInterval(relogio); }, []);
  const canto = escolhido && lugarDaSubarea(escolhido);
  const tocar = (evento: MouseEvent<HTMLElement>) => {
    const caixa = evento.currentTarget.getBoundingClientRect(), x = evento.clientX - caixa.left, y = evento.clientY - caixa.top;
    let perto: LugarDaIlha | undefined, melhor = ALCANCE;
    // Entre dois cantos na mesma direção, vale o da frente.
    for (const { id } of LUGARES) { const la = lugares.current[id]; if (!la) continue; const longe = Math.hypot(la.x - x, la.y - y) - la.frente * 9; if (longe < melhor) { melhor = longe; perto = id; } }
    const achado = LUGARES.find(lugar => lugar.id === perto);
    aoEscolher(achado && achado.subarea !== escolhido ? achado.subarea : undefined);
  };
  const { giro, maos, girar } = useGiro(tocar, PASSO, alvo => { if (escolhido) aoEscolher(lugarNaFrente(alvo).subarea); });
  const id = canto?.id;
  useEffect(() => { if (id) girar(onde => giroAte(id, onde)); }, [id, girar]);
  const ilha = useMemo(() => ({ dias: [...chave].map(dia => dia === '1'), hoje: (new Date().getDay() + 6) % 7, escolhido: id, hora, lugares }), [chave, id, hora]);
  return <div className="arc-palco tp-palco" data-embutido="">
    <div className="tp-peca"><PecaViva carregar={ILHA} elemento="agua" fracao={0} correndo palco={palco} giro={giro} ilha={ilha} rajada={{ n: rajadas, forca: 1 }}
      simples={<div className="arc-simples"><img src={canto ? `/arcadia/lugar-${canto.id}.webp` : '/painel/arcadia.webp'} data-canto={canto ? '' : undefined} alt="" /></div>} /></div>
    <div ref={palco} className="tp-lugar"><button type="button" tabIndex={-1} aria-hidden="true" {...maos} /></div>
    <p className="arc-legenda" aria-hidden="true">{canto ? canto.cena : 'Toque num canto da ilha'}</p>
  </div>;
}
