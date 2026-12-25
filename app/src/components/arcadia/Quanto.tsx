import { Minus, Plus } from 'lucide-react';

/** Um valor grande com menos e mais. Cada toque vai para o próximo múltiplo do passo, para um valor quebrado se arredondar. */
export function Quanto({ nome, valor, texto, passo, maximo, aoMudar }: { /** "o limite", "a duração". */ nome: string; valor: number; texto: string; passo: number; maximo: number; aoMudar: (valor: number) => void }) {
  return <div className="arc-quanto">
    <button type="button" className="ds-botao" data-tipo="secundario" data-icone="" aria-label={`Diminuir ${nome}`} disabled={valor <= passo} onClick={() => aoMudar(Math.max(passo, (Math.ceil(valor / passo) - 1) * passo))}><Minus size={20} aria-hidden="true" /></button>
    <output aria-live="polite">{texto}</output>
    <button type="button" className="ds-botao" data-tipo="secundario" data-icone="" aria-label={`Aumentar ${nome}`} disabled={valor >= maximo} onClick={() => aoMudar(Math.min(maximo, (Math.floor(valor / passo) + 1) * passo))}><Plus size={20} aria-hidden="true" /></button>
  </div>;
}
