import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { SeloElemental } from '@/components/elemental/SeloElemental';
import { SEASON_STORIES, type seasonCycle } from '@/components/temporal/celestial/season-presentation';
import { temaDaEstacao, type TomDaEstacao } from '@/lib/temporal/ceu-dos-ciclos';
import { DURATION } from '@/lib/motion/motion';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import type { ElementId } from '@/types';
import { InterruptorHemisferio } from './InterruptorHemisferio';
import { IMAGENS_ESTACOES } from './estacoes-cenas';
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


export interface EstacaoPalcoProps {
  readonly estacoes: Estacoes;
  readonly now: Date;
  readonly hemisphere: 'north' | 'south';
  readonly onHemisphere: (valor: 'north' | 'south') => void;
}

/**
 * Estações como Scroll Index, num palco de altura fixa com rolagem própria e
 * DE LADO: uma seção por estação num contêiner com snap horizontal obrigatório.
 * Arrastar para cima ou para baixo é sempre a página (antes o palco prendia a
 * rolagem até a última estação; Matheus, 11/12/2026). As imagens
 * ficam atrás, empilhadas, e se fundem em 420 ms (só opacidade) conforme a
 * seção que ocupa o contêiner; o nome gigante cruza do mesmo jeito. As
 * miniaturas, numa pílula escura logo abaixo do desenho (nunca por cima dele),
 * marcam o lugar e levam à cena ao toque.
 * A página não é sequestrada: abaixo do palco tudo rola normalmente. A cena é
 * decorativa (aria-hidden): nome, datas e elemento regente estão no texto.
 */
export function EstacaoPalco({ estacoes, now, hemisphere, onHemisphere }: EstacaoPalcoProps) {
  const [escolhida, setEscolhida] = useState(0);
  const [movendo, setMovendo] = useState(false);
  const reduzido = useMotionPreference();
  const rolo = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const limpar = useRef<number>(0);
  const indiceRef = useRef(0);
  const total = estacoes.length;

  useEffect(() => () => window.clearTimeout(limpar.current), []);

  // A rolagem do contêiner escolhe a cena e afina a pílula; um rAF por quadro, só leitura de scrollLeft.
  useEffect(() => {
    const no = rolo.current;
    if (!no) return undefined;
    let quadro = 0;
    const medir = () => {
      quadro = 0;
      const largo = no.clientWidth;
      if (largo <= 0) return;
      const progresso = Math.min(total - 1, Math.max(0, no.scrollLeft / largo));
      tabs.current.forEach((botao, i) => {
        if (!botao) return;
        const d = Math.abs(i - progresso);
        botao.style.opacity = String(d <= 1 ? 1 - d * 0.25 : Math.max(0.3, 0.75 - (d - 1) * 0.25));
        botao.style.transform = `scale(${(1 + 0.15 * Math.max(0, 1 - d)).toFixed(3)})`;
      });
      const novo = Math.round(progresso);
      if (novo === indiceRef.current) return;
      indiceRef.current = novo;
      setEscolhida(novo);
      setMovendo(true);
      window.clearTimeout(limpar.current);
      limpar.current = window.setTimeout(() => setMovendo(false), DURATION.settle + 60);
      if (!reduzido && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') navigator.vibrate(8);
    };
    const aoRolar = () => { if (!quadro) quadro = window.requestAnimationFrame(medir); };
    // Mudou a largura (girar o celular, janela): a mesma estação continua na tela, sem parar entre duas.
    let largura = no.clientWidth;
    const aoMudarDeTamanho = () => {
      if (no.clientWidth === largura) return;
      largura = no.clientWidth;
      no.scrollTo({ left: indiceRef.current * largura });
      aoRolar();
    };
    const observador = typeof ResizeObserver === 'function' ? new ResizeObserver(aoMudarDeTamanho) : null;
    observador?.observe(no);
    no.addEventListener('scroll', aoRolar, { passive: true });
    aoRolar();
    return () => {
      no.removeEventListener('scroll', aoRolar);
      observador?.disconnect();
      window.cancelAnimationFrame(quadro);
    };
  }, [total, reduzido]);

  // Pré-carrega as imagens: a troca nunca espera.
  useEffect(() => {
    estacoes.forEach((estacao) => {
      const imagem = IMAGENS_ESTACOES[tomDe(estacao.name)];
      if (!imagem) return;
      const pre = new Image();
      pre.decoding = 'async';
      pre.src = imagem.src;
    });
  }, [estacoes]);

  const atual = estacoes[0];
  if (!atual) return null;

  const irPara = (destino: number, foco = false) => {
    const no = rolo.current;
    if (!no) return;
    no.scrollTo({ left: destino * no.clientWidth, behavior: reduzido ? 'auto' : 'smooth' });
    if (foco) tabs.current[destino]?.focus({ preventScroll: true });
  };

  const aoTeclar = (evento: KeyboardEvent) => {
    let destino: number | null = null;
    if (evento.key === 'ArrowDown' || evento.key === 'ArrowRight') destino = Math.min(total - 1, escolhida + 1);
    else if (evento.key === 'ArrowUp' || evento.key === 'ArrowLeft') destino = Math.max(0, escolhida - 1);
    else if (evento.key === 'Home') destino = 0;
    else if (evento.key === 'End') destino = total - 1;
    if (destino === null) return;
    evento.preventDefault();
    irPara(destino, true);
  };

  const totalDias = Math.max(1, diasEntre(atual.start, atual.end));
  const dia = Math.min(totalDias, Math.max(1, diasEntre(atual.start, now) + 1));
  const sul = hemisphere === 'south';

  const posicaoDe = escolhida;
  const estacao = estacoes[posicaoDe];
  const tema = temaDaEstacao(estacao.name);
  const elemento = elementoDe(estacao.name);
  const ultimo = new Date(estacao.end);
  ultimo.setDate(ultimo.getDate() - 1);
  const faltam = Math.max(0, diasEntre(now, estacao.start));
  const proxima = estacoes[1];
  const faltamProxima = proxima ? Math.max(0, diasEntre(now, proxima.start)) : 0;
  const apoio = posicaoDe === 0
    ? `Dia ${dia} de ${totalDias}${proxima ? ` · faltam ${faltamProxima} ${faltamProxima === 1 ? 'dia' : 'dias'} para ${proxima.name.toLocaleLowerCase('pt-BR')}` : ''}`
    : `Começa em ${dataLonga(estacao.start)} · ${faltam} ${faltam === 1 ? 'dia' : 'dias'}`;
  const historia = SEASON_STORIES[estacao.name];
  const letras = Math.max(...estacoes.map((e) => e.name.length));
  const tinta = (id: ElementId) => ({ '--est-tinta': `var(--element-${id})` }) as CSSProperties;

  return (
    <div className="est-bloco" data-estacao={tema.tom} data-reduzido={reduzido || undefined} style={{ '--n': total } as CSSProperties}>
      <section className="est-palco" aria-label="As estações do ano" data-movendo={movendo || undefined} style={{ '--pos': escolhida, '--letras': letras } as CSSProperties}>
        <div className="esc-cena" aria-hidden="true">
          {estacoes.map((e, posicao) => {
            const tom = tomDe(e.name);
            const imagem = IMAGENS_ESTACOES[tom];
            return (
              <div key={e.name} className="esc-camada" data-tom={tom} data-ativa={posicao === escolhida || undefined}>
                <div className="esc-par">
                  {imagem ? (
                    <img
                      ref={(no) => { if (no?.complete && no.naturalWidth > 0) no.dataset.pronta = ''; }}
                      className="esc-imagem"
                      src={imagem.src}
                      alt=""
                      decoding="async"
                      fetchPriority={posicao === 0 ? 'high' : 'auto'}
                      draggable={false}
                      onLoad={(evento) => { evento.currentTarget.dataset.pronta = ''; }}
                    />
                  ) : null}
                </div>
                <div className="esc-vinheta" />
              </div>
            );
          })}
          <div className="esc-titulos">
            {estacoes.map((e, posicao) => (
              <p key={e.name} className="esc-titulo" data-ativa={posicao === escolhida || undefined} data-texto={e.name}>
                <span className="esc-palavra">{e.name}</span>
              </p>
            ))}
          </div>
        </div>

        <div ref={rolo} className="esc-rolo" tabIndex={0} aria-label="Rolar entre as estações">
          {estacoes.map((e) => <span key={e.name} className="esc-secao" aria-hidden="true" />)}
        </div>
      </section>

        <div
          className="esc-indice"
          role="tablist"
          aria-label="Estações do ciclo"
          onKeyDown={aoTeclar}
          style={{ '--pos': escolhida } as CSSProperties}
        >
          <span className="esc-aro" aria-hidden="true" />
          {estacoes.map((e, posicao) => {
            const tom = tomDe(e.name);
            const imagem = IMAGENS_ESTACOES[tom];
            return (
              <button
                key={e.name}
                ref={(no) => { tabs.current[posicao] = no; }}
                type="button"
                role="tab"
                id={`est-tab-${posicao}`}
                aria-selected={posicao === escolhida}
                aria-controls="est-cena"
                aria-label={`${e.name}, ${posicao === 0 ? 'estação atual' : `começa em ${dataLonga(e.start)}`}`}
                tabIndex={posicao === escolhida ? 0 : -1}
                className="esc-mini"
                data-ativa={posicao === escolhida || undefined}
                data-dist={Math.min(3, Math.abs(posicao - escolhida))}
                onClick={() => irPara(posicao)}
              >
                {imagem ? <img className="esc-mini-img" src={imagem.src} alt="" decoding="async" draggable={false} style={{ objectPosition: imagem.foco ?? '50% 60%' }} /> : null}
              </button>
            );
          })}
        </div>

      <div className="esc-leitura" id="est-cena" role="tabpanel" aria-labelledby={`est-tab-${escolhida}`} aria-live="polite">
        <article key={estacao.name} className="est-texto" style={tinta(elemento)}>
          <p className="temporal-eyebrow">{posicaoDe === 0 ? 'Agora' : 'Próxima'} · hemisfério {sul ? 'Sul' : 'Norte'}</p>
          <h2>{estacao.name}</h2>
          {historia ? <p className="est-frase">{historia.description}</p> : null}
          <p className="est-regente"><SeloElemental element={elemento} diametro={28} decorativo /><span>Elemento regente: <strong>{NOME_DO_ELEMENTO[elemento]}</strong></span></p>
          <p className="est-datas" aria-label={`${dataLonga(estacao.start)} a ${dataLonga(ultimo)}`}>
            <span aria-hidden="true">{dataRomana(estacao.start)} <i>a</i> {dataRomana(ultimo)}</span>
          </p>
          <p className="est-proxima">{apoio}.</p>
        </article>
      </div>
      <InterruptorHemisferio valor={hemisphere} onChange={onHemisphere} />
    </div>
  );
}
