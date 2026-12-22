import { useState } from 'react';
import './foco.css';

/** Um algarismo: o novo sobe, o antigo sai por cima. Só o que muda se mexe. */
function Digito({ valor }: { valor: string }) {
  const [par, setPar] = useState<{ valor: string; antes: string | null }>({ valor, antes: null });
  if (par.valor !== valor) setPar({ valor, antes: par.valor });
  return <span className="foco-digito"><span key={valor} className="foco-digito-entra" data-parado={par.antes === null || undefined}>{valor}</span>{par.antes !== null && <span key={`-${par.antes}`} className="foco-digito-sai">{par.antes}</span>}</span>;
}
/** O relógio que troca só o algarismo que mudou. */
export function Digitos({ time }: { time: string }) {
  const simbolos = time.split('');
  // Keyed from the right, so an hour appearing does not remount the minutes.
  return <span className="foco-digitos" aria-hidden="true">{simbolos.map((simbolo, i) => simbolo === ':' ? <span key={simbolos.length - i} className="foco-doispontos">:</span> : <Digito key={simbolos.length - i} valor={simbolo} />)}</span>;
}
