/** O desenho da Roda do Ano que se toca: as oito festas em volta, Yule no alto, o anel com as cores das estações e o Sol onde hoje está. */
import type { CSSProperties } from 'react';
import { FESTAS, type FestaId } from '@/lib/altar/guias/roda';
import { SABAS, anguloDoSaba, distancia, lugarDeHoje } from '@/lib/altar/roda';
import type { Hemisphere } from '@/lib/temporal/viradas-do-sol';

const diaEMes = (dia: string) => new Date(`${dia}T12:00:00`).toLocaleDateString('pt-BR', { day: 'numeric', month: 'short' });
/** Um ponto a `raio` do centro, em cem partes do quadro. */
const ponto = (graus: number, raio: number) => { const a = (graus - 90) * Math.PI / 180; return [50 + Math.cos(a) * raio, 50 + Math.sin(a) * raio]; };

/** O caminho do Sol, por dentro das figuras. */
const ORBITA = 23;

/** Decorativo: o nome da festa fica ao lado. */
export const DesenhoDaFesta = ({ id }: { id: FestaId }) => <img className="roda-desenho" src={`/compendio/sabas/${id}.webp`} alt="" width={400} height={400} loading="lazy" decoding="async" />;

export function RodaDasFestas({ hoje, hemisferio, dias, atual, aoEscolher }: { hoje: string; hemisferio: Hemisphere; dias: Readonly<Record<FestaId, string>>; atual: FestaId; aoEscolher: (id: FestaId) => void }) {
  const lugar = lugarDeHoje(hoje, hemisferio), [x, y] = ponto(lugar, ORBITA), [cx, cy] = ponto(anguloDoSaba(atual), ORBITA);
  return <nav className="roda" aria-label="Escolher o sabá">
    <i className="roda-anel" aria-hidden="true" />
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx={50} cy={50} r={ORBITA} />
      <circle className="roda-aceso" cx={cx} cy={cy} r={1.1} />
      <g className="roda-sol" transform={`translate(${x} ${y})`}><circle r={2.1} />{Array.from({ length: 8 }, (_, i) => <path key={i} d="M0-3.1V-4.3" transform={`rotate(${i * 45})`} />)}</g>
    </svg>
    <p className="roda-meio"><strong>{FESTAS[atual].nome}</strong><span>{diaEMes(dias[atual])}</span><small>{distancia(hoje, dias[atual])}</small></p>
    {SABAS.map(saba => { const id = saba.id as FestaId, [px, py] = ponto(anguloDoSaba(id), 40.5); return <button key={id} type="button" aria-current={id === atual || undefined} aria-label={`${saba.nome}, ${diaEMes(dias[id])}`} style={{ insetInlineStart: `${px}%`, insetBlockStart: `${py}%` } as CSSProperties} onClick={() => aoEscolher(id)}>
      <i aria-hidden="true"><img src={`/compendio/sabas/${id}.webp`} alt="" width={400} height={400} decoding="async" /></i><span aria-hidden="true">{saba.nome}</span>
    </button>; })}
  </nav>;
}

