import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { monthHref } from './celestial/month-navigation';
import { calor } from './elementos-dos-dias';
import type { Direcao } from './useDirecao';

export interface MesDoMapa {
  readonly data: Date;
  readonly concluidos: number;
  readonly compromissos: number;
  /** Concluídos em cada dia do mês, do dia 1 ao último. */
  readonly dias?: readonly number[];
}

/**
 * The year as twelve lamps: each month glows with how much was finished in it,
 * against the brightest month of the year, and the lamps light one after
 * another. Every lamp is a link to its month. A year with nothing finished is
 * an invitation, not a row of dark squares.
 */
export function MapaDoAno({ ano, meses, atual, returnTo, direcao }: {
  ano: number; meses: readonly MesDoMapa[]; atual: number | null; returnTo?: string; direcao?: Direcao;
}) {
  const maximo = meses.reduce((mais, mes) => Math.max(mais, mes.concluidos), 0);
  const vazio = maximo === 0;
  const maiorDia = meses.reduce((mais, mes) => Math.max(mais, ...(mes.dias ?? [0])), 0);
  const nivel = (valor: number) => (valor <= 0 || maiorDia <= 0 ? 0 : Math.min(4, Math.max(1, Math.ceil((valor / maiorDia) * 4))));
  return <section className="temporal-mapa ds-moldura" aria-labelledby="temporal-mapa-titulo">
    <h2 id="temporal-mapa-titulo" className="ds-titulo-ornado">O mapa de {ano}</h2>
    <p className="temporal-subtitulo">{vazio ? 'Os meses acendem conforme você conclui' : 'Quanto mais claro, mais você concluiu'}</p>
    <div className="temporal-mapa-grade" key={ano} data-direcao={direcao} data-vazio={vazio}>
      {meses.map((mes, indice) => {
        const nome = mes.data.toLocaleDateString('pt-BR', { month: 'long' });
        return <Link key={indice} className="temporal-mapa-mes" to={monthHref(mes.data)} state={returnTo ? { temporalReturn: returnTo } : undefined}
          data-current={atual === indice} data-acesa={mes.concluidos > 0}
          style={{ '--calor': calor(mes.concluidos, maximo).toFixed(2), '--i': indice } as CSSProperties}
          aria-label={`${nome}: ${mes.concluidos} registros de conclusão, ${mes.compromissos} compromissos`}>
          <span>{nome.slice(0, 3)}</span>
          <strong>{mes.concluidos}</strong>
          {mes.dias && <i className="temporal-mini" aria-hidden="true" style={{ '--desloca': (mes.data.getDay() + 6) % 7 } as CSSProperties}>
            {mes.dias.map((valor, dia) => <b key={dia} data-nivel={nivel(valor)} />)}
          </i>}
        </Link>;
      })}
    </div>
  </section>;
}
