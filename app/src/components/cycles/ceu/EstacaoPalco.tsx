import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react';
import { SeloElemental } from '@/components/elemental/SeloElemental';
import { FASES_LUA } from '@/components/elemental/glifos-ceu';
import { SEASON_STORIES, type seasonCycle } from '@/components/temporal/celestial/season-presentation';
import { lunarSnapshot } from '@/components/temporal/celestial/lunar-presentation';
import { temaDaEstacao, type TomDaEstacao } from '@/lib/temporal/ceu-dos-ciclos';
import { DURATION } from '@/lib/motion/motion';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import type { ElementId } from '@/types';
import { DefsEstacoes, FrenteEstacao, FundoEstacao, IMAGENS_ESTACOES, ParticulasEstacao, VIEWBOX_MINI } from './estacoes-cenas';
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

const PROFUNDIDADE_ENTRADA = 24;

/** A imagem da cena: nasce transparente sobre o gradiente da própria cena e sobe quando carrega, sem pulo de layout. */
function ImagemCena({ src, atual }: { readonly src: string; readonly atual: boolean }) {
  return (
    <div className="esc-par">
      <img
        ref={(no) => { if (no?.complete && no.naturalWidth > 0) no.dataset.pronta = ''; }}
        className="esc-imagem"
        src={src}
        alt=""
        decoding="async"
        fetchPriority={atual ? 'high' : 'auto'}
        draggable={false}
        onLoad={(evento) => { evento.currentTarget.dataset.pronta = ''; }}
      />
    </div>
  );
}

export interface EstacaoPalcoProps {
  readonly estacoes: Estacoes;
  readonly now: Date;
  readonly hemisphere: 'north' | 'south';
  readonly onHemisphere: (valor: 'north' | 'south') => void;
}

/**
 * Estações como Scroll Index, guiado pela rolagem: um trilho de N telas com um
 * palco `sticky` de uma tela; o quanto se rolou escolhe a cena, que se funde à
 * anterior em 420 ms. As miniaturas, em uma pílula escura, marcam o lugar e
 * levam à cena ao toque. A palavra gigante fica por cima de toda a cena. A
 * página de leitura vem depois do trilho. A cena é decorativa (aria-hidden):
 * o nome, as datas e o elemento regente estão no texto.
 */
export function EstacaoPalco({ estacoes, now, hemisphere, onHemisphere }: EstacaoPalcoProps) {
  const [escolhida, setEscolhida] = useState(0);
  const [anterior, setAnterior] = useState<number | null>(null);
  const [lado, setLado] = useState(1);
  const [inicio, setInicio] = useState(true);
  const reduzido = useMotionPreference();
  const raiz = useRef<HTMLElement>(null);
  const trilho = useRef<HTMLDivElement>(null);
  const palco = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const limpar = useRef<number>(0);
  /** Rolagem pedida por toque ou tecla: enquanto ela não chega, a rolagem não escolhe cena. */
  const alvo = useRef<{ topo: number; ate: number } | null>(null);
  const escolherRef = useRef<(destino: number) => void>(() => undefined);
  const [faseLua] = useState(() => FASES_LUA[Math.round(lunarSnapshot(now).longitude / 45) % 8]);

  useEffect(() => () => window.clearTimeout(limpar.current), []);
  useEffect(() => {
    const id = window.setTimeout(() => setInicio(false), 900);
    return () => window.clearTimeout(id);
  }, []);

  // A pílula acompanha a rolagem de forma contínua: opacidade e tamanho por distância ao ponto fracionário da cena.
  const dock = useRef<(progresso: number) => void>(() => undefined);
  dock.current = (progresso: number) => {
    tabs.current.forEach((botao, i) => {
      if (!botao) return;
      const d = Math.abs(i - progresso);
      const k = Math.max(0, 1 - d);
      botao.style.opacity = String(d <= 1 ? 1 - d * 0.25 : Math.max(0.3, 0.75 - (d - 1) * 0.25));
      botao.style.transform = `scale(${(1 + 0.15 * k).toFixed(3)})`;
    });
  };

  // Partículas só trabalham com a cena à vista e a aba visível.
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

  // A rolagem escolhe a cena: um rAF por quadro mede o quanto o trilho já passou do topo do palco.
  const total = estacoes.length;
  useEffect(() => {
    const no = trilho.current;
    const tela = palco.current;
    if (!no || !tela) return undefined;
    let quadro = 0;
    const medir = () => {
      quadro = 0;
      const pedido = alvo.current;
      const altura = tela.offsetHeight;
      if (altura > 0) {
        const t = Number.parseFloat(getComputedStyle(tela).top) || 0;
        dock.current(Math.min(total - 1, Math.max(0, (t - no.getBoundingClientRect().top) / altura)));
      }
      if (pedido) {
        if (Math.abs(window.scrollY - pedido.topo) < 4 || performance.now() > pedido.ate) alvo.current = null;
        else return;
      }
      const alto = tela.offsetHeight;
      if (alto === 0) return;
      const topo = Number.parseFloat(getComputedStyle(tela).top) || 0;
      const andado = topo - no.getBoundingClientRect().top;
      escolherRef.current(Math.min(total - 1, Math.max(0, Math.round(andado / alto))));
    };
    const aoRolar = () => { if (!quadro) quadro = window.requestAnimationFrame(medir); };
    window.addEventListener('scroll', aoRolar, { passive: true });
    window.addEventListener('resize', aoRolar);
    aoRolar();
    return () => {
      window.removeEventListener('scroll', aoRolar);
      window.removeEventListener('resize', aoRolar);
      window.cancelAnimationFrame(quadro);
    };
  }, [total]);

  // Pré-carrega a cena vizinha, para a troca nunca esperar a imagem.
  useEffect(() => {
    [escolhida - 1, escolhida + 1].forEach((i) => {
      const estacao = estacoes[i];
      const imagem = estacao ? IMAGENS_ESTACOES[tomDe(estacao.name)] : undefined;
      if (!imagem) return;
      const pre = new Image();
      pre.decoding = 'async';
      pre.src = imagem.src;
      void pre.decode?.().catch(() => undefined);
    });
  }, [escolhida, estacoes]);

  const atual = estacoes[0];
  if (!atual) return null;

  const escolher = (destino: number) => {
    if (destino === escolhida || destino < 0 || destino >= total) return;
    if (!reduzido && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(8);
    setLado(destino > escolhida ? 1 : -1);
    setAnterior(escolhida);
    setEscolhida(destino);
    window.clearTimeout(limpar.current);
    limpar.current = window.setTimeout(() => setAnterior(null), reduzido ? DURATION.reveal : DURATION.settle);
  };
  escolherRef.current = escolher;

  // Tocar numa miniatura, ou usar o teclado: a página rola até a cena (suave, ou direto com movimento reduzido).
  const irPara = (destino: number, foco = false, seco = false) => {
    const no = trilho.current;
    const tela = palco.current;
    if (!no || !tela) return;
    const topo = Number.parseFloat(getComputedStyle(tela).top) || 0;
    const y = Math.max(0, window.scrollY + no.getBoundingClientRect().top - topo + destino * tela.offsetHeight);
    alvo.current = { topo: y, ate: performance.now() + 1400 };
    escolher(destino);
    window.scrollTo({ top: y, behavior: reduzido || seco ? 'auto' : 'smooth' });
    if (foco) tabs.current[destino]?.focus({ preventScroll: true });
  };

  const aoTeclar = (evento: KeyboardEvent) => {
    let destino: number | null = null;
    if (evento.key === 'ArrowDown' || evento.key === 'ArrowRight') destino = (escolhida + 1) % total;
    else if (evento.key === 'ArrowUp' || evento.key === 'ArrowLeft') destino = (escolhida + total - 1) % total;
    else if (evento.key === 'Home') destino = 0;
    else if (evento.key === 'End') destino = total - 1;
    if (destino === null) return;
    evento.preventDefault();
    irPara(destino, true);
  };

  // Arrastar o dedo ou o ponteiro sobre a pílula escolhe a estação por onde passa.
  const aoArrastar = (evento: PointerEvent<HTMLDivElement>) => {
    if (evento.pointerType === 'mouse' && evento.buttons !== 1) return;
    const caixa = evento.currentTarget.getBoundingClientRect();
    const indice = Math.min(total - 1, Math.max(0, Math.floor(((evento.clientY - caixa.top) / caixa.height) * total)));
    if (indice !== escolhida) irPara(indice, false, true);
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
  const letras = Math.max(...estacoes.map((e) => e.name.length));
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
      data-inicio={inicio || undefined}
      data-pausa="nao"
      style={{ ...tinta(principal.elemento), '--lado': lado, '--entrada': `${PROFUNDIDADE_ENTRADA}px`, '--n': total } as CSSProperties}
    >
      <DefsEstacoes />
      <div ref={trilho} className="esc-trilho">
        {estacoes.map((estacao, posicao) => <span key={estacao.name} className="esc-ponto" style={{ '--i': posicao } as CSSProperties} aria-hidden="true" />)}
        <div ref={palco} className="esc-palco">
          <div className="esc-cena" aria-hidden="true">
            {camadas.map((c) => {
              const imagem = IMAGENS_ESTACOES[c.tom];
              return (
                <div key={c.estacao.name} className="esc-camada" data-fase={c.fase} data-tom={c.tom} style={tinta(c.elemento)}>
                  {imagem ? (
                    <ImagemCena src={imagem.src} atual={c.fase !== 'sai'} />
                  ) : (
                    <>
                      <svg className="esc-svg" viewBox="0 0 390 600" preserveAspectRatio="xMidYMax slice" focusable="false">
                        <FundoEstacao tom={c.tom} faseLua={faseLua} sul={sul} />
                      </svg>
                      <svg className="esc-svg" viewBox="0 0 390 600" preserveAspectRatio="xMidYMax slice" focusable="false">
                        <FrenteEstacao tom={c.tom} />
                      </svg>
                      <svg className="esc-svg esc-svg-particulas" viewBox="0 0 390 600" preserveAspectRatio="xMidYMax slice" focusable="false">
                        <ParticulasEstacao tom={c.tom} />
                      </svg>
                    </>
                  )}
                  <div className="esc-vinheta" />
                </div>
              );
            })}
            <div className="esc-titulos">
              {camadas.map((c) => (
                <p key={c.estacao.name} className="esc-titulo" data-fase={c.fase} data-texto={c.estacao.name} style={{ '--letras': letras } as CSSProperties}>
                  <span className="esc-palavra">{c.estacao.name}</span>
                </p>
              ))}
            </div>
          </div>

          <div className="esc-lateral">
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
            <div
              className="esc-indice"
              role="tablist"
              aria-label="Estações do ciclo"
              aria-orientation="vertical"
              onKeyDown={aoTeclar}
              onPointerMove={aoArrastar}
              style={{ '--pos': escolhida } as CSSProperties}
            >
              <span className="esc-aro" aria-hidden="true" />
              {estacoes.map((estacao, posicao) => {
                const tom = tomDe(estacao.name);
                const imagem = IMAGENS_ESTACOES[tom];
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
                    data-dist={Math.min(3, Math.abs(posicao - escolhida))}
                    style={{ '--i': posicao } as CSSProperties}
                    onClick={() => irPara(posicao)}
                  >
                    {imagem ? (
                      <img className="esc-mini-img" src={imagem.src} alt="" decoding="async" draggable={false} style={{ objectPosition: imagem.foco ?? '50% 60%' }} />
                    ) : (
                      <svg className="esc-mini-svg" viewBox={VIEWBOX_MINI} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
                        <FundoEstacao tom={tom} faseLua={faseLua} sul={sul} />
                        <FrenteEstacao tom={tom} />
                      </svg>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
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
