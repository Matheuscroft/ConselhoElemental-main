import { useId, useMemo } from 'react';
import { lunarSnapshot } from '@/components/temporal/celestial/lunar-presentation';
import { diferencaDoHumor, diferencaDoSono } from '@/lib/arcadia/cruzamentos';
import { completionDay } from '@/lib/cycles/completion-day';
import type { Cruzamento } from '@/lib/mare/padroes';
import { diasConcluidos } from '@/lib/oficio/padroes';
import { chaveDoDia, duracao, type RegistroDeSono } from '@/lib/repouso/noites';
import { JANELA_DOS_PADROES, MINIMO_DE_DIAS, NOITES_PARA_REGULARIDADE, noitesNaJanela, oQueAndaComOSono, regularidade, sonoPorFaseDaLua } from '@/lib/repouso/padroes';
import { useAppStore } from '@/stores/appStore';
import { useWorkoutStore } from '@/stores/workoutStore';

const FRASE = { firme: 'Seus horários estão bem regulares.', solto: 'Seus horários variam um pouco.', 'muito-solto': 'Seus horários variam bastante.' } as const;
/** Abaixo disto, o fim de semana é igual à semana. */
const FOLGA_MIN = 15;
const faseDe = (quando: Date) => lunarSnapshot(quando).name;

const Linha = ({ nome, diferenca, item, unidade }: { nome: string; diferenca: string; item: Cruzamento; unidade: readonly [string, string] }) => <li>
  <p><strong>{nome}</strong><span>{diferenca}</span></p>
  <small>{item.diasCom} {unidade[0]}, {item.diasSem} {unidade[1]}</small></li>;

/** Fase 3 do Repouso: a regularidade dos horários, o que costuma andar junto com o sono e a Lua. Só leitura. */
export function PadroesDoSono({ registros, hoje }: { registros: readonly RegistroDeSono[]; hoje: string }) {
  const id = useId();
  const habits = useAppStore(state => state.habits), mares = useAppStore(state => state.mares), treinos = useWorkoutStore(state => state.nativeHistory);
  const { quantas, regular } = useMemo(() => { const noites = noitesNaJanela(registros, hoje, 30); return { quantas: noites.length, regular: regularidade(noites) }; }, [registros, hoje]);
  const junto = useMemo(() => oQueAndaComOSono({
    registros, mares, trabalho: habits.filter(habit => habit.sourceModule === 'modulo_oficio').flatMap(habit => diasConcluidos(habit.completions)),
    treinos: new Set(treinos.filter(item => item.status === 'completed' && (item.completedAt ?? item.startedAt)).map(item => chaveDoDia(new Date(item.completedAt ?? item.startedAt)))),
    agua: new Set(habits.filter(habit => habit.sourceModule === 'modulo_hidratacao').flatMap(habit => habit.completions.map(item => chaveDoDia(completionDay(item))))),
  }, hoje), [registros, mares, habits, treinos, hoje]);
  const luas = useMemo(() => sonoPorFaseDaLua(noitesNaJanela(registros, hoje, JANELA_DOS_PADROES), faseDe), [registros, hoje]);

  const dia = ([['Humor', junto.humor], ['Energia', junto.energia], ['Foco no trabalho', junto.foco], ['Desgaste no trabalho', junto.desgaste]] as const).filter(([, item]) => item);
  const fim = regular?.fimDeSemana;
  const mudanca = (minutos: number, verbo: string) => Math.abs(minutos) < FOLGA_MIN ? '' : `${verbo} ${duracao(Math.abs(minutos))} mais ${minutos > 0 ? 'tarde' : 'cedo'}`;
  const noFimDeSemana = fim ? [mudanca(fim.dormir, 'dorme'), mudanca(fim.acordar, 'acorda')].filter(Boolean).join(' e ') : '';

  return <>
    <section aria-labelledby={`${id}-regular`} className="ds-moldura">
      <h2 id={`${id}-regular`} className="ds-titulo-ornado">Regularidade</h2>
      {regular ? <>
        <p className="repouso-situacao">{FRASE[regular.ritmo]}</p>
        <dl className="repouso-ritmo" data-colunas="2" aria-label="Quanto os horários variam nos últimos 30 dias">
          <div><dt>A hora de dormir varia</dt><dd>± {duracao(regular.dormir)}</dd></div>
          <div><dt>A hora de acordar varia</dt><dd>± {duracao(regular.acordar)}</dd></div>
        </dl>
        {fim && <p className="repouso-dica">{noFimDeSemana ? `No fim de semana, você ${noFimDeSemana}.` : 'No fim de semana, os horários quase não mudam.'}</p>}
        <p className="repouso-dica">Conta das {regular.noites} noites registradas nos últimos 30 dias.</p>
      </> : <p className="repouso-dica">Aparece com {NOITES_PARA_REGULARIDADE} noites registradas em 30 dias. Você tem {quantas}.</p>}
    </section>

    <section aria-labelledby={`${id}-junto`} className="ds-moldura">
      <h2 id={`${id}-junto`} className="ds-titulo-ornado">O que anda junto</h2>
      {dia.length > 0 && <>
        <h3 className="repouso-subtitulo">Depois de uma noite na meta</h3>
        <ul className="repouso-ligacoes">{dia.map(([nome, item]) => <Linha key={nome} nome={nome} diferenca={diferencaDoHumor(item!)} item={item!} unidade={['noites na meta', 'curtas']} />)}</ul>
      </>}
      {junto.noiteSeguinte.length > 0 && <>
        <h3 className="repouso-subtitulo">A noite depois de um dia com…</h3>
        <ul className="repouso-ligacoes">{junto.noiteSeguinte.map(item => <Linha key={item.id} nome={item.nome} diferenca={diferencaDoSono(item)} item={item} unidade={['noites com', 'sem']} />)}</ul>
      </>}
      {junto.pesadelos && <>
        <h3 className="repouso-subtitulo">Pesadelos</h3>
        <p className="repouso-dica">Em {Math.round(junto.pesadelos.mediaSem)}% dos dias com sonho anotado depois de noite curta, e em {Math.round(junto.pesadelos.mediaCom)}% depois de noite na meta ({junto.pesadelos.diasSem} e {junto.pesadelos.diasCom} dias).</p>
      </>}
      {dia.length + junto.noiteSeguinte.length > 0 || junto.pesadelos
        ? <p className="repouso-dica">Últimos {JANELA_DOS_PADROES} dias. Mostra só o que coincidiu nos seus registros, não a causa.</p>
        : <p className="repouso-dica">Aparece com {MINIMO_DE_DIAS} dias de cada lado: noites na meta e noites curtas, junto com humor na Maré, trabalho avaliado no Ofício, treino ou água.</p>}
    </section>

    {luas.length > 1 && <section aria-labelledby={`${id}-lua`} className="ds-moldura">
      <h2 id={`${id}-lua`} className="ds-titulo-ornado">Curiosidade: a Lua</h2>
      <ul className="repouso-ligacoes">{luas.map(item => <li key={item.fase}><p><strong>{item.fase}</strong><span>{duracao(item.minutos)}</span></p><small>média de {item.noites} noites</small></li>)}</ul>
    </section>}
  </>;
}
