/** Põe um ritual ou uma prática na rotina (ADR-031, fase 2). O nome é da pessoa: ele aparece nos Ciclos e nos avisos. */
import { useState } from 'react';
import { Repeat } from 'lucide-react';
import { toast } from 'sonner';
import { RecurrenceEditor, resumoDaAgenda, type RecurrenceEditorValue } from '@/components/cycles/RecurrenceEditor';
import { numero, tentar } from '@/components/liceu/comum';
import { idDoCicloDoAltar, naRotina } from '@/lib/altar/pontos';
import { LIMITES } from '@/lib/altar/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { useAppStore } from '@/stores/appStore';
import { CampoDeMinutos } from './comum';
import { fazer } from './fazer';
import '@/pages/liceu.css';
import '@/pages/altar.css';

const TODO_DIA: RecurrenceEditorValue = { type: 'DAILY', config: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] } };

/** Vive dentro de outros formulários: nenhum botão daqui os envia. */
export function RepetirNosCiclos({ chave, nomeSugerido, minutosSugeridos, semTempo }: { chave: string; nomeSugerido: string; minutosSugeridos?: number; semTempo?: boolean }) {
  const ciclo = useAppStore(state => state.habits.find(habit => habit.id === idDoCicloDoAltar(chave) && naRotina(habit.recurrenceConfig, dailyDateKey(new Date()))));
  const [aberto, setAberto] = useState(false), [nome, setNome] = useState(''), [agenda, setAgenda] = useState(TODO_DIA), [minutos, setMinutos] = useState(''), [erro, setErro] = useState('');
  const abrir = () => {
    setNome(ciclo?.title ?? nomeSugerido); setErro('');
    setAgenda(ciclo ? { type: ciclo.recurrenceType, config: ciclo.recurrenceConfig } : TODO_DIA);
    setMinutos(String((ciclo ? ciclo.plannedTimeMinutes : minutosSugeridos) || ''));
    setAberto(true);
  };
  const salvar = () => {
    const falha = tentar(() => useAppStore.getState().repetirNoAltar(chave, { nome, agenda, minutos: numero(minutos) }));
    setErro(falha);
    if (!falha) { setAberto(false); toast('Está nos Ciclos.'); }
  };
  return <section className="altar-repetir" aria-label="Repetir nos Ciclos">
    {aberto ? <>
      <label className="ds-campo"><span>Nome nos Ciclos</span><input value={nome} maxLength={LIMITES.nome} onChange={e => setNome(e.target.value)} />
        <small>Este nome aparece nos Ciclos e nos avisos do aparelho. Se preferir, use um mais discreto.</small></label>
      <RecurrenceEditor value={agenda} onChange={setAgenda} />
      {!semTempo && <CampoDeMinutos valor={minutos} aoMudar={setMinutos} />}
      {erro && <p className="liceu-erro" role="alert">{erro}</p>}
      <div className="altar-botoes">
        <button type="button" className="ds-botao" data-tipo="primario" onClick={salvar}>{ciclo ? 'Salvar repetição' : 'Pôr nos Ciclos'}</button>
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setAberto(false)}>Cancelar</button>
      </div>
    </> : ciclo ? <>
      <p className="liceu-nota" role="status">Nos Ciclos como “{ciclo.title}”: {resumoDaAgenda({ type: ciclo.recurrenceType, config: ciclo.recurrenceConfig })}.</p>
      <div className="altar-botoes">
        <button type="button" className="ds-botao" data-tipo="secundario" onClick={abrir}>Mudar</button>
        <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => { if (fazer(() => useAppStore.getState().pararDeRepetirNoAltar(chave))) toast('Saiu da rotina. O que você já fez continua valendo.'); }}>Parar de repetir</button>
      </div>
    </> : <button type="button" className="ds-botao" data-tipo="secundario" onClick={abrir}><Repeat size={16} aria-hidden="true" />Repetir nos Ciclos</button>}
  </section>;
}
