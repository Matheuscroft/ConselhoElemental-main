import { useState, type ReactNode } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AbrirJanela, type PedidoDeJanela } from './comum';
import { OutrosDoFazTempo } from './FazTempo';
import { CombinarRole, FormDeEncargo, FormDeGrupo, FormDeIdeia, FormDePessoa, MudarRitmo, RegistrarMomento, Remarcar } from './Formularios';
import '@/pages/lacos.css';

function titulo(pedido: PedidoDeJanela): string {
  switch (pedido.tipo) {
    case 'momento': return 'Registrar momento';
    case 'pessoa': return pedido.id ? 'Editar pessoa' : 'Nova pessoa';
    case 'grupo': return pedido.id ? 'Editar grupo' : 'Novo grupo';
    case 'role': return pedido.id ? 'Editar rolê' : 'Combinar um rolê';
    case 'ritmo': return 'Mudar o ritmo';
    case 'ideia': return pedido.id ? 'Editar ideia' : 'Nova ideia';
    case 'encargo': return 'Novo encargo';
    case 'remarcar': return 'Remarcar';
    case 'outros': return 'Também faz tempo';
    case 'confirmar': return pedido.titulo;
  }
}

function Corpo({ pedido, fechar }: { pedido: PedidoDeJanela; fechar: () => void }) {
  switch (pedido.tipo) {
    case 'momento': return <RegistrarMomento pedido={pedido} aoSalvar={fechar} />;
    case 'pessoa': return <FormDePessoa pedido={pedido} aoSalvar={fechar} />;
    case 'grupo': return <FormDeGrupo id={pedido.id} aoSalvar={fechar} />;
    case 'role': return <CombinarRole pedido={pedido} aoSalvar={fechar} />;
    case 'ritmo': return <MudarRitmo id={pedido.id} aoSalvar={fechar} />;
    case 'ideia': return <FormDeIdeia pedido={pedido} aoSalvar={fechar} />;
    case 'encargo': return <FormDeEncargo pessoaId={pedido.pessoaId} aoSalvar={fechar} />;
    case 'remarcar': return <Remarcar id={pedido.id} aoSalvar={fechar} />;
    case 'outros': return <OutrosDoFazTempo aoSair={fechar} />;
    case 'confirmar': return <div className="lacos-duas">
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={fechar}>Manter</button>
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => { fechar(); pedido.aoConfirmar(); }}>{pedido.rotulo}</button>
    </div>;
  }
}

/** Uma janela de cada vez para o módulo inteiro. "Ver mais" pode abrir outra por cima dela. */
export function Janelas({ children }: { children: ReactNode }) {
  const [pedido, setPedido] = useState<PedidoDeJanela | null>(null);
  const fechar = () => setPedido(null);
  return <AbrirJanela.Provider value={setPedido}>
    {children}
    <Dialog open={pedido !== null} onOpenChange={aberta => { if (!aberta) fechar(); }}>
      {pedido && <DialogContent className="elemental-system lacos lacos-janela ds-folha">
        <DialogHeader>
          <DialogTitle>{titulo(pedido)}</DialogTitle>
          <DialogDescription className={pedido.tipo === 'confirmar' ? undefined : 'sr-only'}>{pedido.tipo === 'confirmar' ? pedido.texto : titulo(pedido)}</DialogDescription>
        </DialogHeader>
        <Corpo key={pedido.tipo} pedido={pedido} fechar={fechar} />
      </DialogContent>}
    </Dialog>
  </AbrirJanela.Provider>;
}
