import { useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { Bandeira } from './Bandeira';
import { RecurrenceEditor, type RecurrenceEditorValue } from '@/components/cycles/RecurrenceEditor';
import { BASE_DE_IDIOMAS } from '@/lib/idiomas/idiomas';
import { defaultRecurrenceConfig } from '@/lib/temporal/recurrence';
import { useAppStore } from '@/stores/appStore';
import { findStudyHabit } from '@/stores/app/idiomas';

/** Quais idiomas entram no ciclo de estudo e em que ordem, mais os dias e o tempo. Um idioma estuda sozinho; vários se revezam. */
export function PlanoDoEstudo({ selecionados, aoSalvar, aoCancelar }: { selecionados: readonly string[]; aoSalvar: () => void; aoCancelar: () => void }) {
  const idiomas = useAppStore(state => state.idiomas);
  // Quem já estuda mantém os dias e o tempo.
  const [habit] = useState(() => findStudyHabit(useAppStore.getState().habits));
  const [ids, setIds] = useState<readonly string[]>(() => selecionados.filter(id => idiomas.some(item => item.id === id)));
  const [agenda, setAgenda] = useState<RecurrenceEditorValue>(() => {
    const config = { ...(habit?.recurrenceConfig ?? defaultRecurrenceConfig('DAILY', new Date())) };
    delete config.until;
    return { type: habit?.recurrenceType ?? 'DAILY', config };
  });
  const [minutos, setMinutos] = useState(habit?.plannedTimeMinutes ? String(habit.plannedTimeMinutes) : '');
  const [erro, setErro] = useState('');

  const linhas = [...ids.map(id => idiomas.find(item => item.id === id)!), ...idiomas.filter(item => !ids.includes(item.id))];
  const mover = (id: string, passo: -1 | 1) => setIds(atual => {
    const de = atual.indexOf(id), para = de + passo;
    if (para < 0 || para >= atual.length) return atual;
    const copia = [...atual]; [copia[de], copia[para]] = [copia[para], copia[de]];
    return copia;
  });

  return <form className="idiomas-form" onSubmit={event => {
    event.preventDefault();
    try {
      useAppStore.getState().salvarCiclo(ids, { recurrenceType: agenda.type, recurrenceConfig: agenda.config, minutos: Number(minutos) });
      aoSalvar();
    } catch (error) { setErro(error instanceof Error ? error.message : 'Não foi possível salvar.'); }
  }}>
    <fieldset className="idiomas-ciclo-escolha">
      <legend>Idiomas do ciclo</legend>
      <ul>{linhas.map(idioma => {
        const posicao = ids.indexOf(idioma.id);
        return <li key={idioma.id} data-marcado={posicao >= 0 ? '' : undefined}>
          <label>
            <input type="checkbox" checked={posicao >= 0} onChange={event => setIds(atual => event.target.checked ? [...atual, idioma.id] : atual.filter(id => id !== idioma.id))} />
            <Bandeira codigo={idioma.codigo} bandeira={idioma.bandeira} nome={idioma.nome} />
            <span>{ids.length > 1 && posicao >= 0 ? `${posicao + 1}. ` : ''}{idioma.nome}</span>
          </label>
          {ids.length > 1 && posicao >= 0 && <span className="idiomas-acoes">
            <button type="button" className="ds-elo" aria-label={`Subir ${idioma.nome} na sequência`} disabled={posicao === 0} onClick={() => mover(idioma.id, -1)}><ArrowUp size={16} aria-hidden="true" /></button>
            <button type="button" className="ds-elo" aria-label={`Descer ${idioma.nome} na sequência`} disabled={posicao === ids.length - 1} onClick={() => mover(idioma.id, 1)}><ArrowDown size={16} aria-hidden="true" /></button>
          </span>}
        </li>;
      })}</ul>
    </fieldset>
    <p className="idiomas-nota">{ids.length > 1
      ? 'Os idiomas se revezam nesta ordem: depois de estudar um, o próximo fica sugerido. No dia, você pode escolher outro.'
      : 'Com um idioma só, ele é o único dos Ciclos. Marque mais de um para revezar.'}</p>
    <RecurrenceEditor value={agenda} onChange={setAgenda} />
    <label>Minutos de estudo por dia<input type="number" inputMode="numeric" required min={1} max={600} value={minutos} onChange={event => setMinutos(event.target.value)} /></label>
    <p className="idiomas-nota">Quanto você costuma levar. Vale quando você marca o estudo sem cronômetro. A sessão tem base {BASE_DE_IDIOMAS}, como os ciclos.</p>
    {erro && <p className="idiomas-erro" role="alert">{erro}</p>}
    <div className="idiomas-acoes">
      <button type="submit" className="ds-botao" data-tipo="primario" disabled={!ids.length}>{habit ? 'Salvar ciclo' : 'Colocar nos Ciclos'}</button>
      <button type="button" className="ds-elo" onClick={aoCancelar}>Cancelar</button>
    </div>
  </form>;
}
