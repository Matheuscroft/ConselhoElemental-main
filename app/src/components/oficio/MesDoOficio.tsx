import { useId, useState } from 'react';
import { EM_PLANTAO, camposDo, familiaDo, proximoTurno, resumoDoMes } from '@/lib/oficio/campos';
import { chaveDoDia, type Oficio } from '@/lib/oficio/jornada';
import { useAppStore } from '@/stores/appStore';
import './campos.css';

const mesDe = (data: Date) => chaveDoDia(data).slice(0, 7);
const nomeDoMes = (data: Date) => { const nome = data.toLocaleDateString('pt-BR', { month: 'long' }); return nome.charAt(0).toUpperCase() + nome.slice(1); };
const falta = (minutos: number) => { const horas = Math.round(minutos / 60); return minutos < 60 ? `em ${minutos} min` : horas < 48 ? `em ${horas} h` : `em ${Math.round(horas / 24)} dias`; };

/** O mês visto pela profissão: uma casa por conta, só com o que tem dado. Plantão ganha também o próximo turno. */
export function MesDoOficio({ oficio }: { oficio: Oficio }) {
  const id = useId(), turnos = useAppStore(state => state.workShifts), excecoes = useAppStore(state => state.workExceptions);
  const agora = new Date(), anterior = new Date(agora.getFullYear(), agora.getMonth() - 1, 1, 12), [passado, setPassado] = useState(false), mes = mesDe(passado ? anterior : agora);
  const quadros = resumoDoMes(oficio, turnos, mes);
  const temAnterior = turnos.some(item => item.oficioId === oficio.id && item.dia.startsWith(mesDe(anterior)));
  const familia = familiaDo(oficio), proximo = familia && EM_PLANTAO.has(familia.id) && !passado && !oficio.encerramento ? proximoTurno(oficio, excecoes, agora) : null;
  if (!camposDo(oficio).length || (!quadros.length && !proximo && !temAnterior)) return null;
  return <section className="ds-moldura" aria-labelledby={`${id}-mes`}>
    <h2 id={`${id}-mes`} className="ds-titulo-ornado">Seu mês</h2>
    {temAnterior && <div className="ds-fichas ds-fichas--linha oficio-meses" role="group" aria-label="Mês">
      {[false, true].map(qual => <button key={String(qual)} type="button" aria-pressed={passado === qual} onClick={() => setPassado(qual)}>{nomeDoMes(qual ? anterior : agora)}</button>)}</div>}
    {proximo && <p className="oficio-proximo"><small>Próximo plantão</small><strong>{proximo.quando.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric' })}, {proximo.quando.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</strong><span>{falta(proximo.minutosAte)}</span></p>}
    {quadros.length > 0 ? <ul className="oficio-quadros">{quadros.map(quadro => <li key={quadro.id}>
      <small>{quadro.rotulo}</small><strong data-longo={quadro.valor.length > 9 || undefined}>{quadro.valor}</strong>
      {quadro.parte !== undefined && <span className="oficio-parte" aria-hidden="true"><i style={{ inlineSize: `${quadro.parte}%` }} /></span>}
      {quadro.detalhe && <small>{quadro.detalhe}</small>}</li>)}</ul>
      : <p className="oficio-dica">As contas do mês aparecem conforme você anota os dias.</p>}
  </section>;
}
