import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import './casa-viva.css';

/** Um número de 2 a `maximo` (365) com menos e mais; o campo do meio também aceita digitar. */
export function Contador({ rotulo, valor, apagado, maximo = 365, aoMudar }: { rotulo: string; valor: number; maximo?: number; apagado?: boolean; aoMudar: (valor: number) => void }) {
  const [texto, setTexto] = useState<string | null>(null);
  const limitar = (numero: number) => Math.min(maximo, Math.max(2, Math.round(numero)));
  return <div className="mv-contador" data-apagado={apagado || undefined}>
    <button type="button" className="ds-botao" data-tipo="secundario" data-icone="" aria-label="Um dia a menos" onClick={() => aoMudar(limitar(valor - 1))} disabled={valor <= 2}><Minus size={18} aria-hidden="true" /></button>
    <label><input inputMode="numeric" aria-label={rotulo} value={texto ?? valor} onChange={e => { const so = e.target.value.replace(/\D/g, '').slice(0, String(maximo).length); setTexto(so); if (Number(so) >= 2) aoMudar(limitar(Number(so))); }} onBlur={() => setTexto(null)} /><span>dias</span></label>
    <button type="button" className="ds-botao" data-tipo="secundario" data-icone="" aria-label="Um dia a mais" onClick={() => aoMudar(limitar(valor + 1))} disabled={valor >= maximo}><Plus size={18} aria-hidden="true" /></button>
  </div>;
}
