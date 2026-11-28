import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { ArcaneIcon, ElementIcon } from '@/components/elemental/ArcaneIcon';
import { QuestRune } from './QuestRune';
import type { QuestStep, QuestTrail } from './quest-path';
import './quests-uau.css';
import './trilha.css';

/** The sway of the path: one slow sine over eight steps, so neighbouring nodes differ by at most ~0.77 swings (no zigzag). */
const desloc = (indice: number) => Math.round(Math.sin(indice * Math.PI / 4) * 1000) / 1000;

/** The six states a node can be in. There is no "locked": every step stays selectable, and a removed ritual is "indisponivel". */
export type EstadoDaEtapa = 'adormecida' | 'proxima' | 'andamento' | 'feita' | 'ciclo' | 'indisponivel';

function estadoDaEtapa(step: QuestStep, next: boolean, emAndamento?: string): EstadoDaEtapa {
  if (!step.available) return 'indisponivel';
  if (step.completed) return 'feita';
  if (step.kind === 'habit') return 'ciclo';
  if (emAndamento && (emAndamento === step.key || emAndamento === step.id)) return 'andamento';
  return next ? 'proxima' : 'adormecida';
}

const xpTexto = (xp: number) => Number.isInteger(xp) ? String(xp) : xp.toFixed(1);

/**
 * The map of one trail. A plain function (no hooks): the test calls it directly. Per step the first child of the <li> is the
 * connector (or false) and the second is the <button>; nothing but the steps is a button.
 * `emAndamento` is the id or key of the step whose timer is running or paused; `pausado` says which of the two.
 */
export function QuestTrailMap({ trail, selectedKey, onSelect, detail, emAndamento, pausado, recemConcluida }: {
  trail: QuestTrail; selectedKey?: string; onSelect: (key: string) => void; detail: (step: QuestStep) => ReactNode;
  emAndamento?: string; pausado?: boolean;
  /** Key of the step whose receipt was just closed: only then does its node celebrate. */
  recemConcluida?: string;
}) {
  const progresso = trail.total > 0 ? trail.done / trail.total : 0;
  const marcos = Math.min(trail.total, 12);
  const feitos = trail.total > 0 ? Math.round((trail.done / trail.total) * marcos) : 0;
  const estados = trail.steps.map(step => estadoDaEtapa(step, trail.next?.key === step.key, emAndamento));
  const luz = (e?: EstadoDaEtapa) => e === 'proxima' || e === 'andamento';
  return <div className="quest-map tr-mapa" data-element={trail.element} style={{ '--passo-total': Math.min(trail.steps.length, 14) } as CSSProperties}>
    <ol className="quest-path" aria-label={`Etapas de ${trail.title}`}>
      {trail.steps.map((step, index) => {
        const selected = selectedKey === step.key;
        const next = trail.next?.key === step.key;
        const estado = estados[index];
        const detailId = `quest-detail-${encodeURIComponent(trail.key)}-${index}`;
        const offset = desloc(index);
        const delta = Math.round((desloc(index + 1) - offset) * 1000) / 1000;
        const estadoTexto = estado === 'indisponivel' ? 'Indisponível'
          : estado === 'feita' ? (step.xp ? <>Concluída <b className="quest-xp-chip">+{xpTexto(step.xp)} XP</b></> : 'Concluída')
          : estado === 'ciclo' ? 'Ciclo recorrente'
          : estado === 'andamento' ? (pausado ? 'Pausado' : 'Em andamento')
          : estado === 'proxima' ? 'Próxima etapa' : 'Disponível';
        return <li key={step.key} style={{ '--step-offset': offset, '--step-direction': delta < 0 ? -1 : 1, '--step-dx': Math.abs(delta), '--passo': Math.min(index, 14), '--prog': progresso, '--tr-extra': luz(estados[index + 1]) ? '28px' : '0px' } as CSSProperties} data-estado={estado} data-complete={step.available && step.completed} data-next={next} data-available={step.available} data-selected={selected}>
          {index < trail.steps.length - 1 && <svg className="quest-connector" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path className="tr-fio" d="M0 0 C0 50 100 50 100 100" /><path className="tr-fio-ouro" d="M0 0 C0 50 100 50 100 100" /></svg>}
          <button type="button" className="quest-step tr-no" onClick={() => onSelect(step.key)} aria-expanded={selected} aria-controls={selected ? detailId : undefined} aria-current={next ? 'step' : undefined} data-etapa={step.key}>
            <NoDaEtapa celebrar={recemConcluida === step.key} estado={estado} xp={step.xp ?? 0} aviso={estado === 'andamento' ? (pausado ? 'Pausado' : 'Em andamento') : 'Começar'}>
              {estado === 'indisponivel' ? <ArcaneIcon name="alerta" size={30} />
                : estado === 'feita' ? <ArcaneIcon name="concluir" size={34} />
                : estado === 'ciclo' ? <ArcaneIcon name="ciclo" size={34} />
                : estado === 'andamento' ? <ArcaneIcon name="iniciar" size={34} />
                : <QuestRune element={trail.element} size={40} />}
            </NoDaEtapa>
            <span className="quest-step-label tr-placa"><small className="ds-meta">{step.chapter && <span>{step.chapter}</span>}<span>Etapa {index + 1}</span></small><strong>{step.title}</strong><span className="tr-estado">{estadoTexto}</span></span>
          </button>
          {selected && <div id={detailId} className="quest-step-detail">{detail(step)}</div>}
        </li>;
      })}
    </ol>
    {trail.steps.length > 0 && <div className="quest-finish-line" data-completa={trail.total > 0 && trail.done === trail.total ? '' : undefined}><span><ArcaneIcon name="conquista" size={26} /></span><div><strong>{trail.total > 0 && trail.done === trail.total ? 'Rituais da trilha concluídos' : 'Sua conquista, passo a passo'}</strong><p>{trail.reward || 'Cada etapa faz parte da sua jornada.'}</p></div><ElementIcon element={trail.element} size={23} /></div>}
    {trail.total > 0 && <div className="quest-subida" data-completa={trail.done === trail.total ? '' : undefined}>
      <span className="quest-subida-rotulo">{trail.done === trail.total ? 'Trilha completa' : `Subindo · etapa ${trail.done + 1} de ${trail.total}`}</span>
      <span className="quest-subida-degraus" aria-hidden="true">{Array.from({ length: marcos }, (_, i) => <i key={i} data-feito={i < feitos} data-atual={i === feitos && trail.done < trail.total} style={{ '--i': i } as CSSProperties} />)}</span>
    </div>}
  </div>;
}

/** The node of one step: a brass diamond with a round medallion inside. The node celebrates (the medallion settles, a gold ring
 *  spreads once and the XP rises) when `celebrar` turns on, which the hub does only after the step's receipt is closed;
 *  mounting an already finished step celebrates nothing. Hooks live here so the map stays a plain function. */
function NoDaEtapa({ estado, xp = 0, aviso, celebrar = false, children }: { estado: EstadoDaEtapa; xp?: number; aviso: string; celebrar?: boolean; children: ReactNode }) {
  const concluida = estado === 'feita';
  const [antes, setAntes] = useState(celebrar);
  const [acabou, setAcabou] = useState(false);
  // Adjusted while rendering (React's own pattern for state that follows a prop), not in an effect.
  if (celebrar !== antes) { setAntes(celebrar); if (celebrar && concluida) setAcabou(true); }
  useEffect(() => {
    if (!acabou) return;
    const fim = window.setTimeout(() => setAcabou(false), 1600);
    return () => window.clearTimeout(fim);
  }, [acabou]);
  const luz = estado === 'proxima' || estado === 'andamento';
  return <span className="tr-no-caixa" aria-hidden="true" data-acabou={acabou ? '' : undefined}>
    {luz && <span className="tr-feixe" />}
    {luz && <span className="tr-comecar">{aviso}</span>}
    <span className="tr-no-selecao" />
    <span className="tr-no-moldura" />
    <span className="tr-no-medalhao">{children}</span>
    {acabou && <span className="tr-onda" />}
    {acabou && xp > 0 && <span className="tr-xp">+{xpTexto(xp)} XP</span>}
  </span>;
}
