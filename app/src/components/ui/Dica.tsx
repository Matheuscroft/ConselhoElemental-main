import { useState, type ReactNode } from 'react';
import { Sparkles, X } from 'lucide-react';

/** Uma dica de primeira visita: aparece até a pessoa fechar, neste aparelho. */
export function Dica({ chave, children }: { chave: string; children: ReactNode }) {
  const nome = `ce:dica:${chave}`;
  const [aberta, setAberta] = useState(() => { try { return localStorage.getItem(nome) === null; } catch { return false; } });
  if (!aberta) return null;
  return <aside className="dica-de-uso" role="note">
    <Sparkles size={16} aria-hidden="true" /><p>{children}</p>
    <button type="button" aria-label="Fechar a dica" onClick={() => { try { localStorage.setItem(nome, '1'); } catch { /* vale só nesta visita */ } setAberta(false); }}><X size={16} aria-hidden="true" /></button>
  </aside>;
}
