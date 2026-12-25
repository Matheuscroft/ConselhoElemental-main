import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { safeTemporalReturn } from './temporal-navigation';

export function TemporalReturnLink() {
  const { state, pathname } = useLocation();
  const href = safeTemporalReturn(state);
  if (!href || pathname.startsWith('/temporal/')) return null;
  return <Link to={href} className="ds-botao" data-tipo="secundario" data-curto=""><ArrowLeft size={18} aria-hidden="true" />Voltar à agenda selecionada</Link>;
}
