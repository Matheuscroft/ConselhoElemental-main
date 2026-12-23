import { useMemo } from 'react';
import { useTelaAcesa } from '@/components/foco/useTelaAcesa';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { gruposDaLista } from '@/lib/listas/regras';
import type { ItemDeLista, Lista } from '@/lib/listas/tipos';
import { FeiraViva } from './FeiraViva';
import { LinhaDoItem, PeDaCesta } from './LinhaDoItem';

/**
 * No mercado, com uma mão só: a cesta em cima, linhas grandes na ordem dos corredores e o "Terminei" sempre embaixo. A tela fica acesa. Só
 * mostra a mesma lista de outro jeito: sair não perde nada do que foi marcado.
 */
export function ModoDeCompras({ lista, itens, placa, erro, aoTerminar, aoFechar }: { lista: Lista; itens: readonly ItemDeLista[]; placa: readonly [string, string]; erro: string; aoTerminar: () => void; aoFechar: () => void }) {
  useTelaAcesa(true);
  const grupos = useMemo(() => gruposDaLista(lista, itens), [lista, itens]), cesta = itens.filter(item => item.marcado);
  return <Dialog open onOpenChange={aberta => { if (!aberta) aoFechar(); }}>
    <DialogContent className="elemental-system liceu listas li-modo">
      <DialogHeader className="sr-only"><DialogTitle>Compras: {lista.titulo}</DialogTitle><DialogDescription>Toque num item para pôr na cesta. A tela fica acesa.</DialogDescription></DialogHeader>
      <FeiraViva lista={lista} itens={itens} placa={placa} perto rajadas={0} />
      <div className="li-corredores">
        {grupos.map(grupo => <section key={grupo.corredor ?? 'todos'} className="listas-grupo">
          {grupo.nome && <h3>{grupo.nome}{grupo.itens.length > 1 && <small>{grupo.itens.length}</small>}</h3>}
          <ul className="liceu-lista liceu-fios">{grupo.itens.map(item => <LinhaDoItem key={item.id} item={item} />)}</ul>
        </section>)}
        {!grupos.length && itens.length > 0 && <p className="li-tudo">Tudo na cesta.</p>}
        {cesta.length > 0 && <section className="listas-grupo"><h3>Na cesta<small>{cesta.length}</small></h3><ul className="liceu-lista liceu-fios">{cesta.map(item => <LinhaDoItem key={item.id} item={item} />)}</ul></section>}
      </div>
      <PeDaCesta trouxe={cesta.length} total={itens.length} erro={erro} aoTerminar={aoTerminar} />
    </DialogContent>
  </Dialog>;
}
