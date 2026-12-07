import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { useAppStore } from '@/stores/appStore';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import type { TamanhoCartao } from '@/lib/santuario/painel';

const diaDe = (valor: unknown) => { const d = valor ? new Date(valor as string) : null; return d && !Number.isNaN(d.getTime()) ? d.toDateString() : null; };
const corDe = (elemento: string) => ({ '--sp-cor': `var(--element-${elemento}, var(--mat-latao))` } as CSSProperties);

/** A constância do dia como cartão: quantos ciclos já foram feitos hoje; com mais espaço, o fio de contas e o que ainda falta. Só lê. */
export function CartaoConstancia({ tamanho }: { tamanho: TamanhoCartao }) {
  const habits = useAppStore(state => state.habits);
  const ciclos = habits.filter(h => !h.parentId && h.sourceModule !== 'modulo_treino');
  const hoje = new Date().toDateString();
  const feito = (h: (typeof ciclos)[number]) => diaDe(h.lastCompletedAt) === hoje;
  const feitos = ciclos.filter(feito).length, faltam = ciclos.filter(h => !feito(h));
  const falado = ciclos.length ? `Constância: ${feitos} de ${ciclos.length} ciclos feitos hoje.` : 'Constância: nenhum ciclo ainda.';
  const alto = tamanho === '1x2' || tamanho === '2x2', largo = tamanho === '2x1' || tamanho === '2x2';
  const contas = ciclos.length > 0 && <ul className="sp-contas" aria-hidden="true">{ciclos.slice(0, largo ? 16 : 8).map(h =>
    <li key={h.id} data-feito={feito(h) ? '' : undefined} style={corDe(h.elementId)}><i /></li>)}</ul>;
  const numero = <p className="sp-numero"><strong>{ciclos.length ? `${feitos}/${ciclos.length}` : '–'}</strong><small>{tamanho === '1x1' ? 'ciclos hoje' : 'ciclos feitos hoje'}</small></p>;
  return <div className="sp-corpo" data-tamanho={tamanho}>
    <header className="sp-cabeca"><ArcaneIcon name="ciclo" size={22} className="sp-sigilo" />
      <h3><Link className="sp-esticado" to="/ciclos" aria-label={falado}>Constância</Link></h3></header>
    {tamanho === '1x1' && numero}
    {tamanho === '2x1' && <div className="sp-resumo-largo">{numero}{contas}</div>}
    {alto && <>
      <div className={largo ? 'sp-resumo-largo sp-resumo-topo' : undefined}>{numero}{largo && contas}</div>
      {!largo && contas}
      {faltam.length > 0 && <><small className="sp-subtitulo">Faltam hoje</small>
        <ul className="sp-faltam">{faltam.slice(0, largo ? 4 : 3).map(h => <li key={h.id} style={corDe(h.elementId)}><i aria-hidden="true" /><span>{h.title}</span></li>)}</ul>
        {faltam.length > (largo ? 4 : 3) && <p className="sp-nota">+{faltam.length - (largo ? 4 : 3)} mais</p>}</>}
      {ciclos.length > 0 && faltam.length === 0 && <p className="sp-nota">Tudo feito por hoje.</p>}
    </>}
    {ciclos.length === 0 && <p className="sp-nota">O que se repete vira um fio. Comece em Ciclos.</p>}
  </div>;
}
