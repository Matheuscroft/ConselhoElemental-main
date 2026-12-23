import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useTelaAcesa } from '@/components/foco/useTelaAcesa';
import { dataCurta } from '@/components/liceu/comum';
import { fotosDoServico, profissionaisDe, type Manutencao, type Servico } from '@/lib/espelho/tipos';
import { useAppStore } from '@/stores/appStore';
import { FotoDoEspelho } from './Fotos';
import './espelho-vivo.css';

/** O pergaminho para mostrar na cadeira: o que pedir, em letra grande, e as fotos. A tela não apaga enquanto ele está aberto. */
export function NaCadeira({ cuidado, servico, aoFechar }: { cuidado: Manutencao; servico: Servico; aoFechar: () => void }) {
  const itens = useAppStore(state => state.espelhoItens), quem = profissionaisDe(itens).find(item => item.id === servico.profissionalId)?.nome, fotos = fotosDoServico(servico);
  useTelaAcesa(true);
  return <Dialog open onOpenChange={aberta => { if (!aberta) aoFechar(); }}>
    <DialogContent className="elemental-system espelho ev-cadeira">
      <div className="ev-pergaminho">
        <DialogHeader><DialogTitle>{servico.titulo || cuidado.titulo}</DialogTitle><DialogDescription>{[dataCurta(servico.dia), quem].filter(Boolean).join(' · ')}</DialogDescription></DialogHeader>
        <p className="ev-pedido">{servico.pedido || (fotos.length > 0 ? 'Igual a esta foto, por favor.' : servico.titulo)}</p>
        {servico.nota && <p className="ev-ficou"><span>Da última vez:</span> {servico.nota}</p>}
        {fotos.length > 0 && <div className="ev-provas">{fotos.map((foto, i) => <FotoDoEspelho key={foto} foto={foto} alt={i < (servico.referencia?.length ?? 0) ? 'Foto de referência' : 'Foto de como ficou'} />)}</div>}
      </div>
    </DialogContent>
  </Dialog>;
}
