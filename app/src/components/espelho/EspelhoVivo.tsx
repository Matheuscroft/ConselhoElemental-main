import { useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { PecaViva, type Giro, type Montar } from '@/components/foco/PecaViva';
import { retratoDaFerramenta, type FerramentaId } from '@/lib/espelho/ferramentas';
import { enderecoDoRosto } from '@/lib/espelho/rosto';
import type { Forma } from '@/lib/personagem/personagem';
import { useMeuRosto } from './useMeuRosto';
import { noVidro, type Dedo } from './vidro';
import '@/components/foco/palco-do-tempo.css';
import './espelho-vivo.css';

/** Uma função para cada rosto, sempre a mesma: `PecaViva` remonta a cena quando ela muda. */
const trazer = (forma: Forma, barba: boolean): (() => Promise<Montar>) => () => Promise.all([import('./espelho-cena'), import('./rosto-vivo').then(modulo => modulo.trazerRosto(forma, barba))]).then(([cena, foto]) => (canvas, elemento) => cena.montarEspelho(canvas, elemento, foto, forma));
const CARREGAR = { feminino: trazer('feminino', false), masculino: trazer('masculino', false), barba: trazer('masculino', true) };
/** Quem já passou o dedo uma vez não precisa mais da dica. */
let jaLimpou = false;

/**
 * O espelho de mão em 3D: o rosto do personagem do outro lado do vidro e a ferramenta do cuidado na frente da moldura. Quanto mais perto do dia, mais o vidro embaça e mais
 * contas da moldura acendem. No vidro, o dedo desembaça; fora dele, arrastar gira e passa ao outro cuidado; um toque abre a ficha.
 */
export function EspelhoVivo({ ferramenta, fracao, escrito = '', viradas = 0, feitos = 0, aoPassar, aoTocar, rotulo, nevoa, oQue = 'cuidado', children }: {
  ferramenta: FerramentaId; fracao: number; escrito?: string; /** Mudou o número, o espelho dá a volta. */ viradas?: number; /** Mudou o número, a mão limpa o vidro. */ feitos?: number;
  aoPassar?: (passo: 1 | -1) => void; aoTocar?: () => void; rotulo: string; /** O embaçado, quando ele não segue a fração. */ nevoa?: number; /** O que as setas passam. */ oQue?: 'cuidado' | 'passo'; children?: ReactNode;
}) {
  const { forma, barba } = useMeuRosto(), carregar = CARREGAR[forma === 'masculino' && barba ? 'barba' : forma];
  const palco = useRef<HTMLDivElement>(null), giro = useRef<Giro>({ alvo: 0, agora: 0, puxando: false, impulso: 0 }), toque = useRef<Dedo | null>(null);
  const gesto = useRef<{ x: number; y: number; noVidro: boolean; ativo: boolean; dx: number } | null>(null), arrastou = useRef(false), [dica, setDica] = useState(!jaLimpou);
  const ponto = (e: PointerEvent<HTMLElement>) => { const r = e.currentTarget.getBoundingClientRect(); return noVidro(e.clientX - r.left, e.clientY - r.top, r.width, r.height); };
  /** O empurrão das setas: ele já sai virado para o lado certo. */
  const passar = (passo: 1 | -1) => { giro.current.agora += passo * -.3; aoPassar?.(passo); };
  const largar = (valeu: boolean) => {
    const m = gesto.current; gesto.current = null; toque.current = null; giro.current.puxando = false; giro.current.alvo = 0;
    if (valeu && m?.ativo && !m.noVidro && Math.abs(m.dx) > 44) aoPassar?.(m.dx < 0 ? 1 : -1);
  };
  const maos = {
    onPointerDown: (e: PointerEvent<HTMLElement>) => { arrastou.current = false; gesto.current = { x: e.clientX, y: e.clientY, noVidro: ponto(e) !== null, ativo: false, dx: 0 }; },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const m = gesto.current; if (!m) return;
      m.dx = e.clientX - m.x;
      if (!m.ativo) {
        if (Math.abs(m.dx) < 7 || Math.abs(e.clientY - m.y) > Math.abs(m.dx)) return;
        m.ativo = arrastou.current = true; e.currentTarget.setPointerCapture?.(e.pointerId);
        if (m.noVidro && !jaLimpou) { jaLimpou = true; setDica(false); }
      }
      if (m.noVidro) toque.current = ponto(e);
      else if (aoPassar) { giro.current.puxando = true; giro.current.alvo = Math.max(-1, Math.min(1, m.dx / 130)); }
    },
    onPointerUp: () => largar(true), onPointerCancel: () => largar(false),
    onClick: () => { if (arrastou.current) arrastou.current = false; else aoTocar?.(); },
  };
  return <div className="ev-palco tp-palco" data-embutido="">
    <div className="tp-peca">
      <PecaViva carregar={carregar} elemento="terra" fracao={fracao} correndo objeto={ferramenta} escrito={escrito} nevoa={nevoa} toque={toque} palco={palco} giro={giro} viradas={viradas} rajada={{ n: feitos, forca: 1 }}
        simples={<div className="ev-simples"><span style={{ '--ev-fracao': nevoa ?? fracao } as React.CSSProperties}><img className="ev-meu" src={enderecoDoRosto(forma)} alt="" />{escrito && <b>{escrito === '*' ? '✦' : escrito}</b>}</span><img src={retratoDaFerramenta(ferramenta)} alt="" /></div>} />
    </div>
    <div ref={palco} className="tp-lugar"><button type="button" tabIndex={-1} aria-hidden="true" title={rotulo} {...maos} /></div>
    {aoPassar && <>
      <button type="button" className="ev-seta" data-lado="antes" aria-label={oQue === 'passo' ? 'Passo anterior' : 'Cuidado anterior'} onClick={() => passar(-1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 7 12l8 8" /></svg></button>
      <button type="button" className="ev-seta" data-lado="depois" aria-label={oQue === 'passo' ? 'Próximo passo' : 'Próximo cuidado'} onClick={() => passar(1)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 4 8 8-8 8" /></svg></button>
    </>}
    {dica && (nevoa ?? fracao) > .45 && aoTocar && <p className="ev-dica" aria-hidden="true">Passe o dedo no vidro</p>}
    {children}
  </div>;
}
