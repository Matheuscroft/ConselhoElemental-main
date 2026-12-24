import { useState, type CSSProperties, type ReactNode } from 'react';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { CartasDeFeitico, type Carta } from '@/components/criacao/CartasDeFeitico';
import { CartoesDeValor } from '@/components/criacao/CartoesDeValor';
import { FolhaDeCriacao, type Etapa } from '@/components/criacao/FolhaDeCriacao';
import { ReguaDeTempo } from '@/components/criacao/ReguaDeTempo';
import { BotaoDeExemplos } from '@/components/criacao/GuiaDeExemplos';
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
export function conteudoDoQue({ name, onNameChange, areas, onSugestao, aoCriarExemplo }: {
  name: string; onNameChange: (nome: string) => void; areas: readonly Area[];
  onSugestao: (sugestao: { texto: string; areaId: string }) => void;
  /** The creation examples guide, when the caller can open the Invocar filled in. */
  aoCriarExemplo?: (id: string) => void;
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
      <p className="cr-apoio">Toque numa sugestão e a área já vem escolhida.</p>
      {aoCriarExemplo ? <BotaoDeExemplos aoCriar={aoCriarExemplo} /> : null}
    </>
  );
}

/** Step 3: rhythm, value and time. */
export function conteudoDoRitmo({ ritmo, onRitmo, editor, personalizar, onPersonalizar, esforco, onEsforco, minutos, onMinutos, extra }: {
  ritmo: RecurrenceEditorValue; onRitmo: (valor: RecurrenceEditorValue) => void; editor: ReactNode;
  personalizar: boolean; onPersonalizar: (aberto: boolean) => void;
  esforco: number; onEsforco: (pontos: number) => void; minutos: number; onMinutos: (minutos: number) => void;
  /** Shown last (the Altar's intention). */ extra?: ReactNode;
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
        <ArcaneIcon name="chevron" size={16} />{personalizar ? 'Fechar a agenda completa' : 'Mais ritmos: N vezes por semana, a cada N dias, mensal, anual'}
      </button>
      {personalizar ? <div className="cr-editor">{editor}</div> : null}
      <h4 className="cr-subtitulo">Quanto vale?</h4>
      <CartoesDeValor rotulo="Esforço do ciclo" valor={esforco} onChange={onEsforco} opcoes={ESFORCOS.map((e) => ({ valor: e.pontos, nome: e.nome, dica: e.dica }))} />
      <h4 className="cr-subtitulo">Quanto tempo leva?</h4>
      <ReguaDeTempo rotulo="Tempo previsto" valor={minutos} onChange={onMinutos} nos={DURACOES.map((d) => (d === 0 ? { valor: d, rotulo: 'Sem', nome: rotuloDuracao(d) } : { valor: d, rotulo: rotuloDuracao(d) }))} />
      {extra}
    </>
  );
}

/**
 * Creating a cycle in three short steps on the Creation Sheet: what to practise, which element and category rule it, and
 * the rhythm with its value and time. It owns only the step you are on (and a little memory of which element is in view):
 * the name, element, category and rhythm are the caller's, so creating still goes through the same command with the same values.
 */
export function CycleCreationWizard({ name, onNameChange, areas, areaId, onArea, subareas, subareaId, onSubarea, onSugestao, ritmo, onRitmo, editor, esforco, onEsforco, minutos, onMinutos, extra, startLabel, agendaResumo, onSubmit, onCancel, erro, aoCriarExemplo }: {
  name: string; onNameChange: (nome: string) => void;
  areas: readonly Area[]; /** Kept for the caller: the element shown is always the chosen area's. */ elemento?: ElementoId | null; areaId: string | null;
  /** Kept for the caller; the sheet only reports the area, whose element is the cycle's. */
  onElemento?: (elemento: ElementoId | null) => void; onArea: (area: Area | null) => void;
  subareas: readonly Area[]; subareaId: string | null; onSubarea: (subarea: Area | null) => void;
  onSugestao: (sugestao: { texto: string; areaId: string }) => void;
  ritmo: RecurrenceEditorValue; onRitmo: (valor: RecurrenceEditorValue) => void;
  /** The full schedule editor, kept for anything custom. */
  editor: ReactNode;
  /** How much the cycle is worth and how long it takes: they decide the XP, so they are chosen where it is born. */
  esforco: number; onEsforco: (pontos: number) => void;
  minutos: number; onMinutos: (minutos: number) => void;
  /** Shown last on the final step (the Altar's intention). */ extra?: ReactNode;
  startLabel: string; agendaResumo: string;
  onSubmit: () => void; onCancel: () => void; erro?: ReactNode;
  /** Opens the Invocar filled in by an example of the creation guide; without it the guide is not offered. */
  aoCriarExemplo?: (id: string) => void;
}) {
  const [personalizar, setPersonalizar] = useState(false);
  const nome = name.trim();
  const area = areas.find((a) => a.id === areaId);
  const subarea = subareas.find((a) => a.id === subareaId);
  // The element is the area's: with no area there is none to show (the cycle goes without a category).
  const doCiclo: ElementoId | null = area?.elementId ?? null;
  const resumo = resumoDoCiclo({ nome, elemento: doCiclo, area: area?.name ?? 'Sem área', subarea: subarea?.name, agendaResumo, esforco, minutos });

  const etapas: Etapa[] = [
    {
      id: 'que', rotulo: 'O quê', pergunta: 'O que você quer praticar?', apoio: 'Transforme uma pequena ação em parte da sua rotina.', pronta: Boolean(nome),
      conteudo: conteudoDoQue({ name, onNameChange, areas, onSugestao, aoCriarExemplo }),
      rodape: nome ? undefined : 'Dê um nome para continuar',
    },
    {
      id: 'elemento', rotulo: 'Área', pergunta: 'Em que área entra este ciclo?', apoio: 'O elemento vem da área. Sem área, ele vai sem categoria e dá para escolher depois.', pronta: Boolean(nome), elemento: doCiclo,
      conteudo: (
        <CycleCategoryPicker rotuloOculto rotulo="Em que área entra este ciclo?" areas={areas} areaId={areaId} subareas={subareas} subareaId={subareaId} onSubarea={onSubarea}
          onArea={onArea} />
      ),
      rodape: area ? `${ELEMENTS[area.elementId].name} · ${area.name}` : 'Sem área: vai sem categoria',
    },
    {
      id: 'ritmo', rotulo: 'Ritmo', pergunta: 'Com que ritmo?', apoio: 'Esforço e tempo decidem o XP de cada conclusão. Dá para mudar depois.', pronta: Boolean(nome),
      conteudo: conteudoDoRitmo({ ritmo, onRitmo, editor, personalizar, onPersonalizar: setPersonalizar, esforco, onEsforco, minutos, onMinutos, extra }),
    },
  ];

  return (
    <FolhaDeCriacao tipo="ciclo" etapas={etapas} elemento={doCiclo}
      cabeca={{ nome: nome || 'Seu novo ciclo', area: [area?.name, subarea?.name].filter(Boolean).join(' · ') || null, meta: <>A partir de {startLabel} · <b>{agendaResumo}</b></> }}
      resumo={resumo} acaoFinal="Conjurar ciclo"
      rotuloContinuar={(passo) => (passo === 1 ? (area ? `Continuar com ${area.name}` : 'Continuar sem área') : 'Continuar')}
      onConcluir={onSubmit} onCancelar={onCancel} erro={erro} />
  );
}

export default CycleCreationWizard;
