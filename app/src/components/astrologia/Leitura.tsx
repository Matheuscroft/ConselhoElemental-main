import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { TEXTOS_EM_REVISAO } from '@/lib/astrologia/textos';
import type { Item } from './itens';

/** O texto de um item do mapa ou do céu. */
export function Leitura({ item, doCeu = false, onClose }: { item: Item | null; doCeu?: boolean; onClose: () => void }) {
  return <Dialog open={!!item} onOpenChange={aberto => { if (!aberto) onClose(); }}>
    {item && <DialogContent className="elemental-system astro-leitura ds-glass-float" onOpenAutoFocus={event => event.preventDefault()}>
      <DialogHeader>
        <DialogTitle className="astro-leitura-titulo">{item.titulo}</DialogTitle>
        <DialogDescription>{item.resumo}</DialogDescription>
      </DialogHeader>
      {item.textos.map(texto => <p key={texto}>{texto}</p>)}
      <p className="astro-nota">{doCeu && 'Estes textos descrevem o encontro entre os temas, sem prever nada. '}{TEXTOS_EM_REVISAO && 'Texto em revisão.'}</p>
    </DialogContent>}
  </Dialog>;
}
