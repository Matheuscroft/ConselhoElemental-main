import { Link } from 'react-router-dom';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { tituloDoAtendimento } from '@/lib/enfermaria/regras';
import { TIPOS_DE_ATENDIMENTO, atendimentosDe, type RegistroDaEnfermaria } from '@/lib/enfermaria/tipos';
import { useAppStore } from '@/stores/appStore';

/**
 * O que a Enfermaria põe num dia do Temporal além dos encargos e ciclos, que já aparecem por si: os atendimentos
 * marcados que não pagam (procedimento, pronto atendimento). Só o título; nada de especialidade ou problema.
 */
export function doDiaNaEnfermaria(registros: readonly RegistroDaEnfermaria[], date: Date) {
  const dia = dailyDateKey(date);
  return atendimentosDe(registros).filter(a => !a.repete && !a.encargoId && a.situacao === 'marcado' && a.dia === dia)
    .map(a => ({ id: a.id, titulo: tituloDoAtendimento(a), detalhe: [a.titulo ? TIPOS_DE_ATENDIMENTO[a.tipo] : '', a.hora].filter(Boolean).join(' · ') || 'Atendimento' }));
}

export function EnfermariaDoDia({ date }: { date: Date }) {
  const registros = useAppStore(state => state.saudeRegistros);
  return <ul className="temporal-agenda-list">{doDiaNaEnfermaria(registros, date).map(item => <li key={item.id}>
    <Link to="/enfermaria?aba=agenda"><i className="temporal-agenda-marca" aria-hidden="true" /><span><strong>{item.titulo}</strong><small>{item.detalhe}</small></span></Link>
  </li>)}</ul>;
}
