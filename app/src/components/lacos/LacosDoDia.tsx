import { Link } from 'react-router-dom';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { noAno } from '@/lib/lacos/datas';
import { comQuem } from '@/lib/lacos/regras';
import { TIPOS_DE_MOMENTO, pessoasDe, type DataAnual, type ItemDoLacos, type Momento } from '@/lib/lacos/tipos';
import { useAppStore } from '@/stores/appStore';

/** O que o Laços põe num dia do Temporal: aniversários, outras datas e rolês combinados. */
export function doDiaNoLacos(itens: readonly ItemDoLacos[], momentos: readonly Momento[], date: Date) {
  const dia = dailyDateKey(date), ano = date.getFullYear();
  const datas = pessoasDe(itens).filter(p => !p.guardada).flatMap(pessoa => [
    ...(pessoa.aniversario ? [{ id: `${pessoa.id}-aniversario`, nome: 'Aniversário', data: pessoa.aniversario as DataAnual }] : []),
    ...pessoa.datas.map(d => ({ id: d.id, nome: d.nome, data: d as DataAnual })),
  ].filter(d => noAno(d.data, ano) === dia).map(d => ({ id: d.id, titulo: `${d.nome} de ${pessoa.apelido}`, detalhe: 'Data do Laços', href: `/lacos/pessoa/${pessoa.id}` })));
  const roles = momentos.filter(m => m.situacao === 'combinado' && m.dia === dia).map(m => ({
    id: m.id, titulo: m.titulo || TIPOS_DE_MOMENTO[m.tipo], href: `/lacos/momento/${m.id}`,
    detalhe: [TIPOS_DE_MOMENTO[m.tipo], m.hora, comQuem({ itens, momentos }, m)].filter(Boolean).join(' · '),
  }));
  return [...datas, ...roles];
}

export function LacosDoDia({ date }: { date: Date }) {
  const itens = useAppStore(state => state.lacosItens), momentos = useAppStore(state => state.lacosMomentos);
  return <ul className="temporal-agenda-list">{doDiaNoLacos(itens, momentos, date).map(item => <li key={item.id}>
    <Link to={item.href}><i className="temporal-agenda-marca" aria-hidden="true" /><span><strong>{item.titulo}</strong><small>{item.detalhe}</small></span></Link>
  </li>)}</ul>;
}
