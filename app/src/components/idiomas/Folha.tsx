import type { ReactNode } from 'react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';

/** A folha que sobe de baixo, igual em todo o módulo: alça, título em Cinzel e, se houver, uma linha acima e outra abaixo dele. */
export function Folha({ aberta, aoFechar, titulo, sobre, descricao, mostrarDescricao = false, lingua, children }: {
  aberta: boolean; aoFechar: () => void; titulo: string; sobre?: string; descricao: string; mostrarDescricao?: boolean; lingua?: string | null; children: ReactNode;
}) {
  return <Sheet open={aberta} onOpenChange={estaAberta => { if (!estaAberta) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system idiomas idiomas-janela repouso-folha idi-folha">
      <SheetHeader>{sobre && <p className="idi-sobre">{sobre}</p>}<SheetTitle lang={lingua ?? undefined}>{titulo}</SheetTitle>
        <SheetDescription className={mostrarDescricao ? 'idi-descricao' : 'sr-only'}>{descricao}</SheetDescription></SheetHeader>
      {aberta && children}
    </SheetContent>
  </Sheet>;
}
