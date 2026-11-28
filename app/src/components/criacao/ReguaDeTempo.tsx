import type { CSSProperties } from 'react';

export interface NoDaRegua { valor: number; rotulo: string; /** The full name for assistive technology when the visible label is short. */ nome?: string }

/** "How long does it take?": a brass line with a diamond knot for each option; the chosen one is lit and named in the display face. */
export function ReguaDeTempo({ nos, valor, onChange, rotulo, leitura = false }: {
  nos: readonly NoDaRegua[]; valor: number; onChange: (valor: number) => void; rotulo: string;
  /** Names the chosen value in the display face above its knot, and makes the knot a medallion. */
  leitura?: boolean;
}) {
  const indice = Math.max(0, nos.findIndex((no) => no.valor === valor));
  const regua = (
    <div className="cr-regua" role="group" aria-label={rotulo} style={{ '--cr-n-regua': nos.length } as CSSProperties}>
      {nos.map((no) => (
        <button key={no.valor} type="button" aria-pressed={valor === no.valor} aria-label={no.nome} onClick={() => onChange(no.valor)}>
          <i aria-hidden="true" /><span>{no.rotulo}</span>
        </button>
      ))}
    </div>
  );
  if (!leitura) return regua;
  return (
    <div className="cr-regua-bloco" style={{ '--cr-n-regua': nos.length, '--cr-i': indice } as CSSProperties}>
      <p className="cr-regua-leitura" aria-hidden="true">{nos[indice]?.nome ?? nos[indice]?.rotulo}</p>
      {regua}
    </div>
  );
}

export default ReguaDeTempo;
