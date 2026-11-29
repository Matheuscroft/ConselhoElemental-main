import type { CSSProperties } from 'react';
import type { seasonCycle } from '@/components/temporal/celestial/season-presentation';
import { temaDaEstacao } from '@/lib/temporal/ceu-dos-ciclos';
import { ELEMENTO_DA_ESTACAO } from './EstacaoPalco';
import { dataLonga, dataRomana, diasEntre } from './estacoes-formato';

type Estacoes = ReturnType<typeof seasonCycle>;

export interface LinhaDoAnoProps {
  readonly estacoes: Estacoes;
  readonly now: Date;
  /** Sem `onIr` a linha é só um desenho (a miniatura): nada nela é tocável. */
  readonly onIr?: (indice: number) => void;
  readonly mini?: boolean;
}

/**
 * As quatro estações em sequência, na largura real de cada uma, cada segmento na
 * tinta do elemento que a rege. O losango marca o dia de hoje; as datas de início
 * vêm em romano. Tocar numa estação leva o palco até ela.
 */
export function LinhaDoAno({ estacoes, now, onIr, mini = false }: LinhaDoAnoProps) {
  if (estacoes.length === 0) return null;
  const inicio = estacoes[0].start.getTime();
  const fim = estacoes[estacoes.length - 1].end.getTime();
  const hoje = Math.min(1, Math.max(0, (now.getTime() - inicio) / Math.max(1, fim - inicio)));
  const colunas = estacoes.map((e) => `${Math.max(1, diasEntre(e.start, e.end))}fr`).join(' ');
  const tinta = (nome: string) => ({ '--la-tinta': `var(--element-${ELEMENTO_DA_ESTACAO[temaDaEstacao(nome).tom]})` }) as CSSProperties;

  return (
    <div className="la" data-mini={mini || undefined} aria-hidden={mini || undefined}>
      <ol className="la-lista" style={{ gridTemplateColumns: colunas }}>
        {estacoes.map((estacao, indice) => {
          const miolo = (
            <>
              <span className="la-barra" />
              {mini ? null : (
                <>
                  <span className="la-nome">{estacao.name}</span>
                  <span className="la-data" aria-hidden="true">{dataRomana(estacao.start)}</span>
                </>
              )}
            </>
          );
          return (
            <li key={estacao.name} className="la-item" style={tinta(estacao.name)} data-atual={indice === 0 || undefined}>
              {onIr && !mini ? (
                <button type="button" className="la-seg" aria-current={indice === 0 ? 'date' : undefined} aria-label={`${estacao.name}, ${indice === 0 ? 'estação atual' : `começa em ${dataLonga(estacao.start)}`}. Ir à cena`} onClick={() => onIr(indice)}>{miolo}</button>
              ) : <span className="la-seg">{miolo}</span>}
            </li>
          );
        })}
      </ol>
      <span className="la-hoje" style={{ left: `${(hoje * 100).toFixed(2)}%` }} aria-hidden="true" />
    </div>
  );
}
