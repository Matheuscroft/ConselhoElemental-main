import type { CSSProperties } from 'react';
import { FAIXAS, alturaDoVoo } from '@/lib/arcadia/voo';
import { horas } from '@/lib/arcadia/regras';

/** A régua de altura, na beira do palco: onde o balão está e onde começa cada faixa. Só desenho; a faixa vem escrita embaixo do relógio. */
export function Altimetro({ segundos }: { segundos: number }) {
  return <span className="arc-altura" aria-hidden="true" style={{ '--altura': alturaDoVoo(segundos) } as CSSProperties}>
    {FAIXAS.slice(1).map(faixa => <i key={faixa.de} data-passou={segundos >= faixa.de * 60 || undefined} style={{ '--altura': alturaDoVoo(faixa.de * 60) } as CSSProperties}>{horas(faixa.de)}</i>)}
    <b />
  </span>;
}
