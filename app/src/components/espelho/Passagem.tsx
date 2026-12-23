import { useEffect, useState, type ReactNode } from 'react';

/** O tempo passando: as fotos do assunto uma depois da outra, na mesma moldura, com o dia embaixo. Acaba sozinho; um toque para antes. */
export function Passagem({ quadros, aoFim }: { quadros: readonly { id: string; rotulo: string; figura: ReactNode }[]; aoFim: () => void }) {
  const [vez, setVez] = useState(0), ultimo = quadros.length - 1;
  useEffect(() => { const espera = window.setTimeout(() => { if (vez < ultimo) setVez(vez + 1); else aoFim(); }, vez < ultimo ? 1150 : 2200); return () => window.clearTimeout(espera); }, [vez, ultimo, aoFim]);
  return <button type="button" className="ft-passagem" aria-label="Parar de ver o tempo passar" onClick={aoFim}>
    {quadros.map((quadro, i) => <span key={quadro.id} className="espelho-quadro" data-visto={i <= vez || undefined} aria-hidden={i !== vez}>{quadro.figura}</span>)}
    <span className="ft-marcos" aria-hidden="true">{quadros.map((quadro, i) => <i key={quadro.id} data-visto={i <= vez || undefined} />)}</span>
    <span className="ft-rotulo" data-lado="meio" role="status">{quadros[vez].rotulo}</span>
  </button>;
}
