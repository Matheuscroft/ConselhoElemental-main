import { useMemo, useRef } from 'react';
import { PecaViva } from '@/components/foco/PecaViva';
import type { LookEmCena, RoupaEmCena } from '@/components/foco/cena-comum';
import type { TipoDeRoupa } from '@/lib/espelho/roupas';
import { RetratoDaRoupa } from './RetratoDaPeca';
import { Setas } from './Setas';
import { useFila } from './useFila';
import '@/components/foco/palco-do-tempo.css';
import './espelho-vivo.css';

const VARAO = () => import('./guarda-roupa-cena').then(modulo => modulo.montarGuardaRoupa), MANCEBO = () => import('./mancebo-cena').then(modulo => modulo.montarMancebo);

interface Fila { escolhido: number; aoEscolher: (qual: number) => void; aoTocar: () => void; /** Mudou o número: faíscas e uma volta. */ rajadas: number }
/**
 * O guarda-roupa em 3D: as peças penduradas no varão, ou os looks montados no mancebo. Arrastar passa a fila, as setas vão de um em um
 * e um toque abre a ficha. Decorativo para leitores de tela: a legenda e as listas da página dizem tudo.
 */
export function GuardaRoupaVivo({ pecas, looks, escolhido, aoEscolher, aoTocar, rajadas }: Fila & { pecas?: readonly RoupaEmCena[]; looks?: readonly LookEmCena[] }) {
  const palco = useRef<HTMLDivElement>(null), ultimo = (looks ?? pecas ?? []).length - 1, { onde, maos } = useFila(escolhido, ultimo, aoEscolher, aoTocar, looks ? .5 : .42);
  // `escolhido` entra na conta para o armário parado (movimento reduzido) se redesenhar.
  const guarda = useMemo(() => ({ pecas, looks, onde, escolhido }), [pecas, looks, onde, escolhido]);
  const mostra = looks ? looks[escolhido]?.pecas ?? [] : pecas?.[escolhido] ? [pecas[escolhido]] : [];
  return <div className="ev-palco ev-armario gr-palco tp-palco" data-embutido="">
    <div className="tp-peca">
      <PecaViva carregar={looks ? MANCEBO : VARAO} elemento="terra" fracao={0} correndo palco={palco} guarda={guarda} rajada={{ n: rajadas, forca: 1 }}
        simples={<div className="ev-armario-simples gr-simples">{mostra.slice(0, 4).map(peca => <RetratoDaRoupa key={peca.id} tipo={peca.tipo as TipoDeRoupa} cor={peca.cor} tamanho="grande" />)}</div>} />
    </div>
    <div ref={palco} className="tp-lugar"><button type="button" tabIndex={-1} aria-hidden="true" {...maos} /></div>
    <Setas escolhido={escolhido} ultimo={ultimo} antes={looks ? 'Look anterior' : 'Peça anterior'} depois={looks ? 'Próximo look' : 'Próxima peça'} aoEscolher={aoEscolher} />
  </div>;
}
