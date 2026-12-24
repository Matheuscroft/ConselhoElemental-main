import { useState } from 'react';
import { Copy, Eye, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import { numeroEscondido } from '@/lib/documentos/regras';

/** O número fica escondido até a pessoa tocar em "Mostrar". Copiar não precisa mostrar. */
export function Numero({ numero, rotulo = 'Número' }: { numero: string; rotulo?: string }) {
  const [visivel, setVisivel] = useState(false), Icone = visivel ? EyeOff : Eye;
  const copiar = async () => {
    try { await navigator.clipboard.writeText(numero); toast.success('Número copiado.'); } catch { setVisivel(true); toast.error('Não foi possível copiar. Selecione o número e copie.'); }
  };
  return <div className="doc-numero">
    <p><span>{rotulo}</span><strong data-visivel={visivel || undefined}>{visivel ? numero : <><span aria-hidden="true">{numeroEscondido(numero)}</span><span className="sr-only">escondido</span></>}</strong></p>
    <button type="button" className="doc-redondo" aria-label={visivel ? 'Esconder o número' : 'Mostrar o número'} aria-pressed={visivel} onClick={() => setVisivel(!visivel)}><Icone size={18} aria-hidden="true" /></button>
    <button type="button" className="doc-redondo" aria-label="Copiar o número" onClick={() => void copiar()}><Copy size={18} aria-hidden="true" /></button>
  </div>;
}
