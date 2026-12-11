import { useState } from 'react';
import { TEXTOS_EM_REVISAO } from '@/lib/astrologia/textos';
import type { Dica } from '@/lib/astrologia/dicas';

const POUCAS = 3;

/** Dicas curtas do dia: o conselho, de onde vem e o que pode trazer. Reflexão, não previsão. */
export function Dicas({ dicas }: { dicas: readonly Dica[] }) {
  const [todas, setTodas] = useState(false);
  if (!dicas.length) return null;
  const visiveis = todas ? dicas : dicas.slice(0, POUCAS);
  return <>
    <ul className="astro-dicas">{visiveis.map(dica => <li key={dica.chave} className="astro-dica" data-tom={dica.tom}>
      <strong>{dica.titulo}</strong>
      <small>{dica.origem}</small>
      <p>{dica.texto}</p>
    </li>)}</ul>
    {dicas.length > POUCAS && <button type="button" className="astro-link" onClick={() => setTodas(!todas)}>{todas ? 'Mostrar menos' : `Ver todas (${dicas.length})`}</button>}
    <p className="astro-nota">Um convite à reflexão, não uma previsão.{TEXTOS_EM_REVISAO ? ' Textos em revisão.' : ''}</p>
  </>;
}
