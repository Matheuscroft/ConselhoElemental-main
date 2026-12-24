import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { diaDaRotina } from '@/lib/bestiario/rotina';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { useAppStore } from '@/stores/appStore';
import '@/pages/bestiario.css';

/** Em Ciclos, "Cuidar dos bichos" mostra quanto da rotina do dia está resolvido e leva até ela: é lá que se marca. */
export function BestiarioDoCiclo({ date }: { date: Date }) {
  const itens = useAppStore(state => state.bestiarioItens), registros = useAppStore(state => state.bestiarioRegistros), dia = dailyDateKey(date);
  const { linhas, faltam, meus } = diaDaRotina(itens, registros, dia);
  return <div className="bestiario-ciclo">
    <span>{!linhas.length ? 'Nada neste dia' : faltam ? `${linhas.length - faltam} de ${linhas.length} itens` : meus || linhas.some(linha => linha.feitos.some(feito => feito.quem === 'treino')) ? 'Tudo resolvido' : 'Resolvido por outra pessoa'}</span>
    <Link className="ds-elo" to={`/bestiario?dia=${dia}`}>Abrir a rotina<ArrowUpRight size={14} aria-hidden="true" /></Link>
  </div>;
}
