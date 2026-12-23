import { useMemo, useRef } from 'react';
import { PecaViva } from '@/components/foco/PecaViva';
import type { FrascoEmCena } from '@/components/foco/cena-comum';
import { retratoDoProduto } from '@/lib/espelho/ferramentas';
import { Setas } from './Setas';
import { useFila } from './useFila';
import '@/components/foco/palco-do-tempo.css';
import './espelho-vivo.css';

const carregar = () => import('./prateleira-cena').then(modulo => modulo.montarPrateleira);

/**
 * O armário em 3D: um frasco para cada produto, com o líquido na altura do que ainda resta. Arrastar leva a prateleira, as setas
 * passam um por um e um toque abre a ficha. Decorativo para leitores de tela: a lista embaixo tem tudo.
 */
export function PrateleiraViva({ frascos, escolhido, aoEscolher, aoTocar, rajadas = 0 }: {
  frascos: readonly FrascoEmCena[]; escolhido: number; aoEscolher: (qual: number) => void; aoTocar: () => void; /** Mudou o número, faíscas e uma volta. */ rajadas?: number;
}) {
  const palco = useRef<HTMLDivElement>(null), ultimo = frascos.length - 1, { onde, maos } = useFila(escolhido, ultimo, aoEscolher, aoTocar);
  // `escolhido` entra na conta para a prateleira parada (movimento reduzido) se redesenhar.
  const prateleira = useMemo(() => ({ frascos, onde, escolhido }), [frascos, onde, escolhido]);
  const atual = frascos[escolhido];
  return <div className="ev-palco ev-armario tp-palco" data-embutido="">
    <div className="tp-peca">
      <PecaViva carregar={carregar} elemento="terra" fracao={atual?.nivel ?? 0} correndo palco={palco} prateleira={prateleira} rajada={{ n: rajadas, forca: 1 }}
        simples={<div className="ev-armario-simples">{atual && <img src={retratoDoProduto(atual.tipo)} alt="" />}</div>} />
    </div>
    <div ref={palco} className="tp-lugar"><button type="button" tabIndex={-1} aria-hidden="true" {...maos} /></div>
    <Setas escolhido={escolhido} ultimo={ultimo} antes="Produto anterior" depois="Próximo produto" aoEscolher={aoEscolher} />
  </div>;
}
