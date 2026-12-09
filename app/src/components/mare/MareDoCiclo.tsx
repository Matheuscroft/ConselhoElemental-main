import { Link } from 'react-router-dom';
import { ArrowUpRight, Plus } from 'lucide-react';
import { AguaDoHumor } from './AguaDoHumor';
import { chaveDoDia, degrauDe, emocoesDoDia, valorDoDia } from '@/lib/mare/registros';
import { useAppStore } from '@/stores/appStore';
import '@/pages/mare.css';

/**
 * Em Ciclos, o ciclo "Maré do dia" mostra a cor e as emoções do dia e tem o botão Registrar, que abre o fluxo da Maré naquele dia.
 * O ciclo conclui sozinho com o primeiro registro do dia; a nota e os motivos nunca aparecem aqui.
 */
export function MareDoCiclo({ date }: { date: Date }) {
  const mares = useAppStore(state => state.mares);
  const dia = chaveDoDia(date), valor = valorDoDia(mares, dia), emocoes = emocoesDoDia(mares, dia);
  return <div className="mare mare-ciclo">
    <AguaDoHumor valor={valor} tamanho={44} titulo={valor === null ? 'Sem registro neste dia' : `Água: ${degrauDe(valor).nome}`} />
    <span className="mare-ciclo-texto"><strong>{valor === null ? 'Sem registro' : degrauDe(valor).nome}</strong>
      {emocoes.length > 0 && <small>{emocoes.map(item => item.nome).join(', ')}</small>}</span>
    <Link className="ds-elo" to={`/mare?dia=${dia}&registrar=1`}><Plus size={16} aria-hidden="true" />Registrar<ArrowUpRight size={14} aria-hidden="true" /></Link>
  </div>;
}
