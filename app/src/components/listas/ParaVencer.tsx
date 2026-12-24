import { useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRight, Plus } from 'lucide-react';
import { prazoFalado } from '@/lib/alimentacao/em-casa';
import { fraseDosPrazos, maiuscula } from '@/lib/alimentacao/prateleira';
import { NOME_DA_BOTICA } from '@/lib/botica/nome';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { seloDaOrigem } from '@/lib/listas/origens';
import { retratoDoItem } from '@/lib/listas/retratos';
import { DO_PARA_VENCER, ROTA_PARA_ANOTAR, noVaral, paraVencer, rotaDoItem, type ItemAVencer } from '@/lib/listas/vencer';
import { useAppStore } from '@/stores/appStore';
import { Documentos } from './Documentos';
import { useFontesDasListas } from './fontes';
import { Retrato } from './Retrato';
import { useVoltarAoLugar } from './useVoltarAoLugar';
import { Varal } from './Varal';
import './vencer.css';

/** "Esta semana" aparece sempre inteira; as outras faixas começam curtas. */
const CURTA = 4;
/** As visitas em que a pessoa abriu a lista inteira: ao voltar, ela continua aberta. */
const listasInteiras = new Set<string>();
const figura = (item: ItemAVencer) => retratoDoItem({ nome: item.nome, origem: { modulo: item.modulo, id: item.id }, ...(item.modulo === 'caldeirao' ? { corredor: 'mercearia' as const } : {}) });

/** Para vencer (ADR-028): só leitura. Tocar num item abre a tela onde ele mora, e é lá que se usa, abre ou joga fora. */
export function ParaVencer() {
  const fontes = useFontesDasListas(), emCasa = useAppStore(state => state.alimentosEmCasa), hoje = dailyDateKey(new Date()), { key } = useLocation(), aoSair = useVoltarAoLugar();
  const [tudo, setTudo] = useState(() => listasInteiras.has(key));
  const { faixas, remedios } = useMemo(() => paraVencer(fontes, emCasa, hoje), [fontes, emCasa, hoje]);
  const itens = faixas.flatMap(faixa => faixa.itens), { frase, tambem } = fraseDosPrazos(itens, hoje, 'itens');
  const curtas = faixas.map(faixa => ({ ...faixa, itens: faixa.id === 'semana' ? faixa.itens : faixa.itens.slice(0, CURTA) })), escondidos = itens.length - curtas.reduce((soma, faixa) => soma + faixa.itens.length, 0);
  const trocar = () => { if (tudo) listasInteiras.delete(key); else listasInteiras.add(key); setTudo(!tudo); };
  const linhas = (deles: readonly ItemAVencer[]) => <ul>{deles.map(item => <li key={`${item.modulo}:${item.id}`}><Link to={rotaDoItem(item)} state={DO_PARA_VENCER} onClick={aoSair}>
    <Retrato qual={figura(item)} />
    <span><strong>{item.nome}</strong><small><b>{maiuscula(prazoFalado(item.dia, hoje))}</b>{item.modulo === 'espelho' ? ` · ${seloDaOrigem(fontes, { origem: { modulo: item.modulo, id: item.id } })}` : item.aberto ? ' · aberto' : ''}</small></span>
    <ChevronRight size={18} aria-hidden="true" />
  </Link></li>)}</ul>;
  return <div className="li-vencer">
    <Varal itens={noVaral(itens, hoje)} hoje={hoje} figura={figura} aoSair={aoSair} />
    <section className="ds-moldura" aria-labelledby="listas-vencer">
      <h2 id="listas-vencer" className="ds-titulo-ornado">Para vencer</h2>
      <p className="li-vencer-frase">{frase || 'Nada pendurado ainda.'}{tambem && <small>{tambem}</small>}{!itens.length && <small>Anote até quando um alimento vale e ele aparece aqui, na ordem do que vence primeiro.</small>}</p>
      {(escondidos > 1 && !tudo ? curtas : faixas).map(faixa => <section key={faixa.id} data-faixa={faixa.id} aria-labelledby={`listas-vencer-${faixa.id}`}><h3 id={`listas-vencer-${faixa.id}`}>{faixa.nome}</h3>{linhas(faixa.itens)}</section>)}
      {escondidos > 1 && <button type="button" className="ds-elo li-vencer-todos" aria-expanded={tudo} onClick={trocar}>{tudo ? 'Mostrar menos' : `Ver todos os ${itens.length}`}</button>}
      <Link className="ds-botao" data-tipo={itens.length ? 'secundario' : 'primario'} to={ROTA_PARA_ANOTAR} state={DO_PARA_VENCER} onClick={aoSair}><Plus size={18} aria-hidden="true" />Anotar alimento</Link>
      {/* Fechado e só com a quantidade: nome de remédio não fica à vista. */}
      {remedios.length > 0 && <details><summary>{NOME_DA_BOTICA} ({remedios.length})</summary>{linhas(remedios)}</details>}
    </section>
    <Documentos />
  </div>;
}
