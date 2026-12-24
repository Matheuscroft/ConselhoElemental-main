import type { CSSProperties, ReactNode } from 'react';
import type { SanctuaryCity } from '@/lib/temporal/sanctuary-city';
import { chaveDoDia, diasEntre } from '@/lib/metas-do-ceu/periodos';
import { horaNaCidade, type Passagem } from '@/lib/temporal/horizonte';

/** "ontem" ou "amanhã", quando a hora não é do dia de agora. */
const outroDia = (quando: number, agora: number) => ({ [-1]: ' ontem', 1: ' amanhã' } as Record<number, string>)[diasEntre(chaveDoDia(new Date(agora)), chaveDoDia(new Date(quando)))] ?? '';

/**
 * O caminho de um astro pelo céu da cidade do Santuário: onde nasce, onde se põe e, ao vivo, em que ponto ele está. `sinal` é o desenho do astro;
 * `titulo` fica debaixo do arco e `frase`, abaixo do horizonte: dentro do arco, o astro passaria por cima dela. Sem `agora`, é a passagem de um dia escolhido.
 */
export function CaminhoNoCeu({ passagem, cidade, agora = null, sinal, titulo, frase }: { readonly passagem: Passagem; readonly cidade: SanctuaryCity; readonly agora?: number | null; readonly sinal: ReactNode; readonly titulo: string; readonly frase: string }) {
  const { nasce, poe } = passagem, andado = agora === null ? null : (agora - nasce) / (poe - nasce), noCeu = andado !== null && andado >= 0 && andado <= 1, onde = Math.PI * Math.min(1, Math.max(0, andado ?? 0));
  const [jaNasceu, jaSePos] = [nasce, poe].map(hora => agora !== null && hora < agora);
  return <div className="cc" data-no-ceu={noCeu || undefined} style={{ '--cc-foi': noCeu ? andado : 0, '--cc-x': `${(150 - 122 * Math.cos(onde)) / 3}%`, '--cc-y': `${(76 - 64 * Math.sin(onde)) / .86}%` } as CSSProperties}>
    <div className="cc-arco">
      <svg viewBox="0 0 300 86" aria-hidden="true"><path d="M0 76H300" /><path d="M28 76A122 64 0 0 1 272 76" pathLength="1" /><path d="M28 76A122 64 0 0 1 272 76" pathLength="1" /></svg>
      {noCeu ? <span className="cc-sinal" aria-hidden="true">{sinal}</span> : null}
    </div>
    <p className="cc-dito"><strong>{titulo}</strong> <small>{frase}</small></p>
    <dl>
      <div><dt>{jaNasceu ? 'nasceu' : 'nasce'}{agora === null ? '' : outroDia(nasce, agora)}</dt><dd>{horaNaCidade(nasce, cidade)}</dd></div>
      <div><dt>{jaSePos ? 'se pôs' : 'se põe'}{agora === null ? '' : outroDia(poe, agora)}</dt><dd>{horaNaCidade(poe, cidade)}</dd></div>
    </dl>
  </div>;
}
