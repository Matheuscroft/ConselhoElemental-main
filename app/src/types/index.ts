// ============================================
// CONSELHO ELEMENTAL - TIPOS TYPESCRIPT
// ============================================

// ============================================
// ELEMENTOS
// ============================================
export type ElementId = 'terra' | 'fogo' | 'agua' | 'ar';

export interface Element {
  id: ElementId;
  name: string;
  nameEn: string;
  icon: string;
  color: string;
  glow: string;
  lightColor: string;
  domain: string;
  description: string;
}

// ============================================
// ÁREAS
// ============================================
export interface Area {
  id: string;
  name: string;
  description: string;
  elementId: ElementId;
  color: string;
  parentId: string | null;
  subareas: Area[];
  isUserSelected: boolean;
  isCustom: boolean;
}

// ============================================
// TIPOS DE LIFECYCLE
// ============================================
export type LifecycleType = 'ACTION' | 'HABIT' | 'QUEST' | 'PROJECT' | 'MISSION' | 'DRAFT';
export type ActionLifecycleType = 'ACTION' | 'HABIT';
export type MasteryTitle = 'Iniciado' | 'Aprendiz' | 'Adepto' | 'Especialista' | 'Mestre' | 'Grão-Mestre' | 'Ancião' | 'Lenda';

// ============================================
// TIPOS SEMÂNTICOS DE ITENS
// ============================================
export type SemanticType = 'VALUABLE' | 'VALUELESS' | 'NOTE' | 'valuable' | 'structural' | 'text';
export type LegacySemanticType = 'valuable' | 'structural' | 'text';

// ============================================
// STATUS
// ============================================
export type Status = 'active' | 'completed' | 'archived';

// ============================================
// ITEM BASE (para hierarquia)
// ============================================
export interface BaseItem {
  id: string;
  title: string;
  description?: string;
  isCompleted: boolean;
  createdAt: Date;
  updatedAt: Date;
  
  // Hierarquia
  parentId: string | null;
  
  // Agregação
  isAggregator: boolean;
  aggregatedScore: number;

  /** Clareza do Ar: paid when a Forja draft became this item (from 01/12/2026). */
  clarityBonus?: { amount: number; draftId: string; at: string };
}

export type RecurrenceType = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY' | 'INTERVAL' | 'PERIOD';
/** A week (Monday to Sunday, fixed), a calendar month or a calendar year (ADR-009). */
export type PeriodScope = 'week' | 'month' | 'year';
/** Months are 1–12. Missing fields are retained for legacy, unconfigured schedules. */
export interface RecurrenceConfig {
  daysOfWeek?: number[];
  daysOfMonth?: number[];
  month?: number;
  day?: number;
  /** `INTERVAL` only: repeats every N days (2–365), counted from `anchor`. */
  everyDays?: number;
  /** `INTERVAL` only: reference day YYYY-MM-DD that starts the count; editing the start date does not shift it. */
  anchor?: string;
  /**
   * `DAILY` e `WEEKLY`: dias seguidos com e dias seguidos sem (Botica: 21 com, 7 sem), sempre os dois juntos, contados de
   * `restAnchor` (YYYY-MM-DD, o primeiro dia de uma leva; sem ela, o início). Dia de pausa não é dia do ciclo.
   */
  onDays?: number;
  restDays?: number;
  restAnchor?: string;
  /** Inclusive local date, YYYY-MM-DD; absent means no end date. */
  until?: string;
  /** Optional time of day, local HH:MM (24 h). Only orders and groups the routine; it never changes when a cycle is due. */
  time?: string;
  /** Optional part of the day for a cycle with no exact time. A valid `time` decides the part by itself. */
  period?: DayPeriod;
  /** `PERIOD` only (ADR-009): once per week, month or year, on any day. */
  per?: PeriodScope;
  /** `PERIOD` only, optional window inside the period: day of the month (month) or month 1–12 (year), inclusive. */
  windowFrom?: number;
  windowTo?: number;
  /** `PERIOD` only: how many different days inside the window (3× por semana); 1 when absent. */
  times?: number;
  /**
   * `INTERVAL` only (ADR-009): count the N days from the last time it was done, not from `anchor` (the
   * creatina that lasts 30 days). Never "of a day": it waits in the list until done, outside the Harmonia.
   */
  fromLast?: boolean;
  /**
   * Só com `fromLast`: um dia em que o ciclo já deve aparecer, mesmo antes de "última vez + N" (Morada: o cuidado que venceu
   * pelo uso, em km ou horas). Vale só depois da última conclusão; passou a conclusão, o prazo volta a ser o de N dias.
   */
  dueBy?: string;
}
export type DayPeriod = 'madrugada' | 'manha' | 'tarde' | 'noite';

// ============================================
// ACTION: linha raiz ou descendente da tabela actions, ligada por parentId.
export interface Action extends BaseItem {
  /** Order among the siblings (`sort_order` in the model; one field since D.3 part 4, 04/12/2026). */
  sortOrder: number;
  /** Optional local date YYYY-MM-DD, independent of creation time and device time zone. */
  dueDate?: string | null;
  /** Encargo with a period deadline (ADR-009): `dueDate` is the last day of that week, month or year. Absent: a day. */
  dueScope?: PeriodScope | null;
  /** Clareza do Planejamento (ADR-009): when the encargo first got a future day or a period, and the Ar it paid (0 past the weekly cap). */
  planningBonus?: { amount: number; at: string; ruleset: 'air-planning-v1' };
  /** Native module that owns the item; `modulo_hidratacao` items follow the ordinary cycle rules. */
  sourceModule?: 'modulo_treino' | 'modulo_hidratacao' | 'modulo_botica' | 'modulo_leitura' | 'modulo_mare' | 'modulo_oficio' | 'modulo_sono' | 'modulo_sonhos' | 'modulo_alimentacao' | 'modulo_idiomas' | 'modulo_atelie' | 'modulo_cofre' | 'modulo_liceu' | 'modulo_lacos' | 'modulo_enfermaria' | 'modulo_morada' | 'modulo_espelho' | 'modulo_arcadia' | 'modulo_listas' | 'modulo_jardim' | 'modulo_bestiario' | 'modulo_altar' | 'modulo_comunidade' | 'modulo_carreira' | 'modulo_negocio';
  /** Liceu encargos (ADR-018): the kind and the subject's theme at the time, for the 70/30 split. */
  liceu?: import('@/lib/liceu/registros').EncargoDoLiceu;
  sourceRefId?: string;
  type: 'TASK' | 'HABIT' | 'TASK_ITEM';
  lifecycleType: ActionLifecycleType | null;
  semanticType: SemanticType | LegacySemanticType | null;
  parentId: string | null;
  baseValue: number | null;
  effortLevel: number | null;
  plannedTimeMinutes: number | null;
  actualTimeMinutes: number | null;
  completedScore?: number | null;
  /** What a completed valuable leaf paid. `points` (1:1, from 01/12/2026) and `fireSpark` are absent on older receipts. */
  completionXp?: { amount: number; elementId: ElementId; /** Liceu encargos: the 70/30 split of `amount`. */ xpShares?: { areaId: string; subareaId: string | null; elementId: ElementId; xp: number }[]; ruleset: 'ritual-leaf-xp-v1'; points?: number; fireSpark?: number; /** Clareza do Planejamento: Ar for doing what was planned ahead (ADR-009). */ airPlan?: number; /** Done while the encargo had no area (Matheus, 10/12/2026): its points wait, in no element, until it gets one; `elementId` is not used then. */ guardado?: boolean };
  completedAt?: Date | null;
  areaSecondaryId1: string | null;
  areaSecondaryId2: string | null;
  subareaSecondaryId1: string | null;
  subareaSecondaryId2: string | null;
  elementId: ElementId;
  isInProgress: boolean;
  elapsedSeconds: number;
  lastStartedAt: Date | null;
  isExpanded: boolean;
  recurrenceType?: RecurrenceType;
  recurrenceConfig?: RecurrenceConfig;
  completions?: HabitCompletion[];
  dailyTracking?: HabitDailyTracking;
  dailyEntries?: HabitDailyEntry[];
  controlledBySequenceId?: string | null;
  /** The area: `null` (or 'sem-categoria' on a ciclo) when it has none. */
  areaId?: string | null;
  subareaId?: string | null;
  /** The steps, as the screens use them; saved flat with `parentId` (D.3 part 2). */
  childItems?: TaskItem[];
  areaTertiaryId1?: string | null;
  areaTertiaryId2?: string | null;
  subareaTertiaryId1?: string | null;
  subareaTertiaryId2?: string | null;
  plannedPoints?: number;
  streak?: number;
  longestStreak?: number;
  lastCompletedAt?: Date | null;
  /** The steps of a ciclo, as the screens use them; saved flat with `parentId` (D.3 part 2). */
  childHabits?: Habit[];
}

/** @deprecated View legado temporário; não corresponde a tabela ou entidade de domínio separada. */
export interface TaskItem extends Action {
  type: 'TASK_ITEM';
  lifecycleType: null;
  semanticType: SemanticType | LegacySemanticType;
  taskId: string;
  childItems: TaskItem[];
}


export interface Task extends Action {
  type: 'TASK';
  lifecycleType: 'ACTION';
  semanticType: null;
  childItems: TaskItem[];
}

/** Optional quantitative diary; entries do not award points or complete the habit. */
export interface HabitDailyTracking { target: number; step: number; unit: string }
export interface HabitDailyEntry { id: string; dateKey: string; quantity: number; unit: string; recordedAt: string; /** Recipiente da Hidratação usado neste registro. */ vesselId?: string; /** Hidratação: bebida que não é água pura, modo de servir e o volume bebido (quantity é o que conta para a meta). */ drinkId?: string; drinkMode?: string; drinkVolumeMl?: number; /** Botica: a dose (horário do item) a que este registro pertence, e a quantidade tomada, para o estoque. */ doseId?: string; amount?: number; /** Hidratação: lançado ao marcar o ciclo (o que faltava para a meta); desmarcar apaga, e não conta no aviso de excesso. */ fromCheck?: boolean; /** Hidratação: a meta do dia deste registro, em ml, para o histórico comparar cada dia com a meta que valia nele. */ target?: number }

/** @deprecated View legado temporário; Habit canônico é uma Action com lifecycleType HABIT. */
export interface Habit extends Action {
  type: 'HABIT';
  lifecycleType: 'HABIT';
  semanticType: SemanticType | LegacySemanticType | null;
  areaId: string;
  plannedTimeMinutes: number;
  plannedPoints: number;
  recurrenceType: RecurrenceType;
  recurrenceConfig: RecurrenceConfig;
  streak: number;
  longestStreak: number;
  lastCompletedAt: Date | null;
  completions: HabitCompletion[];
  childHabits: Habit[];
  /** Campos mantidos para leituras do estado local e views anteriores durante a migração. */
  startDate?: Date;
  semanticValueBackup?: { plannedPoints: number; plannedTimeMinutes: number } | null;
  semanticStructuralBackup?: { plannedPoints: number; plannedTimeMinutes: number } | null;
}

// SEQUENCIA DE CICLOS
// ============================================
export type SequenceStatus = 'PLANNING' | 'ACTIVE' | 'PAUSED';
export interface CycleSequence {
  /** Date of explicit cursor selection; skipping never changes completion history. */
  cursorDate?: Date;
  /**
   * One state (04/12/2026, Matheus: "vale unificar da melhor maneira"): `ACTIVE` runs and counts on
   * the agenda; `PAUSED` was turned off in Ciclos; `PLANNING` was made in Treinos and not put in
   * Ciclos yet. Replaces `isActive`.
   */
  status: SequenceStatus;
  memberRestriction?: 'ANY' | 'WORKOUT';
  templateIds?: string[];
  sourceModule?: 'modulo_treino';
  sourceRefId?: string;
  description?: string;
  id: string;
  name: string;
  displayOrder: number;
  recurrenceType: RecurrenceType;
  recurrenceConfig: RecurrenceConfig;
  currentPosition: number;
  lastCompletedDate: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export type CommitmentRecurrence = 'ONCE' | 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';

export interface Commitment {
  id: string;
  title: string;
  date: Date;
  recurrence: CommitmentRecurrence;
  untilDate?: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface SequenceMembership {
  id: string;
  sequenceId: string;
  habitId: string;
  position: number;
  addedAt: Date;
}

// ============================================
// COMPLETION DE HÁBITO
// ============================================
export interface HabitCompletion {
  id: string;
  habitId: string;
  completionDate: Date;
  /** Calendar day (YYYY-MM-DD) it counts for, as chosen on the device that completed it. Absent on older completions. */
  dateKey?: string;
  timeSpentMinutes: number;
  scoreEarned: number;
  /** Actual XP credited by this receipt. Absent on historical, unreconciled completions. */
  xpAwarded?: number;
  xpElementId?: ElementId;
  xpRuleset?: 'cycle-xp-v1' | 'oficio-v1' | 'liceu-v1' | 'atelie-v1' | 'morada-v1' | 'jardim-v1' | 'altar-v1';
  /** Liceu only (ADR-018): what the day was made of, by class or by subject. */
  liceu?: import('@/lib/liceu/registros').ConclusaoDoLiceu;
  /** Ateliê only (ADR-022): what the day was made of, by session type. */
  atelie?: import('@/lib/atelie/registros').ConclusaoDoAtelie;
  /** Morada only (ADR-026): the list and the cleanings that made the day. */
  morada?: import('@/lib/morada/registros').ConclusaoDaMorada;
  /** Cycles with two or three areas (08/12/2026): each area's part of `xpAwarded`, the primary first. Absent with one area. */
  xpShares?: { areaId: string; subareaId: string | null; elementId: ElementId; xp: number }[];
  /** Reading cycle only (ADR-006): the book of that day and, if informed, page and focus. Never scored. */
  leitura?: import('@/lib/leitura/livros').LeituraDaSessao;
  /** Idiomas only (ADR-012): the language of that day and, if informed, topic, skills and source. Never scored. */
  estudo?: import('@/lib/idiomas/idiomas').EstudoDaSessao;
  /** Ofício only (ADR-008): the minutes and version that paid the day, and the self-rating. Never changes points. */
  oficio?: import('@/lib/oficio/jornada').ConclusaoDoOficio;
  /** Faísca de Fogo paid with this completion (from 01/12/2026). */
  fireSpark?: number;
  /**
   * Cofre only (ADR-016): which due date this completion paid (`2026-12`, `2026`, or the day for a weekly bill). It counts
   * for that period, not for the day it was marked, so a bill due on the 3rd can be paid on the 28th of the month before.
   */
  contaPeriodo?: string;
  /** Done while the ciclo had no area (Matheus, 10/12/2026): its points wait, in no element, until the ciclo gets one. */
  xpGuardado?: boolean;
  plannedScoreAtCompletion?: number;
  executedScore?: number;
  actualEffortLevel?: number;
  presenceBonusApplied?: number;
  timeMultiplierApplied?: number;
  formulaVersion?: string;
  startedAtCycleSeconds?: number;
  endedAtCycleSeconds?: number;
  /** Seconds measured by the timer (07/12/2026). Absent when the time came from the planned value or none. Feeds the average only. */
  timedSeconds?: number;
}

// ============================================
// MISSÃO (fase de projeto)
// ============================================
export interface Mission extends BaseItem {
  children: string[];
  type: 'MISSION';
  lifecycleType: 'MISSION';
  projectId: string;
  
  // Elemento e Área (herdados do projeto)
  elementId: ElementId;
  areaId: string;
  
  // Status - missões usam isCompleted
  status: 'active' | 'completed';
  
  // Progresso
  progress: number;
  
  // Conteúdo
  tasks: Task[];
  habits: Habit[];
  
  // Data limite opcional
  dueDate: Date | null;
}

// ============================================
// QUEST / JORNADA
// ============================================
export interface Quest extends BaseItem {
  children: string[];
  type: 'QUEST';
  lifecycleType: 'QUEST';
  
  // Elemento e Área
  elementId: ElementId;
  areaId: string;
  
  // Status
  status: 'active' | 'completed';
  
  // Progresso
  progress: number;
  
  // Conteúdo (ordenado)
  tasks: Task[];
  habits: Habit[];
  itemOrder: string[]; // IDs na ordem de exibição
  
  // Data limite opcional
  dueDate: Date | null;
  
  // Recompensa
  reward?: string;
  xpBonus: number;
  /** False when the bonus was set on purpose (even to 0). Otherwise a zero bonus means "not set": finishing pays the trail's default bonus. */
  bonusAutomatico?: boolean;
  completionBonus?: AchievementBonus;
  /** Fundação da Terra (obra) or Conquista da Água (jornada), paid once (from 01/12/2026). */
  resonanceBonus?: ResonanceBonus;
  /** Set on the first payment and kept on reopening, so concluding again never pays twice. */
  resonanceClaimedAt?: string;
}

export interface ResonanceBonus {
  id: string;
  amount: number;
  elementId: ElementId;
  /** What was executed inside the goal when it was concluded (its encargos and ciclos, with their Faíscas). */
  basis: number;
  completedAt: string;
  ruleset: 'goal-resonance-v1';
}

export interface AchievementBonus {
  id: string;
  amount: number;
  elementId: ElementId;
  completedAt: string;
  ruleset: 'achievement-bonus-v1';
}

// ============================================
// PROJETO / GRANDE OBRA
// ============================================
export interface Project extends BaseItem {
  children: string[];
  type: 'PROJECT';
  lifecycleType: 'PROJECT';
  
  // Elemento e Área
  elementId: ElementId;
  areaId: string;
  
  // Status
  status: Status;
  
  // Progresso
  progress: number;
  
  // Conteúdo
  missions: Mission[];
  quests: Quest[];
  tasks: Task[];
  habits: Habit[];
  
  // Data limite opcional
  dueDate: Date | null;
  
  // Recompensa
  reward?: string;
  xpBonus: number;
  /** False when the bonus was set on purpose (even to 0). Otherwise a zero bonus means "not set": finishing pays the trail's default bonus. */
  bonusAutomatico?: boolean;
  completionBonus?: AchievementBonus;
  /** Fundação da Terra (obra) or Conquista da Água (jornada), paid once (from 01/12/2026). */
  resonanceBonus?: ResonanceBonus;
  /** Set on the first payment and kept on reopening, so concluding again never pays twice. */
  resonanceClaimedAt?: string;
}

// ============================================
// RAScUNHO / FORJA
// ============================================
export interface Draft {
  id: string;
  title: string;
  notes?: string;
  createdAt: Date;
  
  // Para triagem posterior
  suggestedType?: LifecycleType;
  suggestedElementId?: ElementId;
}

// ============================================
// LOG DE EXECUÇÃO
// ============================================
export interface ExecutionLog {
  rotationBefore?: { id: string; currentPosition: number; lastCompletedDate: Date | null; cursorDate?: Date };
  durationSource?: 'MEASURED' | 'DECLARED_PLANNED' | 'ESTIMATED_ACTIVE' | 'MIXED_ACTIVE';
  sourceModule?: 'modulo_treino';
  sourceRefId?: string;
  baseValue?: number;
  rawValue?: number;
  effortCap?: number;
  pranaDeltaApplied?: number;
  ruleVersion?: string;
  /** Faísca de Fogo paid with this execution (from 01/12/2026). */
  fireSpark?: number;
  /** Luta praticada com o elemento (ADR-031): as partes de `executedValue`, a Terra primeiro. Ausente: tudo Terra. */
  elementShares?: import('@/lib/altar/lutas').ParteDoTreino[];
  id: string;
  subjectId: string; // UUID v4; persisted as subject_id
  subjectType: LifecycleType; // persisted as subject_type
  timestamp: Date;
  actualTimeMinutes: number;
  actualEffortLevel: number;
  completedItemIds: string[];
  executedValue: number;
  fullCompletion: boolean;
  bonusApplied: number;
}

// ============================================
// USUÁRIO
// ============================================
export interface User {
  /** Optional local alert metadata; retained by the existing full-progress archive. */
  reminderState?: import('@/lib/reminders/profile-reminders').ProfileReminders;
  /** Each past day closed with what was due (Harmonia do dia and milestones are read from them). */
  dayCloses?: import('@/lib/domain/day-close').DayClose[];
  /** O que itens apagados já tinham pago (src/lib/domain/preservados.ts). */
  pontosPreservados?: import('@/lib/domain/preservados').Preservado[];
  /** Energia canônica; perfis anteriores iniciam em 100 ao primeiro despacho. */
  pranaLevel?: number;
  /** Módulo de Hidratação: recipientes, perfil da meta e o ciclo do módulo. */
  hydration?: import('@/lib/hidratacao/meta').HydrationSettings;
  /** Módulo Botica: itens, compras, usos avulsos e pulos. As doses tomadas ficam no ciclo de cada item. */
  botica?: import('@/lib/botica/itens').BoticaSettings;
  /** Módulo Repouso (ADR-010): meta de sono e data de nascimento. */
  repouso?: import('@/lib/repouso/noites').RepousoSettings;
  /** Astrolábio (ADR-013): hora e cidade de nascimento. Dado sensível; o mapa calculado não é guardado. */
  astrologia?: import('@/lib/astrologia/nascimento').AstrologiaSettings;
  /** Módulo Alimentação (ADR-011): perfil de meta, refeições e favoritos. */
  alimentacao?: import('@/lib/alimentacao/dia').AlimentacaoSettings;
  /** Painel do Santuário: quais cartões aparecem, em que ordem e de que tamanho. */
  painelSantuario?: import('@/lib/santuario/painel').PainelSantuario;
  /** Recados do Santuário (ADR-023): o que foi dispensado e até quando, os módulos desligados e se os nomes aparecem. Leia com lerRecados. */
  recados?: import('@/lib/recados/tipos').RecadosGravados;
  /** Quantos livros a pessoa quer terminar por ano (módulo de Leitura). */
  metaDeLivros?: number;
  id: string;
  name: string;
  avatar: string;
  /** The mage's appearance (cosmetic only); read it with lerPersonagem. Absent until the character is created. */
  personagem?: import('@/lib/personagem/personagem').Personagem;
  xp_fire: number;
  xp_earth: number;
  xp_water: number;
  xp_air: number;
  /** Campos derivados antigos; novos fluxos devem usar getLevelProgress(). */
  level?: number;
  experience?: number;
  experienceToNextLevel?: number;
  totalScore: number;
  streak: number;
  longestStreak: number;
  joinedAt: Date;
}

// ============================================
// PONTUAÇÃO POR ELEMENTO
// ============================================
export interface ElementScore {
  elementId: ElementId;
  score: number;
  percentage: number;
  taskCount: number;
  habitCount: number;
}

// ============================================
// PONTUAÇÃO POR ÁREA
// ============================================
export interface AreaScore {
  areaId: string;
  score: number;
  taskCount: number;
  habitCount: number;
}

// ============================================
// ESTADO DO TIMER
// ============================================
export interface TimerState {
  entityId: string | null;
  entityType: 'TASK' | 'HABIT' | null;
  isRunning: boolean;
  elapsedSeconds: number;
  startedAt: Date | null;
  /** Local selected day; operational timer metadata, excluded from backups. */
  activityDate?: string;
}

// ============================================
// NAVEGAÇÃO
// ============================================
export interface NavItem {
  icon: string;
  label: string;
  route: string;
  isAction?: boolean;
}

// ============================================
// FILTROS
// ============================================
export interface TaskFilters {
  elementId?: ElementId;
  areaId?: string;
  status?: 'pending' | 'completed' | 'all';
  search?: string;
}

// ============================================
// ONBOARDING
// ============================================
export interface OnboardingState {
  step: number;
  avatar: string;
  isComplete: boolean;
}

// ============================================
// CARD DO DIA (Ciclos)
// ============================================
export interface DayCard {
  date: Date;
  dayOfWeek: string;
  moonPhase: string;
  season: string;
  habits: Habit[];
  completedHabitIds: string[];
}

// ============================================
// TIPO UNION PARA ENTIDADES
// ============================================
export type Entity = Task | Habit | Mission | Quest | Project | Draft;

// ============================================
// TIPO PARA CRIAÇÃO RÁPIDA
// ============================================
export interface QuickCreateInput {
  title: string;
  type: 'ACTION' | 'HABIT' | 'DRAFT';
}
