import { lua } from '@/lib/repouso/relogio';

/** A lua de um dia: enche conforme a noite chega perto da meta; sem registro, só o contorno. */
export function Lua({ fracao, cheia, tamanho = 22 }: { fracao: number | null; cheia?: boolean; tamanho?: number }) {
  return <svg className="repouso-lua" data-estado={fracao === null ? 'vazia' : cheia ? 'cheia' : 'curta'} width={tamanho} height={tamanho} viewBox="0 0 24 24" aria-hidden="true">
    <circle cx="12" cy="12" r="10" />
    {fracao !== null && fracao > 0 && (fracao >= 1 ? <circle className="repouso-lua-luz" cx="12" cy="12" r="10" /> : <path d={lua(fracao, 10, 12)} />)}
  </svg>;
}
