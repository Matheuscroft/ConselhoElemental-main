import { useState, type CSSProperties } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { ElementStackSlider } from '@/components/cycles/ElementStackSlider';
import { FolhaDeCriacao, type Etapa } from '@/components/criacao/FolhaDeCriacao';
import { ELEMENTS } from '@/constants';
import { useAppStore } from '@/stores/appStore';
import type { ElementId } from '@/types';
import { createQuestPlan, type QuestPlan } from './quest-commands';

const FORMAS: ReadonlyArray<{ kind: QuestPlan['kind']; nome: string; dica: string; icone: 'jornada' | 'obra' }> = [
  { kind: 'quest', nome: 'Jornada', dica: 'Uma conquista em etapas', icone: 'jornada' },
  { kind: 'project', nome: 'Grande Obra', dica: 'Um projeto em capítulos', icone: 'obra' },
];

/**
 * The plan the sheet hands to `createQuestPlan`. It is the same five fields the old dialog built (title untouched, the
 * element Earth when none was ever in view), so what is saved does not change with how the question is asked.
 */
export function planoDaFolha({ kind, title, elemento, steps, chapter }: { kind: QuestPlan['kind']; title: string; elemento: ElementId | null; steps: string[]; chapter: string }): QuestPlan {
  return { kind, title, element: elemento ?? 'terra', steps, chapter };
}

const vazio = (kind: QuestPlan['kind']) => ({ kind, title: '', steps: [''], chapter: 'Primeiros passos' });

/** The sheet itself: three steps, owned values, and the same command at the end. It is exported so a test can render any step. */
export function FolhaDeConquista({ initialKind, accountId, onCreated, onClose, etapaInicial }: { initialKind: QuestPlan['kind']; accountId: string | null; onCreated: (key: string) => void; onClose: () => void; etapaInicial?: number }) {
  const [error, setError] = useState('');
  const [base, setBase] = useState(() => vazio(initialKind));
  // the element is chosen on its own step; until then the sheet shows the ring of the four colours
  const [elemento, setElemento] = useState<ElementId | null>(null);
  const [emVista, setEmVista] = useState<ElementId | null>(null);
  const { kind, title, steps, chapter } = base;
  const obra = kind === 'project';
  const nome = title.trim();
  const alvo = elemento ?? emVista;
  const plan = planoDaFolha({ kind, title, elemento: elemento ?? emVista, steps, chapter });
  const passosProntos = steps.length > 0 && steps.every(s => s.trim()) && (!obra || Boolean(chapter.trim()));

  const concluir = () => {
    try {
      const key = createQuestPlan(useAppStore.getState, accountId, plan);
      onClose();
      onCreated(key);
    } catch (reason) { setError(reason instanceof Error ? reason.message : 'Não foi possível criar a trilha.'); }
  };
  const trocarEtapa = (index: number, valor: string) => setBase({ ...base, steps: steps.map((item, i) => i === index ? valor : item) });

  const etapas: Etapa[] = [
    {
      id: 'que', rotulo: 'O quê', pergunta: 'O que você quer conquistar?', apoio: 'Transforme uma intenção em etapas que você pode realizar.', pronta: Boolean(nome),
      conteudo: <>
        <label className="cr-campo"><span className="sr-only">O que você quer conquistar?</span>
          <input autoFocus required value={title} onChange={e => setBase({ ...base, title: e.target.value })} placeholder="Ex.: Preparar minha primeira apresentação" enterKeyHint="next" /></label>
        <h4 className="cr-subtitulo">Organizar como</h4>
        <div className="cr-escolhas qc-formas" data-colunas="2" role="group" aria-label="Organizar como">
          {FORMAS.map((forma, i) => <button key={forma.kind} type="button" className="qc-forma" aria-pressed={kind === forma.kind} style={{ '--i': i } as CSSProperties} onClick={() => setBase({ ...base, kind: forma.kind })}>
            <ArcaneIcon name={forma.icone} size={26} /><strong>{forma.nome}</strong><small>{forma.dica}</small>
          </button>)}
        </div>
      </>,
      rodape: nome ? undefined : 'Dê um nome para continuar',
    },
    {
      id: 'elemento', rotulo: 'Elemento', pergunta: `Qual elemento rege ${obra ? 'esta grande obra' : 'esta jornada'}?`, pronta: Boolean(nome), elemento: alvo,
      conteudo: <fieldset className="cycle-picker-grupo qc-elemento">
        <legend>Elemento da trilha</legend>
        <ElementStackSlider elemento={elemento} onElemento={escolhido => { if (escolhido) setElemento(escolhido); }} semConfirmar permitirLimpar={false} onAtivoChange={setEmVista} />
      </fieldset>,
    },
    {
      id: 'etapas', rotulo: 'Etapas', pergunta: 'Quais são os passos?', apoio: 'Cada etapa vira um ritual. Hábitos que se repetem ficam em Ciclos.', pronta: Boolean(nome) && passosProntos,
      conteudo: <>
        {obra ? <label className="cr-campo qc-capitulo"><span className="cr-subtitulo">Primeiro capítulo</span>
          <input required value={chapter} onChange={e => setBase({ ...base, chapter: e.target.value })} placeholder="Ex.: Primeiros passos" /></label> : null}
        <ol className="qc-linhas" aria-label="Etapas">
          {steps.map((step, index) => <li key={index} className="qc-linha">
            <span className="qc-no" aria-hidden="true"><i /><b>{index + 1}</b></span>
            <label className="cr-campo"><span className="sr-only">Etapa {index + 1}</span>
              <input required value={step} onChange={e => trocarEtapa(index, e.target.value)} placeholder={`Etapa ${index + 1}`} /></label>
            <button type="button" className="ds-botao" data-tipo="fantasma" disabled={steps.length === 1} aria-label={`Remover etapa ${index + 1}`} onClick={() => setBase({ ...base, steps: steps.filter((_, i) => i !== index) })}><ArcaneIcon name="excluir" size={18} /></button>
          </li>)}
        </ol>
        <button type="button" className="ds-elo qc-mais" onClick={() => setBase({ ...base, steps: [...steps, ''] })}><ArcaneIcon name="criar" size={17} />Adicionar etapa</button>
      </>,
    },
  ];
  const resumo = [nome, alvo ? ELEMENTS[alvo].name : '', obra ? 'Grande Obra' : 'Jornada', `${steps.length} ${steps.length === 1 ? 'etapa' : 'etapas'}`, obra ? chapter.trim() : ''].filter(Boolean).join(' · ');

  return (
    <FolhaDeCriacao tipo={obra ? 'obra' : 'jornada'} etapaInicial={etapaInicial} etapas={etapas} elemento={elemento}
        cabeca={{ nome: nome || (obra ? 'Sua nova grande obra' : 'Sua nova jornada'), meta: <>{steps.length} {steps.length === 1 ? 'etapa' : 'etapas'}{obra && chapter.trim() ? <> · <b>{chapter.trim()}</b></> : null}</> }}
        resumo={resumo} acaoFinal={obra ? 'Erguer a obra' : 'Desenhar a jornada'}
        rotuloContinuar={passo => (passo === 1 && alvo ? `Continuar com ${ELEMENTS[alvo].name}` : 'Continuar')}
        aoAvancar={de => { if (de === 1 && !elemento && emVista) setElemento(emVista); }}
        onConcluir={concluir} onCancelar={onClose}
        erro={error ? <p className="quest-error" role="alert">{error}</p> : null} />
  );
}

export function QuestComposer({ onCreated, initialKind = 'quest', triggerLabel = 'Organizar conquista' }: { onCreated: (key: string) => void; initialKind?: QuestPlan['kind']; triggerLabel?: string }) {
  const accountId = useAppStore(state => state.currentAccountId);
  const [open, setOpen] = useState(false);
  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger asChild><button type="button" className="quest-primary"><ArcaneIcon name="criar" size={18} />{triggerLabel}</button></DialogTrigger>
    <DialogContent className="cycle-dialog cycle-composer-dialog cr-dialogo" aria-labelledby="quest-create-title" aria-describedby="quest-create-description">
      <DialogHeader><DialogTitle id="quest-create-title">Nova conquista: jornada ou grande obra</DialogTitle><DialogDescription id="quest-create-description">Transforme uma intenção em etapas que você pode realizar.</DialogDescription></DialogHeader>
      <FolhaDeConquista initialKind={initialKind} accountId={accountId} onCreated={onCreated} onClose={() => setOpen(false)} />
    </DialogContent>
  </Dialog>;
}
