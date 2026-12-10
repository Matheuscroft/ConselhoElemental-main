import { Link } from 'react-router-dom';
import { ArrowUpRight, BedDouble, PencilLine, Plus } from 'lucide-react';
import { chaveDoDia, duracao, noiteDoDia } from '@/lib/repouso/noites';
import { useAppStore } from '@/stores/appStore';
import '@/pages/repouso.css';

/** Em Ciclos, o "Sono da noite" mostra a noite do dia, a meta e o botão de registrar; ele conclui sozinho ao bater a meta. */
export function RepousoDoCiclo({ date }: { date: Date }) {
  const registros = useAppStore(state => state.sleepEntries);
  const dia = chaveDoDia(date), noite = noiteDoDia(registros, dia);
  const meta = noite?.metaMinutos ?? useAppStore.getState().metaDoSono(dia);
  return <div className="repouso repouso-ciclo">
    <BedDouble size={28} aria-hidden="true" />
    <span className="repouso-ciclo-texto"><strong>{noite ? duracao(noite.minutos) : 'Sem registro'}</strong><small>Meta {duracao(meta)}</small></span>
    <Link className="ds-elo" to={`/repouso?dia=${dia}&registrar=1`}>{noite ? <PencilLine size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}{noite ? 'Corrigir' : 'Registrar a noite'}<ArrowUpRight size={14} aria-hidden="true" /></Link>
  </div>;
}
