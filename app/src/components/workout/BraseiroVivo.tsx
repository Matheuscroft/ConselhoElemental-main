import { useEffect, useRef, useState, type ComponentProps, type CSSProperties } from 'react';
import { Bell, BellOff } from 'lucide-react';
import { formatTime } from '@/constants';
import { PalcoDoTempo } from '@/components/foco/PalcoDoTempo';
import { PecaViva, useGiro } from '@/components/foco/PecaViva';
import { parteDescansada, relogioMs, restanteMs, type Descanso } from '@/lib/workout/descanso';
import type { NativeWorkoutSession } from '@/types/workout';
import './braseiro.css';

const carregar = () => import('./braseiro-cena').then(modulo => modulo.montarBraseiro);

/** O braseiro em desenho, para onde não há WebGL: a chama cresce com as séries e baixa no descanso. */
export function BraseiroSimples({ feito, fracao, correndo }: { feito: number; fracao: number; correndo: boolean }) {
  const alta = (.5 + .5 * feito) * (.3 + .7 * fracao);
  return <svg className="tp-simples" viewBox="0 0 100 112" aria-hidden="true" focusable="false">
    <path d="M50 4c4 17 21 24 18 41-2 10-10 15-18 15s-17-6-18-16c-1-9 6-12 7-21 5 3 6 6 7 10 4-9 5-18 4-29z" fill={correndo ? '#ff8a35' : '#5f8dff'} style={{ transformOrigin: '50px 60px', transform: `scale(${alta})` }} />
    <path d="M16 58h68c0 20-14 32-34 32S16 78 16 58z" fill="#a9742c" stroke="#e0b15a" strokeWidth="2" /><path d="M12 54h76v6H12z" fill="#e0b15a" /><path d="M24 78 14 108M76 78l10 30M50 90v18" stroke="#a9742c" strokeWidth="5" strokeLinecap="round" />
  </svg>;
}

/** O braseiro vivo: `forca` são as séries feitas e `fracao` é quanto do descanso já passou. */
export function BraseiroVivo(props: Omit<ComponentProps<typeof PecaViva>, 'carregar' | 'simples' | 'elemento'>) {
  return <PecaViva {...props} elemento="fogo" carregar={carregar} simples={<BraseiroSimples feito={props.forca ?? 0} fracao={props.fracao} correndo={props.correndo} />} />;
}

/**
 * O alto da sessão: o braseiro, o tempo do treino e a única pausa da tela. No descanso os números grandes contam o que falta
 * dele, para ler de longe, e o tempo do treino desce para a legenda.
 */
export function BraseiroDaSessao({ sessao, descanso, concluidas, total, rajada, sino, aoTrocarSino, aoAlternar }: {
  sessao: NativeWorkoutSession; descanso: Descanso | null; concluidas: number; total: number; /** Muda a cada série feita e no fim do descanso. */ rajada: { n: number; forca: number };
  sino: boolean; aoTrocarSino: () => void; aoAlternar: () => void;
}) {
  const palco = useRef<HTMLDivElement>(null), [agora, setAgora] = useState(Date.now), correndo = !sessao.pausedAt;
  const [toque, setToque] = useState(0), { giro, maos } = useGiro(() => setToque(antes => antes + 1));
  useEffect(() => { if (!correndo) return; const bater = window.setInterval(() => setAgora(Date.now()), 250); return () => window.clearInterval(bater); }, [correndo]);
  // O relógio desta peça bate a cada quarto de segundo: um descanso que acabou de começar não pode parecer no futuro.
  const relogio = Math.max(relogioMs(sessao, agora), descanso?.comeco ?? 0), resta = descanso ? restanteMs(descanso, relogio) : 0, descansando = resta > 0, feito = total ? concluidas / total : 0;
  const treino = formatTime(Math.floor(relogio / 1000)), Sino = sino ? Bell : BellOff;
  return <div className="treino-braseiro treino-entra" data-descansando={descansando || undefined}>
    <PalcoDoTempo embutido palco={palco} nomeDaPeca="o braseiro" coisa="o treino" maos={maos} segundos={descansando ? Math.ceil(resta / 1000) : relogio / 1000} comecou correndo={correndo} aoAlternar={aoAlternar}
      legenda={<>{descansando ? `Descanso · treino ${treino}` : `${concluidas} de ${total} séries`}{!correndo && <><br />Em pausa: este tempo não conta</>}</>}
      estilo={{ '--tp-luz': '255 120 40', '--tp-feito': feito } as CSSProperties}
      titulo={<button type="button" className="treino-braseiro-sino" aria-pressed={sino} aria-label="Sino no fim do descanso" title="Sino no fim do descanso" onClick={aoTrocarSino}><Sino size={18} aria-hidden="true" /></button>}>
      <BraseiroVivo fracao={descansando ? parteDescansada(descanso, relogio) : 1} forca={feito} correndo={correndo} cumprido={total > 0 && concluidas === total} palco={palco} giro={giro} rajada={{ n: rajada.n + toque, forca: toque && !rajada.n ? .4 : rajada.forca }} />
    </PalcoDoTempo>
  </div>;
}
