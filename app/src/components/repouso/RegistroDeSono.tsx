import { useId, useState } from 'react';
import { ArrowLeft, Moon, Sparkles, Sun } from 'lucide-react';
import { DIAS_PARA_TRAS, LIMITES, QUALIDADES, chaveDoDia, dataDaChave, diasAntes, duracao, horaLocal, periodo, type RegistroDeSono as Registro, type TipoDeSono } from '@/lib/repouso/noites';
import { RelogioDaNoite } from '@/components/repouso/RelogioDaNoite';
import { minutoDoDia, ritmo } from '@/lib/repouso/relogio';
import { useAppStore } from '@/stores/appStore';

const numero = (texto: string): number | null => texto.trim() === '' ? null : Number(texto);
const nomeDoDia = (chave: string, hoje: string) => chave === hoje ? 'Hoje' : dataDaChave(chave).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

/** O registro da noite ou do cochilo: dormi e acordei; o resto é opcional. */
export function RegistroDeSono({ tipo, dia: diaInicial, editando, inicial, aoFechar }: { tipo: TipoDeSono; dia: string; editando?: Registro; inicial?: { dormiu: string; acordou: string }; aoFechar: (dia?: string) => void }) {
  const id = useId();
  const hoje = chaveDoDia(new Date());
  const dias = Array.from({ length: DIAS_PARA_TRAS + 1 }, (_, i) => chaveDoDia(diasAntes(new Date(), i)));
  const [dia, setDia] = useState(editando?.dia ?? (dias.includes(diaInicial) ? diaInicial : hoje));
  const [dormiu, setDormiu] = useState(inicial?.dormiu ?? (editando ? horaLocal(editando.inicio) : ''));
  const [acordou, setAcordou] = useState(inicial?.acordou ?? (editando ? horaLocal(editando.fim) : ''));
  const [qualidade, setQualidade] = useState<number | null>(editando?.qualidade ?? null);
  const [latencia, setLatencia] = useState(editando?.latenciaMinutos?.toString() ?? '');
  const [despertares, setDespertares] = useState(editando?.despertares?.toString() ?? '');
  const [nota, setNota] = useState(editando?.nota ?? '');
  const [erro, setErro] = useState('');
  // Os horários de costume, para registrar uma noite normal com um toque.
  const [costume] = useState(() => editando || inicial || tipo !== 'noite' ? null
    : ritmo(useAppStore.getState().sleepEntries.filter(item => item.tipo === 'noite').sort((a, b) => b.dia.localeCompare(a.dia)).slice(0, 14)));
  const ehNoite = tipo === 'noite';

  const quando = periodo(dia, dormiu, acordou);
  const total = quando ? Math.round((quando.fim.getTime() - quando.inicio.getTime()) / 60_000) - (numero(latencia) ?? 0) : null;
  const meta = editando ? editando.metaMinutos : useAppStore.getState().metaDoSono(dia);

  const salvar = (evento: React.FormEvent) => {
    evento.preventDefault();
    const entrada = { tipo, dia, dormiu, acordou, qualidade, latenciaMinutos: numero(latencia), despertares: numero(despertares), nota };
    try {
      if (editando) useAppStore.getState().updateSono(editando.id, entrada); else useAppStore.getState().addSono(entrada);
      aoFechar(dia);
    } catch (falha) { setErro(falha instanceof Error ? falha.message : 'Não foi possível salvar.'); }
  };

  return <form className="repouso-registro" onSubmit={salvar} noValidate>
    <button type="button" className="ds-elo" onClick={() => aoFechar()}><ArrowLeft size={16} aria-hidden="true" />Voltar</button>
    <h1>{editando ? (ehNoite ? 'Corrigir a noite' : 'Corrigir o cochilo') : (ehNoite ? 'Registrar a noite' : 'Registrar um cochilo')}</h1>
    <p className="repouso-dica">{ehNoite ? 'O período principal de sono, em qualquer horário. Ele conta no dia em que você acordou.' : 'O cochilo fica guardado à parte e não soma para a meta da noite.'}</p>

    {inicial && !ehNoite && <p className="repouso-dica" role="note">A noite de hoje já está registrada, então esta vela fica como cochilo.</p>}
    {costume && <button type="button" className="ds-botao" data-tipo="secundario" onClick={() => { setDormiu(costume.dorme); setAcordou(costume.acorda); }}><Sparkles size={16} aria-hidden="true" />Meu costume: {costume.dorme} às {costume.acorda}</button>}
    <RelogioDaNoite semHoras inicio={quando ? minutoDoDia(quando.inicio) : null} fim={quando ? minutoDoDia(quando.fim) : null} minutos={total !== null && total > 0 ? total : 0} meta={ehNoite ? meta ?? null : null}
      rotulo={ehNoite ? 'Horários da noite' : 'Horários do cochilo'} legenda="" costume={ehNoite ? costume : { dorme: '14:00', acorda: '14:30' }}
      aoAjustar={(dorme, acorda) => { setDormiu(dorme); setAcordou(acorda); setErro(''); }} />
    <div className="repouso-horas repouso-horas-principais">
      <label><span><Moon size={16} aria-hidden="true" />Dormi às</span><input type="time" value={dormiu} onChange={event => setDormiu(event.target.value)} required /></label>
      <label><span><Sun size={16} aria-hidden="true" />Acordei às</span><input type="time" value={acordou} onChange={event => setAcordou(event.target.value)} required /></label>
    </div>
    <label>Dia em que acordou
      <select value={dia} onChange={event => setDia(event.target.value)} disabled={!!editando}>
        {(dias.includes(dia) ? dias : [dia, ...dias]).map(chave => <option key={chave} value={chave}>{nomeDoDia(chave, hoje)}</option>)}
      </select></label>
    <p className="repouso-resumo" role="status">{total !== null && total > 0
      ? `${duracao(total)} de sono${quando?.naVespera ? ', começando na véspera' : ''}${ehNoite && meta ? ` · meta ${duracao(meta)}` : ''}`
      : ''}</p>

    <fieldset className="repouso-qualidade"><legend>Como foi? <span>(opcional)</span></legend>
      {QUALIDADES.map((nome, i) => <button key={nome} type="button" aria-pressed={qualidade === i + 1} onClick={() => setQualidade(qualidade === i + 1 ? null : i + 1)}>{nome}</button>)}
    </fieldset>

    <details open={!!(editando && (editando.latenciaMinutos !== null || editando.despertares !== null || editando.nota))}>
      <summary>Mais detalhes (opcional)</summary>
      <div className="repouso-horas">
        <label>Minutos até pegar no sono<input type="number" inputMode="numeric" min={0} max={LIMITES.latencia} value={latencia} onChange={event => setLatencia(event.target.value)} /></label>
        <label>Vezes que acordou<input type="number" inputMode="numeric" min={0} max={LIMITES.despertares} value={despertares} onChange={event => setDespertares(event.target.value)} /></label>
      </div>
      <label htmlFor={`${id}-nota`}>Nota<textarea id={`${id}-nota`} rows={3} maxLength={LIMITES.nota} value={nota} onChange={event => setNota(event.target.value)} /></label>
    </details>

    {erro && <p className="repouso-erro" role="alert">{erro}</p>}
    <button type="submit" className="ds-botao" data-tipo="primario">Salvar</button>
  </form>;
}
