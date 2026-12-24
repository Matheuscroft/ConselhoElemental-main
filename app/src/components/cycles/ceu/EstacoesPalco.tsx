import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from 'react';
import { Moon, Sun } from 'lucide-react';
import type { CeuEmCena } from '@/components/foco/cena-comum';
import { vibrarDeLeve } from '@/lib/audio';
import { DIA_MS } from '@/lib/temporal/ciclo-lunar';
import { ANO_MS, instanteDoSol, longitudeDa, longitudeDoSol } from '@/lib/temporal/ciclo-do-ano';
import { ESTACOES } from './estacao-no-dia';
import { INCLINA, MEIO, RODA_DE, RODA_Y0, escalaDaIlha, grausPorPixel } from './estacoes-medidas';
import { PalcoDoCeu, type Ponto } from './PalcoDoCeu';
import type { Viagem } from './useViagemNoTempo';

const carregar = () => import('./estacoes-cena').then(modulo => modulo.montarEstacoes);
/** O que responde ao toque na ilha, além da árvore e das joias. Acender a lanterna faz anoitecer. */
const TOCAVEIS = ['lanterna', 'lago', 'canto', 'balanco'] as const;
interface Gesto { de: number; grau: number; somado: number; x: number; y: number; ritmo: number; quando: number; andou: boolean }

/** Sem WebGL: a pintura da estação, com o Sol no mesmo lugar em que a cena o poria. */
function EstacaoSimples({ indice, mostrado, viagemRef, palcoRef, alcaRef }: { readonly indice: number; readonly mostrado: number; readonly viagemRef: Viagem['viagem']; readonly palcoRef: RefObject<HTMLElement | null>; readonly alcaRef: RefObject<HTMLElement | null> }) {
  useEffect(() => {
    viagemRef.current.agora = mostrado;
    const p = palcoRef.current, a = alcaRef.current; if (!p || !a) return;
    const baixo = (MEIO - RODA_Y0 - .055) * Math.cos(INCLINA) + (RODA_DE + .02) * Math.sin(INCLINA);
    a.dataset.simples = ''; a.style.translate = `${p.clientWidth / 2}px ${p.clientHeight / 2 + baixo * escalaDaIlha(p.clientWidth, p.clientHeight)}px`;
  }, [mostrado, viagemRef, palcoRef, alcaRef]);
  return <div className="est-simples"><img key={indice} src={ESTACOES[indice].imagem} alt="" /></div>;
}

/**
 * A ilha das Estações. Arrastar para os lados gira a roda do ano e a ilha atravessa as estações junto; tocar numa joia vai ao primeiro dia da estação dela;
 * tocar na árvore solta uma lufada de vento, e o lago, o balanço e a surpresa do canto também respondem. O Sol é um controle deslizante, com as setas do
 * teclado: uma semana por vez, ou uma estação com Page Up e Page Down.
 */
export function EstacoesPalco({ agora, sul, tempo, indice, dia, dias, dito, luz, escuro, aoTrocarLuz, aoVoltar, vista }: {
  readonly agora: number; readonly sul: boolean; readonly tempo: Viagem; /** A estação mostrada, o dia dela e quantos ela tem. */ readonly indice: number; readonly dia: number; readonly dias: number; readonly dito: string;
  /** Sem ela, cada estação vem na hora mais bonita dela. */ readonly luz?: CeuEmCena['luz']; readonly escuro: boolean; readonly aoTrocarLuz: () => void; readonly aoVoltar: () => void; readonly vista: RefObject<HTMLDivElement | null>;
}) {
  const { viagem, mostrado, viajando, irPara, arrastar } = tempo;
  const palco = useRef<HTMLDivElement>(null), alca = useRef<HTMLDivElement>(null), lugares = useRef<Record<string, Ponto>>({}), gesto = useRef<Gesto | null>(null), [vento, setVento] = useState({ n: 0, forca: 1 }), [toque, setToque] = useState({ n: 0, onde: '' });
  // `quando` faz a cena parada (movimento reduzido) desenhar de novo a cada mudança.
  const ceu = useMemo(() => ({ viagem, sul, lugares, alca, luz, toque, quando: mostrado }), [viagem, sul, luz, toque, mostrado]);
  const passo = () => { const p = palco.current!; return grausPorPixel(p.clientWidth, p.clientHeight); };

  const comecar = (e: PointerEvent<HTMLElement>) => { if (!e.button) gesto.current = { de: 0, grau: 0, somado: 0, x: e.clientX, y: e.clientY, ritmo: 0, quando: e.timeStamp, andou: false }; };
  const mover = (e: PointerEvent<HTMLElement>, noSol: boolean) => {
    const g = gesto.current; if (!g) return;
    if (!g.andou) {
      const dx = Math.abs(e.clientX - g.x), dy = Math.abs(e.clientY - g.y);
      if (noSol ? dx < 4 : dx < 8 || dy > dx) return;
      g.andou = true; g.de = viagem.current.agora; g.grau = longitudeDoSol(g.de); g.x = e.clientX; g.quando = e.timeStamp; e.currentTarget.setPointerCapture?.(e.pointerId);
      return;
    }
    // A roda anda com o dedo: puxar para a esquerda traz o que vem depois.
    const anda = (g.x - e.clientX) * passo(), levou = Math.max(1, e.timeStamp - g.quando), antes = Math.floor((g.grau + g.somado) / 30);
    g.somado += anda; g.x = e.clientX; g.ritmo = g.ritmo * .6 + anda / levou * .4; g.quando = e.timeStamp;
    if (Math.floor((g.grau + g.somado) / 30) !== antes) vibrarDeLeve();
    arrastar(instanteDoSol(g.de + g.somado / 360 * ANO_MS, g.grau + g.somado));
  };
  const tocar = (x: number, y: number, alto: number) => {
    const perto = (nome: string, raio: number) => { const l = lugares.current[nome]; return !!l && Math.hypot(l.x - x, l.y - y) < raio; };
    const joia = ESTACOES.findIndex((_, i) => perto(`estacao${i}`, 30)); if (joia >= 0) { irPara(instanteDoSol(mostrado, longitudeDa(joia, sul ? 'south' : 'north')) + 60_000); return; }
    const onde = TOCAVEIS.find(nome => perto(nome, nome === 'lanterna' ? 24 : 36)); if (!onde && y >= alto * .62) return;
    vibrarDeLeve();
    if (onde === 'lanterna') aoTrocarLuz(); else if (onde) setToque(({ n }) => ({ n: n + 1, onde })); else setVento(({ n }) => ({ n: n + 1, forca: 1 }));
  };
  const largar = (e: PointerEvent<HTMLElement>, cancelado = false) => {
    const g = gesto.current; gesto.current = null; if (!g) return;
    if (!g.andou) { if (!cancelado) { const r = palco.current!.getBoundingClientRect(); tocar(e.clientX - r.left, e.clientY - r.top, r.height); } return; }
    // Solta com embalo; perto do começo de uma estação, encaixa nele; perto de agora, volta para o relógio.
    let total = g.somado + (cancelado || e.timeStamp - g.quando > 90 ? 0 : Math.max(-55, Math.min(55, g.ritmo * 230)));
    const comeco = Math.round((g.grau + total) / 90) * 90 - g.grau, encaixa = Math.abs(comeco - total) < 3.5; if (encaixa) total = comeco;
    const quando = instanteDoSol(g.de + total / 360 * ANO_MS, g.grau + total) + (encaixa ? 60_000 : 0);
    irPara(Math.abs(quando - agora) < 2.5 * DIA_MS ? null : quando);
  };
  const maos = (noSol: boolean) => ({
    onPointerDown: comecar, onPointerMove: (e: PointerEvent<HTMLElement>) => mover(e, noSol),
    onPointerUp: (e: PointerEvent<HTMLElement>) => largar(e), onPointerCancel: (e: PointerEvent<HTMLElement>) => largar(e, true),
  });
  const teclas = (e: KeyboardEvent) => {
    const semana = ({ ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 } as Record<string, number>)[e.key], comeco = (n: number) => instanteDoSol(mostrado + n * 45 * DIA_MS, (n > 0 ? Math.floor(longitudeDoSol(mostrado + 60_000) / 90) + 1 : Math.ceil(longitudeDoSol(mostrado - DIA_MS) / 90) - 1) * 90) + 60_000;
    if (semana) irPara(mostrado + semana * 7 * DIA_MS);
    else if (e.key === 'PageUp') irPara(comeco(1));
    else if (e.key === 'PageDown') irPara(comeco(-1));
    else if (e.key === 'Home') irPara(null);
    else return;
    e.preventDefault();
  };
  return <PalcoDoCeu carregar={carregar} simples={<EstacaoSimples indice={indice} mostrado={mostrado} viagemRef={viagem} palcoRef={palco} alcaRef={alca} />} ceu={ceu} palco={palco} alca={alca} vista={vista} rajada={vento} maos={maos} teclas={teclas}
    dicas={['arraste para girar o ano', 'toque na ilha']} rotulo="Dia no ano" ate={dias} valor={dia} dito={dito} viajando={viajando} aoVoltar={aoVoltar}
    modo={{ icone: escuro ? <Sun size={20} aria-hidden="true" /> : <Moon size={20} aria-hidden="true" />, nome: 'Ver a ilha à noite', ligado: escuro, aoTocar: aoTrocarLuz }} />;
}
