import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { SeloElemental } from '@/components/elemental/SeloElemental';
import { FASES_LUA } from '@/components/elemental/glifos-ceu';
import { SEASON_STORIES, type seasonCycle } from '@/components/temporal/celestial/season-presentation';
import { lunarSnapshot } from '@/components/temporal/celestial/lunar-presentation';
import { temaDaEstacao, type TomDaEstacao } from '@/lib/temporal/ceu-dos-ciclos';
import { DURATION } from '@/lib/motion/motion';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import type { ElementId } from '@/types';
import { DefsEstacoes, FrenteEstacao, FundoEstacao, ParticulasEstacao, VIEWBOX_MINI } from './estacoes-cenas';
import './ceu-dos-ciclos.css';
import './ceu-paginas.css';
import './estacoes-cena.css';

type Estacoes = ReturnType<typeof seasonCycle>;

const DIA_MS = 86_400_000;

/**
 * Qual elemento rege cada estação. É a única fonte deste mapa: para trocar a
 * regência, mude só esta tabela (o tom vem de temaDaEstacao, o calendário de getSeason).
 */
export const ELEMENTO_DA_ESTACAO: Record<TomDaEstacao, ElementId> = {
  spring: 'ar',
  summer: 'fogo',
  autumn: 'terra',
  winter: 'agua',
};
const NOME_DO_ELEMENTO: Record<ElementId, string> = { fogo: 'Fogo', terra: 'Terra', agua: 'Água', ar: 'Ar' };
const ROMANOS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

const dataLonga = (data: Date) => data.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
/** "21 · XII": a data em numeral e mês romano. */
const dataRomana = (data: Date) => `${data.getDate()} · ${ROMANOS[data.getMonth()]}`;
const inicioDoDia = (data: Date) => new Date(data.getFullYear(), data.getMonth(), data.getDate());
/** Whole days between two local dates, immune to the hour changing. */
const diasEntre = (de: Date, ate: Date) => Math.round((inicioDoDia(ate).getTime() - inicioDoDia(de).getTime()) / DIA_MS);
const tomDe = (nome: string): TomDaEstacao => temaDaEstacao(nome).tom;
const elementoDe = (nome: string): ElementId => ELEMENTO_DA_ESTACAO[tomDe(nome)];

const CENTRO = 120;
const R_FORA = 112;
const R_DENTRO = 64;
const FOLGA = 6;

function ponto(graus: number, raio: number) {
  const rad = ((graus - 90) * Math.PI) / 180;
  return [CENTRO + raio * Math.cos(rad), CENTRO + raio * Math.sin(rad)] as const;
}

/** A quadrant of the ring: an annular sector of 90 degrees centred at `centro` (clockwise from the top). */
function setor(centro: number) {
  const a0 = centro - 45 + FOLGA / 2;
  const a1 = centro + 45 - FOLGA / 2;
  const [x0, y0] = ponto(a0, R_FORA);
  const [x1, y1] = ponto(a1, R_FORA);
  const [x2, y2] = ponto(a1, R_DENTRO);
  const [x3, y3] = ponto(a0, R_DENTRO);
  return `M${x0.toFixed(1)} ${y0.toFixed(1)}A${R_FORA} ${R_FORA} 0 0 1 ${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}A${R_DENTRO} ${R_DENTRO} 0 0 0 ${x3.toFixed(1)} ${y3.toFixed(1)}Z`;
}

const LIMIAR_DESLIZE = 44;
const PROFUNDIDADE_ENTRADA = 24;

export interface EstacaoPalcoProps {
  readonly estacoes: Estacoes;
  readonly now: Date;
  readonly hemisphere: 'north' | 'south';
  readonly onHemisphere: (valor: 'north' | 'south') => void;
}

/**
 * Estações como Scroll Index: uma cena de tela cheia por estação, desenhada em
 * camadas de SVG (estacoes-cenas.tsx), com a palavra gigante passando por trás
 * da silhueta próxima e, à direita, um índice vertical de miniaturas da mesma
 * cena. Abaixo da cena fica a página de leitura. A cena é decorativa
 * (aria-hidden): o nome, as datas e o elemento regente estão no texto.
 */
export function EstacaoPalco({ estacoes, now, hemisphere, onHemisphere }: EstacaoPalcoProps) {
  const [escolhida, setEscolhida] = useState(0);
  const [anterior, setAnterior] = useState<number | null>(null);
  const [lado, setLado] = useState(1);
  const reduzido = useMotionPreference();
  const raiz = useRef<HTMLElement>(null);
  const cena = useRef<HTMLDivElement>(null);
  const indice = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const limpar = useRef<number>(0);
  const toque = useRef<{ x: number; y: number; ativo: boolean } | null>(null);
  const [faseLua] = useState(() => FASES_LUA[Math.round(lunarSnapshot(now).longitude / 45) % 8]);

  useEffect(() => () => window.clearTimeout(limpar.current), []);

  // Partículas e rolagem só trabalham com a cena à vista e a aba visível.
  useEffect(() => {
    const no = raiz.current;
    if (!no) return undefined;
    let visivel = true;
    const aplicar = () => { no.dataset.pausa = visivel && !document.hidden ? 'nao' : 'sim'; };
    const olho = new IntersectionObserver(([entrada]) => { visivel = entrada.isIntersecting; aplicar(); });
    olho.observe(no);
    document.addEventListener('visibilitychange', aplicar);
    aplicar();
    return () => { olho.disconnect(); document.removeEventListener('visibilitychange', aplicar); };
  }, []);

  // Paralaxe da rolagem: scroll-driven animation no CSS quando existe; senão, um rAF por quadro.
  useEffect(() => {
    const no = cena.current;
    if (!no || reduzido) return undefined;
    if (typeof CSS !== 'undefined' && CSS.supports('animation-timeline: view()')) return undefined;
    let quadro = 0;
    const medir = () => {
      quadro = 0;
      if (no.closest('[data-pausa="sim"]')) return;
      const caixa = no.getBoundingClientRect();
      const t = Math.min(1, Math.max(0, -caixa.top / caixa.height));
      no.style.setProperty('--esc-y', `${(t * 16).toFixed(1)}px`);
    };
    const aoRolar = () => { if (!quadro) quadro = window.requestAnimationFrame(medir); };
    document.addEventListener('scroll', aoRolar, { capture: true, passive: true });
    return () => {
      document.removeEventListener('scroll', aoRolar, { capture: true });
      window.cancelAnimationFrame(quadro);
    };
  }, [reduzido]);

  const atual = estacoes[0];
  if (!atual) return null;

  const escolher = (destino: number, foco = false) => {
    if (destino === escolhida || destino < 0 || destino >= estacoes.length) return;
    setLado(destino > escolhida ? 1 : -1);
    setAnterior(escolhida);
    setEscolhida(destino);
    window.clearTimeout(limpar.current);
    limpar.current = window.setTimeout(() => setAnterior(null), reduzido ? DURATION.reveal : DURATION.settle);
    if (foco) tabs.current[destino]?.focus();
  };

  const aoTeclar = (evento: KeyboardEvent) => {
    const total = estacoes.length;
    let destino: number | null = null;
    if (evento.key === 'ArrowDown' || evento.key === 'ArrowRight') destino = (escolhida + 1) % total;
    else if (evento.key === 'ArrowUp' || evento.key === 'ArrowLeft') destino = (escolhida + total - 1) % total;
    else if (evento.key === 'Home') destino = 0;
    else if (evento.key === 'End') destino = total - 1;
    if (destino === null) return;
    evento.preventDefault();
    escolher(destino, true);
  };

  // Deslizar na horizontal sobre a cena: anterior ou próxima.
  const aoTocarCena = (evento: PointerEvent) => { toque.current = { x: evento.clientX, y: evento.clientY, ativo: true }; };
  const aoSoltarCena = (evento: PointerEvent) => {
    const inicio = toque.current;
    toque.current = null;
    if (!inicio) return;
    const dx = evento.clientX - inicio.x;
    const dy = evento.clientY - inicio.y;
    if (Math.abs(dx) < LIMIAR_DESLIZE || Math.abs(dx) < Math.abs(dy) * 1.4) return;
    escolher(dx < 0 ? Math.min(estacoes.length - 1, escolhida + 1) : Math.max(0, escolhida - 1));
  };

  // Arrastar na vertical sobre o índice: a miniatura sob o dedo vira a escolhida.
  const aoArrastarIndice = (evento: PointerEvent) => {
    if (evento.pointerType === 'mouse' && evento.buttons === 0) return;
    const caixa = indice.current?.getBoundingClientRect();
    if (!caixa || caixa.height === 0) return;
    const t = (evento.clientY - caixa.top) / caixa.height;
    escolher(Math.min(estacoes.length - 1, Math.max(0, Math.floor(t * estacoes.length))));
  };

  const totalDias = Math.max(1, diasEntre(atual.start, atual.end));
  const dia = Math.min(totalDias, Math.max(1, diasEntre(atual.start, now) + 1));
  const progresso = dia / totalDias;
  const anguloHoje = -45 + progresso * 90;
  const [hx, hy] = ponto(anguloHoje, R_FORA + 6);
  const [hx2, hy2] = ponto(anguloHoje, R_DENTRO - 8);
  const sul = hemisphere === 'south';

  const dados = (posicao: number) => {
    const estacao = estacoes[posicao];
    const tema = temaDaEstacao(estacao.name);
    const elemento = elementoDe(estacao.name);
    const ultimo = new Date(estacao.end);
    ultimo.setDate(ultimo.getDate() - 1);
    const faltam = Math.max(0, diasEntre(now, estacao.start));
    const proxima = estacoes[1];
    const faltamProxima = proxima ? Math.max(0, diasEntre(now, proxima.start)) : 0;
    const apoio = posicao === 0
      ? `Dia ${dia} de ${totalDias}${proxima ? ` · faltam ${faltamProxima} ${faltamProxima === 1 ? 'dia' : 'dias'} para ${proxima.name.toLocaleLowerCase('pt-BR')}` : ''}`
      : `Começa em ${dataLonga(estacao.start)} · ${faltam} ${faltam === 1 ? 'dia' : 'dias'}`;
    return { posicao, estacao, tom: tema.tom, elemento, historia: SEASON_STORIES[estacao.name], ultimo, apoio };
  };

  const principal = dados(escolhida);
  const saida = anterior === null ? null : dados(anterior);
  const camadas = saida
    ? [{ ...saida, fase: 'sai' as const }, { ...principal, fase: 'entra' as const }]
    : [{ ...principal, fase: 'fixa' as const }];
  const tinta = (elemento: ElementId) => ({ '--est-tinta': `var(--element-${elemento})` }) as CSSProperties;

  return (
    <section
      ref={raiz}
      className="est-palco"
      aria-label="As estações do ano"
      data-estacao={principal.tom}
      data-elemento={principal.elemento}
      data-movendo={anterior === null ? undefined : ''}
      data-reduzido={reduzido || undefined}
      data-pausa="nao"
      style={{ ...tinta(principal.elemento), '--lado': lado, '--entrada': `${PROFUNDIDADE_ENTRADA}px` } as CSSProperties}
    >
      <DefsEstacoes />
      <div
        ref={cena}
        className="esc-cena"
        aria-hidden="true"
        onPointerDown={aoTocarCena}
        onPointerUp={aoSoltarCena}
        onPointerCancel={() => { toque.current = null; }}
      >
        {camadas.map((c) => (
          <div key={c.estacao.name} className="esc-camada" data-fase={c.fase} data-tom={c.tom} style={tinta(c.elemento)}>
            <svg className="esc-svg" viewBox="0 0 390 600" preserveAspectRatio="xMidYMax slice" focusable="false">
              <FundoEstacao tom={c.tom} faseLua={faseLua} sul={sul} />
            </svg>
            <p className="esc-titulo">{c.estacao.name}</p>
            <svg className="esc-svg" viewBox="0 0 390 600" preserveAspectRatio="xMidYMax slice" focusable="false">
              <FrenteEstacao tom={c.tom} />
            </svg>
            <svg className="esc-svg esc-svg-particulas" viewBox="0 0 390 600" preserveAspectRatio="xMidYMax slice" focusable="false">
              <ParticulasEstacao tom={c.tom} />
            </svg>
          </div>
        ))}
        <div className="esc-vinheta" />
      </div>

      <div className="esc-lateral">
        <div
          ref={indice}
          className="esc-indice"
          role="tablist"
          aria-label="Estações do ciclo"
          aria-orientation="vertical"
          onKeyDown={aoTeclar}
          onPointerMove={aoArrastarIndice}
        >
          {estacoes.map((estacao, posicao) => {
            const tom = tomDe(estacao.name);
            const elemento = elementoDe(estacao.name);
            return (
              <button
                key={estacao.name}
                ref={(no) => { tabs.current[posicao] = no; }}
                type="button"
                role="tab"
                id={`est-tab-${posicao}`}
                aria-selected={posicao === escolhida}
                aria-controls="est-cena"
                aria-label={`${estacao.name}, ${posicao === 0 ? 'estação atual' : `começa em ${dataLonga(estacao.start)}`}`}
                tabIndex={posicao === escolhida ? 0 : -1}
                className="esc-mini"
                data-ativa={posicao === escolhida || undefined}
                style={tinta(elemento)}
                onClick={() => escolher(posicao)}
              >
                <svg className="esc-mini-svg" viewBox={VIEWBOX_MINI} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
                  <FundoEstacao tom={tom} faseLua={faseLua} sul={sul} />
                  <FrenteEstacao tom={tom} />
                </svg>
              </button>
            );
          })}
        </div>
        <svg className="esc-anel" viewBox="0 0 240 240" aria-hidden="true" focusable="false">
          {estacoes.map((estacao, posicao) => (
            <path
              key={estacao.name}
              d={setor(posicao * 90)}
              className="esc-anel-setor"
              data-ativo={posicao === escolhida || undefined}
              style={{ '--cor': `var(--element-${elementoDe(estacao.name)})` } as CSSProperties}
            />
          ))}
          <line className="esc-anel-ponteiro" x1={hx2} y1={hy2} x2={hx} y2={hy} />
          <circle className="esc-anel-ponto" cx={hx} cy={hy} r="9" />
        </svg>
      </div>

      <div className="esc-leitura" id="est-cena" role="tabpanel" aria-labelledby={`est-tab-${escolhida}`} aria-live="polite">
        {camadas.map((c) => (
          <article key={c.estacao.name} className="est-texto" data-fase={c.fase} style={tinta(c.elemento)} aria-hidden={c.fase === 'sai' || undefined}>
            <p className="temporal-eyebrow">{c.posicao === 0 ? 'Agora' : 'Próxima'} · hemisfério {sul ? 'Sul' : 'Norte'}</p>
            <h2>{c.estacao.name}</h2>
            {c.historia ? <p className="est-frase">{c.historia.description}</p> : null}
            <p className="est-regente"><SeloElemental element={c.elemento} diametro={28} decorativo /><span>Elemento regente: <strong>{NOME_DO_ELEMENTO[c.elemento]}</strong></span></p>
            <p className="est-datas" aria-label={`${dataLonga(c.estacao.start)} a ${dataLonga(c.ultimo)}`}>
              <span aria-hidden="true">{dataRomana(c.estacao.start)} <i>a</i> {dataRomana(c.ultimo)}</span>
            </p>
            <p className="est-proxima">{c.apoio}.</p>
          </article>
        ))}
      </div>
      <label className="temporal-select est-hemisferio">Explorar hemisfério<select value={hemisphere} onChange={(event) => onHemisphere(event.target.value === 'north' ? 'north' : 'south')}><option value="south">Hemisfério Sul</option><option value="north">Hemisfério Norte</option></select></label>
    </section>
  );
}
