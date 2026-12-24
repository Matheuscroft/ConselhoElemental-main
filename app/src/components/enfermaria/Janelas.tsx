import { Suspense, lazy, useState, type ReactNode } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { chaveDoLocal, nomeDoLocal } from '@/lib/enfermaria/corpo';
import { nomeDoDente } from '@/lib/enfermaria/dentes';
import { nomeDoPlano } from '@/lib/enfermaria/planos';
import { planosDe } from '@/lib/enfermaria/tipos';
import { useAppStore } from '@/stores/appStore';
import { AbrirJanela, type PedidoDeJanela } from './comum';
import { FormDoCorpo } from './CorpoDeCadaUm';
import { FolhaDoDente, FormDoDente } from './Dentes';
import { FolhaDoPlano, FormDoAparelho, FormDoPlano, JanelaDoFim } from './Planos';
import { FormDaRotina } from './RotinaDaBoca';
import { FormDaSessao } from './Caderno';
import { FormDaVacina } from './Vacinas';
import { FormDeReceita, FormDeResultado, FormDeTratamento } from './Papeis';
import { ApagarProblema, DaParte, FormDeAtendimento, FormDeNota, FormDeProblema, FormDeProfissional, Privacidade, Remarcar } from './Formularios';
import { diaEscrito } from '@/lib/enfermaria/ciclo-menstrual';
import { JanelaDoDia } from './CicloMenstrual';
import '@/pages/enfermaria.css';
import '@/pages/boca.css';

/** A câmera e as fotos só carregam quando alguém as abre. */
const JanelaDoSorriso = lazy(() => import('./Sorriso'));

function titulo(pedido: PedidoDeJanela): string {
  switch (pedido.tipo) {
    case 'parte': return nomeDoLocal(pedido.local);
    case 'corpo': return `Seu corpo: ${nomeDoLocal(pedido.local).toLowerCase()}`;
    case 'dente': case 'dente-editar': return nomeDoDente(pedido.numero);
    case 'rotina-da-boca': return 'Sua rotina da boca';
    case 'aparelho': return pedido.id ? 'Seu aparelho' : 'Anotar aparelho';
    case 'sorriso': return 'Fotos do sorriso';
    case 'plano': { const plano = planosDe(useAppStore.getState().saudeItens).find(p => p.id === pedido.id); return plano ? nomeDoPlano(plano) : 'Plano'; }
    case 'plano-editar': return pedido.id ? 'Mudar o plano' : 'Novo plano';
    case 'plano-fim': return 'Terminou?';
    case 'problema': return pedido.id ? 'Editar problema' : 'Novo problema';
    case 'atendimento': return pedido.id ? 'Atendimento' : pedido.tipoDeAtendimento === 'retorno' ? 'Retorno' : 'Marcar atendimento';
    case 'profissional': return pedido.id ? 'Editar profissional' : 'Novo profissional';
    case 'nota': return pedido.id ? 'Editar anotação' : 'Nova anotação';
    case 'sessao': return 'Anotar a sessão';
    case 'vacina': return pedido.id ? 'Editar a dose' : 'Anotar vacina';
    case 'remarcar': return 'Remarcar';
    case 'apagar-problema': return 'Apagar problema?';
    case 'dia-menstrual': return diaEscrito(pedido.dia);
    case 'privacidade': return 'Privacidade e dados';
    case 'receita': return pedido.id ? 'Receita' : 'Nova receita';
    case 'resultado': return 'Resultado do exame';
    case 'tratamento': return 'Tratamento';
    case 'confirmar': return pedido.titulo;
  }
}

function Corpo({ pedido, fechar }: { pedido: PedidoDeJanela; fechar: () => void }) {
  switch (pedido.tipo) {
    case 'parte': return <DaParte local={pedido.local} />;
    case 'corpo': return <FormDoCorpo local={pedido.local} aoSalvar={fechar} />;
    case 'dente': return <FolhaDoDente numero={pedido.numero} />;
    case 'dente-editar': return <FormDoDente numero={pedido.numero} aoSalvar={fechar} />;
    case 'rotina-da-boca': return <FormDaRotina aoSalvar={fechar} />;
    case 'aparelho': return <FormDoAparelho id={pedido.id} aoSalvar={fechar} />;
    case 'sorriso': return <Suspense fallback={<p className="enf-nota">Abrindo as fotos…</p>}><JanelaDoSorriso /></Suspense>;
    case 'plano': return <FolhaDoPlano id={pedido.id} />;
    case 'plano-editar': return <FormDoPlano id={pedido.id} dentes={pedido.dentes} />;
    case 'plano-fim': return <JanelaDoFim id={pedido.id} aoSair={fechar} />;
    case 'problema': return <FormDeProblema pedido={pedido} aoSalvar={fechar} />;
    case 'atendimento': return <FormDeAtendimento pedido={pedido} aoSalvar={fechar} />;
    case 'profissional': return <FormDeProfissional id={pedido.id} aoSalvar={fechar} />;
    case 'nota': return <FormDeNota pedido={pedido} aoSalvar={fechar} />;
    case 'sessao': return <FormDaSessao pedido={pedido} aoSalvar={fechar} />;
    case 'vacina': return <FormDaVacina pedido={pedido} aoSalvar={fechar} />;
    case 'remarcar': return <Remarcar id={pedido.id} aoSalvar={fechar} />;
    case 'apagar-problema': return <ApagarProblema id={pedido.id} aoSair={fechar} />;
    case 'dia-menstrual': return <JanelaDoDia dia={pedido.dia} aoSair={fechar} />;
    case 'privacidade': return <Privacidade aoSair={fechar} />;
    case 'receita': return <FormDeReceita id={pedido.id} problemaId={pedido.problemaId} aoSalvar={fechar} />;
    case 'resultado': return <FormDeResultado id={pedido.id} aoSalvar={fechar} />;
    case 'tratamento': return <FormDeTratamento problemaId={pedido.problemaId} aoSalvar={fechar} />;
    case 'confirmar': return <div className="enf-duas">
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={fechar}>{pedido.cancelar ?? 'Manter'}</button>
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => { fechar(); pedido.aoConfirmar(); }}>{pedido.rotulo}</button>
    </div>;
  }
}

/** Uma janela de cada vez para o módulo inteiro; uma pode abrir outra no lugar dela. */
export function Janelas({ children }: { children: ReactNode }) {
  const [pedido, setPedido] = useState<PedidoDeJanela | null>(null);
  const fechar = () => setPedido(null);
  const chave = pedido ? `${pedido.tipo}:${pedido.tipo === 'parte' || pedido.tipo === 'corpo' ? chaveDoLocal(pedido.local) : 'numero' in pedido ? pedido.numero : 'atendimentoId' in pedido ? `${pedido.atendimentoId}:${pedido.dia}` : 'id' in pedido ? pedido.id ?? '' : ''}` : '';
  return <AbrirJanela.Provider value={setPedido}>
    {children}
    <Dialog open={pedido !== null} onOpenChange={aberta => { if (!aberta) fechar(); }}>
      {pedido && <DialogContent className="elemental-system enf enf-janela ds-folha">
        <DialogHeader>
          <DialogTitle>{titulo(pedido)}</DialogTitle>
          <DialogDescription className={pedido.tipo === 'confirmar' ? undefined : 'sr-only'}>{pedido.tipo === 'confirmar' ? pedido.texto : titulo(pedido)}</DialogDescription>
        </DialogHeader>
        <Corpo key={chave} pedido={pedido} fechar={fechar} />
      </DialogContent>}
    </Dialog>
  </AbrirJanela.Provider>;
}
