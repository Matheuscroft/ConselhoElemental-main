import { useState } from 'react';
import { useTelaAcesa } from '@/components/foco/useTelaAcesa';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { ItemDeLista, Lista } from '@/lib/listas/tipos';
import { FeiraViva } from './FeiraViva';
import { Corredores, PeDaCesta } from './LinhaDoItem';
import { Acrescentar } from './pecas';

/**
 * No mercado, com uma mão só: a cesta em cima, linhas grandes na ordem dos corredores e o "Terminei" sempre embaixo. A tela fica acesa. Só
 * mostra a mesma lista de outro jeito: sair não perde nada do que foi marcado.
 */
export function ModoDeCompras({ lista, itens, placa, erro, aoAjustar, aoTerminar, aoFechar }: { lista: Lista; itens: readonly ItemDeLista[]; placa: readonly [string, string]; erro: string; aoAjustar: (item: ItemDeLista) => void; aoTerminar: () => void; aoFechar: () => void }) {
  useTelaAcesa(true);
  const [rajadas, setRajadas] = useState(0), [novos, setNovos] = useState<string[]>([]);
  return <Dialog open onOpenChange={aberta => { if (!aberta) aoFechar(); }}>
    <DialogContent className="elemental-system liceu listas li-modo">
      <DialogHeader className="sr-only"><DialogTitle>Compras: {lista.titulo}</DialogTitle><DialogDescription>Toque num item para pôr na cesta. A tela fica acesa.</DialogDescription></DialogHeader>
      <FeiraViva lista={lista} itens={itens} placa={placa} perto rajadas={rajadas} />
      <div className="li-corredores"><Corredores lista={lista} itens={itens} aoAjustar={aoAjustar} novos={novos} aoFechar={() => setRajadas(n => n + 1)} />
        <Acrescentar lista={lista} exemplo="Lembrou de algo?" aoEntrar={setNovos} /></div>
      <PeDaCesta trouxe={itens.filter(item => item.marcado).length} total={itens.length} erro={erro} aoTerminar={aoTerminar} />
    </DialogContent>
  </Dialog>;
}
