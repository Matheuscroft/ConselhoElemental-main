import type { CSSProperties, HTMLAttributes, ReactNode, RefObject } from 'react';
import { Pause, Play } from 'lucide-react';
import { formatTime } from '@/constants';
import { Digitos } from './Digitos';
import { useTelaAcesa } from './useTelaAcesa';
import './palco-do-tempo.css';

/**
 * O palco de uma peça do tempo e, embaixo, o relógio com a pausa, que ficam presos no alto enquanto o resto rola. Quem chama
 * põe a peça (`children`) e diz o que há atrás dela. Enquanto corre, a tela do celular não apaga.
 */
export function PalcoDoTempo({ palco, fundo, titulo, children, maos, nomeDaPeca, coisa, segundos, legenda, correndo, comecou = segundos >= 1, aoAlternar, embutido = false, telaAcesa = true, estilo }: {
  palco: RefObject<HTMLDivElement | null>; fundo?: ReactNode; /** O cabeçalho da janela, sobre o palco. */ titulo?: ReactNode; children: ReactNode; /** Sem elas, a peça não se mexe com o dedo. */ maos?: HTMLAttributes<HTMLButtonElement>;
  /** "o lampião", para quem ouve a tela. */ nomeDaPeca: string; /** "a faxina", "a sessão": o que a pausa pausa. */ coisa: string;
  segundos: number; legenda: ReactNode; correndo: boolean; /** Já andou alguma vez: o botão diz "continuar". */ comecou?: boolean; /** Sem ela, não há botão de pausa. */ aoAlternar?: () => void; /** Desligue no que dura horas, para poupar a bateria. */ telaAcesa?: boolean; /** Dentro de uma página, e não numa janela. */ embutido?: boolean; estilo?: CSSProperties;
}) {
  useTelaAcesa(correndo && telaAcesa);
  const Icone = correndo ? Pause : Play;
  return <>
    <div className="tp-palco" data-parado={!correndo || undefined} data-embutido={embutido || undefined} style={estilo}>
      {fundo && <div className="tp-fundo" aria-hidden="true">{fundo}</div>}
      <div className="tp-peca">{children}</div>
      <div ref={palco} className="tp-lugar">{maos && <button type="button" tabIndex={-1} aria-label={`Mexer n${nomeDaPeca}`} {...maos} />}</div>
      {titulo}
    </div>
    <div className="tp-tempo" data-embutido={embutido || undefined} style={estilo}>
      <div><p className="tp-digitos" role="timer" aria-label={`Tempo: ${formatTime(Math.floor(segundos))}`} aria-live="off"><Digitos time={formatTime(Math.floor(segundos))} /></p><small>{legenda}</small></div>
      {aoAlternar && <button type="button" className="ds-botao" data-tipo={correndo ? 'secundario' : 'primario'} data-forma="roda" onClick={aoAlternar} aria-label={`${correndo ? 'Pausar' : comecou ? 'Continuar' : 'Começar'} ${coisa}`}><Icone size={24} fill="currentColor" strokeWidth={0} aria-hidden="true" /></button>}
    </div>
  </>;
}
