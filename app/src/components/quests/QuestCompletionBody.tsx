import type { CSSProperties } from 'react';
import { DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { ArcaneIcon, ElementIcon } from '@/components/elemental/ArcaneIcon';
import { RewardSummary } from '@/components/rewards/RewardSummary';
import { QuestVictorySeal } from './QuestRune';
import { marcosDaTrilha } from './CartaDeTrilha';
import type { QuestMilestone } from './quest-milestone';
import type { finishQuestStep } from './quest-commands';
import './recibo-de-etapa.css';

export type QuestReceipt = NonNullable<ReturnType<typeof finishQuestStep>> & { milestone: QuestMilestone };

const NOMES = { terra: 'Terra', fogo: 'Fogo', agua: 'Água', ar: 'Ar' } as const;
const numero = (valor: number) => valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 });

/**
 * The receipt of a finished step: a sheet over the map. Same texts, numbers and actions as before; XP is the hero, the
 * points and the time sit in one quiet line, and there is exactly one gold action. Nothing here writes or recalculates.
 */
export function QuestCompletionBody({ receipt, nextTitle, kind = 'quest', onContinue, onDismiss }: {
  receipt: QuestReceipt; nextTitle?: string; kind?: 'quest' | 'project'; onContinue: () => void; onDismiss: () => void;
}) {
  const { trail, level } = receipt.milestone;
  const final = Boolean(trail?.allRitualsDone);
  const nomeElemento = receipt.element ? NOMES[receipt.element] : '';
  const escopo = kind === 'project' ? 'Grande Obra' : 'Jornada';
  const { marcos, feitos } = trail ? marcosDaTrilha(trail.done, trail.total) : { marcos: 0, feitos: 0 };
  const registro = [
    `Pontos registrados ${receipt.points === null ? '—' : receipt.points.toLocaleString('pt-BR')}`,
    receipt.minutes != null && receipt.minutes >= 1 ? `${numero(receipt.minutes)} min dedicados` : '',
    'Resultado registrado no seu Grimório',
  ].filter(Boolean).join(' · ');
  return <>
    <div className="tr-recibo-corpo">
      <div className="tr-recibo-faixa" aria-hidden="true">
        <span className="tr-recibo-alca" />
        <span className="tr-recibo-fio"><i /><i />{final && <><b /><b /><b /><b /></>}</span>
        <QuestVictorySeal />
      </div>
      <header className="tr-recibo-cabeca">
        <span className="tr-recibo-kicker">{final ? `Todos os encargos · ${escopo}` : ['Etapa concluída', nomeElemento].filter(Boolean).join(' · ')}</span>
        <DialogTitle id="quest-receipt-title" className="tr-recibo-titulo">{final ? 'Todos os encargos realizados' : 'Mais um passo realizado'}</DialogTitle>
        <DialogDescription id="quest-receipt-description" className="tr-recibo-nome">
          {receipt.element && <ElementIcon element={receipt.element} size={16} />}<span>{receipt.title}</span>
        </DialogDescription>
      </header>
      {level && !receipt.progress && <div className="quest-level-milestone tr-recibo-nivel">
        <span className="ds-selo" aria-hidden="true" aria-checked="true"><ArcaneIcon name="concluir" size={16} /></span>
        <div><span>Você avançou de nível</span><strong>Nível {level.from} <ArcaneIcon name="seta" size={16} /> {level.to}</strong></div>
      </div>}
      <div className="tr-recibo-heroi" data-element={receipt.element}>
        <RewardSummary xp={receipt.xp} elements={receipt.element ? [{ element: receipt.element, amount: receipt.xp }] : []} progress={receipt.progress} fromLevel={level?.from} animate />
      </div>
      {trail && <section className="tr-recibo-trilha" aria-label="Progresso da trilha">
        <hr className="ds-filete" />
        <span className="tr-recibo-trilha-kicker">{escopo} · {trail.title}</span>
        <p className="tr-recibo-trilha-contagem">{trail.done} de {trail.total} encargos concluídos</p>
        {marcos > 0 && <div className="tr-recibo-losangos" role="img" aria-label={`${trail.done} de ${trail.total} etapas concluídas`}>
          {Array.from({ length: marcos }, (_, n) => <i key={n} data-marco={n < feitos ? 'feito' : n === feitos && !final ? 'atual' : 'resta'} data-novo={n === feitos - 1 ? '' : undefined} style={{ '--n': n } as CSSProperties} />)}
        </div>}
        {final
          ? <>
            <p className="tr-recibo-apoio">Os encargos desta trilha estão concluídos.{trail.recurring > 0 ? ' Os ciclos vinculados continuam no seu calendário.' : ' Você pode revisar a conquista na página de origem.'}</p>
            <span className="tr-recibo-pronto"><ArcaneIcon name="conquista" size={16} />Pronto para selar</span>
          </>
          : nextTitle && <p className="tr-recibo-proxima">Próxima sugestão: <strong>{nextTitle}</strong></p>}
        <hr className="ds-filete" />
      </section>}
      <p className="tr-recibo-registro">{registro}</p>
    </div>
    <footer className="tr-recibo-pe">
      <button className="ds-botao" data-tipo="primario" onClick={onContinue}>{nextTitle ? 'Ver próxima etapa' : 'Voltar à trilha'}</button>
      <button className="ds-botao" data-tipo="fantasma" onClick={onDismiss}>Fechar resultado</button>
    </footer>
  </>;
}
