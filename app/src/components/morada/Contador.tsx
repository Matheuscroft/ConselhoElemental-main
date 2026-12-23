import { useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import './casa-viva.css';

/** Um número de 2 a 365 com menos e mais; o campo do meio também aceita digitar. */
export function Contador({ rotulo, valor, apagado, aoMudar }: { rotulo: string; valor: number; apagado?: boolean; aoMudar: (valor: number) => void }) {
  const [texto, setTexto] = useState<string | null>(null);
  const limitar = (numero: number) => Math.min(365, Math.max(2, Math.round(numero)));
  return <div className="mv-contador" data-apagado={apagado || undefined}>
    <button type="button" aria-label="Um dia a menos" onClick={() => aoMudar(limitar(valor - 1))} disabled={valor <= 2}><Minus size={18} aria-hidden="true" /></button>
    <label><input inputMode="numeric" aria-label={rotulo} value={texto ?? valor} onChange={e => { const so = e.target.value.replace(/\D/g, '').slice(0, 3); setTexto(so); if (Number(so) >= 2) aoMudar(limitar(Number(so))); }} onBlur={() => setTexto(null)} /><span>dias</span></label>
    <button type="button" aria-label="Um dia a mais" onClick={() => aoMudar(limitar(valor + 1))} disabled={valor >= 365}><Plus size={18} aria-hidden="true" /></button>
  </div>;
}
