import { useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import { Bandeira } from './Bandeira';
import { Fichas } from './pecas';
import { RecurrenceEditor, type RecurrenceEditorValue } from '@/components/cycles/RecurrenceEditor';
import { BASE_DE_IDIOMAS } from '@/lib/idiomas/idiomas';
import { defaultRecurrenceConfig } from '@/lib/temporal/recurrence';
import { useAppStore } from '@/stores/appStore';
import { findStudyHabit } from '@/stores/app/idiomas';

const MINUTOS = ['10', '15', '25', '40', '60'] as const;

/** Quais idiomas entram no ciclo de estudo e em que ordem, mais os dias e o tempo. Um idioma estuda sozinho; vários se revezam. */
export function PlanoDoEstudo({ selecionados, aoSalvar }: { selecionados: readonly string[]; aoSalvar: () => void }) {
  const idiomas = useAppStore(state => state.idiomas);
  // Quem já estuda mantém os dias e o tempo.
  const [habit] = useState(() => findStudyHabit(useAppStore.getState().habits));
  const [ids, setIds] = useState<readonly string[]>(() => selecionados.filter(id => idiomas.some(item => item.id === id)));
  const [agenda, setAgenda] = useState<RecurrenceEditorValue>(() => {
    const config = { ...(habit?.recurrenceConfig ?? defaultRecurrenceConfig('DAILY', new Date())) };
    delete config.until;
    return { type: habit?.recurrenceType ?? 'DAILY', config };
  });
  const [minutos, setMinutos] = useState(habit?.plannedTimeMinutes ? String(habit.plannedTimeMinutes) : '25');
  const [outro, setOutro] = useState(() => !MINUTOS.some(item => item === minutos)), [erro, setErro] = useState('');

  const linhas = [...ids.map(id => idiomas.find(item => item.id === id)!), ...idiomas.filter(item => !ids.includes(item.id))];
  const mover = (id: string, passo: -1 | 1) => setIds(atual => {
    const de = atual.indexOf(id), para = de + passo;
    if (para < 0 || para >= atual.length) return atual;
    const copia = [...atual]; [copia[de], copia[para]] = [copia[para], copia[de]];
    return copia;
  });

  return <form className="idi-form" onSubmit={event => {
    event.preventDefault();
    try { useAppStore.getState().salvarCiclo(ids, { recurrenceType: agenda.type, recurrenceConfig: agenda.config, minutos: Number(minutos) }); aoSalvar(); }
    catch (error) { setErro(error instanceof Error ? error.message : 'Não foi possível salvar.'); }
  }}>
    <section><h3>Idiomas</h3>
      <ul className="idi-sequencia">{linhas.map(idioma => {
        const posicao = ids.indexOf(idioma.id), dentro = posicao >= 0;
        return <li key={idioma.id} data-dentro={dentro ? '' : undefined}>
          <Bandeira codigo={idioma.codigo} bandeira={idioma.bandeira} nome={idioma.nome} /><span>{idioma.nome}{ids.length > 1 && dentro && <small>{posicao + 1}º da vez</small>}</span>
          {ids.length > 1 && dentro && <><button type="button" className="idi-quieto" aria-label={`Subir ${idioma.nome} na sequência`} disabled={posicao === 0} onClick={() => mover(idioma.id, -1)}><ArrowUp size={18} aria-hidden="true" /></button>
            <button type="button" className="idi-quieto" aria-label={`Descer ${idioma.nome} na sequência`} disabled={posicao === ids.length - 1} onClick={() => mover(idioma.id, 1)}><ArrowDown size={18} aria-hidden="true" /></button></>}
          <button type="button" role="switch" className="ajuste-chave" aria-checked={dentro} aria-label={`Estudar ${idioma.nome}`} onClick={() => setIds(atual => dentro ? atual.filter(id => id !== idioma.id) : [...atual, idioma.id])}><span /></button>
        </li>;
      })}</ul>
      {ids.length > 1 && <p className="idi-nota">Depois de estudar um, o próximo fica sugerido. No dia, dá para escolher outro.</p>}
    </section>
    <div className="idi-agenda"><RecurrenceEditor value={agenda} onChange={setAgenda} /></div>
    <section><h3>Minutos por dia</h3>
      <Fichas rotulo="Minutos por dia" unica itens={[...MINUTOS.map(item => ({ id: item as string, nome: item })), { id: 'outro', nome: 'Outro' }]} ligadas={[outro ? 'outro' : minutos]} aoTocar={id => { if (id === 'outro') setOutro(true); else { setOutro(false); setMinutos(id); } }} />
      {outro && <label className="idi-campo ds-campo"><span>Quantos minutos</span><input type="number" inputMode="numeric" required min={1} max={600} value={minutos} onChange={event => setMinutos(event.target.value)} /></label>}
      <p className="idi-nota">Vale quando você marca o estudo sem cronômetro. A sessão tem base {BASE_DE_IDIOMAS}, como os ciclos.</p>
    </section>
    {erro && <p className="idi-erro" role="alert">{erro}</p>}
    <div className="idi-salvar"><button type="submit" className="ds-botao" data-tipo="primario" disabled={!ids.length}>{habit ? 'Salvar ciclo' : 'Colocar nos Ciclos'}</button></div>
  </form>;
}
