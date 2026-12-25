import { useState, type ReactNode } from 'react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import '@/pages/morada.css';

export interface Pedido { titulo: string; texto: string; acao: string; aoConfirmar: () => void; /** Pergunta que não apaga nada: a resposta é a janela azul. */ tipo?: 'primario'; /** O que a saída diz. Sem isso: "Manter", ou "Agora não" quando nada é apagado. */ manter?: string }

/** Antes de tirar qualquer coisa, a tela pergunta e diz o que vai junto. Devolve quem pede e a janela para desenhar. */
export function useConfirmar(): [(pedido: Pedido) => void, ReactNode] {
  const [pedido, setPedido] = useState<Pedido | null>(null);
  return [setPedido, pedido && <AlertDialog open onOpenChange={aberta => { if (!aberta) setPedido(null); }}>
    <AlertDialogContent className="elemental-system morada-confirma">
      <AlertDialogHeader>
        <AlertDialogTitle>{pedido.titulo}</AlertDialogTitle>
        <AlertDialogDescription>{pedido.texto}</AlertDialogDescription>
      </AlertDialogHeader>
      <AlertDialogFooter>
        <AlertDialogCancel>{pedido.manter ?? (pedido.tipo ? 'Agora não' : 'Manter')}</AlertDialogCancel>
        <AlertDialogAction data-tipo={pedido.tipo ?? 'perigo'} onClick={pedido.aoConfirmar}>{pedido.acao}</AlertDialogAction>
      </AlertDialogFooter>
    </AlertDialogContent>
  </AlertDialog>];
}
