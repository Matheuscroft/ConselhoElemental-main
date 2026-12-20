import { useMemo } from 'react';
import { SemanaEmCristas, type DiaDaSemana } from '@/components/oficio/SemanaEmCristas';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { useAppStore } from '@/stores/appStore';
import { tempo } from './comum';
import '@/pages/oficio.css';

/** Os minutos de estudo dos últimos sete dias em cristas (a peça do Ofício). Sem nenhum minuto na semana, não aparece. */
export function SemanaDeEstudo() {
  const registros = useAppStore(state => state.liceuRegistros);
  const hoje = dailyDateKey(new Date());
  const dias = useMemo<DiaDaSemana[]>(() => Array.from({ length: 7 }, (_, i) => {
    const data = new Date(); data.setDate(data.getDate() - (6 - i));
    const chave = dailyDateKey(data);
    const nome = data.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
    const feito = registros.reduce((soma, item) => soma + (item.kind === 'estudo' && item.dia === chave ? item.minutos : 0), 0);
    return { chave, nome: nome.charAt(0).toUpperCase() + nome.slice(1), numero: String(data.getDate()), feito, previsto: 0, motivo: '', hoje: chave === hoje };
  }), [registros, hoje]);
  const total = dias.reduce((soma, dia) => soma + dia.feito, 0);
  if (!total) return null;
  return <>
    <SemanaEmCristas dias={dias} />
    <small>Na semana: {tempo(total)} de estudo.</small>
  </>;
}
