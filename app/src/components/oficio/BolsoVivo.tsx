import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { PalcoDoTempo } from '@/components/foco/PalcoDoTempo';
import { PecaViva, useGiro } from '@/components/foco/PecaViva';
import { RelogioDeBolso } from './RelogioDeBolso';

const carregar = () => import('./bolso-cena').then(modulo => modulo.montarRelogioDeBolso);

/**
 * O relógio de bolso do turno em 3D, com o tempo e a única pausa da tela. Fora de turno a tampa fica fechada, e tocar nele
 * dá corda e entra. Um turno dura o dia inteiro: aqui a tela do celular pode apagar.
 */
export function BolsoVivo({ emTurno, segundos, agora, pausadoEm, trabalhados, previstos, legenda, aoAlternar, aoEntrar }: {
  emTurno: boolean; /** Do turno aberto; fora dele, o que já foi feito hoje. */ segundos: number; /** Em ms, batendo a cada segundo. */ agora: number; /** Quando a pausa começou; nulo se está correndo. */ pausadoEm: number | null;
  /** Minutos de hoje, já com o turno aberto, e minutos previstos. */ trabalhados: number; previstos: number; legenda: ReactNode; aoAlternar: () => void; /** Só quando dá para entrar. */ aoEntrar?: () => void;
}) {
  const palco = useRef<HTMLDivElement>(null), [toques, setToques] = useState(0), correndo = emTurno && pausadoEm === null;
  const { giro, maos } = useGiro(() => { setToques(antes => antes + 1); aoEntrar?.(); });
  const feito = previstos > 0 ? Math.min(1, trabalhados / previstos) : 0, cumprido = emTurno && previstos > 0 && trabalhados >= previstos;
  return <PalcoDoTempo embutido telaAcesa={false} palco={palco} nomeDaPeca="o relógio de bolso" coisa="o turno" maos={maos} segundos={segundos} comecou correndo={correndo} legenda={legenda}
    aoAlternar={emTurno ? aoAlternar : undefined} estilo={{ '--tp-luz': '255 150 60', '--tp-feito': emTurno ? .35 + feito * .5 : .1 } as CSSProperties}>
    <PecaViva carregar={carregar} elemento="fogo" fracao={feito} forca={emTurno ? 1 : 0} correndo={correndo} cumprido={cumprido} hora={pausadoEm ?? undefined} palco={palco} giro={giro} viradas={toques} rajada={{ n: (emTurno ? 1 : 0) + (cumprido ? 1 : 0), forca: .8 }}
      simples={<div className="tp-simples oficio-bolso-simples"><RelogioDeBolso instante={pausadoEm ?? agora} decorrido={emTurno ? segundos : null} pausado={!correndo} trabalhados={trabalhados} previstos={previstos} /></div>} />
  </PalcoDoTempo>;
}
