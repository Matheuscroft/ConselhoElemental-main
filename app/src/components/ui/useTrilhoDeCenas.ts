import { useEffect, useRef, useState } from 'react';
import { useMotionPreference } from '@/components/motion/useMotionPreference';

/** Cenas que passam de lado, uma por tela, com um índice embaixo: os sete chakras, as sete leis. `ids` na ordem das cenas. */
export function useTrilhoDeCenas<T extends string>(ids: readonly T[], aberta: string | undefined, aoAbrir: (id: T) => void) {
  const indiceDe = (id?: string) => Math.max(0, ids.findIndex(item => item === id));
  const parado = useMotionPreference();
  const trilho = useRef<HTMLDivElement>(null);
  const [atual, setAtual] = useState(() => indiceDe(aberta));
  const avisar = useRef(aoAbrir);
  useEffect(() => { avisar.current = aoAbrir; });
  const espera = useRef(0);
  useEffect(() => () => window.clearTimeout(espera.current), []);

  // Chega já na cena pedida, sem passar pelas outras.
  useEffect(() => {
    const no = trilho.current;
    if (no) no.scrollTo({ left: indiceDe(aberta) * no.clientWidth, behavior: 'instant' });
    // Só na chegada: depois disso quem manda é o dedo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rolou = () => {
    const no = trilho.current;
    if (!no?.clientWidth) return;
    const novo = Math.min(ids.length - 1, Math.max(0, Math.round(no.scrollLeft / no.clientWidth)));
    if (novo === atual) return;
    setAtual(novo);
    // O endereço muda só quando o dedo para: mudar a cada cena refaz a página no meio do movimento.
    window.clearTimeout(espera.current);
    espera.current = window.setTimeout(() => avisar.current(ids[novo]), 200);
  };
  const irPara = (indice: number) => {
    const no = trilho.current;
    no?.scrollTo({ left: indice * no.clientWidth, behavior: parado ? 'instant' : 'smooth' });
  };
  return { trilho, atual, rolou, irPara };
}
