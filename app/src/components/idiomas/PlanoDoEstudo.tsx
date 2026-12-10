import { useState } from 'react';
import { RecurrenceEditor, type RecurrenceEditorValue } from '@/components/cycles/RecurrenceEditor';
import { BASE_DE_IDIOMAS, type Idioma } from '@/lib/idiomas/idiomas';
import { defaultRecurrenceConfig } from '@/lib/temporal/recurrence';
import { useAppStore } from '@/stores/appStore';
import { findStudyHabit } from '@/stores/app/idiomas';

/** Dias e tempo previsto do estudo; salvar faz deste o idioma da vez. */
export function PlanoDoEstudo({ idioma, aoSalvar, aoCancelar }: { idioma: Idioma; aoSalvar: () => void; aoCancelar: () => void }) {
  // Quem já estuda mantém os dias e o tempo ao trocar de idioma.
  const [habit] = useState(() => findStudyHabit(useAppStore.getState().habits));
  const [agenda, setAgenda] = useState<RecurrenceEditorValue>(() => {
    const config = { ...(habit?.recurrenceConfig ?? defaultRecurrenceConfig('DAILY', new Date())) };
    delete config.until;
    return { type: habit?.recurrenceType ?? 'DAILY', config };
  });
  const [minutos, setMinutos] = useState(habit?.plannedTimeMinutes ? String(habit.plannedTimeMinutes) : '');
  const [erro, setErro] = useState('');

  return <form className="idiomas-form" onSubmit={event => {
    event.preventDefault();
    try {
      useAppStore.getState().startStudy(idioma.id, { recurrenceType: agenda.type, recurrenceConfig: agenda.config, minutos: Number(minutos) });
      aoSalvar();
    } catch (error) { setErro(error instanceof Error ? error.message : 'Não foi possível salvar.'); }
  }}>
    <RecurrenceEditor value={agenda} onChange={setAgenda} />
    <label>Minutos de estudo por dia<input type="number" inputMode="numeric" required min={1} max={600} value={minutos} onChange={event => setMinutos(event.target.value)} /></label>
    <p className="idiomas-nota">Quanto você costuma levar. Vale quando você marca o estudo sem cronômetro. A sessão tem base {BASE_DE_IDIOMAS}, como os ciclos.</p>
    {erro && <p className="idiomas-erro" role="alert">{erro}</p>}
    <div className="idiomas-acoes">
      <button type="submit" className="ds-botao">{habit?.sourceRefId === idioma.id ? 'Salvar plano' : 'Colocar nos Ciclos'}</button>
      <button type="button" className="ds-elo" onClick={aoCancelar}>Cancelar</button>
    </div>
  </form>;
}
