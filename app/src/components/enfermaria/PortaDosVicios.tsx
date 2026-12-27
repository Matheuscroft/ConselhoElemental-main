import { ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ROTA_DOS_VICIOS, nomeDoVicio, viciosDe } from '@/lib/enfermaria/vicios';
import { useEnfermaria } from './comum';

/** Na Enfermaria (ADR-041). Desligado, é só um convite: nada foi perguntado nem gravado. */
export function PortaDosVicios() {
  const nomes = viciosDe(useEnfermaria().registros).map(nomeDoVicio);
  return <Link className="ds-moldura enf-boca-porta" to={ROTA_DOS_VICIOS}><span><strong>Vícios</strong><small>{nomes.length ? nomes.join(', ') : 'Para quem quiser acompanhar'}</small></span><ChevronRight size={20} aria-hidden="true" /></Link>;
}
