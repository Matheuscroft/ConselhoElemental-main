import { useState, type CSSProperties, type ReactNode } from 'react';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { CartasDeFeitico, type Carta } from '@/components/criacao/CartasDeFeitico';
import { CartoesDeValor } from '@/components/criacao/CartoesDeValor';
import { FolhaDeCriacao, type Etapa } from '@/components/criacao/FolhaDeCriacao';
import { ReguaDeTempo } from '@/components/criacao/ReguaDeTempo';
import { ELEMENTS } from '@/constants';
import type { ElementoId } from '@/lib/design/palette';
import type { Area } from '@/types';
import { SUGESTOES } from './CycleCreationForm';
import { CycleCategoryPicker } from './CycleCategoryPicker';
import { ATALHOS, ritmoAtivo } from './CycleRhythmPresets';
import type { RecurrenceEditorValue } from './RecurrenceEditor';

const DIAS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'] as const;
const TODOS = [0, 1, 2, 3, 4, 5, 6];
/** How hard a cycle is, as the points it is worth. Light is what every cycle was born with. */
export const ESFORCOS: ReadonlyArray<{ pontos: number; nome: string; dica: string }> = [
  { pontos: 1, nome: 'Leve', dica: 'um passo pequeno' },
  { pontos: 3, nome: 'Médio', dica: 'pede foco' },
  { pontos: 5, nome: 'Intenso', dica: 'um desafio' },
];
export const DURACOES = [0, 5, 15, 30, 60] as const;
export const rotuloDuracao = (minutos: number) => (minutos === 0 ? 'Sem tempo' : minutos === 60 ? '1 h' : `${minutos} min`);

/** The days a rhythm lights, for the little week drawn on its card. */
const diasDoRitmo = (valor: RecurrenceEditorValue): number[] =>
  (valor.type === 'DAILY' ? TODOS : valor.type === 'WEEKLY' ? valor.config.daysOfWeek ?? TODOS : []);

/** The sentence the foot shows on the last step. */
export function resumoDoCiclo({ nome, elemento, area, subarea, agendaResumo, esforco, minutos }: { nome: string; elemento: ElementoId | null; area?: string; subarea?: string; agendaResumo: string; esforco: number; minutos: number }) {
  const nomeEsforco = ESFORCOS.find((e) => e.pontos === esforco)?.nome ?? '';
  return [nome, elemento ? ELEMENTS[elemento].name : '', area ?? '', subarea ?? '', agendaResumo, esforco !== 1 ? nomeEsforco : '', minutos > 0 ? rotuloDuracao(minutos) : ''].filter(Boolean).join(' · ');
}

/** Step 1: what to practise, with spell cards that already bring their element. */
export function conteudoDoQue({ name, onNameChange, areas, onSugestao }: {
  name: string; onNameChange: (nome: string) => void; areas: readonly Area[];
  onSugestao: (sugestao: { texto: string; areaId: string }) => void;
}): ReactNode {
  const nome = name.trim();
  const cartas: Carta<{ texto: string; areaId: string }>[] = SUGESTOES.map((s) => ({
    chave: s.texto, texto: s.texto, areaId: s.areaId, elemento: areas.find((a) => a.id === s.areaId)?.elementId ?? null, valor: s,
  }));
  return (
    <>
      <label className="cr-campo"><span className="sr-only">Nome do ciclo</span>
        <input autoFocus required value={name} onChange={(e) => onNameChange(e.target.value)} placeholder="Ex.: Ler por 20 minutos" enterKeyHint="next" />
      </label>
      <CartasDeFeitico titulo="Sugestões de ciclo" cartas={cartas} ativa={cartas.find((c) => c.texto === nome)?.chave ?? null} onEscolher={onSugestao} />
      <p className="cr-apoio">Toque numa sugestão e o elemento já vem escolhido.</p>
    </>
  );
}

/** Step 3: rhythm, value and time. */
export function conteudoDoRitmo({ ritmo, onRitmo, editor, personalizar, onPersonalizar, esforco, onEsforco, minutos, onMinutos }: {
  ritmo: RecurrenceEditorValue; onRitmo: (valor: RecurrenceEditorValue) => void; editor: ReactNode;
  personalizar: boolean; onPersonalizar: (aberto: boolean) => void;
  esforco: number; onEsforco: (pontos: number) => void; minutos: number; onMinutos: (minutos: number) => void;
}): ReactNode {
  return (
    <>
      <div className="cr-escolhas" role="group" aria-label="Ritmos rápidos">
        {ATALHOS.map((a, i) => {
          const acesos = diasDoRitmo(a.valor);
          return (
            <button key={a.rotulo} type="button" className="cr-ritmo" aria-pressed={ritmoAtivo(ritmo, a.valor)} style={{ '--i': i } as CSSProperties} onClick={() => { onRitmo(a.valor); onPersonalizar(false); }}>
              <strong>{a.rotulo}</strong>
              <span className="cr-semana" aria-hidden="true">{DIAS.map((d, dia) => <i key={dia} data-aceso={acesos.includes(dia)}>{d}</i>)}</span>
            </button>
          );
        })}
      </div>
      <button type="button" className="ds-elo cr-personalizar" aria-expanded={personalizar} onClick={() => onPersonalizar(!personalizar)}>
        <ArcaneIcon name="chevron" size={16} />{personalizar ? 'Fechar a agenda completa' : 'Personalizar (mensal, anual, data final)'}
      </button>
      {personalizar ? <div className="cr-editor">{editor}</div> : null}
      <h4 className="cr-subtitulo">Quanto vale?</h4>
      <CartoesDeValor rotulo="Esforço do ciclo" valor={esforco} onChange={onEsforco} opcoes={ESFORCOS.map((e) => ({ valor: e.pontos, nome: e.nome, dica: e.dica }))} />
      <h4 className="cr-subtitulo">Quanto tempo leva?</h4>
      <ReguaDeTempo rotulo="Tempo previsto" valor={minutos} onChange={onMinutos} nos={DURACOES.map((d) => (d === 0 ? { valor: d, rotulo: 'Sem', nome: rotuloDuracao(d) } : { valor: d, rotulo: rotuloDuracao(d) }))} />
    </>
  );
}

/**
 * Creating a cycle in three short steps on the Creation Sheet: what to practise, which element and category rule it, and
 * the rhythm with its value and time. It owns only the step you are on (and a little memory of which element is in view):
 * the name, element, category and rhythm are the caller's, so creating still goes through the same command with the same values.
 */
export function CycleCreationWizard({ name, onNameChange, areas, elemento, areaId, onElemento, onArea, subareas, subareaId, onSubarea, onSugestao, ritmo, onRitmo, editor, esforco, onEsforco, minutos, onMinutos, startLabel, agendaResumo, onSubmit, onCancel, erro }: {
  name: string; onNameChange: (nome: string) => void;
  areas: readonly Area[]; elemento: ElementoId | null; areaId: string | null;
  onElemento: (elemento: ElementoId | null) => void; onArea: (area: Area | null) => void;
  subareas: readonly Area[]; subareaId: string | null; onSubarea: (subarea: Area | null) => void;
  onSugestao: (sugestao: { texto: string; areaId: string }) => void;
  ritmo: RecurrenceEditorValue; onRitmo: (valor: RecurrenceEditorValue) => void;
  /** The full schedule editor, kept for anything custom. */
  editor: ReactNode;
  /** How much the cycle is worth and how long it takes: they decide the XP, so they are chosen where it is born. */
  esforco: number; onEsforco: (pontos: number) => void;
  minutos: number; onMinutos: (minutos: number) => void;
  startLabel: string; agendaResumo: string;
  onSubmit: () => void; onCancel: () => void; erro?: ReactNode;
}) {
  const [personalizar, setPersonalizar] = useState(false);
  // On the element step the one in view is the chosen one; the caller only learns it when you go on (or touch it).
  const [emVista, setEmVista] = useState<ElementoId | null>(elemento);
  const [limpou, setLimpou] = useState(false);
  const nome = name.trim();
  const area = areas.find((a) => a.id === areaId);
  const subarea = subareas.find((a) => a.id === subareaId);
  const alvo: ElementoId | null = elemento ?? (limpou ? null : emVista);
  const resumo = resumoDoCiclo({ nome, elemento, area: area?.name, subarea: subarea?.name, agendaResumo, esforco, minutos });

  const etapas: Etapa[] = [
    {
      id: 'que', rotulo: 'O quê', pergunta: 'O que você quer praticar?', apoio: 'Transforme uma pequena ação em parte da sua rotina.', pronta: Boolean(nome),
      conteudo: conteudoDoQue({ name, onNameChange, areas, onSugestao }),
      rodape: nome ? undefined : 'Dê um nome para continuar',
    },
    {
      id: 'elemento', rotulo: 'Elemento', pergunta: 'Qual elemento rege este ciclo?', pronta: Boolean(nome), elemento: alvo,
      conteudo: (
        <CycleCategoryPicker semConfirmar areas={areas} elemento={alvo} areaId={areaId} subareas={subareas} subareaId={subareaId} onSubarea={onSubarea} onArea={onArea}
          onAtivoChange={setEmVista}
          onElemento={(escolhido) => { setLimpou(escolhido === null); onElemento(escolhido); }} />
      ),
      rodape: ({ ir }) => (
        <>Escolher o elemento é opcional ·{' '}
          <button type="button" className="ds-elo" onClick={() => { setLimpou(true); if (elemento) onElemento(null); ir(2); }}>Pular</button>
        </>
      ),
    },
    {
      id: 'ritmo', rotulo: 'Ritmo', pergunta: 'Com que ritmo?', apoio: 'Esforço e tempo decidem o XP de cada conclusão. Dá para mudar depois.', pronta: Boolean(nome),
      conteudo: conteudoDoRitmo({ ritmo, onRitmo, editor, personalizar, onPersonalizar: setPersonalizar, esforco, onEsforco, minutos, onMinutos }),
    },
  ];

  return (
    <FolhaDeCriacao tipo="ciclo" etapas={etapas} elemento={elemento}
      cabeca={{ nome: nome || 'Seu novo ciclo', area: [area?.name, subarea?.name].filter(Boolean).join(' · ') || null, meta: <>A partir de {startLabel} · <b>{agendaResumo}</b></> }}
      resumo={resumo} acaoFinal="Conjurar ciclo"
      rotuloContinuar={(passo) => (passo === 1 ? (alvo ? `Continuar com ${ELEMENTS[alvo].name}` : 'Continuar sem elemento') : 'Continuar')}
      aoAvancar={(de) => {
        if (de === 1 && !elemento && !limpou && emVista) onElemento(emVista);
      }}
      onConcluir={onSubmit} onCancelar={onCancel} erro={erro} />
  );
}

export default CycleCreationWizard;
