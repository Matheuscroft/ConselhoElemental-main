import './elemental-timer.css';
import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronUp, Pause, Play, X } from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { attachTimerRuntime } from '@/lib/timer/runtime';
import { formatTime } from '@/constants';
import { useAbertosNaTela } from '@/components/foco/na-tela';
import { proximaFila, tirarDaFila, type NaFila } from '@/lib/foco/em-andamento';
import { useTempos, type TempoEmAndamento } from './tempos';

/**
 * Every running clock, minimised: a floating mini-player in the app's glass. Tapping it opens the clock's own screen
 * again; the round button pauses and resumes. The focus timer, the cleaning session and the Ateliê sessions each keep
 * their own clock, exactly as before; this only shows them. One stays in front, the others open from the tab above it.
 */
export function ActiveTimerBar() {
  const [storageUnavailable, setStorageUnavailable] = useState(false), [aberta, setAberta] = useState(false), [fila, setFila] = useState<readonly NaFila[]>([]);
  useEffect(() => attachTimerRuntime(useAppStore, window, () => setStorageUnavailable(true)), []);
  const tempos = useTempos(), naTela = useAbertosNaTela();
  const proxima = proximaFila(fila, tempos);
  if (proxima !== fila) setFila(proxima);
  const visiveis = proxima.flatMap(item => naTela.includes(item.chave) ? [] : tempos.filter(tempo => tempo.chave === item.chave));
  if (!visiveis.length) return null;
  const [frente, ...outros] = visiveis, tirar = (chave: string) => setFila(tirarDaFila(proxima, chave));
  return <>
    {outros.length > 0 && <section className="foco-pilha" aria-label="Outros tempos em andamento">
      <button type="button" className="foco-pilha-aba" aria-expanded={aberta} aria-controls={aberta ? 'foco-pilha-lista' : undefined} onClick={() => setAberta(!aberta)}>
        {aberta ? 'Recolher' : `Mais ${outros.length} em andamento`}{aberta ? <ChevronDown size={16} aria-hidden="true" /> : <ChevronUp size={16} aria-hidden="true" />}
      </button>
      {aberta && <div id="foco-pilha-lista" className="foco-pilha-lista">{outros.map(tempo => <div key={tempo.chave} className="foco-mini foco-mini--outro ds-glass-float" {...dados(tempo)}><Conteudo tempo={tempo} aoTirar={tirar} aoAbrir={() => setAberta(false)} /></div>)}</div>}
    </section>}
    <aside className="active-timer-bar foco-mini ds-glass-float" aria-label="Cronômetro da atividade" {...dados(frente)}>
      <Conteudo tempo={frente} aoTirar={tirar} aoAbrir={() => setAberta(false)} />
      {storageUnavailable && <small role="status">Mantenha o app aberto. Não foi possível guardar o cronômetro para recarga.</small>}
    </aside>
  </>;
}

const dados = (tempo: TempoEmAndamento) => ({ 'data-tempo': tempo.tipo, 'data-running': tempo.correndo, 'data-plano': !!tempo.plano, 'data-meta': !!tempo.cumprido, style: { '--foco-cor': `var(--element-${tempo.elemento})` } as CSSProperties });

function Conteudo({ tempo, aoTirar, aoAbrir }: { tempo: TempoEmAndamento; aoTirar: (chave: string) => void; aoAbrir: () => void }) {
  const { nome, correndo, sempre } = tempo, deFoco = tempo.tipo === 'foco';
  return <>
    <Link className="foco-mini-abrir" to={tempo.href} onClick={aoAbrir} aria-label={`Abrir cronômetro de ${nome}`}>
      <span className="foco-mini-selo">{tempo.selo}</span>
      <span className="foco-mini-texto">
        <strong>{nome}</strong>
        <span className="foco-mini-tempo"><i className="foco-mini-ponto" aria-hidden="true" />{tempo.estado} · {formatTime(tempo.segundos)}</span>
      </span>
      {(correndo || sempre) && <ChevronUp className="foco-mini-expandir" size={20} aria-hidden="true" />}
    </Link>
    {!correndo && !sempre && <button type="button" className="foco-mini-tirar" aria-label={`Tirar ${nome} da barra; o tempo fica guardado`} onClick={() => aoTirar(tempo.chave)}><X size={18} aria-hidden="true" /></button>}
    <button type="button" className="ds-botao foco-mini-pausar" data-tipo={correndo ? 'secundario' : 'primario'} data-forma="roda" aria-label={`${correndo ? 'Pausar' : 'Retomar'} ${deFoco ? 'cronômetro atual' : nome}`} onClick={tempo.alternar}>{correndo ? <Pause size={22} fill="currentColor" strokeWidth={0} aria-hidden="true" /> : <Play size={22} fill="currentColor" strokeWidth={0} aria-hidden="true" />}</button>
  </>;
}
