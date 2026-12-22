import type { CSSProperties } from 'react';
import { useCalendarioLocal } from '@/components/oficio/useCalendarioLocal';
import { horas, semanaDaArcadia, type Semana } from '@/lib/arcadia/regras';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { useAppStore } from '@/stores/appStore';

const LETRAS = ['S', 'T', 'Q', 'Q', 'S', 'S', 'D'];
const NOMES = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo'];

/** A semana de agora (muda à meia-noite): lazer, trabalho do Ofício e sono do Repouso, só com o que foi registrado. */
export function useSemana(): Semana {
  const registros = useAppStore(state => state.arcadiaRegistros), momentosDoLacos = useAppStore(state => state.lacosMomentos);
  const turnos = useAppStore(state => state.workShifts), noites = useAppStore(state => state.sleepEntries);
  useCalendarioLocal();
  return semanaDaArcadia({ registros, momentosDoLacos, turnos, noites }, dailyDateKey(new Date()));
}

export const diasDeLazer = (dias: number) => `${dias} ${dias === 1 ? 'dia' : 'dias'}`;

/** Um espelho, não um juiz: mostra os números lado a lado e não diz qual seria o certo. */
export function SemanaDeLazer() {
  const semana = useSemana(), { trabalho, lazer, sono, diasComLazer } = semana;
  const maior = Math.max(trabalho ?? 0, lazer ?? 0);
  const barra = (valor: number | null) => trabalho !== null && lazer !== null && valor
    ? <i className="arcadia-barra" aria-hidden="true" style={{ '--parte': `${Math.max(3, Math.round(valor / maior * 100))}%` } as CSSProperties} /> : null;
  return <section className="ds-moldura arcadia-secao" aria-labelledby="arcadia-semana">
    <h2 id="arcadia-semana" className="ds-titulo-ornado">Sua semana</h2>
    <ol className="arcadia-dias">{semana.dias.map(({ dia, lazer: teve, futuro }, n) => <li key={dia} data-lazer={teve || undefined} data-futuro={futuro || undefined}>
      <span aria-hidden="true">{LETRAS[n]}</span><i aria-hidden="true" /><span className="sr-only">{NOMES[n]}: {teve ? 'com lazer' : futuro ? 'ainda não chegou' : 'sem registro de lazer'}</span>
    </li>)}</ol>
    <dl className="arcadia-numeros">
      <div data-qual="lazer"><dt>Lazer</dt><dd>{diasComLazer ? `${diasDeLazer(diasComLazer)}${lazer !== null ? ` · ${horas(lazer)}` : ''}` : 'Nenhum registro ainda'}</dd>{barra(lazer)}</div>
      {trabalho !== null && <div data-qual="trabalho"><dt>Trabalho</dt><dd>{horas(trabalho)}</dd>{barra(trabalho)}</div>}
      {sono !== null && <div data-qual="sono"><dt>Sono</dt><dd>{horas(sono)} por noite</dd></div>}
    </dl>
    <p className="arcadia-nota">Só o que foi registrado. Rolês do Laços contam como dia de lazer.</p>
  </section>;
}
