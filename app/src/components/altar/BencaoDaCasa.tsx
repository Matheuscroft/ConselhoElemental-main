/** Na Morada (ADR-031, fase 4): abre no Altar os modelos de bênção e de limpeza da casa. Só aparece para quem já usa o Altar. */
import { Link } from 'react-router-dom';
import { useAppStore } from '@/stores/appStore';

export function BencaoDaCasa() {
  const usa = useAppStore(state => state.altarItens.length > 0 || state.altarRegistros.length > 0);
  if (!usa) return null;
  return <p className="liceu-acoes liceu-acoes-centro">
    <Link className="ds-elo" to="/altar?aba=rituais&modelo=bencao-casa">Abençoar a casa</Link>
    <Link className="ds-elo" to="/altar?aba=rituais&modelo=limpeza-casa">Limpeza da casa, no Altar</Link>
  </p>;
}
