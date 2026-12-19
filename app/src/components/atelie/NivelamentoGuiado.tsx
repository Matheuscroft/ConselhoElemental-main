import { useState } from 'react';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { TRILHAS } from '@/lib/atelie/mapas';
import { filaDoNivelamento } from '@/lib/atelie/plano';
import { NIVEIS, topicosDe, type Arte, type EstadoDoTopico } from '@/lib/atelie/tipos';
import { useAppStore } from '@/stores/appStore';
import '@/pages/liceu.css';
import '@/pages/atelie.css';

/**
 * Nivelamento guiado (fase 5): um tópico por vez, "Já sabe isso?". "Sei" marca domino (entra na revisão espaçada), "mais ou
 * menos" marca estudando e "ainda não" deixa como está. Dá para parar e continuar depois: a fila são os que ainda estão em
 * "não vi". Nada aqui paga.
 */
export function NivelamentoGuiado({ arte, aberta, aoFechar }: { arte: Arte; aberta: boolean; aoFechar: () => void }) {
  return <Sheet open={aberta} onOpenChange={esta => { if (!esta) aoFechar(); }}>
    <SheetContent side="bottom" className="elemental-system liceu atelie ds-folha atelie-folha">
      <SheetHeader>
        <SheetTitle>Nivelamento de {arte.nome}</SheetTitle>
        <SheetDescription>Um tópico por vez. Marque o que já sabe; o resto fica para o plano.</SheetDescription>
      </SheetHeader>
      {aberta && <Passos arte={arte} aoFechar={aoFechar} />}
    </SheetContent>
  </Sheet>;
}

function Passos({ arte, aoFechar }: { arte: Arte; aoFechar: () => void }) {
  const itens = useAppStore(state => state.atelieItens);
  // A fila é tirada uma vez, ao abrir: responder não reordena o que vem depois.
  const [fila] = useState(() => filaDoNivelamento(topicosDe(itens, arte.id)).map(item => item.id));
  const [posicao, setPosicao] = useState(0), [contas, setContas] = useState({ domino: 0, estudando: 0 });
  const atual = itens.find(item => item.id === fila[posicao] && item.kind === 'topico');

  if (!fila.length) return <div className="ds-convite"><p>Nada para nivelar: todos os tópicos já têm um estado.</p>
    <button type="button" className="ds-botao" data-tipo="secundario" onClick={aoFechar}>Fechar</button></div>;
  if (!atual || atual.kind !== 'topico') return <div className="ds-convite">
    <h2>Nivelamento feito</h2>
    <p>{contas.domino} {contas.domino === 1 ? 'tópico marcado' : 'tópicos marcados'} como domino e {contas.estudando} em estudo. Dá para mudar qualquer um no plano.</p>
    <button type="button" className="ds-botao" data-tipo="primario" onClick={aoFechar}>Ver o plano</button>
  </div>;

  const responder = (estado: EstadoDoTopico | null) => {
    if (estado) {
      useAppStore.getState().estadoDoTopicoDaArte(atual.id, estado);
      setContas(antes => ({ ...antes, [estado === 'domino' ? 'domino' : 'estudando']: antes[estado === 'domino' ? 'domino' : 'estudando'] + 1 }));
    }
    setPosicao(posicao + 1);
  };
  const trilha = TRILHAS.find(item => item.id === atual.trilha)?.nome;

  return <div className="atelie-nivelamento">
    <p className="atelie-nivelamento-conta">{posicao + 1} de {fila.length}</p>
    <div className="ds-medidor" data-forma="fio" style={{ ['--medidor-valor' as string]: posicao / fila.length }} aria-hidden="true" />
    <div className="atelie-nivelamento-cartao">
      <small>{[NIVEIS.find(item => item.id === atual.nivel)?.nome, trilha].filter(Boolean).join(', ')}</small>
      <h2>{atual.titulo}</h2>
      <p>Já sabe isso?</p>
    </div>
    <div className="atelie-nivelamento-respostas">
      <button type="button" className="ds-botao" data-tipo="primario" onClick={() => responder('domino')}>Sei</button>
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => responder('estudando')}>Mais ou menos</button>
      <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => responder(null)}>Ainda não</button>
    </div>
    <button type="button" className="ds-elo" onClick={aoFechar}>Continuar outro dia</button>
  </div>;
}
