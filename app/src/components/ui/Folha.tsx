import type { ReactNode } from 'react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { useAcimaDoTeclado } from '@/components/ui/useAcimaDoTeclado';

/** A folha do guia: sobe do pé da tela, com filete duplo de latão, e fica acima do teclado. `className` leva o escopo de quem chama. */
export function Folha({ titulo, descricao, aoFechar, className = '', children }: { titulo: string; descricao: string; aoFechar: () => void; className?: string; children: ReactNode }) {
  const acima = useAcimaDoTeclado();
  return <Sheet open onOpenChange={aberta => { if (!aberta) aoFechar(); }}>
    <SheetContent side="bottom" style={acima} data-teclado={acima ? '' : undefined} className={`elemental-system ds-folha ds-folha--baixo ${className}`.trim()}>
      <SheetHeader><SheetTitle>{titulo}</SheetTitle><SheetDescription>{descricao}</SheetDescription></SheetHeader>
      <div className="ds-folha-corpo">{children}</div>
    </SheetContent>
  </Sheet>;
}
