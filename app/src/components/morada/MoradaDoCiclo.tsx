import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { contextoDeUso, diasDoCiclo, relogioDoCuidado } from '@/lib/morada/cuidados';
import { usePedaladas } from './usePedaladas';
import { diasDesdeAFaxina } from '@/lib/morada/registros';
import type { Bem, Cuidado } from '@/lib/morada/tipos';
import { ehCicloDeLista } from '@/stores/app/morada';
import { useAppStore } from '@/stores/appStore';
import type { Habit } from '@/types';
import '@/pages/morada.css';

/**
 * Em Ciclos: o cartão do ciclo da Morada. Cuidado mostra o relógio "da última vez" (o ciclo conclui pelo motor, base 5); lista de
 * limpeza leva à faxina, porque só a faxina paga (marcar o ciclo aqui não conclui nada sozinho).
 */
export function MoradaDoCiclo({ habit, date }: { habit: Habit; date: Date }) {
  const itens = useAppStore(state => state.moradaItens), registros = useAppStore(state => state.moradaRegistros), habits = useAppStore(state => state.habits);
  const hoje = dailyDateKey(new Date()), pedaladas = usePedaladas();
  if (ehCicloDeLista(itens, habit)) {
    const dias = diasDesdeAFaxina(registros, habit.sourceRefId ?? '', dailyDateKey(date));
    return <div className="morada morada-ciclo">
      <p>{dias === null ? 'Ainda sem faxina registrada. Só a faxina paga.' : dias === 0 ? 'Faxina feita hoje.' : `Última faxina há ${dias} ${dias === 1 ? 'dia' : 'dias'}. Só a faxina paga.`}</p>
      <Link className="ds-elo" to={`/morada?lista=${habit.sourceRefId}`}>Começar faxina<ArrowUpRight size={14} aria-hidden="true" /></Link>
    </div>;
  }
  const cuidado = itens.find((item): item is Cuidado => item.kind === 'cuidado' && item.id === habit.sourceRefId);
  if (!cuidado) return null;
  const bem = itens.find((item): item is Bem => item.kind === 'bem' && item.id === cuidado.paiId);
  return <div className="morada morada-ciclo">
    <p>{relogioDoCuidado(cuidado, diasDoCiclo(habits, cuidado.id), hoje, bem ? contextoDeUso(bem, itens, registros, pedaladas) : undefined).texto}</p>
    <Link className="ds-elo" to="/morada">Abrir a Morada<ArrowUpRight size={14} aria-hidden="true" /></Link>
  </div>;
}
