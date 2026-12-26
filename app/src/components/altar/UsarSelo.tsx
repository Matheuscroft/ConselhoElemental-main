/** "Usar num ritual", ao lado do selo de um anjo ou planeta: abre um ritual novo já com ele de símbolo. Não paga e não diz como usar. */
import { useState } from 'react';
import { toast } from 'sonner';
import { FolhaDoRitual } from './FolhaDoRitual';

export function UsarSelo({ marca, de }: { marca: string; /** "o selo de Miguel" */ de: string }) {
  const [aberto, setAberto] = useState(false);
  return <>
    <button type="button" className="ds-elo selo-usar" aria-label={`Usar num ritual ${de}`} onClick={() => setAberto(true)}>Usar num ritual</button>
    {aberto && <FolhaDoRitual rascunho={{ marca }} aoCriar={() => toast('Ritual guardado. Está na aba Rituais.')} aoFechar={() => setAberto(false)} />}
  </>;
}
