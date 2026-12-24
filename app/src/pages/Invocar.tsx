import { RecurrenceEditor, type RecurrenceEditorValue } from '@/components/cycles/RecurrenceEditor';
import { CampoDeData } from '@/components/ui/CampoDeData';
import { CycleCategoryPicker } from '@/components/cycles/CycleCategoryPicker';
import { CartoesDeValor } from '@/components/criacao/CartoesDeValor';
import { FolhaDeCriacao, type Etapa } from '@/components/criacao/FolhaDeCriacao';
import { ReguaDeTempo } from '@/components/criacao/ReguaDeTempo';
import { dateFromInput, defaultRecurrenceConfig, validateRecurrence } from '@/lib/temporal/recurrence';
import { PassoDaInvocacao, InvocationChoices, INVOCATION_PLACEHOLDERS, INVOCATION_TYPES } from '@/components/invocation/InvocationChoices';
import { EFFORT_MULTIPLIERS, planoDaInvocacao, type InvocationKind, pontosDaInvocacao, rotuloDeTempo } from '@/components/invocation/invocation-payload';
import '@/styles/elemental-design-system.css';
import '@/components/invocation/invocation.css';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CreationResult } from '@/components/invocation/CreationResult';
import { useLocation, useNavigate } from 'react-router-dom';
import { AppLayout } from '@/components/layout';
import { useAppStore } from '@/stores/appStore';
import { AREAS, ELEMENTS, EFFORT_LABELS } from '@/constants';
import type { Area, ElementId } from '@/types';
import { subareasDaArea } from '@/lib/areas/subareas';
import { isSupabaseAuthEnabled, supabase } from '@/lib/supabase';
import { PrazoDoEncargo, type PrazoValue } from '@/components/temporal/PrazoDoEncargo';
import { BotaoDeExemplos } from '@/components/criacao/GuiaDeExemplos';
import { CampoDaIntencao } from '@/components/altar/CampoDaIntencao';
import { useIntencao } from '@/components/altar/useIntencao';
import { preenchimentoDoExemplo, type PreenchimentoDoExemplo } from '@/components/criacao/exemplos-de-criacao';

/** The reference knots of the time ruler; the fine control under it keeps every five minutes from 5 to 120. */
const NOS_DE_TEMPO = [5, 15, 30, 60, 90, 120] as const;

/** No areas of the person's own yet (a stable value, so the merged list is not rebuilt on every render). */
const SEM_PROPRIAS: Area[] = [];
const SEM_SUBPROPRIAS: Record<string, Area[]> = {};

/**
 * The first two are for opening the page on a given step and kind (a link or a test); the route renders it with neither.
 * `exemploInicial` (or `exemplo` in the navigation state, from the guide on another sheet) opens it filled in by an
 * example of the creation guide, on the review step.
 */
export interface InvocarProps { etapaInicial?: number; tipoInicial?: InvocationKind; exemploInicial?: string }

export const Invocar: React.FC<InvocarProps> = (props: InvocarProps = {}) => {
  const doEstado = (useLocation().state as { exemplo?: unknown } | null)?.exemplo;
  return <InvocationWorkspace {...props} exemploInicial={props.exemploInicial ?? (typeof doEstado === 'string' ? doEstado : undefined)} />;
};

function InvocationWorkspace({ etapaInicial, tipoInicial = 'ACTION', exemploInicial }: InvocarProps) {
  const navigate = useNavigate();
  const { addTask, addHabit, addQuest, addProject, addDraft, customAreas = SEM_PROPRIAS, customSubareas = SEM_SUBPROPRIAS } = useAppStore();
  /** Every area the person can pick, built-in and their own, grouped by element. */
  const todasAsAreas = useMemo(() => (['terra', 'fogo', 'agua', 'ar'] as const).flatMap(el => [...AREAS, ...customAreas].filter(area => area.elementId === el)), [customAreas]);

  const submitted = useRef(false);
  /** The sheet's own way to jump to a step, kept for the "Mudar" links of the review. */
  const irParaEtapa = useRef<((etapa: number) => void) | null>(null);
  /** The example of the creation guide that filled this invocation, and how many were chosen (each one reopens the sheet on the review). */
  const [preenchimento, setPreenchimento] = useState<PreenchimentoDoExemplo | null>(() => preenchimentoDoExemplo(exemploInicial));
  const [vezDoExemplo, setVezDoExemplo] = useState(0);
  const [entityType, setEntityType] = useState<InvocationKind>(preenchimento?.tipo ?? tipoInicial);
  const intencao = useIntencao(entityType === 'HABIT' ? 'ciclo' : 'encargo');

  // Common fields
  const [title, setTitle] = useState(preenchimento?.titulo ?? '');
  const [description, setDescription] = useState('');
  const [showDetails, setShowDetails] = useState(false);
  const [selectedArea, setSelectedArea] = useState<string>(preenchimento?.areaId ?? 'none');
  const [selectedSubarea, setSelectedSubarea] = useState<string | null>(preenchimento?.subareaId ?? null);

  // Task specific
  const [effortLevel, setEffortLevel] = useState(2);
  const [plannedTime, setPlannedTime] = useState(30);

  // Habit specific
  const [schedule, setSchedule] = useState<RecurrenceEditorValue>(() => preenchimento?.ritmo ?? { type: 'DAILY', config: defaultRecurrenceConfig('DAILY', new Date()) });

  // Quest/Project specific
  const [dueDate, setDueDate] = useState(preenchimento?.prazo.date ?? '');
  const [dueScope, setDueScope] = useState<PrazoValue['scope']>(preenchimento?.prazo.scope ?? 'day');
  const [reward, setReward] = useState('');

  const [showSuccess, setShowSuccess] = useState(false);
  const [creationError, setCreationError] = useState('');
  const [createdEntity, setCreatedEntity] = useState<{ type: string; title: string } | null>(null);
  const [aiMessage, setAiMessage] = useState('');
  const [aiConsent, setAiConsent] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiStatus, setAiStatus] = useState('');
  const aiRequest = useRef<AbortController | null>(null);

  useEffect(() => () => {
    aiRequest.current?.abort();
    aiRequest.current = null;
  }, []);

  function cancelSuggestion() {
    if (!aiRequest.current) return;
    aiRequest.current.abort();
    aiRequest.current = null;
    setAiBusy(false);
    setAiStatus('Sugestão cancelada. Seu preenchimento foi mantido.');
  }

  /** "Criar assim": the fields of the example, as the person would pick them, and the sheet back on the review. */
  const aoEscolherExemplo = (id: string) => {
    const exemplo = preenchimentoDoExemplo(id);
    if (!exemplo) return;
    cancelSuggestion();
    setPreenchimento(exemplo);
    setEntityType(exemplo.tipo);
    setTitle(exemplo.titulo);
    setDescription('');
    setShowDetails(false);
    setSelectedArea(exemplo.areaId ?? 'none');
    setSelectedSubarea(exemplo.subareaId);
    setEffortLevel(2);
    setPlannedTime(30);
    setSchedule(exemplo.ritmo);
    setDueDate(exemplo.prazo.date);
    setDueScope(exemplo.prazo.scope);
    setCreationError('');
    setVezDoExemplo(vez => vez + 1);
  };

  const requestSuggestion = async () => {
    if (aiRequest.current || !aiConsent || !aiMessage.trim() || aiMessage.length > 2000) return;
    if (!supabase || !isSupabaseAuthEnabled) {
      setAiStatus('A IA precisa de uma conta conectada. Você pode preencher o rascunho manualmente.');
      return;
    }
    const controller = new AbortController();
    aiRequest.current = controller;
    const isCurrent = () => aiRequest.current === controller && !controller.signal.aborted;
    setAiBusy(true);
    setAiStatus('');
    try {
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      if (!isCurrent()) return;
      if (sessionError || !session || session.user.is_anonymous) {
        setAiStatus('Entre na sua conta para pedir uma sugestão. O preenchimento manual continua disponível.');
        return;
      }
      const { data, error } = await supabase.functions.invoke('assistant-suggest', {
        body: { message: aiMessage.trim(), consent: true },
        headers: { Authorization: `Bearer ${session.access_token}` },
        signal: controller.signal, timeout: 30_000,
      });
      if (!isCurrent()) return;
      if (error) {
        const response = 'context' in error && error.context instanceof Response ? error.context : null;
        const status = response?.status;
        setAiStatus(status === 401 ? 'Sua sessão expirou. Entre novamente.'
          : status === 429 ? 'O limite de sugestões foi atingido. Tente mais tarde.'
          : status === 503 ? 'A IA ainda não está disponível. Preencha o rascunho manualmente.'
          : 'Não foi possível obter uma sugestão. Tente novamente ou preencha manualmente.');
        return;
      }
      const suggestion = data?.suggestion;
      if (!suggestion || typeof suggestion.title !== 'string' || !suggestion.title.trim() ||
        suggestion.title.length > 120 || typeof suggestion.description !== 'string' || suggestion.description.length > 1000) {
        setAiStatus('A sugestão veio incompleta. Preencha o rascunho manualmente.');
        return;
      }
      setTitle(suggestion.title.trim());
      setDescription(suggestion.description.trim());
      setAiStatus('Sugestão preenchida abaixo. Revise e edite antes de continuar; nada foi salvo.');
    } catch {
      if (isCurrent()) setAiStatus('Não foi possível obter uma sugestão. O preenchimento manual continua disponível.');
    } finally {
      if (aiRequest.current === controller) {
        aiRequest.current = null;
        setAiBusy(false);
      }
    }
  };

  const selectedType = INVOCATION_TYPES.find(type => type.id === entityType)!;
  const isDraft = entityType === 'DRAFT';
  const hasEffort = entityType === 'ACTION' || entityType === 'HABIT';
  const name = title.trim();
  const areaChosen = todasAsAreas.find(area => area.id === selectedArea);
  const subareasDaEscolhida = areaChosen ? subareasDaArea(areaChosen, todasAsAreas, customSubareas) : [];
  const subareaChosen = subareasDaEscolhida.find(sub => sub.id === selectedSubarea);
  /** The element is the area's; with no area the thing goes without a category, under Earth as everywhere else in the app. */
  const selectedElement: ElementId = areaChosen?.elementId ?? 'terra';
  const elementoVisivel: ElementId | null = isDraft ? null : areaChosen?.elementId ?? null;
  const nomeDaArea = areaChosen ? [ELEMENTS[areaChosen.elementId].name, areaChosen.name, subareaChosen?.name].filter(Boolean).join(' · ') : 'Sem área';

  const handleSubmit = () => {
    if (submitted.current) return;
    if (!title.trim()) return;

    try {
      if (entityType === 'HABIT') validateRecurrence(schedule.type, schedule.config, new Date());
      if (dueDate && (entityType === 'ACTION' || entityType === 'QUEST' || entityType === 'PROJECT')) dateFromInput(dueDate);
    } catch (error) {
      setCreationError(error instanceof Error ? error.message : 'Confira a agenda.');
      return;
    }
    submitted.current = true;
    setCreationError('');
    try {
      let entity: { id: string; type: string; title: string } | null = null;
      const plan = planoDaInvocacao(entityType, { title, description, element: selectedElement, area: selectedArea, subarea: subareaChosen?.id ?? null, effortLevel, plannedTime, schedule, dueDate, dueScope: entityType === 'ACTION' && dueScope !== 'day' ? dueScope : null, reward }, todasAsAreas);

      switch (plan.kind) {
        case 'ACTION': {
          const task = addTask(plan.data);
          intencao.gravar(task.id, task.title);
          entity = { id: task.id, type: 'Encargo', title: task.title };
          break;
        }
        case 'HABIT': {
          const habit = addHabit(plan.data);
          intencao.gravar(habit.id, habit.title);
          entity = { id: habit.id, type: 'Ciclo', title: habit.title };
          break;
        }
        case 'QUEST': {
          const quest = addQuest(plan.data);
          entity = { id: quest.id, type: 'Jornada', title: quest.title };
          break;
        }
        case 'PROJECT': {
          const project = addProject(plan.data);
          entity = { id: project.id, type: 'Grande Obra', title: project.title };
          break;
        }
        case 'DRAFT': {
          const draft = addDraft(plan.title, plan.description);
          entity = { id: draft.id, type: 'Rascunho', title: draft.title };
          break;
        }
      }

      const state = useAppStore.getState();
      const items = { ACTION: state.tasks, HABIT: state.habits, QUEST: state.quests, PROJECT: state.projects, DRAFT: state.drafts }[entityType];
      if (!entity?.id || !items.some(item => item.id === entity.id)) throw new Error('Creation not confirmed');
      setCreatedEntity(entity);
      setShowSuccess(true);
    } catch {
      submitted.current = false;
      setCreationError('Não foi possível confirmar a criação. Seus dados continuam preenchidos. Confira a lista de destino antes de tentar novamente.');
    }
  };

  /** A step that leaves the screen (forward or back) stops a pending suggestion and drops a stale error, as the old step buttons did. */
  const sairDaEtapa = () => { cancelSuggestion(); setCreationError(''); };

  const mudar = (etapa: number, oQue: string) => (
    <button type="button" className="ds-elo inv-mudar" onClick={() => irParaEtapa.current?.(etapa)}>Mudar<span className="sr-only"> {oQue}</span></button>
  );

  const tempoPronto = hasEffort ? `${EFFORT_LABELS[effortLevel].label} · ${rotuloDeTempo(plannedTime)}` : '';
  const resumo = [name, selectedType.name, isDraft ? '' : nomeDaArea, tempoPronto].filter(Boolean).join(' · ');

  const passoEscolher = (
    <>
      <BotaoDeExemplos aoCriar={aoEscolherExemplo} />
      <InvocationChoices value={entityType} onChange={setEntityType} />
      <PassoDaInvocacao aoSair={sairDaEtapa} />
    </>
  );

  const detalhesVisiveis = showDetails || isDraft || description.trim() !== '';
  const passoForma = (
    <>
      {isDraft && (
        <section aria-labelledby="draft-ai-heading" className="invocation-ai">
          <div className="ds-secao" data-nivel="2"><h3 id="draft-ai-heading">Ajuda para escrever</h3></div>
          <p className="ds-nota">Descreva sua ideia para receber um título e uma descrição. Você revisa antes de salvar.</p>
          <label className="ds-campo" htmlFor="draft-ai-message"><span>Sua ideia</span>
          <textarea id="draft-ai-message" name="draftIdea" autoComplete="off" value={aiMessage} maxLength={2000} disabled={aiBusy}
            onChange={e => setAiMessage(e.target.value)} placeholder="Ex.: organizar meus materiais de estudo" /></label>
          <label className="invocation-consent">
            <input type="checkbox" checked={aiConsent} disabled={aiBusy}
              onChange={e => setAiConsent(e.target.checked)} />
            <span>Autorizo enviar apenas este texto à Cloudflare para gerar a sugestão.</span>
          </label>
          {!isSupabaseAuthEnabled && <p className="ds-nota">A IA precisa de uma conta conectada. Preencha o rascunho abaixo manualmente.</p>}
          <button type="button" onClick={requestSuggestion}
            disabled={aiBusy || !aiConsent || !aiMessage.trim() || !isSupabaseAuthEnabled}
            className="ds-botao" data-tipo="secundario">
            {aiBusy ? 'Gerando sugestão…' : 'Sugerir título e descrição'}
          </button>
          {aiBusy && <button type="button" onClick={cancelSuggestion} className="ds-botao" data-tipo="fantasma">Cancelar sugestão</button>}
          <p role="status" aria-live="polite" className="ds-nota">{aiStatus}</p>
        </section>
      )}

      <label className="cr-campo" htmlFor="invocar-title">
        <span className="sr-only">Nome</span>
        <input id="invocar-title" placeholder={INVOCATION_PLACEHOLDERS[entityType]} value={title} disabled={aiBusy} enterKeyHint="next"
          onChange={(e) => setTitle(e.target.value)} />
      </label>

      {detalhesVisiveis ? (
        <label className="ds-campo inv-detalhes-campo" htmlFor="invocar-description">
          <span>Descrição (opcional)</span>
          <textarea id="invocar-description" placeholder="Detalhes adicionais..." value={description} disabled={aiBusy}
            onChange={(e) => setDescription(e.target.value)} />
        </label>
      ) : (
        <button type="button" className="ds-elo inv-detalhes" aria-expanded="false" onClick={() => setShowDetails(true)}>
          <ArcaneIcon name="criar" size={17} />Acrescentar detalhes
        </button>
      )}

      {!isDraft && (
        <CycleCategoryPicker rotulo={`Em que área entra ${selectedType.name === 'Encargo' ? 'este encargo' : selectedType.name === 'Ciclo' ? 'este ciclo' : selectedType.name === 'Jornada' ? 'esta jornada' : 'esta grande obra'}?`}
          areas={todasAsAreas} areaId={areaChosen?.id ?? null}
          onArea={(area) => { setSelectedArea(area ? area.id : 'none'); setSelectedSubarea(null); }}
          subareas={subareasDaEscolhida} subareaId={subareaChosen?.id ?? null} onSubarea={(sub) => setSelectedSubarea(sub?.id ?? null)} />
      )}
      <PassoDaInvocacao aoSair={sairDaEtapa} />
    </>
  );

  const dataLabel = entityType === 'ACTION' ? 'Prazo (opcional)' : 'Data limite (opcional)';
  const passoRevisar = (
    <>
      {preenchimento && (
        <p className="ds-nota inv-do-exemplo">Preenchido pelo exemplo: {preenchimento.exemplo.comoFica} Confira e toque em Invocar. <BotaoDeExemplos rotulo="Ver outros exemplos" aoCriar={aoEscolherExemplo} /></p>
      )}
      {hasEffort && (
        <>
          <h4 className="cr-subtitulo">Quanto vale?</h4>
          <CartoesDeValor rotulo="Nível de esforço" valor={effortLevel} onChange={setEffortLevel}
            opcoes={[1, 2, 3, 4, 5].map(level => ({ valor: level, nome: EFFORT_LABELS[level].label, dica: `×${String(EFFORT_MULTIPLIERS[level - 1]).replace('.', ',')}` }))} />
          <p className="ds-nota inv-esforco-nota">{EFFORT_LABELS[effortLevel].label}: {EFFORT_LABELS[effortLevel].description}</p>

          <h4 className="cr-subtitulo">Quanto tempo leva?</h4>
          <ReguaDeTempo rotulo="Tempo estimado, pontos de referência" valor={plannedTime} onChange={setPlannedTime}
            nos={NOS_DE_TEMPO.map(min => ({ valor: min, rotulo: rotuloDeTempo(min), nome: `${min} minutos` }))} />
          <div className="invocation-time">
            <label htmlFor="invocar-time" className="invocation-label">Ajuste fino, de 5 em 5 minutos</label>
            <input id="invocar-time" type="range" aria-valuetext={`${plannedTime} minutos`} value={plannedTime}
              onChange={event => setPlannedTime(Number(event.target.value))} min={5} max={120} step={5} className="invocation-time-range" />
            <output htmlFor="invocar-time" className="invocation-time-value">{rotuloDeTempo(plannedTime)}</output>
          </div>
        </>
      )}

      {/* Recurrence for Habits */}
      {entityType === 'HABIT' && <RecurrenceEditor comPeriodo value={schedule} onChange={setSchedule} />}
      {entityType === 'HABIT' && <p className="ds-nota inv-troca">Feito uma vez só, mesmo com prazo de semana ou mês? Isso é um encargo. <button type="button" className="ds-elo" onClick={() => setEntityType('ACTION')}>Trocar para Encargo</button></p>}

      {/* Due date for Rituals, Quests and Projects */}
      {entityType === 'ACTION' && <PrazoDoEncargo idDoDia="invocar-due" rotulo={dataLabel} value={{ scope: dueScope, date: dueDate }} onChange={next => { setDueScope(next.scope); setDueDate(next.date); }} />}
      {entityType === 'ACTION' && <p className="ds-nota inv-troca">Vai se repetir, como 3 vezes por semana? Isso é um ciclo. <button type="button" className="ds-elo" onClick={() => setEntityType('HABIT')}>Trocar para Ciclo</button></p>}
      {(entityType === 'QUEST' || entityType === 'PROJECT') && (
        <label className="ds-campo" htmlFor="invocar-due">
          <span>{dataLabel}</span>
          <CampoDeData id="invocar-due" rotulo={dataLabel} value={dueDate} onChange={setDueDate} />
        </label>
      )}

      {/* Reward for Quests and Projects */}
      {(entityType === 'QUEST' || entityType === 'PROJECT') && (
        <label className="ds-campo" htmlFor="invocar-reward">
          <span>Recompensa (opcional)</span>
          <input id="invocar-reward" placeholder="Ex: Um dia de descanso..." value={reward} onChange={(e) => setReward(e.target.value)} />
        </label>
      )}

      {(entityType === 'ACTION' || entityType === 'HABIT') && <CampoDaIntencao intencao={intencao} />}

      {/* The parchment: what is about to be invoked, with a way back to each part */}
      <section className="cr-pergaminho" aria-labelledby="invocation-review-heading" data-element={elementoVisivel ?? undefined}>
        <i aria-hidden="true" /><i aria-hidden="true" /><i aria-hidden="true" /><i aria-hidden="true" />
        <h3 id="invocation-review-heading">Sua invocação</h3>
        <ul className="inv-linhas">
          <li>
            <span className="inv-linha-glifo" aria-hidden="true"><ArcaneIcon name={selectedType.icon} size={18} /></span>
            <span className="inv-linha-texto"><small>Tipo</small><strong>{selectedType.name}</strong></span>
            {mudar(0, 'o tipo')}
          </li>
          <li>
            <span className="inv-linha-glifo" aria-hidden="true"><ArcaneIcon name="forja" size={18} /></span>
            <span className="inv-linha-texto"><small>Nome</small><strong data-bloco="">{name}</strong></span>
            {mudar(1, 'o nome')}
          </li>
          {isDraft && (
            <li>
              <span className="inv-linha-glifo" aria-hidden="true"><ArcaneIcon name="grimorio" size={18} /></span>
              <span className="inv-linha-texto"><small>Descrição</small><strong data-bloco="" data-suave={description.trim() ? undefined : ''}>{description.trim() || 'Sem descrição.'}</strong></span>
              {mudar(1, 'a descrição')}
            </li>
          )}
          {!isDraft && description.trim() && (
            <li>
              <span className="inv-linha-glifo" aria-hidden="true"><ArcaneIcon name="grimorio" size={18} /></span>
              <span className="inv-linha-texto"><small>Descrição</small><strong data-bloco="">{description.trim()}</strong></span>
              {mudar(1, 'a descrição')}
            </li>
          )}
          {!isDraft && (
            <>
              <li>
                <span className="inv-linha-glifo" aria-hidden="true"><ArcaneIcon name={areaChosen ? areaChosen.elementId : 'grimorio'} size={18} /></span>
                <span className="inv-linha-texto"><small>Área</small><strong data-suave={areaChosen ? undefined : ''}>{areaChosen ? nomeDaArea : 'Sem área (dá para escolher depois)'}</strong></span>
                {mudar(1, 'a área')}
              </li>
              <li>
                <span className="inv-linha-glifo" aria-hidden="true"><ArcaneIcon name="conquista" size={18} /></span>
                <span className="inv-linha-texto"><small>Pontos</small><strong data-ouro="">{pontosDaInvocacao(entityType, effortLevel)}</strong></span>
              </li>
            </>
          )}
        </ul>
        {isDraft && <p className="ds-nota">Nada foi salvo. Confirme em Invocar para salvar este rascunho ou volte para editar.</p>}
      </section>
      <PassoDaInvocacao aoSair={sairDaEtapa} />
    </>
  );

  const etapas: Etapa[] = [
    {
      id: 'escolher', rotulo: 'Escolher', pergunta: 'O que deseja invocar?', pronta: true, elemento: null,
      conteudo: passoEscolher, rodape: 'Na dúvida: feito uma vez só é Encargo; o que se repete é Ciclo.',
    },
    {
      id: 'forma', rotulo: 'Dar forma', pergunta: 'Dê forma à sua intenção', apoio: `${selectedType.name}: comece pelo nome e acrescente o que fizer sentido.`, pronta: Boolean(name) && !aiBusy,
      conteudo: passoForma, rodape: name ? `${name} · ${selectedType.name}` : 'Dê um nome para continuar',
    },
    {
      id: 'revisar', rotulo: 'Revisar', pergunta: 'Revise sua invocação', apoio: 'Ajuste os detalhes. O item será salvo ao confirmar.', pronta: Boolean(name),
      conteudo: passoRevisar,
      rodape: ({ ir }) => { irParaEtapa.current = ir; return resumo; },
    },
  ];

  return (
    <AppLayout showBackButton title="Invocar">
      <div className="invocar-pagina elemental-system invocation">
        <h1 className="sr-only">Invocar</h1>
        {showSuccess && createdEntity
          ? <CreationResult type={entityType} title={createdEntity.title} elemento={elementoVisivel} />
          : <FolhaDeCriacao key={vezDoExemplo} tipo="invocar" modo="pagina" etapaInicial={preenchimento ? 2 : etapaInicial} rotuloDosPassos="Etapas da invocação" etapas={etapas} elemento={elementoVisivel}
              cabeca={{ nome: name || selectedType.name, meta: name ? selectedType.name : 'Criar encargo, ciclo ou trilha' }}
              resumo={resumo} acaoFinal="Invocar" rotuloContinuar={passo => (passo === 0 ? `Continuar com ${selectedType.name}` : 'Continuar')}
              onConcluir={handleSubmit} onCancelar={() => navigate('/santuario')}
              erro={creationError ? <p role="alert" className="invocation-erro">{creationError}</p> : null} />}
      </div>
    </AppLayout>
  );
}
