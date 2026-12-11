import { PlanoDoEstudo } from './PlanoDoEstudo';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

/** A janela do ciclo de estudo: quais idiomas, em que ordem, em que dias e por quanto tempo. */
export function JanelaDoCiclo({ aberta, selecionados, aoFechar, aoSalvar }: { aberta: boolean; selecionados: readonly string[]; aoFechar: () => void; aoSalvar: () => void }) {
  return <Dialog open={aberta} onOpenChange={estaAberta => { if (!estaAberta) aoFechar(); }}>
    <DialogContent className="elemental-system idiomas idiomas-janela">
      <DialogHeader>
        <DialogTitle>Ciclo de estudo</DialogTitle>
        <DialogDescription>Um idioma ou vários em sequência, e os dias e o tempo.</DialogDescription>
      </DialogHeader>
      {aberta && <PlanoDoEstudo selecionados={selecionados} aoSalvar={aoSalvar} aoCancelar={aoFechar} />}
    </DialogContent>
  </Dialog>;
}
