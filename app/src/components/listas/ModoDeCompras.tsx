import { useState } from 'react';
import { useTelaAcesa } from '@/components/foco/useTelaAcesa';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { ItemDeLista, Lista } from '@/lib/listas/tipos';
import { FeiraViva } from './FeiraViva';
import { Corredores, PeDaCesta } from './LinhaDoItem';

/**
 * No mercado, com uma mão só: a cesta em cima, linhas grandes na ordem dos corredores e o "Terminei" sempre embaixo. A tela fica acesa. Só
 * mostra a mesma lista de outro jeito: sair não perde nada do que foi marcado.
 */
export function ModoDeCompras({ lista, itens, placa, erro, aoAjustar, aoTerminar, aoFechar }: { lista: Lista; itens: readonly ItemDeLista[]; placa: readonly [string, string]; erro: string; aoAjustar: (item: ItemDeLista) => void; aoTerminar: () => void; aoFechar: () => void }) {
  useTelaAcesa(true);
  const [rajadas, setRajadas] = useState(0);
  return <Dialog open onOpenChange={aberta => { if (!aberta) aoFechar(); }}>
    <DialogContent className="elemental-system liceu listas li-modo">
      <DialogHeader className="sr-only"><DialogTitle>Compras: {lista.titulo}</DialogTitle><DialogDescription>Toque num item para pôr na cesta. A tela fica acesa.</DialogDescription></DialogHeader>
      <FeiraViva lista={lista} itens={itens} placa={placa} perto rajadas={rajadas} />
      <div className="li-corredores"><Corredores lista={lista} itens={itens} aoAjustar={aoAjustar} aoFechar={() => setRajadas(n => n + 1)} /></div>
      <PeDaCesta trouxe={itens.filter(item => item.marcado).length} total={itens.length} erro={erro} aoTerminar={aoTerminar} />
    </DialogContent>
  </Dialog>;
}
