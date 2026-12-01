import { useEffect, useRef, type CSSProperties } from 'react';
import { ArcaneIcon, type ArcaneIconName } from '@/components/elemental/ArcaneIcon';

export const INVOCATION_TYPES = [
  { id: 'ACTION', name: 'Encargo', icon: 'ritual', description: 'Uma ação com começo e fim.', example: 'Ler um capítulo, resolver uma pendência.' },
  { id: 'HABIT', name: 'Ciclo', icon: 'ciclo', description: 'Um hábito para cultivar.', example: 'Meditar, estudar ou cuidar da casa.' },
  { id: 'QUEST', name: 'Jornada', icon: 'jornada', description: 'Uma conquista em etapas.', example: 'Aprender uma habilidade, concluir um curso.' },
  { id: 'PROJECT', name: 'Grande Obra', icon: 'obra', description: 'Um projeto que reúne conquistas.', example: 'Organizar uma mudança, construir um projeto.' },
  { id: 'DRAFT', name: 'Rascunho', icon: 'grimorio', description: 'Uma ideia para lapidar depois.', example: 'Salve sem pontuação. A decisão vem depois.' },
] as const satisfies readonly { id: string; name: string; icon: ArcaneIconName; description: string; example: string }[];

export type InvocationType = typeof INVOCATION_TYPES[number]['id'];

/** The first line of the name field says what kind of thing is being written. */
export const INVOCATION_PLACEHOLDERS: Record<InvocationType, string> = {
  ACTION: 'Ex.: Ler o capítulo 3',
  HABIT: 'Ex.: Meditar 10 minutos',
  QUEST: 'Ex.: Correr minha primeira 5 km',
  PROJECT: 'Ex.: Reformar a casa',
  DRAFT: 'Ex.: Ideia para o aniversário',
};

/**
 * Sits inside a step. When it arrives it brings the stage back to the top (the stage is one scrolling area shared by all
 * steps, so a step must not open scrolled down because the last one was). When it leaves, going forward or back, it runs
 * `aoSair`: the sheet owns which step is shown, so this is how the page learns that a step is gone (to stop a pending
 * suggestion and to drop a stale error).
 */
export function PassoDaInvocacao({ aoSair }: { aoSair: () => void }) {
  const marca = useRef<HTMLSpanElement>(null);
  const ultimo = useRef(aoSair);
  useEffect(() => { ultimo.current = aoSair; });
  useEffect(() => {
    marca.current?.closest('.cr-palco')?.scrollTo({ top: 0 });
    return () => ultimo.current();
  }, []);
  return <span ref={marca} hidden />;
}

/**
 * The five doors: one native radio each (a single selection, arrow keys), the whole card is the target. Each door has the
 * brass medallion of its sigil, its name, what it is for and an example. No domain writes.
 */
export function InvocationChoices({ value, onChange }: { value: InvocationType; onChange: (value: InvocationType) => void }) {
  return <fieldset className="invocation-choices">
    <legend className="sr-only">O que deseja invocar?</legend>
    {INVOCATION_TYPES.map((choice, ordem) => <label key={choice.id} className="invocation-choice" data-draft={choice.id === 'DRAFT'} style={{ '--i': ordem } as CSSProperties}>
      <input type="radio" name="invocation-type" value={choice.id} checked={value === choice.id} onChange={() => onChange(choice.id)} aria-describedby={`invocation-example-${choice.id}`} />
      <span className="invocation-choice-face" data-luz="">
        <span className="ds-medalhao invocation-choice-sigil" data-size="aba" data-ativo={value === choice.id ? '' : undefined} aria-hidden="true">
          <span className="ds-medalhao-feixe" aria-hidden="true" />
          <ArcaneIcon name={choice.icon} size={22} semOrnamento />
          <ArcaneIcon name={choice.icon} size={22} semOrnamento className="ds-medalhao-glifo-ativo" />
          <span className="ds-medalhao-gema" aria-hidden="true" />
        </span>
        <span className="invocation-choice-texto">
          <strong>{choice.name}</strong>
          <span>{choice.description}</span>
          <small id={`invocation-example-${choice.id}`} className="sr-only">{choice.example}</small>
        </span>
      </span>
    </label>)}
  </fieldset>;
}
