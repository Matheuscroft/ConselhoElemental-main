import { useRef, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { SeloElemental } from '@/components/elemental/SeloElemental';
import { SeloDeConclusao } from '@/components/rituals/CartaDeRitual';
import type { ElementId } from '@/types';
import { NOME_DO_CORDAO, textoDaSemana, type PontoDaSemana } from './conta-do-fio';
import './conta-do-fio.css';

/** Cabeçalho de um cordão: selo do elemento, nome em Cinzel e quantos já foram feitos hoje. */
export function CabecalhoDoCordao({ element, feitos, total, id }: { element: ElementId; feitos: number; total: number; id: string }) {
  return <header className="cyc-cordao-cab">
    <SeloElemental element={element} size="filtro" decorativo />
    <h4 id={id}>{NOME_DO_CORDAO[element]}</h4>
    <span className="cyc-cordao-conta"><b>{feitos}</b> de {total}</span>
  </header>;
}

interface FitaProps {
  element: ElementId;
  titulo: string;
  concluido: boolean;
  aberta: boolean;
  onAlternar: () => void;
  idDoCorpo: string;
  semana: readonly PontoDaSemana[];
  /** Dias seguidos (a ofensiva que o ciclo já guarda). Zero não aparece. */
  ofensiva: number;
  /** Chamado quando o selo é segurado até o fim: o mesmo handler de concluir de sempre. */
  onConcluir: () => void;
  onDesfazer: () => void;
}

/**
 * A fita fechada de uma conta no fio: selo de segurar (44 px) à esquerda, título e os sete pontos da semana no centro,
 * a ofensiva em Cinzel à direita. Tocar na fita abre a conta; o selo, só ele, conclui.
 */
export function FitaDaConta({ element, titulo, concluido, aberta, onAlternar, idDoCorpo, semana, ofensiva, onConcluir, onDesfazer }: FitaProps) {
  // A conta continua na tela depois de selada: soltar o dedo gera um clique no mesmo selo, que agora já é "feito" e
  // desfaria a conclusão. Só vale como desfazer o toque que COMEÇOU com a conta já feita.
  const comecouFeito = useRef(false);
  const marcar = () => { comecouFeito.current = concluido; };
  return <div className="cyc-fita">
    <span className="cyc-selo-casca" onPointerDownCapture={marcar} onKeyDownCapture={marcar}>
      <SeloDeConclusao titulo={titulo} elemento={element} concluido={concluido} mensagem="Ciclo selado." semRotuloDeDica onConcluir={onConcluir} onDesfazer={() => { if (comecouFeito.current) onDesfazer(); }} />
    </span>
    <button type="button" className="cyc-fita-corpo" aria-expanded={aberta} aria-controls={idDoCorpo} onClick={onAlternar}>
      <span className="cyc-fita-titulo">{titulo}</span>
      <span className="cyc-semana" aria-hidden="true">{semana.map((ponto, i) => <i key={i} data-ponto={ponto} />)}</span>
      <span className="sr-only">{textoDaSemana(semana)}</span>
      {ofensiva > 0 && <span className="cyc-ofensiva"><b>{ofensiva}</b> {ofensiva === 1 ? 'dia' : 'dias'}</span>}
      <ChevronDown className="cyc-fita-seta" size={18} aria-hidden="true" />
    </button>
  </div>;
}

/** A conta aberta: o corpo que já existia (descrição, ritmo, contador, ações, subitens), agora só aparece quando aberta. */
export function CorpoDaConta({ id, children }: { id: string; children: ReactNode }) {
  return <div id={id} className="cyc-aberta">{children}</div>;
}
