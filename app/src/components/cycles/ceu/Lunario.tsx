import { memo, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowUp, ChevronLeft, ChevronRight } from 'lucide-react';
import { useChegadaGrimorio } from '@/components/grimorio/useChegadaGrimorio';
import { LuaMini } from '@/components/temporal/celestial/LuaMini';
import { QUARTOS, horaDe, noitesDoMes, type Noite } from '@/lib/temporal/ciclo-lunar';
import { dataDaChave, somarDias } from '@/lib/metas-do-ceu/periodos';
import { useWeekStartsOnPreference } from '@/lib/temporal/preferences';

const DIAS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'], CURTOS = ['Nova', 'Crescente', 'Cheia', 'Minguante'];
const porExtenso = (chave: string) => dataDaChave(chave).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });

/**
 * O mês inteiro, noite por noite, com a Lua de verdade em cada dia. Tocar num dia leva o instrumento até ele; o mês acompanha a viagem.
 * `dia` é o dia mostrado (AAAA-MM-DD) e `nome`, a fase dele.
 */
export const Lunario = memo(function Lunario({ dia, hoje, sul, nome, acesa, aoEscolher, aoVer }: { readonly dia: string; readonly hoje: string; readonly sul: boolean; readonly nome: string; readonly acesa: number; readonly aoEscolher: (quando: number | null) => void; readonly aoVer: () => void }) {
  const { weekStartsOn } = useWeekStartsOnPreference(), secao = useRef<HTMLElement>(null), grade = useRef<HTMLDivElement>(null), chegou = useChegadaGrimorio(secao, 'lunario');
  // Folhear o mês não mexe na Lua. Quando ela muda de mês, a folha volta para junto dela.
  const base = dia.slice(0, 7), [folha, setFolha] = useState({ base, passo: 0 }), passo = folha.base === base ? folha.passo : 0;
  const mes = Number(base.slice(0, 4)) * 12 + Number(base.slice(5)) - 1 + passo, primeiro = new Date(Math.floor(mes / 12), mes % 12, 1);
  const noites = useMemo(() => noitesDoMes(Math.floor(mes / 12), mes % 12), [mes]);
  const vazios = (primeiro.getDay() - weekStartsOn + 7) % 7, fases = noites.filter(noite => noite.quarto !== null), folhear = (para: number) => setFolha({ base, passo: passo + para });
  const escolher = (noite: Noite) => aoEscolher(noite.chave === hoje ? null : noite.quando);
  const focavel = noites.some(noite => noite.chave === dia) ? dia : noites[0].chave;
  const teclas = (e: KeyboardEvent<HTMLDivElement>) => {
    const salto = ({ ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 } as Record<string, number>)[e.key]; if (!salto) return;
    e.preventDefault(); const para = somarDias(focavel, salto), noite = noites.find(n => n.chave === para);
    aoEscolher(para === hoje ? null : noite?.quando ?? new Date(`${para}T21:00:00`).getTime());
    requestAnimationFrame(() => requestAnimationFrame(() => grade.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus()));
  };
  return <section ref={secao} className="ds-moldura lunario" aria-labelledby="lunario-titulo">
    <h2 id="lunario-titulo" className="ds-titulo-ornado">Lunário</h2>
    <div className="lunario-mes">
      <button type="button" onClick={() => folhear(-1)} aria-label="Mês anterior"><ChevronLeft size={20} aria-hidden="true" /></button>
      <h3 aria-live="polite">{primeiro.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })}</h3>
      <button type="button" onClick={() => folhear(1)} aria-label="Próximo mês"><ChevronRight size={20} aria-hidden="true" /></button>
    </div>
    <div className="lunario-semana" aria-hidden="true">{DIAS.map((_, i) => <span key={i}>{DIAS[(i + weekStartsOn) % 7]}</span>)}</div>
    <div ref={grade} key={mes} className="lunario-noites" role="group" aria-label="Noites do mês" data-chegou={chegou || undefined} onKeyDown={teclas}>
      {noites.map((noite, i) => <button key={noite.chave} type="button" style={{ '--i': i, ...(i ? {} : { gridColumnStart: vazios + 1 }) } as React.CSSProperties} tabIndex={noite.chave === focavel ? 0 : -1} aria-pressed={noite.chave === dia} aria-current={noite.chave === hoje ? 'date' : undefined}
        data-quarto={noite.quarto ?? undefined} aria-label={`${porExtenso(noite.chave)}, ${noite.quarto === null ? '' : `${QUARTOS[noite.quarto]}, `}${Math.round(noite.acesa * 100)}% acesa`} onClick={() => escolher(noite)}>
        <LuaMini volta={noite.volta} sul={sul} /><span>{noite.dia}</span>
      </button>)}
    </div>
    <div className="lunario-dia">
      <p><strong>{dia === hoje ? 'Hoje' : porExtenso(dia)}</strong><span>{nome}, {acesa}% acesa</span></p>
      <button type="button" className="ds-elo" onClick={aoVer}>Ver no instrumento<ArrowUp size={16} aria-hidden="true" /></button>
    </div>
    <ul className="lunario-fases" data-muitas={fases.length > 4 || undefined} aria-label="As fases do mês">
      {fases.map(({ chave, quarto, quando, dia: numero }) => <li key={chave}><button type="button" onClick={() => aoEscolher(quando)} aria-label={`${QUARTOS[quarto!]}, ${porExtenso(chave)}, às ${horaDe(quando)}`}>
        <LuaMini volta={quarto! * 90} sul={sul} /><strong>{CURTOS[quarto!]}</strong><small>dia {numero}<br />{horaDe(quando)}</small>
      </button></li>)}
    </ul>
  </section>;
});
