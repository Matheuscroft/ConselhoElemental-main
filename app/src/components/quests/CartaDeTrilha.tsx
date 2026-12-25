import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { SeloElemental } from '@/components/elemental/SeloElemental';
import type { ElementId } from '@/types';
import './carta-de-trilha.css';

const NOMES_ELEMENTO: Record<ElementId, string> = { fogo: 'Fogo', terra: 'Terra', agua: 'Água', ar: 'Ar' };
/** Teto de losangos desenhados; acima disso a fileira vira proporção. */
const MARCOS_MAX = 12;

export interface CartaDeTrilhaProps {
  tipo: 'jornada' | 'obra';
  title: string;
  element: ElementId;
  /** Etapas concluídas e total, vindos da projeção somente leitura das trilhas. */
  done: number;
  total: number;
  /** Título da próxima etapa sugerida, se houver. */
  proxima?: string;
  /** Capítulo da próxima etapa (Grande Obra). */
  capitulo?: string;
  selada?: boolean;
  arquivada?: boolean;
  /** Posição na cascata de chegada. */
  ordem?: number;
  /** Destino de "Abrir trilha": o mesmo de sempre. */
  href: string;
  /** "Detalhes" abre o diálogo da lista; a carta nunca se expande. */
  onDetalhes: () => void;
}

/** Quantos losangos ficam acesos (ouro) e onde está o atual, com no máximo MARCOS_MAX marcos. */
export function marcosDaTrilha(done: number, total: number): { marcos: number; feitos: number } {
  const t = Math.max(0, Math.floor(total));
  const d = Math.min(Math.max(0, Math.floor(done)), t);
  if (t <= MARCOS_MAX) return { marcos: t, feitos: d };
  return { marcos: MARCOS_MAX, feitos: d === t ? MARCOS_MAX : Math.min(MARCOS_MAX - 1, Math.floor((d / t) * MARCOS_MAX)) };
}

/**
 * Carta de uma Jornada ou Grande Obra na lista: selo do elemento, título, andamento e dois caminhos
 * (abrir a trilha, ver detalhes). Linha com fio dentro da moldura do guia: casa quadrada, sem cartão de pedra nem vidro.
 */
export function CartaDeTrilha({ tipo, title, element, done, total, proxima, capitulo, selada = false, arquivada = false, ordem, href, onDetalhes }: CartaDeTrilhaProps) {
  const { marcos, feitos } = marcosDaTrilha(done, total);
  const estado = selada ? 'selada' : arquivada ? 'arquivada' : 'andamento';
  const rotuloTipo = tipo === 'jornada' ? 'Jornada' : 'Grande Obra';
  const etapaAtual = Math.min(done + 1, Math.max(total, 1));
  const meta = selada ? `Selada · ${done} de ${total}`
    : arquivada ? 'Arquivada'
    : total === 0 ? 'Sem etapas ainda'
    : `${capitulo ? `${capitulo} · ` : ''}Etapa ${etapaAtual} de ${total}${proxima ? ` · Próxima: ${proxima}` : ''}`;
  const estilo = ordem !== undefined ? ({ '--i': Math.min(ordem, 7) } as CSSProperties) : undefined;
  return <article className="tr-carta" data-element={element} data-estado={estado} data-tipo={tipo} style={estilo}>
    <div className="tr-carta-arco ds-slot" aria-hidden="true">
      <SeloElemental element={element} size="vazio" diametro={40} decorativo />
      {selada && <span className="tr-carta-carimbo"><ArcaneIcon name="concluir" size={12} /></span>}
    </div>
    <div className="tr-carta-corpo">
      <p className="tr-carta-kicker">{rotuloTipo} · {NOMES_ELEMENTO[element]}</p>
      <h3 className="tr-carta-titulo">{title}</h3>
      <p className="tr-carta-meta">{meta}</p>
      {marcos > 0 && <div className="tr-carta-losangos" role="img" aria-label={`${done} de ${total} etapas concluídas`}>
        {Array.from({ length: marcos }, (_, n) => <i key={n} data-marco={n < feitos ? 'feito' : n === feitos && !selada && !arquivada ? 'atual' : 'resta'} style={{ '--n': n } as CSSProperties} />)}
      </div>}
      <div className="tr-carta-acoes" data-curto="">
        <Link className="ds-botao" data-tipo="secundario" to={href} aria-label={`${selada || arquivada ? 'Consultar' : 'Abrir'} trilha de ${title}`}>
          {selada || arquivada ? 'Consultar trilha' : 'Abrir trilha'}<ArcaneIcon name="seta" size={16} />
        </Link>
        <button type="button" className="ds-elo" onClick={onDetalhes} aria-label={`Detalhes de ${title}`}>Detalhes</button>
      </div>
    </div>
  </article>;
}

export default CartaDeTrilha;
