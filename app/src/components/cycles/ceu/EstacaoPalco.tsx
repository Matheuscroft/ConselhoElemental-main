import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { SeloElemental } from '@/components/elemental/SeloElemental';
import { SEASON_STORIES, type seasonCycle } from '@/components/temporal/celestial/season-presentation';
import { temaDaEstacao, type TomDaEstacao } from '@/lib/temporal/ceu-dos-ciclos';
import { DURATION } from '@/lib/motion/motion';
import type { ElementId } from '@/types';
import { EstacaoTela } from './EstacaoTela';
import './ceu-dos-ciclos.css';
import './ceu-paginas.css';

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

const dataLonga = (data: Date) => data.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
const dataCurta = (data: Date) => data.toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' }).replace('.', '');
const inicioDoDia = (data: Date) => new Date(data.getFullYear(), data.getMonth(), data.getDate());
/** Whole days between two local dates, immune to the hour changing. */
const diasEntre = (de: Date, ate: Date) => Math.round((inicioDoDia(ate).getTime() - inicioDoDia(de).getTime()) / DIA_MS);
const tomDe = (nome: string): TomDaEstacao => temaDaEstacao(nome).tom;
const elementoDe = (nome: string): ElementId => ELEMENTO_DA_ESTACAO[tomDe(nome)];

const CENTRO = 120;
const R_FORA = 112;
const R_DENTRO = 64;
const FOLGA = 2;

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
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${R_FORA} ${R_FORA} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}A${R_DENTRO} ${R_DENTRO} 0 0 0 ${x3.toFixed(2)} ${y3.toFixed(2)}Z`;
}

export interface EstacaoPalcoProps {
  readonly estacoes: Estacoes;
  readonly now: Date;
  readonly hemisphere: 'north' | 'south';
  readonly onHemisphere: (valor: 'north' | 'south') => void;
}

/**
 * The clock of the year: a ring of four season quadrants (each with the seal of
 * its ruling element) and a pointer on today's place in the current season.
 * Choosing a season, by the ring, the vertical index or the arrow keys, turns
 * the ring until it sits on top and cross-fades the scene: sky, halo in the ink
 * of the element, title, a short sentence and the ruling element.
 */
export function EstacaoPalco({ estacoes, now, hemisphere, onHemisphere }: EstacaoPalcoProps) {
  const [escolhida, setEscolhida] = useState(0);
  const [anterior, setAnterior] = useState<number | null>(null);
  const [giro, setGiro] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const limpar = useRef<number>(0);
  const reduzido = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => () => window.clearTimeout(limpar.current), []);

  const atual = estacoes[0];
  if (!atual) return null;

  const escolher = (indice: number, foco = false) => {
    if (indice === escolhida) return;
    // The shortest way round, so the ring never spins three quarters to go back one.
    const alvo = -indice * 90;
    const delta = ((((alvo - giro) % 360) + 540) % 360) - 180;
    setGiro(giro + delta);
    setAnterior(escolhida);
    setEscolhida(indice);
    window.clearTimeout(limpar.current);
    limpar.current = window.setTimeout(() => setAnterior(null), reduzido ? 0 : DURATION.settle);
    if (foco) tabs.current[indice]?.focus();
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

  const totalDias = Math.max(1, diasEntre(atual.start, atual.end));
  const dia = Math.min(totalDias, Math.max(1, diasEntre(atual.start, now) + 1));
  const progresso = dia / totalDias;
  const anguloHoje = -45 + progresso * 90;
  const [hx, hy] = ponto(anguloHoje, R_FORA + 4);
  const [hx2, hy2] = ponto(anguloHoje, R_DENTRO - 6);

  const cena = (indice: number, fase: 'fixa' | 'entra' | 'sai') => {
    const estacao = estacoes[indice];
    const tema = temaDaEstacao(estacao.name);
    const elemento = elementoDe(estacao.name);
    const historia = SEASON_STORIES[estacao.name];
    const ultimo = new Date(estacao.end);
    ultimo.setDate(ultimo.getDate() - 1);
    const faltam = Math.max(0, diasEntre(now, estacao.start));
    const apoio = indice === 0
      ? `Dia ${dia} de ${totalDias}${estacoes[1] ? ` · faltam ${Math.max(0, diasEntre(now, estacoes[1].start))} ${Math.max(0, diasEntre(now, estacoes[1].start)) === 1 ? 'dia' : 'dias'} para ${estacoes[1].name.toLocaleLowerCase('pt-BR')}` : ''}`
      : `Começa em ${dataLonga(estacao.start)} · ${faltam} ${faltam === 1 ? 'dia' : 'dias'}`;
    return { estacao, tema, elemento, historia, ultimo, apoio, fase };
  };

  const principal = cena(escolhida, 'fixa');
  const saida = anterior === null ? null : cena(anterior, 'sai');
  const camadas = saida ? [saida, { ...principal, fase: 'entra' as const }] : [principal];
  const estiloCena = (c: ReturnType<typeof cena>) => ({
    '--ceu-cor': c.tema.cor, '--ceu-cor-2': c.tema.cor2, '--ceu-topo': c.tema.topo, '--ceu-vidro': c.tema.vidro,
    '--est-tinta': `var(--element-${c.elemento})`,
  }) as CSSProperties;

  return (
    <section
      className="est-palco"
      aria-label="O relógio do ano"
      data-estacao={principal.tema.tom}
      data-elemento={principal.elemento}
      data-movendo={anterior === null ? undefined : ''}
      style={{ ...estiloCena(principal), '--giro': giro } as CSSProperties}
    >
      <div className="est-ceu" aria-hidden="true">
        {camadas.map((c) => (
          <div key={c.estacao.name} className="est-camada" data-fase={c.fase} style={estiloCena(c)}>
            <EstacaoTela tom={c.tema.tom} cor={c.tema.cor} cor2={c.tema.cor2} />
            <span className="est-halo" />
          </div>
        ))}
      </div>

      <div className="est-relogio">
        <div className="est-anel-caixa">
          <div className="est-anel" aria-hidden="true">
            <svg viewBox="0 0 240 240" className="est-anel-svg" focusable="false">
              {estacoes.map((estacao, indice) => (
                <path
                  key={estacao.name}
                  className="est-setor"
                  d={setor(indice * 90)}
                  data-ativo={indice === escolhida || undefined}
                  data-atual={indice === 0 || undefined}
                  style={{ '--cor': `var(--element-${elementoDe(estacao.name)})` } as CSSProperties}
                  onClick={() => escolher(indice)}
                />
              ))}
              <g className="est-ponteiro">
                <line x1={hx2} y1={hy2} x2={hx} y2={hy} />
                <circle cx={hx} cy={hy} r="5" />
              </g>
            </svg>
            {estacoes.map((estacao, indice) => (
              <span key={estacao.name} className="est-selo" style={{ '--a': indice * 90 } as CSSProperties}>
                <SeloElemental element={elementoDe(estacao.name)} diametro={36} ativo={indice === escolhida} decorativo />
              </span>
            ))}
          </div>
          <span className="est-miolo" aria-hidden="true"><SeloElemental element={principal.elemento} diametro={56} ativo decorativo /></span>
        </div>

        <div className="est-indice" role="tablist" aria-label="Estações do ciclo" aria-orientation="vertical" onKeyDown={aoTeclar}>
          {estacoes.map((estacao, indice) => {
            const tema = temaDaEstacao(estacao.name);
            const elemento = elementoDe(estacao.name);
            return (
              <button
                key={estacao.name}
                ref={(no) => { tabs.current[indice] = no; }}
                type="button"
                role="tab"
                id={`est-tab-${indice}`}
                aria-selected={indice === escolhida}
                aria-controls="est-cena"
                tabIndex={indice === escolhida ? 0 : -1}
                className="est-mini elemental-press"
                data-estacao={tema.tom}
                data-elemento={elemento}
                style={{ '--ceu-topo': tema.topo, '--est-tinta': `var(--element-${elemento})` } as CSSProperties}
                onClick={() => escolher(indice)}
              >
                <span className="est-mini-quadro"><SeloElemental element={elemento} diametro={28} ativo={indice === escolhida} decorativo /></span>
                <span className="est-mini-texto">
                  <span className="est-mini-nome">{estacao.name}</span>
                  <span className="est-mini-data">{indice === 0 ? 'agora' : dataCurta(estacao.start)}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="est-textos" id="est-cena" role="tabpanel" aria-labelledby={`est-tab-${escolhida}`} aria-live="polite">
        {camadas.map((c) => (
          <article key={c.estacao.name} className="est-texto" data-fase={c.fase} style={estiloCena(c)} aria-hidden={c.fase === 'sai' || undefined}>
            <p className="temporal-eyebrow">{c.estacao === atual ? 'Estação atual' : 'Próxima'} · hemisfério {hemisphere === 'south' ? 'Sul' : 'Norte'}</p>
            <h3>{c.estacao.name}</h3>
            {c.historia ? <p className="est-frase">{c.historia.description}</p> : null}
            <p className="est-regente"><SeloElemental element={c.elemento} diametro={28} decorativo /><span>Elemento regente: <strong>{NOME_DO_ELEMENTO[c.elemento]}</strong></span></p>
            <p className="est-proxima">{dataLonga(c.estacao.start)} a {dataLonga(c.ultimo)}. {c.apoio}.</p>
          </article>
        ))}
      </div>
      <label className="temporal-select est-hemisferio">Explorar hemisfério<select value={hemisphere} onChange={(event) => onHemisphere(event.target.value === 'north' ? 'north' : 'south')}><option value="south">Hemisfério Sul</option><option value="north">Hemisfério Norte</option></select></label>
    </section>
  );
}
