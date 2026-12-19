import { useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { especialidade } from '@/lib/enfermaria/corpo';
import { tituloDoAtendimento } from '@/lib/enfermaria/regras';
import { TIPOS_DE_ATENDIMENTO, atendimentosDe, profissionaisDe, type ItemDaEnfermaria, type RegistroDaEnfermaria } from '@/lib/enfermaria/tipos';
import { useAppStore } from '@/stores/appStore';

// Mostrar especialidade e profissional no Temporal é uma escolha (ADR-020): desligado por padrão, só neste aparelho.
const DETALHES = 'enfermaria-temporal-detalhes';
const MUDOU = 'enfermaria-temporal-mudou';
export function detalhesNoTemporal(): boolean {
  try { return localStorage.getItem(DETALHES) === 'sim'; } catch { return false; }
}
export function mudarDetalhesNoTemporal(ligado: boolean) {
  try { if (ligado) localStorage.setItem(DETALHES, 'sim'); else localStorage.removeItem(DETALHES); } catch { /* vale nesta visita */ }
  window.dispatchEvent(new Event(MUDOU));
}
export const useDetalhesNoTemporal = () => useSyncExternalStore(avisar => { window.addEventListener(MUDOU, avisar); return () => window.removeEventListener(MUDOU, avisar); }, detalhesNoTemporal, () => false);

/**
 * O que a Enfermaria põe num dia do Temporal. Por padrão, só os atendimentos marcados que não pagam (procedimento,
 * pronto atendimento), com o título e a hora: os que pagam já aparecem como encargo. Com a escolha ligada, todos os
 * marcados do dia, com a especialidade e o profissional. Nunca o problema. Os que se repetem ficam nos Ciclos.
 */
export function doDiaNaEnfermaria(registros: readonly RegistroDaEnfermaria[], date: Date, comDetalhes = false, itens: readonly ItemDaEnfermaria[] = []) {
  const dia = dailyDateKey(date);
  return atendimentosDe(registros).filter(a => !a.repete && (comDetalhes || !a.encargoId) && a.situacao === 'marcado' && a.dia === dia)
    .map(a => {
      const extra = comDetalhes ? [especialidade(a.especialidade)?.nome, profissionaisDe(itens).find(p => p.id === a.profissionalId)?.nome] : [];
      return { id: a.id, titulo: tituloDoAtendimento(a), detalhe: [a.titulo ? TIPOS_DE_ATENDIMENTO[a.tipo] : '', ...extra, a.hora].filter(Boolean).join(' · ') || 'Atendimento' };
    });
}

export function EnfermariaDoDia({ date }: { date: Date }) {
  const registros = useAppStore(state => state.saudeRegistros), itens = useAppStore(state => state.saudeItens);
  const comDetalhes = useDetalhesNoTemporal();
  return <ul className="temporal-agenda-list">{doDiaNaEnfermaria(registros, date, comDetalhes, itens).map(item => <li key={item.id}>
    <Link to="/enfermaria?aba=agenda"><i className="temporal-agenda-marca" aria-hidden="true" /><span><strong>{item.titulo}</strong><small>{item.detalhe}</small></span></Link>
  </li>)}</ul>;
}

/** Na Privacidade da Enfermaria. */
export function InterruptorDoTemporal() {
  const ligado = useDetalhesNoTemporal();
  return <label className="enf-marcar">
    <input type="checkbox" checked={ligado} onChange={e => mudarDetalhesNoTemporal(e.target.checked)} />
    <span>Especialidade e profissional no Temporal<small>Desligado, o Temporal mostra só o título e a hora. O problema nunca aparece fora da Enfermaria. Vale só neste aparelho.</small></span>
  </label>;
}
