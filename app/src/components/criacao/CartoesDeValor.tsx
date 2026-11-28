import type { CSSProperties } from 'react';

export interface OpcaoDeValor { valor: number; nome: string; dica: string }

/**
 * "How much is it worth?": value cards with a flame of one to N bars. The options come from whoever renders it
 * (the cycle and the ritual pass their three, the invocation its five), so what is saved never changes here.
 */
export function CartoesDeValor({ opcoes, valor, onChange, rotulo, variante = 'chama' }: {
  opcoes: readonly OpcaoDeValor[]; valor: number; onChange: (valor: number) => void; rotulo: string;
  /** "runas": weight runes (one to N lit diamonds) and the line "+N pts"; only for options whose value IS the points. */
  variante?: 'chama' | 'runas';
}) {
  if (variante === 'runas') {
    return (
      <div className="cr-escolhas" data-colunas="3" role="group" aria-label={rotulo}>
        {opcoes.map((opcao, i) => (
          <button key={opcao.valor} type="button" className="cr-valor" data-runa="" aria-pressed={valor === opcao.valor} style={{ '--i': i } as CSSProperties} onClick={() => onChange(opcao.valor)}>
            <span className="cr-runas" aria-hidden="true">{opcoes.map((_, k) => <i key={k} data-aceso={k <= i || undefined} />)}</span>
            <strong>{opcao.nome}</strong><small>+{opcao.valor} pts</small><span className="sr-only">, {opcao.dica}</span>
          </button>
        ))}
      </div>
    );
  }
  return (
    <div className="cr-escolhas" data-colunas="3" role="group" aria-label={rotulo}>
      {opcoes.map((opcao, i) => (
        <button key={opcao.valor} type="button" className="cr-valor" aria-pressed={valor === opcao.valor} style={{ '--i': i } as CSSProperties} onClick={() => onChange(opcao.valor)}>
          <span className="cr-chama" aria-hidden="true">{Array.from({ length: i + 1 }, (_, k) => <i key={k} style={{ '--b': (k + 1) / opcoes.length } as CSSProperties} />)}</span>
          <strong>{opcao.nome}</strong><small>{opcao.dica}</small>
        </button>
      ))}
    </div>
  );
}

export default CartoesDeValor;
