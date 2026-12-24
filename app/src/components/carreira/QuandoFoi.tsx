import { Seletor } from '@/components/ui/Seletor';

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const OPCOES = [{ valor: '', rotulo: 'Sem mês' }, ...MESES.map((nome, i) => ({ valor: String(i + 1).padStart(2, '0'), rotulo: nome }))];

/** Mês e ano, com o mês opcional: de um emprego antigo, muitas vezes só se lembra o ano. O valor é "2019" ou "2019-03". */
export function QuandoFoi({ rotulo, value, onChange }: { rotulo: string; value: string; onChange: (valor: string) => void }) {
  const [ano = '', mes = ''] = value.split('-');
  const juntar = (novoAno: string, novoMes: string) => onChange(novoMes ? `${novoAno}-${novoMes}` : novoAno);
  return <div className="ds-campo carr-quando" role="group" aria-label={rotulo}><span>{rotulo}</span>
    <div>
      <Seletor rotulo={`${rotulo}: mês`} value={mes} onChange={novo => juntar(ano, novo)} opcoes={OPCOES} />
      <input aria-label={`${rotulo}: ano`} inputMode="numeric" autoComplete="off" maxLength={4} placeholder="Ano" value={ano} onChange={evento => juntar(evento.target.value.replace(/\D/g, ''), mes)} />
    </div>
  </div>;
}
