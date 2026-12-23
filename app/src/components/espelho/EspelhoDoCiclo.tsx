import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { moraNaBoca } from '@/lib/espelho/catalogo';
import { diasDoCiclo, relogioDaManutencao } from '@/lib/espelho/relogio';
import type { Manutencao } from '@/lib/espelho/tipos';
import { useAppStore } from '@/stores/appStore';
import type { Habit } from '@/types';
import '@/pages/espelho.css';

/** Em Ciclos: a linha do relógio sob o ciclo de uma manutenção do Espelho. A rotina é um ciclo comum, sem linha extra. */
export function EspelhoDoCiclo({ habit }: { habit: Habit }) {
  const itens = useAppStore(state => state.espelhoItens), habits = useAppStore(state => state.habits);
  const manutencao = itens.find((item): item is Manutencao => item.kind === 'manutencao' && item.id === habit.sourceRefId);
  if (!manutencao) return null;
  const [rota, rotulo] = moraNaBoca(manutencao) ? ['/enfermaria/boca', 'Abrir a Boca'] : ['/espelho', 'Abrir o Espelho'];
  return <div className="espelho espelho-ciclo">
    <p>{relogioDaManutencao(manutencao, diasDoCiclo(habits, manutencao.id), dailyDateKey(new Date())).texto}</p>
    <Link className="ds-elo" to={rota}>{rotulo}<ArrowUpRight size={14} aria-hidden="true" /></Link>
  </div>;
}
