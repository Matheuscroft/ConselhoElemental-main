import { Link } from 'react-router-dom';
import { tempo } from '@/components/liceu/comum';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { SITUACOES_DA_ARTE, musaDe, obrasDe, proximoEvento, tipoDe, type Arte, type ItemDoAtelie, type RegistroDoAtelie } from '@/lib/atelie/tipos';
import { MedalhaoDaMusa } from './Musas';
import '@/pages/liceu.css';
import '@/pages/atelie.css';

/** Os minutos dos últimos sete dias (hoje incluído) de uma arte. */
export function minutosDaSemana(registros: readonly RegistroDoAtelie[], arteId: string, hoje = new Date()): number {
  const limite = new Date(hoje); limite.setDate(limite.getDate() - 6);
  const desde = dailyDateKey(limite), ate = dailyDateKey(hoje);
  return registros.filter(item => item.paiId === arteId && item.dia >= desde && item.dia <= ate).reduce((soma, item) => soma + item.minutos, 0);
}

/** A arte numa lista: nome, musa, horas da semana e obras em andamento. Abre a página da arte. */
export function CartaoDaArte({ arte, itens, registros, sequencia = 0 }: { arte: Arte; itens: readonly ItemDoAtelie[]; registros: readonly RegistroDoAtelie[]; sequencia?: number }) {
  const musa = musaDe(arte.musa), semana = minutosDaSemana(registros, arte.id);
  const proximo = proximoEvento(itens, arte.id, dailyDateKey(new Date()));
  const emAndamento = obrasDe(itens, arte.id).filter(obra => obra.situacao === 'aprendendo').length;
  return <Link className="atelie-arte" to={`/atelie/${arte.id}`}>
    <MedalhaoDaMusa musa={arte.musa} />
    <span className="atelie-arte-texto">
    <strong>{arte.nome}</strong>
    <small>{[tipoDe(arte.tipo).nome, SITUACOES_DA_ARTE.find(item => item.id === arte.situacao)?.nome, musa ? `sob ${musa.nome}` : null].filter(Boolean).join(' · ')}</small>
    {proximo && <small>Próximo: {proximo.titulo}, {proximo.dia.split('-').reverse().join('/')}</small>}
    <small>{semana ? `${tempo(semana)} nesta semana` : 'Nada nesta semana'}{emAndamento ? ` · ${emAndamento} obra${emAndamento > 1 ? 's' : ''} em andamento` : ''}{sequencia > 1 ? ` · sequência de ${sequencia}` : ''}</small>
    </span>
  </Link>;
}
