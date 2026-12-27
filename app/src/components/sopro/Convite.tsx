import { ChevronRight, Wind } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LIGACOES, type DeOnde, type LigacaoId } from '@/lib/sopro/ligacoes';
import './convite.css';

/** O convite do Sopro dentro de outro módulo (ADR-039, fase 2). `de` troca a volta, para levar à mesma tela. */
export function ConviteDoSopro({ id, de, aoIr }: { id: LigacaoId; de?: DeOnde; aoIr?: () => void }) {
  const ligacao = LIGACOES[id];
  return <Link className="sopro-convite" to={ligacao.para} state={{ de: de ?? ligacao.de }} onClick={aoIr}>
    <Wind size={22} aria-hidden="true" /><span><strong>{ligacao.nome}</strong><small>{ligacao.texto}</small></span><ChevronRight size={18} aria-hidden="true" />
  </Link>;
}
