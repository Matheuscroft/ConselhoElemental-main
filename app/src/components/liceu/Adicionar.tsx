import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Plus } from 'lucide-react';

/** O formulário só aparece quando a pessoa pede: primeiro o que já existe, depois o que dá para somar. */
export function Adicionar({ rotulo, children }: { rotulo: string; children: (fechar: () => void) => ReactNode }) {
  const [aberto, setAberto] = useState(false);
  const botao = useRef<HTMLButtonElement>(null), caixa = useRef<HTMLDivElement>(null), primeira = useRef(true);
  // O foco acompanha: entra na caixa ao abrir e volta ao botão ao fechar.
  useEffect(() => {
    if (primeira.current) { primeira.current = false; return; }
    if (aberto) { caixa.current?.focus({ preventScroll: true }); caixa.current?.scrollIntoView({ block: 'nearest' }); } else botao.current?.focus({ preventScroll: true });
  }, [aberto]);
  const fechar = () => setAberto(false);
  if (!aberto) return <button ref={botao} type="button" className="ds-botao liceu-adicionar" data-tipo="secundario" onClick={() => setAberto(true)}><Plus size={18} aria-hidden="true" />{rotulo}</button>;
  return <div ref={caixa} tabIndex={-1} className="liceu-novo" role="group" aria-label={rotulo}>
    {children(fechar)}
    <button type="button" className="ds-botao" data-tipo="fantasma" onClick={fechar}>Fechar sem adicionar</button>
  </div>;
}
