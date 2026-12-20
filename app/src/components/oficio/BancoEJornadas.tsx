import { useId, useMemo } from 'react';
import { Trash2 } from 'lucide-react';
import { bancoDeHoras, saldoEmHoras } from '@/lib/oficio/banco';
import { chaveDoDia, dataDaChave, minutosDosTurnos, type Oficio, type VersaoDaJornada } from '@/lib/oficio/jornada';
import { useAppStore } from '@/stores/appStore';
import '@/pages/oficio.css';

const horas = (minutos: number) => `${Math.floor(minutos / 60)}h${String(minutos % 60).padStart(2, '0')}`;
const dataCurta = (chave: string) => dataDaChave(chave).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '');
const ESFORCOS = ['Automático', 'Leve', 'Moderado', 'Forte', 'Muito forte'];

/** Uma linha que diz a jornada de uma versão. */
export function descreverVersao(versao: VersaoDaJornada): string {
  const esforco = `esforço ${ESFORCOS[versao.esforco - 1].toLowerCase()}`;
  if (versao.regime === 'semanal') return `Semana fixa, ${horas(versao.semana.reduce((soma, dia) => soma + minutosDosTurnos(dia), 0))} por semana, ${esforco}`;
  if (versao.regime === 'escala') return `Escala de ${versao.ciclo.length} ${versao.ciclo.length === 1 ? 'dia' : 'dias'} desde ${dataCurta(versao.ancora)}, ${esforco}`;
  if (versao.regime === 'revezamento') return `Revezamento de ${versao.semanas.length} semanas desde ${dataCurta(versao.ancora)}, ${esforco}`;
  return `Flexível, meta de ${horas(versao.metaSemanalMinutos)} por semana, ${esforco}`;
}

/** As versões da jornada: cada uma vale a partir de um dia, e a que ainda não começou pode ser retirada. */
export function JornadasDoOficio({ oficio }: { oficio: Oficio }) {
  const id = useId(), hoje = chaveDoDia(new Date());
  const versoes = [...oficio.versoes].sort((a, b) => a.valeDesde < b.valeDesde ? 1 : -1);
  const vigente = versoes.find(item => item.valeDesde <= hoje);
  return <section className="ds-moldura" aria-labelledby={`${id}-jornadas`}>
    <h2 id={`${id}-jornadas`} className="ds-titulo-ornado">Jornada</h2>
    <ul className="oficio-lista oficio-fios">{versoes.map(versao => <li key={versao.valeDesde}>
      <span>{versao.valeDesde <= oficio.cadastro ? 'Desde o cadastro' : `A partir de ${dataCurta(versao.valeDesde)}`}: {descreverVersao(versao)}
        {versao === vigente ? ' (vigente)' : versao.valeDesde > hoje ? ' (ainda não começou)' : ''}</span>
      {versao.valeDesde > hoje && <button type="button" className="ds-elo" aria-label={`Retirar a jornada que vale a partir de ${dataCurta(versao.valeDesde)}`}
        onClick={() => useAppStore.getState().removerVersaoFutura(oficio.id, versao.valeDesde)}><Trash2 size={14} aria-hidden="true" />Retirar</button>}
    </li>)}</ul>
    <p className="oficio-dica">Para mudar o horário, o regime ou o esforço, use Editar e escolha desde quando vale. O passado fica como foi.</p>
  </section>;
}

/** O banco de horas: saldo contra a jornada, horas extras e as últimas semanas. É um relatório; não muda pontos. */
export function BancoDeHorasDoOficio({ oficio }: { oficio: Oficio }) {
  const id = useId();
  const turnos = useAppStore(state => state.workShifts), excecoes = useAppStore(state => state.workExceptions);
  const banco = useMemo(() => bancoDeHoras(oficio, excecoes, turnos, chaveDoDia(new Date())), [oficio, excecoes, turnos]);
  return <section className="ds-moldura" aria-labelledby={`${id}-banco`}>
    <h2 id={`${id}-banco`} className="ds-titulo-ornado">Banco de horas</h2>
    <p className="oficio-banco"><strong aria-label={`Saldo: ${saldoEmHoras(banco.saldo)}`}>{saldoEmHoras(banco.saldo)}</strong>
      <span>{banco.saldo > 0 ? 'a mais que o previsto' : banco.saldo < 0 ? 'a menos que o previsto' : 'em dia com o previsto'}</span></p>
    {banco.extras > 0 && <p className="oficio-dica">Horas extras no total: {horas(banco.extras)}, que valem na mesma proporção das outras.</p>}
    {banco.semanas.length > 0 && <ul className="oficio-lista oficio-fios" aria-label="Últimas semanas">{banco.semanas.map(semana => <li key={semana.inicio}>
      <span>Semana de {dataCurta(semana.inicio)}: {horas(semana.feito)} de {horas(semana.previsto)}{semana.aberta ? ' (em andamento)' : ''}</span>
      <strong>{saldoEmHoras(semana.saldo)}</strong></li>)}</ul>}
    <p className="oficio-dica">Só um relatório: o saldo não muda os pontos. Férias, folgas e feriados saem da conta. No regime flexível a semana entra quando fecha, contra a meta dela.</p>
  </section>;
}
