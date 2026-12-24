import { useCallback, useEffect, useMemo, useRef, type CSSProperties, type KeyboardEvent, type PointerEvent, type RefObject } from 'react';
import { ZoomIn, ZoomOut } from 'lucide-react';
import { LuaMini } from '@/components/temporal/celestial/LuaMini';
import { vibrarDeLeve } from '@/lib/audio';
import { CICLO_MS, DIA_MS, HORA_MS, diaDoCiclo, faseSeguinte, instanteDaVolta, ladoCurto, proximaFase, voltaEm } from '@/lib/temporal/ciclo-lunar';
import { LUGARES_DA_LUA, noDisco, type LugarDaLua } from '@/lib/temporal/lugares-da-lua';
import { FASES, INCLINA, RODA, escalaDaLua, quantoCresce } from './lua-medidas';
import { PalcoDoCeu, type Ponto } from './PalcoDoCeu';
import type { Viagem } from './useViagemNoTempo';

const carregar = () => import('./lua-cena').then(modulo => modulo.montarLua);
const GRAU = 180 / Math.PI, DEITADO = Math.sin(INCLINA);
/** Onde os nomes ficam enquanto a cena não os leva para o lugar deles naquele dia. */
const DE_FRENTE = { face: [0, 0], sol: [0, 0, 1] } as const;

interface Gesto { /** O dedo desceu num dos nomes: sem arrastar, quem responde é o botão dele. */ nome: boolean; roda: boolean; de: number; volta: number; somado: number; angulo: number; x: number; y: number; ritmo: number; quando: number; andou: boolean }

/** Sem WebGL: a Lua da folha de fases num aro desenhado, com o Sol no mesmo lugar em que a cena o poria. */
function LuaSimples({ mostrado, volta, sul, perto, viagemRef, palcoRef, alcaRef, nomesRef }: { readonly mostrado: number; readonly volta: number; readonly sul: boolean; readonly viagemRef: Viagem['viagem']; readonly palcoRef: RefObject<HTMLElement | null>; readonly alcaRef: RefObject<HTMLElement | null>; readonly nomesRef: RefObject<HTMLElement | null>; readonly perto: boolean }) {
  useEffect(() => {
    viagemRef.current.agora = mostrado;
    const p = palcoRef.current, a = alcaRef.current; if (!p || !a) return;
    nomesRef.current?.style.setProperty('--lua-raio', `${escalaDaLua(p.clientWidth, p.clientHeight) * quantoCresce(p.clientWidth, p.clientHeight) * .95}px`);
    const e = volta / GRAU, r = escalaDaLua(p.clientWidth, p.clientHeight) * RODA;
    a.dataset.simples = ''; a.toggleAttribute('data-longe', perto); a.style.translate = `${p.clientWidth / 2 + Math.sin(e) * (sul ? -1 : 1) * r}px ${p.clientHeight / 2 - Math.cos(e) * DEITADO * r}px`;
  }, [mostrado, volta, sul, perto, viagemRef, palcoRef, alcaRef, nomesRef]);
  return <div className="lv-simples" data-perto={perto || undefined}><i /><LuaMini volta={volta} sul={sul} /></div>;
}

/**
 * O instrumento da Lua. Puxar o Sol pelo aro, ou arrastar a cena para os lados, viaja no tempo; tocar numa das quatro fases vai para a
 * próxima vez que ela acontece; tocar na Lua a traz para perto, com o nome dos mares e das crateras. O Sol é também um controle deslizante, com as setas
 * do teclado: um dia por vez, ou uma fase com Page Up e Page Down.
 */
export function LuaPalco({ agora, sul, tempo, dito, perto, aoTrocarPerto, lugar, aoEscolher, vista }: {
  readonly agora: number; readonly sul: boolean; readonly tempo: Viagem; /** A fase e o dia mostrados, para quem ouve a tela. */ readonly dito: string;
  readonly perto: boolean; readonly aoTrocarPerto: () => void; /** O lugar da Lua escolhido, quando ela está perto. */ readonly lugar: LugarDaLua | null; readonly aoEscolher: (lugar: LugarDaLua | null) => void; readonly vista: RefObject<HTMLDivElement | null>;
}) {
  const { viagem, mostrado, viajando, irPara, arrastar } = tempo;
  const palco = useRef<HTMLDivElement>(null), alca = useRef<HTMLDivElement>(null), lugares = useRef<Record<string, Ponto>>({}), gesto = useRef<Gesto | null>(null), nomes = useRef<HTMLDivElement>(null);
  const volta = voltaEm(mostrado), lado = sul ? -1 : 1;
  // `quando` faz a cena parada (movimento reduzido) desenhar de novo a cada mudança.
  const ceu = useMemo(() => ({ viagem, sul, lugares, alca, perto, nomes, quando: mostrado }), [viagem, sul, perto, mostrado]);

  const noPalco = (e: PointerEvent): Ponto & { raio: number } => { const r = palco.current!.getBoundingClientRect(); return { x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2, raio: escalaDaLua(r.width, r.height) }; };
  const anguloEm = ({ x, y }: Ponto) => Math.atan2(x * lado, -y / DEITADO) * GRAU;

  const comecar = (e: PointerEvent<HTMLElement>, noSol: boolean, nome = false) => {
    if (e.button) return;
    const p = noPalco(e), longe = Math.hypot(p.x, p.y / DEITADO) / p.raio;
    gesto.current = { nome, roda: !perto && (noSol || (longe > 1.2 && longe < 1.85)), de: 0, volta: 0, somado: 0, angulo: anguloEm(p), x: e.clientX, y: e.clientY, ritmo: 0, quando: e.timeStamp, andou: false };
  };
  const mover = (e: PointerEvent<HTMLElement>, noSol: boolean) => {
    const g = gesto.current; if (!g) return;
    if (!g.andou) {
      const dx = Math.abs(e.clientX - g.x), dy = Math.abs(e.clientY - g.y);
      if (noSol ? Math.hypot(dx, dy) < 4 : dx < 8 || dy > dx) return;
      g.andou = true; if (lugar) aoEscolher(null); g.de = viagem.current.agora; g.volta = voltaEm(g.de); g.angulo = anguloEm(noPalco(e)); g.x = e.clientX; g.quando = e.timeStamp; e.currentTarget.setPointerCapture?.(e.pointerId);
      return;
    }
    const p = noPalco(e), angulo = anguloEm(p), passo = g.roda ? ladoCurto(angulo - g.angulo) : (e.clientX - g.x) / (p.raio * RODA) * GRAU * -lado, tempo = Math.max(1, e.timeStamp - g.quando);
    const antes = Math.floor((g.volta + g.somado) / 90); g.somado += passo; g.angulo = angulo; g.x = e.clientX; g.ritmo = g.ritmo * .6 + passo / tempo * .4; g.quando = e.timeStamp;
    if (Math.floor((g.volta + g.somado) / 90) !== antes) vibrarDeLeve();
    arrastar(instanteDaVolta(g.de + g.somado / 360 * CICLO_MS, g.volta + g.somado));
  };
  const largar = (e: PointerEvent<HTMLElement>, cancelado = false) => {
    const g = gesto.current; gesto.current = null; if (!g) return;
    if (!g.andou) {
      if (cancelado || g.nome) return;
      const r = palco.current!.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      const fase = FASES.findIndex(nome => { const l = lugares.current[nome]; return !!l && Math.hypot(l.x - x, l.y - y) < 32; });
      if (perto) { if (lugar) aoEscolher(null); else aoTrocarPerto(); }
      else if (fase >= 0) irPara(proximaFase(mostrado + 12 * HORA_MS, fase));
      else if (Math.hypot(x - r.width / 2, y - r.height / 2) < escalaDaLua(r.width, r.height)) { vibrarDeLeve(); aoTrocarPerto(); }
      return;
    }
    // Solta com embalo; perto de uma das quatro fases, encaixa no instante exato dela; perto de agora, volta para o relógio.
    let total = g.somado + (cancelado || e.timeStamp - g.quando > 90 ? 0 : Math.max(-50, Math.min(50, g.ritmo * 240)));
    const quarto = Math.round((g.volta + total) / 90) * 90 - g.volta; if (Math.abs(quarto - total) < 5) total = quarto;
    const quando = instanteDaVolta(g.de + total / 360 * CICLO_MS, g.volta + total);
    irPara(Math.abs(quando - agora) < 4 * HORA_MS ? null : quando);
  };
  const maos = (noSol: boolean, nome = false) => ({
    onPointerDown: (e: PointerEvent<HTMLElement>) => comecar(e, noSol, nome), onPointerMove: (e: PointerEvent<HTMLElement>) => mover(e, noSol),
    onPointerUp: (e: PointerEvent<HTMLElement>) => largar(e), onPointerCancel: (e: PointerEvent<HTMLElement>) => largar(e, true),
  });
  const teclas = (e: KeyboardEvent) => {
    const passo = ({ ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 } as Record<string, number>)[e.key];
    if (passo) irPara(mostrado + passo * DIA_MS);
    else if (e.key === 'PageUp') irPara(faseSeguinte(mostrado + HORA_MS).quando);
    else if (e.key === 'PageDown') irPara(faseSeguinte(mostrado - 8.6 * DIA_MS).quando);
    else if (e.key === 'Home') irPara(null);
    else return;
    e.preventDefault();
  };
  const voltar = useCallback(() => irPara(null), [irPara]);
  // Esc, com o foco num dos nomes, afasta a Lua e devolve o foco ao botão.
  const sair = (e: KeyboardEvent<HTMLElement>) => { if (e.key !== 'Escape') return; e.stopPropagation(); e.currentTarget.parentElement?.querySelector<HTMLElement>('.lv-modo')?.focus(); aoTrocarPerto(); };

  return <PalcoDoCeu carregar={carregar} simples={<LuaSimples mostrado={mostrado} volta={volta} sul={sul} perto={perto} viagemRef={viagem} palcoRef={palco} alcaRef={alca} nomesRef={nomes} />} ceu={ceu} palco={palco} alca={alca} maos={maos} teclas={teclas}
    dicas={['arraste para mudar o dia', 'toque na Lua']} rotulo="Dia no ciclo da Lua" ate={30} valor={diaDoCiclo(volta)} dito={dito} viajando={viajando} aoVoltar={voltar} vista={vista}
    modo={{ icone: perto ? <ZoomOut size={20} aria-hidden="true" /> : <ZoomIn size={20} aria-hidden="true" />, nome: 'Ver a Lua de perto', ligado: perto, aoTocar: aoTrocarPerto }}>
    {perto ? <div ref={nomes} className="lua-nomes" data-sul={sul || undefined} role="group" aria-label="Lugares da Lua" onKeyDown={sair} {...maos(false, true)}>
      {LUGARES_DA_LUA.map(item => { const { x, y } = noDisco(item, DE_FRENTE, sul); return <button key={item.id} type="button" data-id={item.id} data-cratera={item.cratera} aria-label={item.nome} aria-pressed={item === lugar} style={{ '--x': x, '--y': y } as CSSProperties} onClick={() => { vibrarDeLeve(); aoEscolher(item === lugar ? null : item); }}>{item.curto}</button>; })}
    </div> : null}
  </PalcoDoCeu>;
}
