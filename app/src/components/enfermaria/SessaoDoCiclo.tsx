import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { temCaderno } from '@/lib/enfermaria/sessoes';
import { atendimentosDe } from '@/lib/enfermaria/tipos';
import { useAppStore } from '@/stores/appStore';
import type { Habit } from '@/types';
import { enderecoDoCaderno } from './comum';
import '@/pages/boca.css';

/** No cartão do ciclo de um atendimento: só o caminho para o caderno. O que está escrito nele não aparece fora da Enfermaria. */
export function SessaoDoCiclo({ habit }: { habit: Habit }) {
  const registros = useAppStore(state => state.saudeRegistros);
  const atendimento = atendimentosDe(registros).find(a => a.id === habit.sourceRefId);
  if (!atendimento || !temCaderno(atendimento)) return null;
  return <div className="boca-no-ciclo elemental-system">
    <Link className="ds-elo" to={enderecoDoCaderno(atendimento.id)}>Caderno das sessões<ArrowUpRight size={16} aria-hidden="true" /></Link>
  </div>;
}
