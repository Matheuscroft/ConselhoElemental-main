import { useEffect, useMemo, useRef, useState } from 'react';
import { Setas } from '@/components/espelho/Setas';
import { useFila } from '@/components/espelho/useFila';
import { PecaViva } from '@/components/foco/PecaViva';
import type { VasoEmCena } from '@/components/foco/cena-comum';
import { fotoDaPlanta } from '@/lib/jardim/retratos';
import '@/components/foco/palco-do-tempo.css';
import '@/components/espelho/espelho-vivo.css';
import './estufa.css';

const carregar = () => import('./estufa-cena').then(modulo => modulo.montarEstufa);
const agora = () => { const d = new Date(); return d.getHours() + d.getMinutes() / 60; };

/**
 * A estufa em 3D: um vaso para cada planta. Arrastar leva a bancada, as setas passam uma por uma e o toque faz o que a tela oferece.
 * Decorativa para leitores de tela: a página diz tudo o que ela mostra.
 */
export function EstufaViva({ vasos, escolhido, aoEscolher, aoTocar, agua }: {
  vasos: readonly VasoEmCena[]; escolhido: number; aoEscolher: (qual: number) => void; aoTocar: () => void; /** Mudou o número, cai água: 1 é o regador, 2 é a chuva em todas. */ agua?: { n: number; forca: 1 | 2 };
}) {
  const palco = useRef<HTMLDivElement>(null), ultimo = vasos.length - 1, { onde, maos } = useFila(escolhido, ultimo, aoEscolher, aoTocar), [hora, setHora] = useState(agora);
  useEffect(() => { const relogio = setInterval(() => setHora(agora()), 5 * 60_000); return () => clearInterval(relogio); }, []);
  // `escolhido` entra na conta para a bancada parada (movimento reduzido) se redesenhar.
  const estufa = useMemo(() => ({ vasos, onde, hora, escolhido }), [vasos, onde, hora, escolhido]), atual = vasos[escolhido];
  return <div className="est-palco ev-armario tp-palco" data-embutido="">
    <div className="tp-peca"><PecaViva carregar={carregar} elemento="terra" fracao={0} correndo palco={palco} estufa={estufa} rajada={agua}
      simples={<div className="est-simples">{atual && <img src={fotoDaPlanta(atual.broto ? 'broto' : atual.tipo)} alt="" />}</div>} /></div>
    <div ref={palco} className="tp-lugar"><button type="button" tabIndex={-1} aria-hidden="true" {...maos} /></div>
    <Setas escolhido={escolhido} ultimo={ultimo} antes="Planta anterior" depois="Próxima planta" aoEscolher={aoEscolher} />
  </div>;
}
