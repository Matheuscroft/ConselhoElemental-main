import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { ELEMENT_ORDER } from '@/components/elemental/navigation';
import { useChegada } from './useChegada';
import type { ElementId } from '@/constants';
import './equilibrio-elemental.css';

/** What the panel reads of one element; the page already computed it. */
export interface FatiaEquilibrio {
  readonly id: ElementId;
  readonly pontos: number;
  readonly porcentagem: number;
  /** Percent of this element's points that came from the Ofício (ADR-008, decisão 14): only shown, as stripes. */
  readonly doOficio?: number;
}

const NOMES: Record<ElementId, string> = { terra: 'Terra', fogo: 'Fogo', agua: 'Água', ar: 'Ar' };
/** The steepest a beam leans, in degrees, when one side holds everything. */
const ANGULO_MAX = 14;

const formatar = (valor: number) => valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 });

const juntar = (ids: readonly ElementId[]) => {
  const nomes = ids.map((id) => NOMES[id]);
  return nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes[nomes.length - 1]}` : nomes[0] ?? '';
};

/** The short line under the scale, from the same points the plates weigh. */
function frase(ordenadas: readonly FatiaEquilibrio[]) {
  const maior = Math.max(...ordenadas.map((fatia) => fatia.pontos));
  const menor = Math.min(...ordenadas.map((fatia) => fatia.pontos));
  const lideres = ordenadas.filter((fatia) => fatia.pontos === maior).map((fatia) => fatia.id);
  const fracos = ordenadas.filter((fatia) => fatia.pontos === menor).map((fatia) => fatia.id);
  if (maior === menor) return { lideres, fracos, texto: 'Os quatro elementos estão em equilíbrio' };
  return { lideres, fracos, texto: `${juntar(lideres)} ${lideres.length > 1 ? 'lideram' : 'lidera'} · ${juntar(fracos)} ${fracos.length > 1 ? 'precisam' : 'precisa'} de atenção` };
}

/** Lean of a beam, in degrees: positive sinks the right end. Proportional to the gap, never past the maximum. */
const inclinar = (esquerda: number, direita: number) => {
  const soma = esquerda + direita;
  return soma <= 0 ? 0 : Number((ANGULO_MAX * (direita - esquerda) / soma).toFixed(2));
};

/** One plate: chains, brass bowl, the element's medallion and its share below. */
function Prato({ fatia, lado, vazio, lider, fraco, inclinacao }: {
  fatia: FatiaEquilibrio;
  lado: -1 | 1;
  vazio: boolean;
  lider: boolean;
  fraco: boolean;
  inclinacao: number;
}) {
  const aceso = lider && !vazio;
  return (
    <g transform={`translate(${lado * 38} 0)`}>
      <g className="eq-prato" style={{ '--contra': `${-inclinacao}deg` } as CSSProperties} data-element={fatia.id} data-lider={aceso} data-fraco={fraco && !vazio} data-vazio={vazio}>
        <g className="eq-correntes">
          <path d="M0 0 L-19 50 M0 0 L19 50 M0 0 V30" />
          <circle cx="0" cy="0" r="2.4" className="eq-argola" />
        </g>
        {aceso && <g className="eq-brilho"><circle cx="0" cy="35" r="27" opacity=".1" /><circle cx="0" cy="35" r="21" opacity=".16" /></g>}
        <path className="eq-bacia" d="M-23 49 H23 C21 62 11 66 0 66 C-11 66 -21 62 -23 49 Z" />
        {(fatia.doOficio ?? 0) > 0 && <path className="eq-bacia-oficio" d="M-23 49 H23 C21 62 11 66 0 66 C-11 66 -21 62 -23 49 Z" fill="url(#eq-listras)" style={{ opacity: .35 + .65 * (fatia.doOficio ?? 0) / 100 }} />}
        <path className="eq-bacia-luz" d="M-21 51 H8" />
        <path className="eq-filigrana" d="M-12 58 Q0 62 12 58 M-6 54.5 H6" />
        <ellipse className="eq-borda" cx="0" cy="49" rx="23" ry="3" />
        <g className="eq-medalhao" transform="translate(0 35)">
          <circle className="eq-medalhao-disco" r="14" />
          <circle className="eq-medalhao-aro" r="14" />
          <g transform="translate(-9 -9)"><ArcaneIcon name={fatia.id} size={18} semOrnamento className="eq-medalhao-glifo" /></g>
        </g>
        <text className="eq-pct" x="0" y="82" textAnchor="middle">{vazio ? '0%' : `${formatar(fatia.porcentagem)}%`}</text>
      </g>
    </g>
  );
}

/**
 * The balance of the four, as a brass scale in a tree: a main beam hangs two
 * small scales, one for Fire against Water, one for Earth against Air. Each
 * beam leans with the points of its two sides (the heavier plate sinks), the
 * main one with Fire plus Water against Earth plus Air. Plates counter-rotate
 * so they hang plumb. The leader's medallion is the only lit one. Only
 * transform and opacity move; without points everything is level and unlit.
 */
export function EquilibrioElemental({ fatias, total, areasAtivas, className }: {
  fatias: readonly FatiaEquilibrio[];
  total: number;
  areasAtivas: number;
  /** The frame the page puts the scale in (`ds-moldura`, the guide style). */
  className?: string;
}) {
  const painelRef = useRef<HTMLElement>(null);
  const chegou = useChegada(painelRef);
  const [visivel, setVisivel] = useState(false);
  const vazio = total <= 0;
  const ordenadas = ELEMENT_ORDER.map((id) => fatias.find((fatia) => fatia.id === id) ?? { id, pontos: 0, porcentagem: 0 });
  const por = (id: ElementId) => ordenadas.find((fatia) => fatia.id === id) as FatiaEquilibrio;
  const { lideres, fracos, texto } = frase(ordenadas);
  const dominante = vazio ? null : lideres[0] ?? null;
  const nivelado = vazio || lideres.length === ordenadas.length;
  const esquerda = por('fogo').pontos + por('agua').pontos;
  const direita = por('terra').pontos + por('ar').pontos;
  const principal = vazio ? 0 : inclinar(esquerda, direita);
  const subFogoAgua = vazio ? 0 : inclinar(por('fogo').pontos, por('agua').pontos);
  const subTerraAr = vazio ? 0 : inclinar(por('terra').pontos, por('ar').pontos);
  const lado = principal === 0 ? 'nivelada' : principal < 0 ? 'pende para Fogo e Água' : 'pende para Terra e Ar';
  const descricao = vazio
    ? 'Balança dos quatro elementos, ainda sem pontos: os quatro pratos vazios, apagados e nivelados'
    : `Balança dos quatro elementos: ${ordenadas.map((fatia) => `${NOMES[fatia.id]} ${formatar(fatia.porcentagem)}%${(fatia.doOficio ?? 0) > 0 ? `, ${fatia.doOficio}% do Ofício` : ''}`).join(', ')}. A trave principal ${lado}. ${texto}`;

  // The slow rest sway only runs while the scale is on screen.
  useEffect(() => {
    const alvo = painelRef.current;
    if (!alvo) return;
    const observador = new IntersectionObserver((avisos) => setVisivel(Boolean(avisos[avisos.length - 1].isIntersecting)));
    observador.observe(alvo);
    return () => observador.disconnect();
  }, []);

  const estilo = { '--ang-principal': `${principal}deg`, '--ang-fa': `${subFogoAgua}deg`, '--ang-ta': `${subTerraAr}deg` } as CSSProperties;
  const prato = (id: ElementId, lado: -1 | 1, inclinacao: number) => (
    <Prato fatia={por(id)} lado={lado} vazio={vazio} lider={!nivelado && lideres.includes(id)} fraco={!nivelado && fracos.includes(id)} inclinacao={inclinacao} />
  );

  return (
    <section ref={painelRef} className={className ? `eq-painel ${className}` : 'eq-painel'} aria-labelledby="eq-titulo" data-vazio={vazio} data-chegou={chegou} data-visivel={visivel}>
      <h2 id="eq-titulo" className="ds-titulo-ornado">
        <svg className="eq-icone" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M12 4V20 M8 20H16 M4 6H20 M4 6V9 M20 6V9 M1.5 9H6.5 M17.5 9H22.5 M3 9V12 M5 9V12 M19 9V12 M21 9V12 M2 12H6 M18 12H22" />
        </svg>
        A balança dos quatro
      </h2>
      <p className="eq-total">{formatar(total)} pontos registrados</p>
      <div className="eq-corpo">
        <div className="eq-balanca" role="img" aria-label={descricao} style={estilo}>
          <svg viewBox="0 0 330 232" aria-hidden="true" focusable="false">
            <defs>
              <linearGradient id="eq-latao" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" style={{ stopColor: '#f0dca8' }} />
                <stop offset=".38" style={{ stopColor: 'var(--mat-latao)' }} />
                <stop offset=".72" stopColor="#9c7f45" />
                <stop offset="1" stopColor="#6e5730" />
              </linearGradient>
              <pattern id="eq-listras" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="3" height="6" fill="#fff" fillOpacity=".85" /></pattern>
              <linearGradient id="eq-pedra" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0" style={{ stopColor: 'rgb(var(--el-muted) / .55)' }} />
                <stop offset="1" style={{ stopColor: 'rgb(var(--el-canvas))' }} />
              </linearGradient>
            </defs>

            {/* Stone base and brass column, lit from the upper left. */}
            <g className="eq-coluna">
              <ellipse className="eq-sombra" cx="168" cy="219" rx="62" ry="6" />
              <path className="eq-pedra" d="M101 220 L112 202 H218 L229 220 Z" />
              <path className="eq-pedra-luz" d="M112 203 H214" />
              <path className="eq-latao" d="M155 202 L158 190 H172 L175 202 Z" />
              <path className="eq-latao" d="M160 190 L162 40 H168 L170 190 Z" />
              <path className="eq-filete" d="M162.6 48 V186" />
              <ellipse className="eq-latao" cx="165" cy="170" rx="9" ry="4.5" />
              <ellipse className="eq-latao" cx="165" cy="120" rx="6.5" ry="3.5" />
              <ellipse className="eq-latao" cx="165" cy="78" rx="8" ry="4" />
              <path className="eq-filigrana" d="M165 168 C150 160 148 148 158 146 M165 168 C180 160 182 148 172 146 M165 100 C153 96 152 86 160 86 M165 100 C177 96 178 86 170 86" />
            </g>

            <g className="eq-balanco">
              <g transform="translate(165 40)">
                <g className="eq-trave eq-trave--principal">
                  <path className="eq-latao" d="M-105 -2.5 Q0 -6 105 -2.5 L105 2.5 Q0 6 -105 2.5 Z" />
                  <path className="eq-filete" d="M-98 -1.5 Q0 -4 98 -1.5" />
                  <path className="eq-filigrana" d="M-84 0 Q-74 -4 -64 0 T-44 0 M84 0 Q74 -4 64 0 T44 0 M-30 0 H30" />
                  <circle className="eq-latao" cx="-107" cy="0" r="4.5" />
                  <circle className="eq-latao" cx="107" cy="0" r="4.5" />
                  <path className="eq-latao" d="M0 -11 L9 0 L0 11 L-9 0 Z" />
                  <circle className="eq-gema" cx="0" cy="0" r="2.6" />

                {/* Left little scale: Fire against Water. */}
                <g transform="translate(-105 0)">
                  <g className="eq-contra">
                    <path className="eq-gancho" d="M0 4 V20" />
                    <g transform="translate(0 22)">
                      <g className="eq-trave eq-trave--fa">
                        <path className="eq-latao" d="M-38 -2 Q0 -5 38 -2 L38 2 Q0 5 -38 2 Z" />
                        <path className="eq-filigrana" d="M-30 0 H-8 M8 0 H30" />
                        <path className="eq-latao" d="M0 -6 L5 0 L0 6 L-5 0 Z" />
                        {prato('fogo', -1, subFogoAgua)}
                        {prato('agua', 1, subFogoAgua)}
                      </g>
                    </g>
                  </g>
                </g>

                {/* Right little scale: Earth against Air. */}
                <g transform="translate(105 0)">
                  <g className="eq-contra">
                    <path className="eq-gancho" d="M0 4 V20" />
                    <g transform="translate(0 22)">
                      <g className="eq-trave eq-trave--ta">
                        <path className="eq-latao" d="M-38 -2 Q0 -5 38 -2 L38 2 Q0 5 -38 2 Z" />
                        <path className="eq-filigrana" d="M-30 0 H-8 M8 0 H30" />
                        <path className="eq-latao" d="M0 -6 L5 0 L0 6 L-5 0 Z" />
                        {prato('terra', -1, subTerraAr)}
                        {prato('ar', 1, subTerraAr)}
                      </g>
                    </g>
                  </g>
                </g>
                </g>
              </g>
            </g>
          </svg>
        </div>

        <div className="eq-leitura">
          {vazio
            ? <p className="eq-frase">Registre encargos para ver o equilíbrio</p>
            : <p className="eq-frase" data-dominante={dominante}>{texto}</p>}
          {ordenadas.some((fatia) => (fatia.doOficio ?? 0) > 0) && <p className="eq-oficio">Listras: parte que veio do Ofício. {ordenadas.filter((fatia) => (fatia.doOficio ?? 0) > 0).map((fatia) => `${NOMES[fatia.id]} ${formatar(fatia.porcentagem)}% · ${fatia.doOficio}% do Ofício`).join(' · ')}</p>}
        </div>

        <table className="sr-only">
          <caption>Pontos por elemento</caption>
          <thead><tr><th scope="col">Elemento</th><th scope="col">Pontos</th><th scope="col">Parte</th><th scope="col">Do Ofício</th></tr></thead>
          <tbody>
            {ordenadas.map((fatia) => (
              <tr key={fatia.id}><th scope="row">{NOMES[fatia.id]}</th><td>{formatar(fatia.pontos)}</td><td>{formatar(fatia.porcentagem)}%</td><td>{fatia.doOficio ?? 0}%</td></tr>
            ))}
          </tbody>
        </table>

        <p className="eq-nota">{areasAtivas} {areasAtivas === 1 ? 'área com registros' : 'áreas com registros'}. {vazio ? 'Prontas para receber seus registros.' : 'A distribuição mostra onde seus pontos foram registrados.'}</p>
      </div>
    </section>
  );
}

export default EquilibrioElemental;
