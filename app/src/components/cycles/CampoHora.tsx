import { useId } from 'react';
import './campo-hora.css';

const HORAS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTOS = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));

/**
 * Hora do dia em dois seletores (hora e minuto), no lugar do relógio nativo `type="time"`, cujo diálogo
 * passa da tela em alguns celulares e corta o botão de confirmar. Os seletores usam a lista do próprio
 * aparelho, que cabe em qualquer tamanho. `value` e `onChange` usam "HH:MM"; vazio é "sem horário".
 */
export function CampoHora({ value, onChange, rotulo, obrigatorio = false, id }: {
  value: string; onChange: (value: string) => void; rotulo: string; obrigatorio?: boolean; id?: string;
}) {
  const auto = useId(), base = id ?? auto;
  const [hora, minuto] = /^([01]\d|2[0-3]):([0-5]\d)$/.test(value) ? value.split(':') : ['', ''];
  const emitir = (h: string, m: string) => onChange(h ? `${h}:${m || '00'}` : '');
  return <span className="campo-hora" role="group" aria-label={rotulo}>
    <select id={`${base}-h`} aria-label={`${rotulo}: hora`} required={obrigatorio} value={hora} onChange={event => emitir(event.target.value, minuto)}>
      <option value="">--</option>{HORAS.map(h => <option key={h} value={h}>{h}</option>)}
    </select>
    <span aria-hidden="true">:</span>
    <select id={`${base}-m`} aria-label={`${rotulo}: minuto`} disabled={!hora} value={minuto} onChange={event => emitir(hora, event.target.value)}>
      {!hora && <option value="">--</option>}{MINUTOS.map(m => <option key={m} value={m}>{m}</option>)}
    </select>
  </span>;
}
