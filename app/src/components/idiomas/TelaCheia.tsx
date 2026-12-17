import { useRef, type ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';

/** A tela cheia do módulo, para uma coisa só de cada vez: a revisão das palavras e o nivelamento. */
export function TelaCheia({ aberta, aoFechar, titulo, topo, children }: { aberta: boolean; aoFechar: () => void; titulo: string; topo: ReactNode; children: ReactNode }) {
  const tela = useRef<HTMLDivElement>(null);
  return <Dialog.Root open={aberta} onOpenChange={estaAberta => { if (!estaAberta) aoFechar(); }}><Dialog.Portal>
    <Dialog.Content ref={tela} className="elemental-system idiomas idiomas-janela idi-cheia" aria-describedby={undefined} onOpenAutoFocus={evento => { evento.preventDefault(); tela.current?.focus({ preventScroll: true }); }}>
      <Dialog.Title className="sr-only">{titulo}</Dialog.Title>
      <header className="idi-cheia-topo"><div>{topo}</div><Dialog.Close className="idi-redondo" aria-label="Fechar"><X size={20} aria-hidden="true" /></Dialog.Close></header>
      {children}
    </Dialog.Content></Dialog.Portal></Dialog.Root>;
}
