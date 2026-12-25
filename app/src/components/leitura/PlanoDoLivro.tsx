import { useState } from 'react';
import { Seletor } from '@/components/ui/Seletor';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { RecurrenceEditor, type RecurrenceEditorValue } from '@/components/cycles/RecurrenceEditor';
import { BASE_DA_LEITURA, type Livro, type MetaDeLeitura } from '@/lib/leitura/livros';
import { minutosNoRitmo, paginasPorDia, ritmoDoLivro } from '@/lib/leitura/meta';
import { defaultRecurrenceConfig } from '@/lib/temporal/recurrence';
import { useAppStore } from '@/stores/appStore';
import { findReadingHabit } from '@/stores/app/reading';

/** Meta, dias e tempo previsto de um livro; salvar faz dele o livro da vez. */
export function PlanoDoLivro({ livro, aoSalvar, aoCancelar }: { livro: Livro; aoSalvar: () => void; aoCancelar: () => void }) {
  // Quem já lê mantém os dias e o tempo ao trocar de livro.
  const [habit] = useState(() => findReadingHabit(useAppStore.getState().habits));
  const [tipo, setTipo] = useState<'porDia' | 'ate'>(livro.meta && 'ate' in livro.meta ? 'ate' : 'porDia');
  const [porDia, setPorDia] = useState(livro.meta && 'porDia' in livro.meta ? String(livro.meta.porDia) : '');
  const [ate, setAte] = useState(livro.meta && 'ate' in livro.meta ? livro.meta.ate : '');
  const [agenda, setAgenda] = useState<RecurrenceEditorValue>(() => {
    const config = { ...(habit?.recurrenceConfig ?? defaultRecurrenceConfig('DAILY', new Date())) };
    delete config.until;
    return { type: habit?.recurrenceType ?? 'DAILY', config };
  });
  const [minutos, setMinutos] = useState(habit?.plannedTimeMinutes ? String(habit.plannedTimeMinutes) : '');
  const [erro, setErro] = useState('');

  const meta: MetaDeLeitura = tipo === 'porDia' ? { porDia: Number(porDia) } : { ate };
  const calculada = tipo === 'ate' && ate ? paginasPorDia(livro, meta, { recurrenceType: agenda.type, recurrenceConfig: agenda.config, createdAt: new Date() }, new Date()) : null;

  const paginasDoDia = tipo === 'porDia' ? Number(porDia) : calculada ?? 0;
  const ritmo = ritmoDoLivro(habit?.completions ?? [], livro);
  const sugestao = ritmo && paginasDoDia > 0 ? minutosNoRitmo(paginasDoDia, ritmo) : null;

  const salvar = () => {
    if (tipo === 'ate' && !ate) { setErro('Escolha a data para terminar.'); return; }
    try {
      useAppStore.getState().startReading(livro.id, { meta, recurrenceType: agenda.type, recurrenceConfig: agenda.config, minutos: Number(minutos) });
      aoSalvar();
    } catch (error) { setErro(error instanceof Error ? error.message : 'Não foi possível salvar.'); }
  };

  return <form className="biblioteca-form" onSubmit={event => { event.preventDefault(); salvar(); }}>
    <div className="biblioteca-duas">
      <label>Meta<Seletor rotulo="Meta" value={tipo} onChange={valor => setTipo(valor as 'porDia' | 'ate')}
        opcoes={[{ valor: 'porDia', rotulo: 'Páginas por dia' }, { valor: 'ate', rotulo: 'Terminar até uma data' }]} /></label>
      {tipo === 'porDia'
        ? <label>Páginas por dia<input type="number" inputMode="numeric" required min={1} max={livro.paginas} value={porDia} onChange={event => setPorDia(event.target.value)} /></label>
        : <label>Terminar até<CampoDeData rotulo="Terminar até" required value={ate} onChange={setAte} /></label>}
    </div>
    {tipo === 'ate' && ate && <p className="biblioteca-nota" role="status">{calculada === null ? 'Nenhum dia de leitura até essa data.' : `Dá ${calculada} ${calculada === 1 ? 'página' : 'páginas'} por dia de leitura.`}</p>}
    <RecurrenceEditor value={agenda} onChange={setAgenda} />
    <label>Minutos de leitura por dia<input type="number" inputMode="numeric" required min={1} max={600} value={minutos} onChange={event => setMinutos(event.target.value)} /></label>
    {sugestao !== null && <p className="biblioteca-nota" role="status">{paginasDoDia} {paginasDoDia === 1 ? 'página' : 'páginas'} ≈ {sugestao} min no seu ritmo.{' '}
      {String(sugestao) !== minutos && <button type="button" className="ds-elo" onClick={() => setMinutos(String(sugestao))}>Usar {sugestao} min</button>}</p>}
    <p className="biblioteca-nota">Quanto você costuma levar. Vale quando você marca a leitura sem cronômetro. A sessão tem base {BASE_DA_LEITURA}, como os ciclos.{ritmo === null ? ' Depois de cronometrar uma sessão e informar onde parou, o app sugere o tempo.' : ''}</p>
    {erro && <p className="biblioteca-erro" role="alert">{erro}</p>}
    <div className="biblioteca-acoes">
      <button type="button" className="ds-botao" data-tipo="fantasma" onClick={aoCancelar}>Cancelar</button>
      <button type="submit" className="ds-botao" data-tipo="primario">{habit?.sourceRefId === livro.id ? 'Salvar plano' : 'Colocar nos Ciclos'}</button>
    </div>
  </form>;
}
