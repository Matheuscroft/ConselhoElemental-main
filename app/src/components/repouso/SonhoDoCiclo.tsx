import { Link } from 'react-router-dom';
import { ArrowUpRight, CloudMoon, PencilLine, Plus } from 'lucide-react';
import { chaveDoDia } from '@/lib/repouso/noites';
import { sonhosDoDia, tentativaDoDia } from '@/lib/repouso/sonhos';
import { useAppStore } from '@/stores/appStore';
import '@/pages/repouso.css';

/** Em Ciclos, o "Anotar o sonho" mostra o dia e leva ao diário; ele conclui sozinho ao salvar um sonho com texto. */
export function SonhoDoCiclo({ date }: { date: Date }) {
  const registros = useAppStore(state => state.sleepEntries);
  const dia = chaveDoDia(date), sonhos = sonhosDoDia(registros, dia), tentou = !!tentativaDoDia(registros, dia);
  return <div className="repouso repouso-ciclo">
    <CloudMoon size={28} aria-hidden="true" />
    <span className="repouso-ciclo-texto"><strong>{sonhos.length ? (sonhos.length === 1 ? 'Um sonho anotado' : `${sonhos.length} sonhos anotados`) : tentou ? 'Tentou lembrar' : 'Sem sonho anotado'}</strong>
      <small>{tentou && !sonhos.length ? 'Não lembrar não pontua' : 'Só o sonho com texto vale'}</small></span>
    <Link className="ds-elo" to={`/repouso?aba=sonhos&dia=${dia}${sonhos.length ? '' : '&novo=1'}`}>{sonhos.length ? <PencilLine size={16} aria-hidden="true" /> : <Plus size={16} aria-hidden="true" />}{sonhos.length ? 'Abrir o diário' : 'Anotar o sonho'}<ArrowUpRight size={14} aria-hidden="true" /></Link>
  </div>;
}
