import { Link } from 'react-router-dom';
import { ArrowUpRight, Check, Plus } from 'lucide-react';
import { doDia, lerAlimentacao, refeicoesDe } from '@/lib/alimentacao/dia';
import { chaveDoDia } from '@/lib/repouso/noites';
import { useAppStore } from '@/stores/appStore';
import '@/pages/caldeirao.css';

/** Em Ciclos, o "Sustento do dia" mostra as refeições principais e o botão de lançar; ele conclui sozinho. */
export function CaldeiraoDoCiclo({ date }: { date: Date }) {
  const lancamentos = useAppStore(state => state.foodEntries);
  const settings = useAppStore(state => state.user.alimentacao);
  const dia = chaveDoDia(date), itens = doDia(lancamentos, dia);
  const principais = refeicoesDe(lerAlimentacao(settings)).filter(item => item.principal);
  return <div className="caldeirao caldeirao-ciclo">
    <ul>{principais.map(refeicao => {
      const feita = itens.some(item => item.refeicaoId === refeicao.id);
      return <li key={refeicao.id} data-feita={feita ? '' : undefined}>
        {feita && <Check size={14} aria-hidden="true" />}{refeicao.nome}<span className="sr-only">{feita ? ', registrada' : ', sem registro'}</span></li>;
    })}</ul>
    <Link className="ds-elo" to={`/caldeirao?dia=${dia}`}><Plus size={16} aria-hidden="true" />Lançar<ArrowUpRight size={14} aria-hidden="true" /></Link>
  </div>;
}
