import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { prazoFalado } from '@/lib/alimentacao/em-casa';
import { NOME_DA_BOTICA } from '@/lib/botica/nome';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { seloDaOrigem } from '@/lib/listas/origens';
import { retratoDoItem } from '@/lib/listas/retratos';
import { ROTA_DE_ORIGEM, paraVencer, type ItemAVencer } from '@/lib/listas/vencer';
import { useAppStore } from '@/stores/appStore';
import { useFontesDasListas } from './fontes';
import { Retrato } from './Retrato';
import './vencer.css';

/** Para vencer (ADR-028): só leitura. Tocar num item abre a tela onde ele mora, e é lá que se usa, abre ou joga fora. */
export function ParaVencer() {
  const fontes = useFontesDasListas(), emCasa = useAppStore(state => state.alimentosEmCasa), hoje = dailyDateKey(new Date());
  const { faixas, remedios } = useMemo(() => paraVencer(fontes, emCasa, hoje), [fontes, emCasa, hoje]);
  const linhas = (itens: readonly ItemAVencer[]) => <ul>{itens.map(item => {
    const origem = { modulo: item.modulo, id: item.id };
    return <li key={`${item.modulo}:${item.id}`}><Link to={ROTA_DE_ORIGEM[item.modulo]}>
      <Retrato qual={retratoDoItem({ nome: item.nome, origem, ...(item.modulo === 'caldeirao' ? { corredor: 'mercearia' as const } : {}) })} />
      <span><strong>{item.nome}</strong><small><b>{prazoFalado(item.dia, hoje)}</b>{item.aberto ? ' · aberto' : ''}{item.modulo === 'botica' ? '' : ` · ${seloDaOrigem(fontes, { origem })}`}</small></span>
      <ChevronRight size={18} aria-hidden="true" />
    </Link></li>;
  })}</ul>;
  return <section className="ds-moldura li-vencer" aria-labelledby="listas-vencer">
    <h2 id="listas-vencer" className="ds-titulo-ornado">Para vencer</h2>
    {faixas.map(faixa => <section key={faixa.id} data-faixa={faixa.id} aria-label={faixa.nome}><h3>{faixa.nome}</h3>{linhas(faixa.itens)}</section>)}
    {!faixas.length && <div className="ds-convite"><p>{remedios.length ? 'Nenhum alimento ou produto com validade anotada.' : 'Nada com validade anotada. Anote os alimentos em "Em casa", no Caldeirão, ou ao terminar as compras.'}</p>
      <Link className="ds-botao" data-tipo="secundario" to={ROTA_DE_ORIGEM.caldeirao}>Abrir o Em casa</Link></div>}
    {/* Fechado e só com a quantidade: nome de remédio não fica à vista. */}
    {remedios.length > 0 && <details><summary>{NOME_DA_BOTICA} ({remedios.length})</summary>{linhas(remedios)}</details>}
  </section>;
}
