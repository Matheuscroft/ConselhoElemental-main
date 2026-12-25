import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { ELEMENTS } from '@/constants';
import { AURA } from '@/lib/design/palette';
import type { ElementId } from '@/types';
import './element-stack-slider.css';

const ORDEM_PADRAO: readonly ElementId[] = ['terra', 'fogo', 'agua', 'ar'];

/** The flat, saturated colour each slide washes the card with, and the ink that reads on it. */
const FUNDO: Record<ElementId, { cor: string; tinta: string }> = {
  terra: { cor: '#86c46f', tinta: '#0f1f10' },
  fogo: { cor: '#ff8a4a', tinta: '#2a0f05' },
  agua: { cor: '#4aa9ec', tinta: '#06182a' },
  // the Air card is the project's lilac (palette.ts), no longer the old ice blue; the ink stays the dark one
  ar: { cor: AURA.ar, tinta: '#0e1a22' },
};

/** The giant word, letter by letter: the old one leaves upward (or downward) and the new one rolls in behind it. */
function Palavra({ texto, saindo, direcao }: { texto: string; saindo: string | null; direcao: 1 | -1 }) {
  const letras = (t: string, fase: 'entra' | 'sai') => [...t].map((letra, i) => (
    <i key={`${fase}-${i}`} data-fase={fase} style={{ '--i': i, '--dir': direcao } as CSSProperties}>{letra}</i>
  ));
  return (
    <span className="es-palavra" aria-hidden="true">
      {saindo ? <span className="es-palavra-sai">{letras(saindo, 'sai')}</span> : null}
      <span className="es-palavra-entra" key={texto}>{letras(texto, 'entra')}</span>
    </span>
  );
}

/**
 * Choosing an element, as a vertical stack slider: one giant word per element, the element's own image rolling in a
 * stack with blurred neighbours, the card washing into the colour of the slide and the word swapping letter by letter.
 * Slide with the arrows, a vertical swipe, the keyboard (↑ ↓) or the dots; "Escolher" commits, so browsing is free.
 * Controlled: it creates nothing, the caller owns the chosen element.
 */
export interface ElementStackSliderProps {
  elemento: ElementId | null;
  onElemento: (elemento: ElementId | null) => void;
  /** When true the full "Escolher X" button leaves: the element in view IS the chosen one and `onElemento` fires at every change. Default false keeps the old behaviour. */
  semConfirmar?: boolean;
  /** Called whenever the element in view changes by the user (and once on mount in `semConfirmar`), chosen or not. */
  onAtivoChange?: (elemento: ElementId) => void;
  /** A subset of the elements, in the canonical order. */
  elementos?: readonly ElementId[];
  /** Shows the "Sem elemento" link while something is chosen. Default true. */
  permitirLimpar?: boolean;
  /** Accessible name of the group. Default "Elemento do ciclo". */
  rotulo?: string;
}

export function ElementStackSlider({ elemento, onElemento, semConfirmar = false, onAtivoChange, elementos, permitirLimpar = true, rotulo = 'Elemento do ciclo' }: ElementStackSliderProps) {
  const chave = elementos?.join(',') ?? '';
  // eslint-disable-next-line react-hooks/exhaustive-deps -- `chave` is the stable identity of `elementos`
  const ORDEM = useMemo(() => (elementos && elementos.length > 0 ? ORDEM_PADRAO.filter((id) => elementos.includes(id)) : ORDEM_PADRAO), [chave]);
  const [indice, setIndice] = useState(() => Math.max(0, ORDEM.indexOf(elemento ?? ORDEM[0])));
  const [saindo, setSaindo] = useState<string | null>(null);
  const [direcao, setDirecao] = useState<1 | -1>(1);
  const [visto, setVisto] = useState(elemento);
  const toque = useRef<{ y: number; usado: boolean } | null>(null);
  const atual = ORDEM[indice];
  const escolhido = elemento === atual;

  /** Moves to another slide: the old word starts to leave, the new one rolls in. */
  const mover = useCallback((novo: number) => {
    if (novo === indice) return;
    setDirecao(novo > indice ? 1 : -1);
    setSaindo(ELEMENTS[ORDEM[indice]].name);
    setIndice(novo);
  }, [ORDEM, indice]);
  // Someone else changed the element (a suggestion filled it): follow it (adjusted while rendering, React's own pattern).
  if (elemento !== visto) { setVisto(elemento); if (elemento && ORDEM.includes(elemento)) mover(ORDEM.indexOf(elemento)); }
  // the old word is gone after its exit
  useEffect(() => {
    if (!saindo) return undefined;
    const fim = window.setTimeout(() => setSaindo(null), 900);
    return () => window.clearTimeout(fim);
  }, [saindo]);

  /** A move the user asked for: slide, tell the caller what is in view and, without the confirm button, choose it. */
  const ir = useCallback((passo: 1 | -1) => {
    const novo = (indice + passo + ORDEM.length) % ORDEM.length;
    if (novo === indice) return;
    mover(novo);
    onAtivoChange?.(ORDEM[novo]);
    if (semConfirmar) onElemento(ORDEM[novo]);
  }, [ORDEM, indice, mover, onAtivoChange, onElemento, semConfirmar]);
  // without the confirm button the first element in view is announced once, so the caller never holds a stale "none"
  const anunciado = useRef(false);
  useEffect(() => {
    if (!semConfirmar || anunciado.current) return;
    anunciado.current = true;
    onAtivoChange?.(ORDEM[indice]);
  }, [ORDEM, indice, onAtivoChange, semConfirmar]);
  const aoTeclar = (evento: KeyboardEvent<HTMLDivElement>) => {
    if (evento.key === 'ArrowDown' || evento.key === 'ArrowRight') { evento.preventDefault(); ir(1); }
    if (evento.key === 'ArrowUp' || evento.key === 'ArrowLeft') { evento.preventDefault(); ir(-1); }
  };
  const aoTocar = (evento: PointerEvent<HTMLDivElement>) => { toque.current = { y: evento.clientY, usado: false }; };
  const aoMover = (evento: PointerEvent<HTMLDivElement>) => {
    const t = toque.current; if (!t || t.usado) return;
    const dy = evento.clientY - t.y;
    if (Math.abs(dy) > 36) { t.usado = true; ir(dy < 0 ? 1 : -1); }
  };
  const aoSoltar = () => { toque.current = null; };

  const cor = FUNDO[atual];
  const estilo = { '--es-cor': cor.cor, '--es-tinta': cor.tinta, '--es-n': indice } as CSSProperties;

  return (
    <div className="es-slider" style={estilo} role="group" aria-roledescription="carrossel" aria-label={rotulo} tabIndex={0} onKeyDown={aoTeclar}
      onPointerDown={aoTocar} onPointerMove={aoMover} onPointerUp={aoSoltar} onPointerCancel={aoSoltar} onPointerLeave={aoSoltar}>
      <div className="es-moldura">
        <div className="es-pilha" aria-hidden="true">
          {ORDEM.map((id, i) => (
            <div key={id} className="es-quadro" data-posicao={i === indice ? 'atual' : i < indice ? 'antes' : 'depois'} style={{ '--d': i - indice } as CSSProperties}>
              <img src={`/sanctuary/elements/${id}-v1.webp`} alt="" width={160} height={160} loading="lazy" draggable={false} />
            </div>
          ))}
        </div>
        <Palavra texto={ELEMENTS[atual].name} saindo={saindo} direcao={direcao} />
        <p className="es-dominio">{ELEMENTS[atual].domain}</p>
        <div className="es-controles">
          <button type="button" aria-label="Elemento anterior" onClick={() => ir(-1)}><ArcaneIcon name="chevron" size={18} style={{ rotate: '180deg' }} /></button>
          <button type="button" aria-label="Próximo elemento" onClick={() => ir(1)}><ArcaneIcon name="chevron" size={18} /></button>
          <span className="es-contador" aria-hidden="true"><b>{indice + 1}</b> / {ORDEM.length}</span>
        </div>
      </div>
      <p className="sr-only" aria-live="polite">{ELEMENTS[atual].name}, {indice + 1} de {ORDEM.length}. {ELEMENTS[atual].description}</p>
      <div className="es-rodape" data-sem-confirmar={semConfirmar ? '' : undefined}>
        {semConfirmar ? null : (
          <button type="button" className="ds-botao es-escolher" data-tipo={escolhido ? 'secundario' : 'primario'} aria-pressed={escolhido} onClick={() => onElemento(escolhido ? null : atual)}>
            {escolhido ? <>✓ {ELEMENTS[atual].name} escolhido</> : <>Escolher {ELEMENTS[atual].name}</>}
          </button>
        )}
        {elemento && permitirLimpar ? <button type="button" className="es-limpar" onClick={() => onElemento(null)}>Sem elemento</button> : null}
      </div>
    </div>
  );
}

export default ElementStackSlider;
