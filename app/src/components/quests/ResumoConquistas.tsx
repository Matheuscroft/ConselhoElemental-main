import { useId, type ReactNode } from 'react';
import './arco-de-pedra.css';

/** The arch has twelve voussoirs, each one a twelfth of the average progress. */
export const ADUELAS = 12;

const CENTRO = 100;
const BASE = 118;
const RAIO_INTERNO = 100;
const RAIO_EXTERNO = 118;
const PASSO = 70 / (ADUELAS / 2);

const ponto = (raio: number, graus: number) => {
  const rad = (graus * Math.PI) / 180;
  return `${(CENTRO + 50 + raio * Math.cos(rad)).toFixed(2)} ${(BASE - raio * Math.sin(rad)).toFixed(2)}`;
};

/** Left half of a pointed (equilateral) arch: six wedges from the springing to the keystone, drawn on the circle centred on the right springing point. */
const CUNHAS = Array.from({ length: ADUELAS / 2 }, (_, i) => {
  const a0 = 180 - i * PASSO;
  const a1 = 180 - (i + 1) * PASSO;
  return `M${ponto(RAIO_INTERNO, a0)}A${RAIO_INTERNO} ${RAIO_INTERNO} 0 0 1 ${ponto(RAIO_INTERNO, a1)}L${ponto(RAIO_EXTERNO, a1)}A${RAIO_EXTERNO} ${RAIO_EXTERNO} 0 0 0 ${ponto(RAIO_EXTERNO, a0)}Z`;
});

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;

/**
 * The stone arch of the cathedral under construction: the one real pane of glass of each screen, with the
 * summary as the arch itself. A voussoir is brass when done (`floor(media / 100 * 12)`), the next one breathes in
 * opacity, the rest is dim stone. The three numbers sit under it as a caption in the display face.
 * Empty: all stone, an invitation instead of the caption.
 */
export function ResumoConquistas({ total, ativas, media, unidade, convite, acao }: {
  total: number; ativas: number; media: number;
  unidade: { um: string; varios: string; ativa: string; ativas: string; construcao: string };
  convite: string;
  /** Botões do convite; só aparecem quando não há nada ainda. */
  acao?: ReactNode;
}) {
  const recorte = `arco-${useId().replace(/\W/g, '')}`;
  const vazio = total === 0;
  const feitas = vazio ? 0 : Math.min(ADUELAS, Math.floor((Math.max(0, media) * ADUELAS) / 100));
  const proxima = vazio || feitas >= ADUELAS ? -1 : feitas;
  const nome = `${plural(total, unidade.um, unidade.varios)} · ${plural(ativas, unidade.ativa, unidade.ativas)} · ${media}%`;
  const descricao = vazio
    ? `Arco de pedra da ${unidade.construcao}, ainda sem nenhuma aduela. ${convite}`
    : `Arco de pedra da ${unidade.construcao}: ${feitas} de ${ADUELAS} aduelas em latão. ${plural(total, unidade.um, unidade.varios)}, ${plural(ativas, unidade.ativa, unidade.ativas)}, progresso médio de ${media}%.`;
  const aduela = (indice: number, caminho: string, chave: string) => (
    <path key={chave} d={caminho} className="cq-arco-aduela" data-feita={indice < feitas ? '' : undefined} data-proxima={indice === proxima ? '' : undefined} />
  );
  const desenho = <svg className="cq-arco-desenho" viewBox="0 0 200 128" role="img" aria-label={descricao}>
    <defs><clipPath id={recorte}><rect x="0" y="0" width={CENTRO} height="128" /></clipPath></defs>
    <g clipPath={`url(#${recorte})`}>{CUNHAS.map((d, i) => aduela(i, d, `e${i}`))}</g>
    <g transform={`translate(${CENTRO * 2} 0) scale(-1 1)`}>
      <g clipPath={`url(#${recorte})`}>{CUNHAS.map((d, i) => aduela(ADUELAS - 1 - i, d, `d${i}`))}</g>
    </g>
    <line className="cq-arco-base" x1="24" x2="176" y1="124" y2="124" />
  </svg>;
  return <div className="cq-resumo">
    {vazio
      ? <section className="ds-convite cq-arco" aria-label="Resumo" data-vazio="">
        {desenho}
        <p className="cq-arco-convite">{convite}</p>
        {acao}
      </section>
      : <section className="ds-moldura cq-arco" aria-label="Resumo">
        {desenho}
        <p className="cq-arco-legenda">{nome}</p>
      </section>}
  </div>;
}
