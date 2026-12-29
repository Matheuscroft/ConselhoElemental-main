/** The main store: its state and actions (`useAppStore` in `src/stores/appStore.ts`). */
import type { EntradaDeItem, EntradaDeLancamento as EntradaDoCofre } from '@/lib/cofre/itens';
import type { ItemDoCofre, Lancamento as LancamentoDoCofre } from '@/lib/cofre/tipos';
import type { ProfileReminders, ReminderMutation } from '@/lib/reminders/profile-reminders';
import type { PropostaDoRascunho } from '@/components/criacao/exemplos-de-criacao';
import type { EntradaIdioma, EstadoDoTopico, Fonte, Habilidade, Idioma, Marca } from '@/lib/idiomas/idiomas';
import type { NivelamentoEmCurso, NivelamentoFeito } from '@/lib/idiomas/nivelamento';
import type { EntradaDeProva } from '@/lib/idiomas/conveniencia';
import type { Trilha } from '@/lib/idiomas/mapa';
import type { NotaDoCeu } from '@/lib/astrologia/diario';
import type { Pessoa } from '@/lib/astrologia/relacoes';
import type { Gesto, Leitura } from '@/lib/oraculo/leitura';
import type { NotaDaCarta } from '@/lib/oraculo/notas';
import type { TiragemPropria } from '@/lib/oraculo/tiragens-proprias';
import type { CuidadoDoBaralho } from '@/lib/oraculo/cuidado';
import type { EstudoDaCarta } from '@/lib/oraculo/estudo';
import type { MeuBaralho } from '@/lib/oraculo/meus-baralhos';
import type { ChakraId } from '@/lib/chakras/chakras';
import type { LeituraDosChakras } from '@/lib/chakras/leitura';
import type { PraticaDosChakras } from '@/lib/chakras/praticas';
import type { PlanoDeEstudo } from './idiomas';
import type { Fechamento, MetaDoCeu } from '@/lib/metas-do-ceu/metas';
import type { MomentoId, TipoDeMeta } from '@/lib/metas-do-ceu/periodos';
import type { Ligacao } from '@/lib/metas-do-ceu/contagem';
import type { EntradaLivro, FocoDaLeitura, Livro, PlanoDeLeitura } from '@/lib/leitura/livros';
import type { EntradaMare, RegistroMare } from '@/lib/mare/registros';
import type { EntradaDeSono, RegistroDeSono, RepousoSettings } from '@/lib/repouso/noites';
import type { EntradaDeSonho } from '@/lib/repouso/sonhos';
import type { Alimento, EntradaDeAlimento } from '@/lib/alimentacao/alimentos';
import type { AlimentacaoSettings, Lancamento, Quantidade, Refeicao } from '@/lib/alimentacao/dia';
import type { EntradaDeReceita } from '@/lib/alimentacao/receitas';
import type { Meta } from '@/lib/alimentacao/metas';
import type { Destino } from './alimentacao';
import type { IdDaFamilia, TipoDeCampo } from '@/lib/oficio/campos';
import type { ConclusaoDoOficio, EntradaExcecao, EntradaOficio, Excecao, Oficio, TurnoRegistrado } from '@/lib/oficio/jornada';
import type { BoticaSettings, EntradaItem, ItemBotica } from '@/lib/botica/itens';
import type { HydrationSettings, PerfilHidratacao, Recipiente, TipoRecipiente } from '@/lib/hidratacao/meta';
import type { AchievementKind } from '@/lib/achievement-completion';
import type { NativeActionCompletion } from '@/lib/core/native-action-completion';
import type { Area, Task, Habit, CycleSequence, Commitment, SequenceMembership, Project, Quest, Draft, User, ElementScore, AreaScore, TimerState, ElementId, OnboardingState, HabitDailyTracking, Action, ExecutionLog, TaskItem, Mission } from '@/types';
import type { OutsideAreasEntry } from '@/lib/domain/ledger';
import { LevelingCalculatorService } from '@/services/leveling-calculator';
import type { StoreApi } from 'zustand';

export interface AppState {
  executionLogs: ExecutionLog[];
  completeNativeAction: (input: NativeActionCompletion) => ExecutionLog;
  // ========== HIDRATAÇÃO (src/stores/app/hydration.ts) ==========
  hydrationSettings: () => HydrationSettings;
  ensureHydrationHabit: () => Habit;
  saveHydrationProfile: (perfil: PerfilHidratacao) => void;
  addHydrationVessel: (nome: string, volumeMl: number, tipo: TipoRecipiente) => Recipiente;
  setHydrationVesselArchived: (vesselId: string, arquivado: boolean) => void;
  drinkWater: (vesselId: string, date?: Date) => string;
  drinkBeverage: (drink: { drinkId: string; volumeMl: number; mode: string; vesselId?: string }, date?: Date) => string;
  drinkWaterAmount: (volumeMl: number, date?: Date) => string;
  undoWater: (entryId: string) => void;
  completeHydrationDay: (date: Date, timeSpentMinutes: number, metadata?: { timedSeconds?: number }) => void;
  uncheckHydrationDay: (date: Date) => void;
  // ========== BOTICA (src/stores/app/botica.ts) ==========
  boticaSettings: () => BoticaSettings;
  alinharPontosDaBotica: () => void;
  saveBoticaItem: (entrada: EntradaItem, id?: string) => ItemBotica;
  setBoticaItemArchived: (itemId: string, arquivado: boolean) => void;
  setBoticaItemPaused: (itemId: string, pausar: boolean) => void;
  openBoticaBottle: (itemId: string, date?: Date) => void;
  finishBoticaBottle: (itemId: string, date?: Date) => void;
  undoBoticaBottle: (itemId: string) => void;
  takeBoticaDose: (itemId: string, doseId: string, date?: Date, recordedAt?: Date) => string;
  undoBoticaDose: (itemId: string, doseId: string, date?: Date) => void;
  skipBoticaDose: (itemId: string, doseId: string, date?: Date) => void;
  useBoticaAsNeeded: (itemId: string, dose: number, date?: Date) => string;
  undoBoticaUse: (usoId: string) => void;
  addBoticaPurchase: (itemId: string, quantidade: number, date?: Date, validade?: string) => void;
  adjustBoticaStock: (itemId: string, diferenca: number, date?: Date) => void;
  boticaDateFromKey: (key: string) => Date;
  // ========== CONTAS ==========
  // ========== USUÁRIO ==========
  user: User;
  updateUser: (updates: Partial<User>) => void;
  mutateOccurrenceReminder: (userId: string, revision: number, mutation: ReminderMutation) => ProfileReminders;
  getLevelProgress: () => ReturnType<typeof LevelingCalculatorService.calculateAvatar>;
  getElementLevelProgress: (elementId: ElementId) => ReturnType<typeof LevelingCalculatorService.calculate>;
  getMasteryProgress: () => { avatar: ReturnType<typeof LevelingCalculatorService.calculateAvatar>; terra: ReturnType<typeof LevelingCalculatorService.calculate>; fogo: ReturnType<typeof LevelingCalculatorService.calculate>; agua: ReturnType<typeof LevelingCalculatorService.calculate>; ar: ReturnType<typeof LevelingCalculatorService.calculate> };
  addScore: (amount: number) => void;
  recomputeUserProgress: () => void;
  /** Rebuilds what is derived: `actions`, the copies inside goals (item 11d) and XP from the ledger (item 12). */
  refreshDerived: () => void;
  /** Closes the past days not yet closed, freezing what was due on each (Harmonia and milestones). */
  closePastDays: (now?: Date) => number;
  
  // ========== ONBOARDING ==========
  onboarding: OnboardingState;
  setOnboardingStep: (step: number) => void;
  setAvatar: (avatar: string) => void;
  completeOnboarding: () => void;

  // ========== AREAS CUSTOMIZADAS ==========
  customAreas: Area[];
  addCustomArea: (name: string, elementId: ElementId) => Area;
  customSubareas: Record<string, Area[]>;
  addCustomSubarea: (parentAreaId: string, name: string, elementId: ElementId, color: string) => Area;
  removeCustomSubarea: (parentAreaId: string, subareaId: string) => void;
  
  // ========== TAREFAS (RITUAIS) ==========
  actions: Action[];
  tasks: Task[];
  addTask: (task: Partial<Task>) => Task;
  updateTask: (taskId: string, updates: Partial<Task>) => void;
  deleteTask: (taskId: string) => void;
  completeTask: (taskId: string, actualTimeMinutes?: number) => number;
  uncompleteTask: (taskId: string) => void;
  toggleTaskExpansion: (taskId: string) => void;
  moveTaskUp: (taskId: string) => void;
  moveTaskDown: (taskId: string) => void;
  reorderTasks: (orderedTaskIds: string[]) => void;
  duplicateTask: (taskId: string) => Task;
  createHabitFromTask: (taskId: string, effectiveStartDate?: Date) => Habit;
  
  // ========== ITENS DE TAREFA (FILHOS) ==========
  /** @deprecated View legado; novas subtarefas devem usar addAction com parentId e semanticType. */
  /** @deprecated Adapter para componentes antigos; use addAction passando parentId e semanticType. */
  addTaskItem: (taskId: string, item: Partial<TaskItem>, parentItemId?: string | null) => void;
  updateTaskItem: (taskId: string, itemId: string, updates: Partial<TaskItem>) => void;
  deleteTaskItem: (taskId: string, itemId: string) => void;
  completeTaskItem: (taskId: string, itemId: string) => void;
  uncompleteTaskItem: (taskId: string, itemId: string) => void;
  toggleTaskItemExpansion: (taskId: string, itemId: string) => void;
  moveTaskItemUp: (taskId: string, itemId: string) => void;
  moveTaskItemDown: (taskId: string, itemId: string) => void;
  calculateTaskAggregation: (taskId: string) => void;
  
  // ========== HÁBITOS (CICLOS) ==========
  habits: Habit[];
  addHabit: (habit: Partial<Habit>) => Habit;
  updateHabit: (habitId: string, updates: Partial<Habit>) => void;
  configureHabitDailyTracking: (habitId: string, config: HabitDailyTracking) => void;
  /** `quantity` defaults to the counter's step; Hidratação passes the vessel's volume. */
  recordHabitQuantity: (habitId: string, date: Date, options?: { quantity?: number; vesselId?: string; target?: number; drinkId?: string; drinkMode?: string; drinkVolumeMl?: number; fromCheck?: boolean }) => string;
  removeHabitQuantity: (habitId: string, entryId: string) => void;
  deleteHabit: (habitId: string) => void;
  completeHabit: (
    habitId: string,
    timeSpentMinutes: number,
    completionDate?: Date,
    metadata?: { startedAtCycleSeconds?: number; endedAtCycleSeconds?: number; timedSeconds?: number; contaPeriodo?: string; contaValor?: number }
  ) => number;
  uncompleteHabit: (habitId: string, completionDate: Date, contaPeriodo?: string) => void;
  undoNativeHabitCompletion: (habitId: string, logId: string) => void;
  duplicateHabit: (habitId: string) => Habit;
  moveHabitUp: (habitId: string) => void;
  moveHabitDown: (habitId: string) => void;
  reorderHabits: (orderedHabitIds: string[]) => void;
  addHabitChild: (parentHabitId: string, habit: Partial<Habit>) => void;
  updateHabitChild: (habitId: string, updates: Partial<Habit>) => void;
  deleteHabitChild: (habitId: string) => void;
  completeHabitChild: (
    habitId: string,
    timeSpentMinutes: number,
    completionDate?: Date,
    metadata?: { startedAtCycleSeconds?: number; endedAtCycleSeconds?: number; timedSeconds?: number; contaPeriodo?: string; contaValor?: number }
  ) => number;
  uncompleteHabitChild: (habitId: string, completionDate: Date, contaPeriodo?: string) => void;
  toggleHabitChildExpansion: (habitId: string) => void;
  moveHabitChildUp: (habitId: string) => void;
  moveHabitChildDown: (habitId: string) => void;
  reorderHabitChildren: (parentHabitId: string, orderedChildHabitIds: string[]) => void;
  promoteHabitChildLevel: (habitId: string) => void;
  calculateHabitAggregation: (habitId: string) => void;
  getHabitsForDate: (date: Date) => Habit[];

  // ========== SEQUENCIAS DE CICLOS ==========
  cycleSequences: CycleSequence[];
  sequenceMemberships: SequenceMembership[];
  commitments: Commitment[];
  addCommitment: (input: { title: string; date: Date; recurrence?: Commitment['recurrence']; untilDate?: string; description?: string }) => Commitment;
  updateCommitment: (commitmentId: string, updates: Partial<Omit<Commitment, 'id' | 'createdAt'>>) => void;
  deleteCommitment: (commitmentId: string) => void;
  createCycleSequence: (input: {
    name: string;
    memberRestriction?: 'ANY' | 'WORKOUT';
    startDate?: Date;
    recurrenceType?: CycleSequence['recurrenceType'];
    recurrenceConfig?: CycleSequence['recurrenceConfig'];
  }) => CycleSequence;
  createRotationWithMembers: (input: { name: string; description?: string; sourceRefId: string; daysOfWeek: number[]; replaceMembers?: boolean }, members: Partial<Habit>[]) => CycleSequence;
  updateCycleSequence: (sequenceId: string, updates: Partial<Omit<CycleSequence, 'id' | 'createdAt'>>) => void;
  deleteCycleSequence: (sequenceId: string) => void;
  reorderCycleSequences: (orderedSequenceIds: string[]) => void;
  toggleCycleSequenceActive: (sequenceId: string) => void;
  moveHabitInSequence: (sequenceId: string, habitId: string, direction: 'up' | 'down') => void;
  reorderHabitsInSequence: (sequenceId: string, orderedHabitIds: string[]) => void;
  resetCycleSequenceToStart: (sequenceId: string) => void;
  skipCycleSequence: (sequenceId: string, date: Date) => void;
  addHabitToSequence: (sequenceId: string, habitId: string) => void;
  removeHabitFromSequence: (sequenceId: string, habitId: string) => void;
  
  // ========== PROJETOS (GRANDES OBRAS) ==========
  projects: Project[];
  addProject: (project: Partial<Project>) => Project;
  setAchievementCompleted: (kind: AchievementKind, id: string, completed: boolean, signature: string) => { changed: boolean; amount: number };
  updateProject: (projectId: string, updates: Partial<Project>) => void;
  deleteProject: (projectId: string) => void;
  addMissionToProject: (projectId: string, mission: Partial<Mission>) => void;
  updateProjectProgress: (projectId: string) => void;
  
  // ========== MISSÕES ==========
  addTaskToMission: (projectId: string, missionId: string, task: Partial<Task>) => void;
  addHabitToMission: (projectId: string, missionId: string, habit: Partial<Habit>) => void;
  
  // ========== QUESTS (JORNADAS) ==========
  quests: Quest[];
  addQuest: (quest: Partial<Quest>) => Quest;
  updateQuest: (questId: string, updates: Partial<Quest>) => void;
  deleteQuest: (questId: string) => void;
  addTaskToQuest: (questId: string, task: Partial<Task>) => void;
  addHabitToQuest: (questId: string, habit: Partial<Habit>) => void;
  updateQuestProgress: (questId: string) => void;
  
  // ========== RAScUNHOS (FORJA) ==========
  drafts: Draft[];
  addDraft: (title: string, notes?: string) => Draft;
  updateDraft: (draftId: string, updates: Partial<Draft>) => void;
  deleteDraft: (draftId: string) => void;
  /**
   * Turns a draft into what it was classified as. `proposta` (an example of the creation guide) adds the area, and
   * the deadline of an encargo or the rhythm of a cycle: the same fields the Invocar saves, under the same rules.
   */
  convertDraft: (draftId: string, type: 'ACTION' | 'HABIT' | 'QUEST' | 'PROJECT', proposta?: PropostaDoRascunho) => string | null;
  
  // ========== LEITURA (src/stores/app/reading.ts) ==========
  books: Livro[];

  // ========== IDIOMAS (src/stores/app/idiomas.ts) ==========
  idiomas: Idioma[];
  addIdioma: (entrada: EntradaIdioma) => Idioma;
  updateIdioma: (id: string, entrada: EntradaIdioma) => Idioma;
  removeIdioma: (id: string) => void;
  marcarTopicos: (id: string, topicos: readonly string[], estado: EstadoDoTopico) => void;
  restaurarMarcas: (id: string, marcas: Record<string, Marca>) => void;
  addTopico: (id: string, entrada: { nome: string; trilha: Trilha; nivel: string }) => void;
  removeTopico: (id: string, topicoId: string) => void;
  ocultarTopico: (id: string, topicoId: string, oculto: boolean) => void;
  moverTopico: (id: string, topicoId: string, passo: -1 | 1) => void;
  salvarCiclo: (ids: readonly string[], plano: PlanoDeEstudo) => void;
  acertarVezDoEstudo: () => void;
  confirmarFirmeza: (id: string, topicoId: string) => void;
  definirNivelHabilidade: (id: string, habilidade: Habilidade, nivel: string) => void;
  addPalavra: (id: string, entrada: { termo: string; traducao?: string; exemplo?: string }) => void;
  updatePalavra: (id: string, palavraId: string, entrada: { termo: string; traducao?: string; exemplo?: string }) => void;
  removePalavra: (id: string, palavraId: string) => void;
  revisarPalavra: (id: string, palavraId: string, lembrou: boolean) => void;
  addProva: (id: string, entrada: EntradaDeProva) => void;
  updateProva: (id: string, provaId: string, entrada: EntradaDeProva) => void;
  removeProva: (id: string, provaId: string) => void;
  guardarNivelamentoEmCurso: (id: string, curso: NivelamentoEmCurso | null) => void;
  registrarNivelamento: (id: string, feito: NivelamentoFeito) => void;
  ligarLivroAoIdioma: (id: string, livroId: string, ligado: boolean, dividirPontos?: boolean) => void;
  stopStudy: () => void;
  trocarIdiomaDaVez: (id: string) => void;
  registrarEstudo: (date: Date, registro: { topicoId?: string; habilidades?: readonly Habilidade[]; fonte?: Fonte }) => void;

  // ========== ORÁCULO (src/stores/app/oraculo.ts) ==========
  leiturasDoOraculo: Leitura[];
  guardarLeitura: (nova: Leitura) => void;
  mudarLeitura: (id: string, gesto: Gesto) => void;
  apagarLeitura: (id: string) => void;
  apagarLeituras: () => void;
  notasDoOraculo: NotaDaCarta[];
  salvarNotaDaCarta: (carta: string, texto: string, agora?: Date) => void;
  tiragensDoOraculo: TiragemPropria[];
  salvarTiragem: (tiragem: TiragemPropria) => void;
  apagarTiragem: (id: string) => void;
  cuidadosDoBaralho: CuidadoDoBaralho[];
  registrarCuidado: (cuidado: CuidadoDoBaralho) => void;
  estudoDoOraculo: EstudoDaCarta[];
  guardarEstudo: (registro: EstudoDaCarta) => void;
  apagarCuidado: (id: string) => void;
  baralhosDoOraculo: MeuBaralho[];
  salvarBaralho: (baralho: MeuBaralho) => void;
  apagarBaralho: (id: string) => void;
  consultasDoOraculo: import('@/lib/oraculo/outras-artes').Consulta[];
  guardarConsulta: (consulta: import('@/lib/oraculo/outras-artes').Consulta) => void;
  apagarConsulta: (id: string) => void;

  // ========== CHAKRAS (src/stores/app/chakras.ts) ==========
  leiturasDosChakras: LeituraDosChakras[];
  guardarLeituraDosChakras: (nova: LeituraDosChakras) => void;
  definirFocoDosChakras: (id: string, foco: ChakraId | null) => void;
  apagarLeituraDosChakras: (id: string) => void;
  apagarLeiturasDosChakras: () => void;
  registrarPraticaDosChakras: (nova: PraticaDosChakras) => void;
  acertarCicloDoChakra: (id: string, data: Date) => void;
  apagarPraticaDosChakras: (id: string) => void;
  desmarcarPraticaDosChakras: (id: string) => void;

  // ========== METAS DO CÉU (src/stores/app/metas-do-ceu.ts) ==========
  metasDoCeu: MetaDoCeu[];
  definirMeta: (tipo: TipoDeMeta, texto: string, hemisferio?: 'north' | 'south', quando?: Date) => MetaDoCeu;
  fecharMeta: (id: string, como: Fechamento, nota?: string, quando?: Date, hemisferio?: 'north' | 'south') => void;
  reabrirMeta: (id: string) => void;
  anotarMomento: (id: string, momento: MomentoId, texto: string) => void;
  ligarMeta: (id: string, ligacao: Ligacao | null, alvo?: number) => void;
  removerMeta: (id: string) => void;

  // ========== COFRE (src/stores/app/cofre.ts) ==========
  // Liceu (ADR-018).
  // Laços (ADR-019).
  lacosItens: import('@/lib/lacos/tipos').ItemDoLacos[];
  lacosMomentos: import('@/lib/lacos/tipos').Momento[];
  guardarItemDoLacos: (item: import('@/lib/lacos/tipos').ItemDoLacos) => void;
  guardarMomentoDoLacos: (momento: import('@/lib/lacos/tipos').Momento) => void;
  hojeNaoNoLacos: (alvo: import('@/lib/lacos/regras').Alvo) => void;
  jaNosFalamosNoLacos: (alvo: import('@/lib/lacos/regras').Alvo) => boolean;
  apagarPessoaDoLacos: (id: string) => void;
  apagarGrupoDoLacos: (id: string) => void;
  apagarMomentoDoLacos: (id: string) => void;
  apagarIdeiaDoLacos: (id: string) => void;
  apagarTudoDoLacos: () => void;
  colocarLacosNosCiclos: () => void;
  tirarLacosDosCiclos: () => void;
  // Arcádia (ADR-025).
  arcadiaItens: import('@/lib/arcadia/tipos').ItemDaArcadia[];
  arcadiaRegistros: import('@/lib/arcadia/tipos').MomentoDeLazer[];
  guardarLazer: (entrada: import('./arcadia').EntradaDeMomento, situacao?: import('@/lib/arcadia/tipos').SituacaoDaFila) => import('@/lib/arcadia/tipos').MomentoDeLazer;
  apagarLazer: (id: string) => void;
  guardarNaFila: (entrada: import('./arcadia').EntradaDaFila) => import('@/lib/arcadia/tipos').ItemDaFila;
  apagarDaFila: (id: string) => void;
  guardarPlanoDaViagem: (filaId: string, entrada: import('@/lib/arcadia/viagens').EntradaDoPlano) => void;
  guardarParada: (filaId: string, entrada: import('@/lib/arcadia/viagens').EntradaDeParada, id?: string) => import('@/lib/listas/tipos').ItemDeLista;
  marcarParada: (id: string, resolvido: boolean) => void;
  tirarParada: (id: string) => void;
  paradaNoCofre: (id: string) => LancamentoDoCofre;
  malaDaViagem: (filaId: string, modeloId: string) => string;
  juntarParaViagem: (filaId: string, valor?: number) => ItemDoCofre;
  guardarTeto: (entrada: import('./arcadia').EntradaDoTeto) => import('@/lib/arcadia/tipos').TetoDoDia;
  apagarTeto: (id: string) => void;
  apagarTudoDaArcadia: () => void;
  colocarArcadiaNosCiclos: () => void;
  tirarArcadiaDosCiclos: () => void;
  // Enfermaria (ADR-020).
  saudeItens: import('@/lib/enfermaria/tipos').ItemDaEnfermaria[];
  saudeRegistros: import('@/lib/enfermaria/tipos').RegistroDaEnfermaria[];
  ligarLuzDaManha: () => void;
  desligarLuzDaManha: () => void;
  guardarItemDaEnfermaria: (item: import('@/lib/enfermaria/tipos').ItemDaEnfermaria) => void;
  guardarParteDoCorpo: (local: import('@/lib/enfermaria/corpo').Local, dados: import('@/lib/enfermaria/corpo-de-cada-um').DadosDaParteDoCorpo) => void;
  guardarAtendimento: (atendimento: import('@/lib/enfermaria/tipos').Atendimento, agenda?: import('./enfermaria').AgendaDoAtendimento, ligarA?: string) => import('@/lib/enfermaria/tipos').Atendimento;
  responderAtendimento: (id: string, resposta: import('./enfermaria').RespostaDoAtendimento, dia?: string) => void;
  voltarAtendimento: (id: string, dia?: string) => void;
  remarcarAtendimento: (id: string, dia: string, hora?: string) => void;
  apagarAtendimentoDaEnfermaria: (id: string) => string[];
  guardarResultadoDoExame: (id: string, resultado: Pick<import('@/lib/enfermaria/tipos').Atendimento, 'resultado' | 'resultadoEm'>) => void;
  guardarReceita: (receita: import('@/lib/enfermaria/tipos').Receita) => void;
  ligarItemNaReceita: (receitaId: string, itemId: string) => void;
  apagarReceitaDaEnfermaria: (id: string) => string[];
  arquivosDoRegistro: (id: string, arquivos: string[]) => void;
  guardarNotaDaEnfermaria: (nota: import('@/lib/enfermaria/tipos').Nota) => void;
  guardarSessao: (atendimentoId: string, nota: Pick<import('@/lib/enfermaria/tipos').NotaDaSessao, 'dia' | 'ficou' | 'combinado' | 'combinadoFeito'>) => void;
  anotarParaLevar: (atendimentoId: string, texto: string) => void;
  guardarVacina: (entrada: import('@/lib/enfermaria/vacinas').EntradaDeVacina, id?: string) => void;
  marcarLevado: (atendimentoId: string, id: string, levou: boolean) => void;
  apagarNotaDaEnfermaria: (id: string) => void;
  apagarProblemaDaEnfermaria: (id: string, levarAtendimentos: boolean) => string[];
  apagarProfissionalDaEnfermaria: (id: string) => void;
  apagarTudoDaEnfermaria: () => string[];
  // Ciclo menstrual (ADR-037).
  ligarCicloMenstrual: (entrada?: { costume?: number; ultima?: string }) => void;
  mudarAjustesDoCiclo: (entrada: { costume?: number; semPrevisao: boolean }) => void;
  desligarCicloMenstrual: () => void;
  guardarDiaMenstrual: (dia: string, entrada: import('@/lib/enfermaria/ciclo-menstrual').EntradaDoDia) => void;
  apagarCicloMenstrual: () => void;
  // Vícios (ADR-041).
  acompanharVicio: (tipo: import('@/lib/enfermaria/tipos').TipoDeVicio, entrada: import('@/lib/enfermaria/vicios').EntradaDoVicio) => string;
  mudarVicio: (id: string, entrada: import('@/lib/enfermaria/vicios').EntradaDoVicio) => void;
  ligarVicio: (id: string, ligado: boolean) => void;
  planejarVicio: (id: string, puxou: string, saida: string) => void;
  guardarDiaDoVicio: (id: string, dia: string, entrada?: Omit<import('@/lib/enfermaria/tipos').DiaDoVicio, 'id' | 'kind' | 'vicio' | 'de' | 'dia'>) => void;
  apagarVicio: (id: string) => void;
  mostrarOnda: (mostrar: boolean) => void;
  // A boca na Enfermaria (ADR-027).
  ligarCuidadoDaBoca: (id: import('@/lib/enfermaria/rotina-da-boca').CuidadoDaBocaId, meta: number) => void;
  desligarCuidadoDaBoca: (id: import('@/lib/enfermaria/rotina-da-boca').CuidadoDaBocaId) => void;
  marcarCuidadoDaBoca: (id: import('@/lib/enfermaria/rotina-da-boca').CuidadoDaBocaId, dia?: Date) => void;
  desmarcarCuidadoDaBoca: (id: import('@/lib/enfermaria/rotina-da-boca').CuidadoDaBocaId, dia?: Date) => void;
  concluirCicloDaBoca: (habitId: string, dia: Date, minutos: number, medido?: { timedSeconds?: number }) => void;
  desfazerCicloDaBoca: (habitId: string, dia: Date) => void;
  guardarPlano: (plano: import('@/lib/enfermaria/tipos').Plano) => void;
  mudarSituacaoDoPlano: (id: string, situacao: import('@/lib/enfermaria/tipos').SituacaoDoPlano) => void;
  mudarEtapaDoPlano: (id: string, etapaId: string, mudanca: Partial<Pick<import('@/lib/enfermaria/tipos').EtapaDoPlano, 'feita' | 'previsao' | 'atendimentoId'>>) => void;
  concluirPlano: (id: string, anotar: boolean) => void;
  apagarPlano: (id: string) => void;
  guardarAparelho: (aparelho: import('@/lib/enfermaria/tipos').Aparelho) => void;
  apagarAparelho: (id: string) => void;
  ligarTrocaDoAlinhador: (cadaDias: number, proxima?: string) => void;
  desligarTrocaDoAlinhador: () => void;
  trocarAlinhador: (trocou: boolean) => void;
  guardarFotoDoSorriso: (foto: Pick<import('@/lib/enfermaria/tipos').FotoDoSorriso, 'sorriso' | 'arquivo' | 'dia'>) => void;
  /** Devolve os arquivos, para apagar do servidor. */
  apagarFotosDoSorriso: (ids: readonly string[]) => string[];
  guardarDente: (numero: number, dados: import('@/lib/enfermaria/dentes').DadosDoDente) => void;
  anotarFeitosDaIda: (dentes: readonly number[], feitos: readonly import('@/lib/enfermaria/dentes').FeitoNaIda[], dia: string, atendimentoId: string) => void;
  liceuItens: import('@/lib/liceu/tipos').ItemDoLiceu[];
  liceuRegistros: import('@/lib/liceu/tipos').RegistroDoLiceu[];
  addCurso: (entrada: import('./liceu').EntradaDeCurso) => import('@/lib/liceu/tipos').Curso;
  montarCurso: (entrada: import('./liceu').EntradaDeCurso, estrutura?: import('./liceu').EstruturaDoCurso) => import('@/lib/liceu/tipos').Curso;
  updateCurso: (id: string, entrada: import('./liceu').EntradaDeCurso) => void;
  removerCurso: (id: string) => void;
  concluirCurso: (id: string) => number;
  reabrirCurso: (id: string) => void;
  addPeriodo: (cursoId: string, nome: string) => import('@/lib/liceu/tipos').Periodo;
  removerPeriodo: (id: string) => void;
  renomearPeriodo: (id: string, nome: string) => void;
  aproveitarDisciplinas: (cursoId: string, ids: readonly string[]) => number;
  updateHorario: (id: string, entrada: { diaDaSemana: number; inicio: string; fim: string; sala?: string }) => void;
  addDisciplinas: (cursoId: string, periodoId: string | null, nomes: readonly string[]) => number;
  updateDisciplina: (id: string, mudanca: import('./liceu').MudancaDaDisciplina) => void;
  definirRegras: (cursoId: string, regras: Partial<import('@/lib/liceu/notas').Regras>) => void;
  datasDoPeriodo: (id: string, inicio: string, fim: string) => void;
  anotarNota: (taskId: string, anotacao: import('./liceu').AnotacaoDeNota) => void;
  refazerDisciplina: (id: string, periodoId: string | null) => import('@/lib/liceu/tipos').Disciplina;
  removerDisciplina: (id: string) => void;
  addHorario: (disciplinaId: string, entrada: { diaDaSemana: number; inicio: string; fim: string; sala?: string }) => import('@/lib/liceu/tipos').Horario;
  removerHorario: (id: string) => void;
  addRecesso: (cursoId: string, entrada: { de: string; ate: string; nome?: string; tipo?: import('@/lib/liceu/tipos').Recesso['tipo'] }) => void;
  removerRecesso: (id: string) => void;
  addLicoes: (disciplinaId: string, titulos: readonly string[]) => number;
  marcarLicao: (id: string, assistida: boolean) => void;
  removerLicao: (id: string) => void;
  addConteudos: (disciplinaId: string, titulos: readonly string[]) => number;
  estadoDoConteudo: (id: string, estado: import('@/lib/liceu/tipos').EstadoDoConteudo) => void;
  revisarConteudo: (id: string, lembrou: boolean) => void;
  removerConteudo: (id: string) => void;
  addAnotacao: (disciplinaId: string, texto: string) => void;
  addMarco: (cursoId: string, nome: string, data?: string) => void;
  marcarMarco: (cursoId: string, id: string, feito: boolean) => void;
  addHoraComplementar: (cursoId: string, entrada: { nome: string; horas: number; dia: string }) => void;
  addDocumento: (cursoId: string, nome: string, data?: string) => void;
  fotoDoDocumento: (cursoId: string, id: string, foto: string | undefined) => void;
  removerDaFormacao: (cursoId: string, lista: 'marcos' | 'horas' | 'documentos', id: string) => void;
  ligarCurso: (cursoId: string, mudanca: Partial<Pick<import('@/lib/liceu/tipos').Curso, 'orientador' | 'horasExigidas' | 'mensalidadeId' | 'estagioId'>>) => void;
  ligarLivroADisciplina: (disciplinaId: string, livroId: string, ligado: boolean) => void;
  updateAnotacao: (id: string, texto: string) => void;
  anotarAula: (horarioId: string, dia: string, disciplinaId: string, texto: string) => void;
  marcarAula: (horarioId: string, dia: string, marca: import('@/lib/liceu/tipos').Marca | null, conteudo?: string) => void;
  registrarEstudoDoLiceu: (dia: string, disciplinaId: string | null, minutos: number) => void;
  removerEstudo: (id: string) => void;
  planejarEstudo: (plano: import('./liceu').PlanoDoLiceu | null) => void;
  concluirCicloDoLiceu: (habit: Habit, date: Date, minutos: number, cronometrado: boolean) => number;
  desfazerCicloDoLiceu: (habit: Habit, date: Date) => void;
  acertarLiceu: () => void;
  addEncargoDoLiceu: (disciplinaId: string, entrada: import('./liceu').EntradaDeEncargo) => Task;
  // Morada (ADR-026).
  moradaItens: import('@/lib/morada/tipos').ItemDaMorada[];
  moradaRegistros: import('@/lib/morada/tipos').RegistroDaMorada[];
  addBem: (entrada: import('./morada').EntradaDeBem) => import('@/lib/morada/tipos').Bem;
  updateBem: (id: string, entrada: Omit<import('./morada').EntradaDeBem, 'cuidados'>) => void;
  arquivarBem: (id: string, arquivado: boolean) => void;
  /** Devolve os arquivos de nota fiscal do bem, para quem chama apagar do servidor. */
  removerBem: (id: string) => string[];
  addReforma: (entrada: import('@/lib/morada/reforma').EntradaDeReforma) => import('@/lib/morada/tipos').Reforma;
  updateReforma: (id: string, entrada: import('@/lib/morada/reforma').EntradaDeReforma) => void;
  terminarReforma: (id: string, terminou: boolean) => void;
  removerReforma: (id: string) => void;
  addEtapaDaReforma: (reformaId: string, titulo: string) => import('@/lib/morada/tipos').EtapaDaReforma;
  marcarEtapaDaReforma: (id: string, feita: boolean) => void;
  addOrcamento: (reformaId: string, entrada: import('@/lib/morada/reforma').EntradaDeOrcamento) => import('@/lib/morada/tipos').Orcamento;
  updateOrcamento: (id: string, entrada: import('@/lib/morada/reforma').EntradaDeOrcamento) => void;
  escolherOrcamento: (id: string, escolhido: boolean) => void;
  removerDaReforma: (id: string) => void;
  listaDeMateriais: (reformaId: string) => string;
  guardarFichaDoBem: (bemId: string, entrada: import('@/lib/morada/ficha').EntradaDaFicha) => void;
  arquivosDaNotaDoBem: (bemId: string, arquivos: string[]) => void;
  addCuidado: (bemId: string, entrada: import('./morada').EntradaDeCuidado) => import('@/lib/morada/tipos').Cuidado;
  updateCuidado: (id: string, entrada: import('./morada').EntradaDeCuidado) => void;
  removerCuidado: (id: string) => void;
  fazerCuidado: (id: string, entrada: import('./morada').EntradaDeFeito) => number;
  desfazerCuidado: (id: string, dia: string) => void;
  addLista: (entrada: import('./morada').EntradaDeLista) => import('@/lib/morada/tipos').Lista;
  addListaDeModelo: (modeloId: string) => import('@/lib/morada/tipos').Lista;
  updateLista: (id: string, entrada: Omit<import('./morada').EntradaDeLista, 'itens'> & { itens: { id?: string; titulo: string }[] }) => void;
  removerLista: (id: string) => void;
  registrarFaxina: (listaId: string, entrada: import('./morada').EntradaDeFaxina) => import('@/lib/morada/tipos').RegistroDeFaxina;
  registrarUsoDoBem: (bemId: string, entrada: import('./morada').EntradaDeLeitura) => import('@/lib/morada/tipos').RegistroDeLeitura;
  removerUsoDoBem: (id: string) => void;
  addDocumentoDoBem: (bemId: string, entrada: import('./morada').EntradaDeDocumento) => import('@/lib/morada/tipos').Documento;
  renovarDocumentoDoBem: (id: string, vence: string) => import('@/lib/morada/tipos').Documento;
  removerDocumentoDoBem: (id: string) => void;
  registrarGasto: (bemId: string, entrada: import('./morada').EntradaDeGasto) => import('@/lib/morada/tipos').RegistroDeGasto;
  removerGasto: (id: string) => void;
  lancarNoCofre: (registroId: string) => string;
  atribuirPedalada: (ref: string, dia: string, bemId: string | null) => void;
  acertarUsoDaMorada: (pedaladas?: readonly import('@/lib/morada/pedaladas').Pedalada[]) => void;
  registrarFaxinaRapida: (entrada: import('./morada').EntradaDeRapida) => import('@/lib/morada/tipos').RegistroDeFaxina[];
  removerFaxina: (id: string) => void;
  concluirCicloDaMorada: (habit: Habit, date: Date) => number;
  desfazerCicloDaMorada: (habit: Habit, date: Date) => void;
  acertarMorada: () => void;
  // Espelho (ADR-024).
  espelhoItens: import('@/lib/espelho/tipos').ItemDoEspelho[];
  salvarAjustesDoEspelho: (entrada: import('./espelho').EntradaDeAjustes) => import('@/lib/espelho/tipos').AjustesDoEspelho;
  addManutencao: (entrada: import('./espelho').EntradaDeManutencao) => import('@/lib/espelho/tipos').Manutencao;
  addManutencaoDoCatalogo: (catalogoId: string, ultimaVez?: string | null) => import('@/lib/espelho/tipos').Manutencao;
  updateManutencao: (id: string, entrada: import('./espelho').EntradaDeManutencao) => void;
  arquivarManutencao: (id: string, arquivado: boolean) => void;
  removerManutencao: (id: string) => string[];
  fazerManutencao: (id: string, dia?: string) => number;
  desfazerManutencao: (id: string, dia: string) => void;
  addRotina: (entrada: import('./espelho').EntradaDeRotina) => import('@/lib/espelho/tipos').Rotina;
  addRotinaDeModelo: (modeloId: string) => import('@/lib/espelho/tipos').Rotina;
  updateRotina: (id: string, entrada: Pick<import('./espelho').EntradaDeRotina, 'titulo' | 'subarea' | 'agenda' | 'periodo'>) => void;
  ajustarPassosDaRotina: (id: string, passos: readonly (import('@/lib/espelho/tipos').PassoDaRotina & { id?: string; remedio?: string | null })[]) => void;
  arquivarRotina: (id: string, arquivado: boolean) => void;
  removerRotina: (id: string) => void;
  addProfissional: (entrada: import('./espelho').EntradaDeProfissional) => import('@/lib/espelho/tipos').Profissional;
  updateProfissional: (id: string, entrada: import('./espelho').EntradaDeProfissional) => void;
  arquivarProfissional: (id: string, arquivado: boolean) => void;
  removerProfissional: (id: string) => void;
  definirProfissionalDaManutencao: (manutencaoId: string, profissionalId: string | null) => void;
  registrarServico: (entrada: import('./espelho').EntradaDeServico) => { servico: import('@/lib/espelho/tipos').Servico; pontos: number };
  updateServico: (id: string, mudanca: import('./espelho').MudancaDeServico) => string[];
  estrelarServico: (id: string, estrela: boolean) => void;
  removerServico: (id: string) => string[];
  lancarServicoNoCofre: (id: string) => string;
  addProduto: (entrada: import('./espelho').EntradaDeProduto) => import('@/lib/espelho/tipos').Produto;
  updateProduto: (id: string, entrada: import('./espelho').EntradaDeProduto) => void;
  abrirPote: (id: string, dia?: string, preco?: number | null) => import('@/lib/espelho/tipos').Pote;
  acabarPote: (id: string, dia?: string) => void;
  removerPote: (id: string, poteId: string) => void;
  lancarPoteNoCofre: (id: string, poteId: string) => string;
  porNaListaDeCompras: (id: string, naLista: boolean) => void;
  arquivarProduto: (id: string, arquivado: boolean) => void;
  removerProduto: (id: string) => void;
  addPeca: (entrada: import('./guarda-roupa').EntradaDePeca) => import('@/lib/espelho/tipos').Peca;
  updatePeca: (id: string, entrada: import('./guarda-roupa').EntradaDePeca) => string[];
  darSaidaNaPeca: (id: string, saida: import('@/lib/espelho/guarda-roupa').SaidaDaPeca | null) => void;
  removerPeca: (id: string) => string[];
  pedirCuidadoDaPeca: (id: string, cuidado: import('@/lib/espelho/guarda-roupa').CuidadoDaPeca, dia: string) => void;
  usei: (pecaIds: string[], dia?: string) => void;
  salvarUso: (entrada: import('./guarda-roupa').EntradaDeUso) => void;
  salvarLook: (entrada: import('./guarda-roupa').EntradaDeLook, id?: string) => string[];
  removerLook: (id: string) => string[];
  addDesejo: (entrada: import('./guarda-roupa').EntradaDeDesejo) => import('@/lib/espelho/tipos').Desejo;
  removerDesejo: (id: string) => void;
  comprarDesejo: (id: string) => import('@/lib/espelho/tipos').Peca;
  addFotoDeProgresso: (entrada: import('./progresso').EntradaDeProgresso) => import('@/lib/espelho/tipos').FotoDeProgresso;
  removerFotoDeProgresso: (id: string) => string[];
  removerTodasAsFotosDeProgresso: () => string[];
  apagarTudoDoEspelho: () => void;
  marcarVisitaUnica: (entrada: import('./espelho').EntradaDeVisita) => void;
  // Bestiário (ADR-030).
  bestiarioItens: import('@/lib/bestiario/tipos').ItemDoBestiario[];
  bestiarioRegistros: import('@/lib/bestiario/tipos').RegistroDoBestiario[];
  addBicho: (entrada: import('./bestiario').EntradaDeBicho, rotina?: readonly import('./bestiario').EntradaDeRotina[]) => string;
  updateBicho: (id: string, entrada: import('./bestiario').EntradaDeBicho) => void;
  guardarBicho: (id: string, guardado: boolean) => void;
  aplicarGuardado: (id: string, guardado: boolean) => void;
  conferirBichos: () => void;
  removerBicho: (id: string) => void;
  tirarDoBestiario: (id: string) => void;
  addRotinaDoBicho: (bichoId: string, entrada: import('./bestiario').EntradaDeRotina) => import('@/lib/bestiario/tipos').ItemDaRotina;
  updateRotinaDoBicho: (id: string, entrada: import('./bestiario').EntradaDeRotina) => void;
  removerRotinaDoBicho: (id: string) => void;
  marcarRotina: (id: string, quem?: import('@/lib/bestiario/tipos').QuemCuidou, dia?: string) => number;
  marcarVarios: (ids: readonly string[], quem?: import('@/lib/bestiario/tipos').QuemCuidou, dia?: string) => number;
  /** O passeio que já virou sessão no Treinos: resolve os itens sem contar como feito aqui. */
  marcarPasseioNoTreino: (ids: readonly string[], sessaoId: string) => number;
  desmarcarRotina: (registroId: string) => void;
  addCuidadoDoBicho: (bichosIds: readonly string[], entrada: import('./bestiario').EntradaDeCuidadoDoBicho) => import('@/lib/bestiario/tipos').CuidadoDoBicho[];
  updateCuidadoDoBicho: (id: string, entrada: import('./bestiario').EntradaDeCuidadoDoBicho) => void;
  removerCuidadoDoBicho: (id: string) => void;
  fazerCuidadoDoBicho: (id: string, dia?: string) => number;
  desfazerCuidadoDoBicho: (id: string, dia?: string) => void;
  addVacina: (bichoId: string, entrada: import('./bestiario').EntradaDeVacina) => number;
  updateVacina: (id: string, entrada: import('./bestiario').EntradaDeVacina) => void;
  addConsulta: (bichoId: string, entrada: import('./bestiario').EntradaDeConsulta) => import('@/lib/bestiario/tipos').Consulta;
  updateConsulta: (id: string, entrada: import('./bestiario').EntradaDeConsulta) => number;
  registrarPeso: (bichoId: string, gramas: number, dia?: string) => import('@/lib/bestiario/tipos').Peso;
  removerDaSaude: (id: string) => void;
  lancarDaSaudeNoCofre: (id: string) => string;
  lancarCuidadoNoCofre: (id: string, valor: number, dia?: string) => string;
  addFotoDoBicho: (bichoId: string, entrada: import('./bestiario').EntradaDeFoto) => import('@/lib/bestiario/tipos').FotoGuardada;
  updateFotoDoBicho: (id: string, mudanca: { dia: string; nota?: string }) => void;
  removerFotoDoBicho: (id: string) => string[];
  acertarBestiario: () => void;
  rotinaDosBichosPaga: (date: Date) => boolean;
  apagarTudoDoBestiario: () => void;
  // Altar (ADR-031).
  altarItens: import('@/lib/altar/tipos').ItemDoAltar[];
  altarRegistros: import('@/lib/altar/tipos').RegistroDoAltar[];
  alternarCaminho: (catalogo: string) => void;
  addCaminho: (entrada: import('./altar').EntradaDeCaminho) => import('@/lib/altar/tipos').Caminho;
  updateCaminho: (id: string, entrada: import('./altar').EntradaDeCaminho) => void;
  removerCaminho: (id: string) => void;
  observarRoda: (entrada: { observa: readonly import('@/lib/altar/tipos').Observancia[]; hemisferio: 'north' | 'south' }) => void;
  registrarFesta: (chave: string) => import('@/lib/altar/tipos').Feito;
  addRitual: (entrada: import('./altar').EntradaDeRitual) => import('@/lib/altar/tipos').Ritual;
  updateRitual: (id: string, entrada: import('./altar').EntradaDeRitual) => void;
  guardarRitual: (id: string, guardado: boolean) => void;
  removerRitual: (id: string) => void;
  registrarRitual: (id: string, detalhe?: import('./altar').DetalheDoFeito) => import('@/lib/altar/tipos').Feito;
  registrarRitualDoCirculo: (ritual: import('@/lib/altar/tipos').Ritual, detalhe?: Omit<import('./altar').DetalheDoFeito, 'ciclos'>) => import('@/lib/altar/tipos').Feito;
  registrarPratica: (praticaId: string, detalhe?: import('./altar').DetalheDoFeito) => import('@/lib/altar/tipos').Feito;
  registrarSopro: (guiaId: string, detalhe?: Pick<import('./altar').DetalheDoFeito, 'dia' | 'minutos' | 'sentir'>) => import('@/lib/altar/tipos').Feito;
  updateFeito: (id: string, detalhe: Omit<import('./altar').DetalheDoFeito, 'dia'> & { retorno?: string }) => void;
  addPalpite: (frase: string) => import('@/lib/altar/tipos').Palpite;
  conferirPalpite: (id: string, resposta: import('@/lib/altar/tipos').Resposta | null) => void;
  removerDoDiarioDoAltar: (id: string) => void;
  desmarcarNoAltar: (id: string) => void;
  repetirNoAltar: (chave: string, entrada: import('./altar').EntradaDeRepeticao) => void;
  pararDeRepetirNoAltar: (chave: string) => void;
  carimboDoAltar: (chave: string) => { paga: true; ciclo?: true };
  acertarDiaDoAltar: (dia: string) => void;
  acertarAltar: () => void;
  concluirCicloDoAltar: (habit: Habit, date: Date, minutos: number) => number;
  desfazerCicloDoAltar: (habit: Habit, date: Date) => void;
  conferirConsagrado: (entrada: import('./altar').EntradaDeConsagrado) => void;
  addConsagrado: (entrada: import('./altar').EntradaDeConsagrado) => import('@/lib/altar/tipos').Consagrado;
  updateConsagrado: (id: string, entrada: import('./altar').EntradaDeConsagrado) => string[];
  guardarConsagrado: (id: string, guardado: boolean) => void;
  removerConsagrado: (id: string) => string[];
  marcarComigo: (id: string, comigo: boolean, dia?: string) => void;
  renovarConsagrado: (id: string, dia?: string) => void;
  porNaMesa: (id: string, lugar?: import('@/lib/altar/tipos').LugarNaMesa) => void;
  terMaterial: (material: string, tem: boolean) => void;
  materialNaMesa: (material: string) => void;
  registrarPronto: (pronto: import('@/lib/altar/tipos').Ritual, detalhe?: Omit<import('./altar').DetalheDoFeito, 'ciclos'>) => import('@/lib/altar/tipos').Feito;
  pararDeRenovar: (id: string) => void;
  porIntencao: (alvo: string, nome: string, frase: string) => void;
  guardarSigilo: (entrada: import('./altar').EntradaDeSigilo, id?: string) => import('@/lib/altar/tipos').Sigilo;
  anotarSigilo: (id: string, estado?: import('@/lib/altar/tipos').EstadoDoSigilo, nota?: string) => void;
  addServidor: (entrada: import('./altar').EntradaDeServidor) => import('@/lib/altar/tipos').Servidor;
  updateServidor: (id: string, entrada: import('./altar').EntradaDeServidor) => void;
  encerrarServidor: (id: string) => void;
  guardarPresenca: (entrada: import('./altar').EntradaDePresenca, id?: string) => import('@/lib/altar/tipos').Presenca;
  guardarSombra: (entrada: import('./altar').EntradaDeSombra, id?: string) => import('@/lib/altar/tipos').Sombra;
  integrarSombra: (id: string, integrada: boolean) => void;
  guardarOpus: (entrada: import('./altar').EntradaDeOpus, id?: string) => import('@/lib/altar/tipos').Opus;
  completarOpus: (id: string, completa: boolean) => void;
  gestoViraEncargo: (id: string) => Task;
  guardarPreparo: (entrada: import('./altar').EntradaDePreparo, id?: string) => import('@/lib/altar/tipos').Preparo;
  arquivarNoAltar: (id: string, arquivar: boolean) => void;
  removerDaCamada: (id: string) => void;
  apagarTudoDoAltar: () => string[];
  // Jardim (ADR-029).
  jardimItens: import('@/lib/jardim/tipos').ItemDoJardim[];
  jardimRegistros: import('@/lib/jardim/tipos').RegistroDoJardim[];
  addPlanta: (entrada: import('./jardim').EntradaDePlanta) => import('@/lib/jardim/tipos').Planta;
  updatePlanta: (id: string, entrada: import('./jardim').EntradaDePlanta) => void;
  guardarPlanta: (id: string, guardada: boolean) => void;
  removerPlanta: (id: string) => string[];
  plantarNoCanteiro: (id: string, entrada: import('./jardim').EntradaDePlantio) => void;
  ajustarPlantio: (id: string, entrada: import('./jardim').EntradaDePlantio) => void;
  encerrarPlantio: (id: string) => void;
  marcarFase: (id: string, fase: 'broto' | 'flor' | 'ponto') => void;
  colher: (id: string, entrada: import('./jardim').EntradaDaColheita) => import('@/lib/jardim/tipos').RegistroDeDiario;
  regarPlantas: (ids: readonly string[], dia?: string) => number;
  regarTodas: () => number;
  plantaUmida: (id: string, dias?: number) => void;
  desfazerRega: (id: string, dia?: string) => void;
  addCuidadoDaPlanta: (plantaId: string, entrada: import('./jardim').EntradaDeCuidadoDaPlanta) => import('@/lib/jardim/tipos').CuidadoDaPlanta;
  updateCuidadoDaPlanta: (id: string, entrada: Omit<import('./jardim').EntradaDeCuidadoDaPlanta, 'tipo'>) => void;
  removerCuidadoDaPlanta: (id: string) => void;
  fazerCuidadoDaPlanta: (id: string, nota?: string, dia?: string) => number;
  desfazerCuidadoDaPlanta: (registroId: string) => void;
  acertarJardim: () => void;
  conferirCicloDoJardim: (date: Date) => number;
  anotarNoDiario: (plantaId: string, entrada: import('./jardim').EntradaDoDiario) => import('@/lib/jardim/tipos').RegistroDeDiario;
  updateDiario: (id: string, entrada: Omit<import('./jardim').EntradaDoDiario, 'foto'>) => void;
  removerDoDiario: (id: string) => string[];
  guardarColheita: (id: string, entrada: import('@/lib/alimentacao/em-casa').EntradaEmCasa) => void;
  trazerPlantasDaMorada: () => void;
  apagarTudoDoJardim: () => string[];
  // Listas (ADR-028).
  listasItens: import('@/lib/listas/tipos').RegistroDasListas[];
  criarListaPessoal: (entrada: { titulo: string; tipo: import('@/lib/listas/tipos').TipoDeLista }) => import('@/lib/listas/tipos').Lista;
  renomearListaPessoal: (id: string, nome: string) => void;
  removerListaPessoal: (id: string) => void;
  ordenarCorredores: (listaId: string, ordem: readonly import('@/lib/listas/tipos').CorredorId[]) => void;
  addItensNaLista: (listaId: string, digitado: string) => { novos: import('@/lib/listas/tipos').ItemDeLista[]; repetidos: string[] };
  updateItemDaLista: (id: string, entrada: import('./listas').EntradaDeItemDaLista) => void;
  marcarItemDaLista: (id: string, marcado: boolean) => void;
  quantoTrouxe: (id: string, quanto: number) => void;
  removerItemDaLista: (id: string) => void;
  limparMarcados: (listaId: string) => void;
  desmarcarTudo: (listaId: string) => void;
  itemViraEncargo: (id: string, dia?: string | null) => Task;
  voltarOsDeSempre: (listaId: string, ids: readonly string[]) => number;
  esquecerDeSempre: (id: string) => void;
  escolherDiaDaCompra: (listaId: string, dia: string | null) => void;
  pedirNaLista: (origem: import('@/lib/listas/tipos').OrigemDoItem, digitado?: string) => { jaEstava: boolean };
  terminarCompras: (listaId: string) => import('./listas').CompraTerminada;
  addDesejoDaLista: (entrada: import('./listas').EntradaDeDesejo) => import('@/lib/listas/tipos').Desejo;
  updateDesejoDaLista: (id: string, entrada: import('./listas').EntradaDeDesejo) => void;
  encerrarDesejoDaLista: (id: string, como: import('@/lib/listas/tipos').SaidaDoDesejo) => void;
  reabrirDesejoDaLista: (id: string) => void;
  removerDesejoDaLista: (id: string) => void;
  fazerMala: (modeloId: string, titulo?: string) => import('@/lib/listas/tipos').Lista;
  ajustarModeloDeMala: (modeloId: string) => import('@/lib/listas/tipos').Lista;
  criarModeloDeMala: (titulo: string) => import('@/lib/listas/tipos').Lista;
  virarMala: (id: string, volta: boolean) => void;
  addEmprestado: (entrada: import('./listas').EntradaDeEmprestado) => import('@/lib/listas/tipos').Emprestado;
  updateEmprestado: (id: string, entrada: import('./listas').EntradaDeEmprestado) => void;
  marcarDevolvido: (id: string, devolvido: boolean) => void;
  removerEmprestado: (id: string) => void;
  separarParaDoar: (nome: string, doar?: import('@/lib/listas/tipos').OrigemDaDoacao) => import('@/lib/listas/tipos').ItemDeLista;
  entregarDoacao: (ids: readonly string[], entrega: { dia: string; para?: string }) => number;
  voltarDoacao: (ids: readonly string[]) => void;
  tirarDaDoacao: (id: string) => void;
  // Carreira (ADR-034).
  guardarCargo: (entrada: import('@/lib/carreira/regras').EntradaDeCargo, id?: string) => import('@/lib/carreira/regras').Cargo;
  mudarDeCargo: (oficioId: string, entrada: { cargo: string; quando: string }) => import('@/lib/carreira/regras').Cargo;
  guardarFeito: (etapaId: string, entrada: import('@/lib/carreira/regras').EntradaDeFeito, id?: string) => import('@/lib/carreira/regras').Feito;
  guardarMetaDeCarreira: (entrada: import('@/lib/carreira/regras').EntradaDeMeta, id?: string) => import('@/lib/carreira/regras').Meta;
  acrescentarPasso: (metaId: string, texto: string) => void;
  marcarPasso: (metaId: string, passoId: string, feito: boolean) => number;
  tirarPasso: (metaId: string, passoId: string) => void;
  passoNosEncargos: (metaId: string, passoId: string) => Task;
  fecharMetaDeCarreira: (id: string, como: 'cumpri' | 'soltei') => void;
  reabrirMetaDeCarreira: (id: string) => void;
  guardarVaga: (entrada: import('@/lib/carreira/regras').EntradaDeVaga, id?: string) => import('@/lib/carreira/regras').VagaGuardada;
  mudarEtapaDaVaga: (id: string, etapa: import('@/lib/listas/tipos').EtapaDaVaga) => void;
  guardarEncontro: (vagaId: string, entrada: import('@/lib/carreira/regras').EntradaDeEncontro, id?: string) => void;
  tirarEncontro: (vagaId: string, id: string) => void;
  encontroNosEncargos: (vagaId: string, id: string) => Task;
  guardarContato: (entrada: import('@/lib/carreira/regras').EntradaDeContato, id?: string) => import('@/lib/carreira/regras').Contato;
  faleiComContato: (id: string, dia: string | null) => void;
  guardarCurriculo: (entrada: import('@/lib/carreira/curriculo').EntradaDeCurriculo) => import('@/lib/carreira/curriculo').Curriculo;
  alternarNoCurriculo: (id: string) => void;
  guardarTrabalho: (entrada: import('@/lib/carreira/curriculo').EntradaDeTrabalho, opcoes?: { id?: string; de?: import('@/lib/listas/tipos').TrabalhoDoPortfolio['de'] }) => import('@/lib/carreira/curriculo').Trabalho;
  removerDaCarreira: (id: string) => void;
  // Negócio próprio (ADR-035).
  guardarDadosDoNegocio: (entrada: import('@/lib/negocio/regras').EntradaDosDados) => import('@/lib/negocio/regras').Dados;
  guardarServico: (entrada: import('@/lib/negocio/regras').EntradaDeServico, id?: string) => import('@/lib/negocio/regras').Servico;
  pararServico: (id: string, parado: boolean) => void;
  guardarCliente: (entrada: import('@/lib/negocio/regras').EntradaDeCliente, id?: string) => import('@/lib/negocio/regras').Cliente;
  guardarTrabalhoDoNegocio: (entrada: import('@/lib/negocio/regras').EntradaDeTrabalhoDoNegocio, id?: string) => import('@/lib/negocio/regras').TrabalhoFeito;
  mudarEtapaDoTrabalho: (id: string, etapa: import('@/lib/listas/tipos').EtapaDoTrabalho) => void;
  guardarLinhaDoTrabalho: (id: string, entrada: import('@/lib/negocio/regras').EntradaDeLinha, linhaId?: string) => void;
  tirarLinhaDoTrabalho: (id: string, linhaId: string) => void;
  receberDoTrabalho: (id: string, entrada: { valor?: number | null; dia: string; noCofre: boolean }) => void;
  tirarRecebido: (id: string, recebidoId: string) => void;
  entregaNosEncargos: (id: string) => Task;
  removerDoNegocio: (id: string) => void;
  // Meu diário (ADR-036).
  guardarPagina: (id: string, entrada: import('@/lib/meu-diario/regras').EntradaDePagina) => import('@/lib/meu-diario/regras').Pagina;
  apagarPagina: (id: string) => void;
  // Documentos (ADR-033).
  guardarDocumento: (entrada: import('@/lib/documentos/regras').EntradaDeDocumento, id?: string) => import('@/lib/documentos/regras').Documento;
  renovarDocumento: (id: string, entrada: import('@/lib/documentos/regras').EntradaDeRenovacao) => void;
  juntarArquivoNoDocumento: (id: string, arquivo: string) => void;
  juntarNoPagamento: (alvo: import('@/lib/cofre/comprovantes').AlvoDoComprovante, papel: import('@/lib/cofre/comprovantes').PapelDoPagamento, arquivo: string) => void;
  tirarDoPagamento: (alvo: import('@/lib/cofre/comprovantes').AlvoDoComprovante, arquivo: string) => void;
  removerComprovante: (alvo: Pick<import('@/lib/cofre/comprovantes').AlvoDoComprovante, 'id'>) => void;
  tirarArquivoDoDocumento: (id: string, arquivo: string) => void;
  removerAnteriorDoDocumento: (id: string, anteriorId: string) => void;
  removerDocumento: (id: string) => void;
  juntarParaDesejo: (id: string, preco?: number) => ItemDoCofre;
  anotarCompraNoCofre: (listaId: string, valor: number) => LancamentoDoCofre;
  // Ateliê (ADR-022).
  atelieItens: import('@/lib/atelie/tipos').ItemDoAtelie[];
  atelieRegistros: import('@/lib/atelie/tipos').RegistroDoAtelie[];
  addArte: (entrada: import('./atelie').EntradaDeArte) => import('@/lib/atelie/tipos').Arte;
  updateArte: (id: string, entrada: import('./atelie').EntradaDeArte) => void;
  removerArte: (id: string) => void;
  addObra: (arteId: string, entrada: import('./atelie').EntradaDeObra) => import('@/lib/atelie/tipos').Obra;
  updateObra: (id: string, entrada: import('./atelie').EntradaDeObra) => void;
  removerObra: (id: string) => void;
  addIdeia: (paiId: string, texto: string) => import('@/lib/atelie/tipos').Ideia;
  updateIdeia: (id: string, mudancas: { texto?: string; fixada?: boolean; obraId?: string }) => void;
  ideiaViraObra: (id: string, titulo: string) => import('@/lib/atelie/tipos').Obra;
  removerIdeia: (id: string) => void;
  registrarSessao: (arteId: string, entrada: import('./atelie').EntradaDeSessao) => import('@/lib/atelie/tipos').RegistroDeSessao;
  removerSessao: (id: string) => void;
  addMetaDaArte: (arteId: string, entrada: import('./atelie').EntradaDeMeta) => Task;
  removerMetaDaArte: (taskId: string) => void;
  concluirCicloDoAtelie: (habit: Habit, date: Date, minutos: number, cronometrado: boolean) => number;
  desfazerCicloDoAtelie: (habit: Habit, date: Date) => void;
  acertarAtelie: () => void;
  addEvento: (arteId: string, entrada: import('./atelie').EntradaDeEvento) => import('@/lib/atelie/tipos').Evento;
  updateEvento: (id: string, entrada: import('./atelie').EntradaDeEvento) => void;
  removerEvento: (id: string) => void;
  lancarEventoNoOficio: (id: string, oficioId: string) => void;
  addMidia: (paiId: string, entrada: import('./atelie').EntradaDeMidia) => import('@/lib/atelie/tipos').Midia;
  removerMidia: (id: string) => void;
  carregarMapaDaArte: (arteId: string, mapaId: string) => number;
  addTopicoDaArte: (arteId: string, entrada: import('./atelie').EntradaDeTopico) => import('@/lib/atelie/tipos').Topico;
  updateTopicoDaArte: (id: string, entrada: import('./atelie').EntradaDeTopico) => void;
  estadoDoTopicoDaArte: (id: string, estado: import('@/lib/atelie/tipos').EstadoDoTopico) => void;
  estadoDoNivelDaArte: (arteId: string, nivel: import('@/lib/atelie/tipos').NivelDoTopico, estado: import('@/lib/atelie/tipos').EstadoDoTopico) => number;
  nivelarArte: (arteId: string, ids: readonly string[]) => number;
  removerTopicoDaArte: (id: string) => void;
  mostrarTopicoDaArte: (id: string) => void;
  revisarTopicoDaArte: (id: string, lembrou: boolean) => void;
  cofreItens: ItemDoCofre[];
  cofreLancamentos: LancamentoDoCofre[];
  addItemDoCofre: (entrada: EntradaDeItem) => ItemDoCofre;
  updateItemDoCofre: (id: string, entrada: EntradaDeItem) => ItemDoCofre;
  removeItemDoCofre: (id: string) => void;
  apagarCofre: () => void;
  anotarNoCofre: (entrada: EntradaDoCofre) => LancamentoDoCofre;
  mudarLancamento: (id: string, entrada: { valor: number; dia: string; descricao?: string }) => LancamentoDoCofre;
  removeLancamento: (id: string) => void;
  acertarSaldo: (valor: number) => LancamentoDoCofre;
  moverNaMeta: (id: string, valor: number, sentido: 'guardar' | 'retirar') => LancamentoDoCofre;
  importarExtrato: (linhas: readonly import('@/lib/cofre/extrato').LinhaDoExtrato[], saldo?: { valor: number; dia: string }) => void;
  ajustarAutomatico: (itemId: string, periodo: string, ajuste: { valor: number; dia: string; naoAconteceu?: boolean }) => LancamentoDoCofre;
  pagarNoCofre: (itemId: string, periodo: string, opcoes?: { valor?: number; dia?: string }) => LancamentoDoCofre;
  desfazerPagamento: (itemId: string, periodo: string) => void;
  registrarPagamentoDoCiclo: (itemId: string, periodo: string, quando: Date, valor?: number) => void;
  removerPagamentosDoCiclo: (itemId: string, periodos: readonly string[]) => void;
  colocarContaNosCiclos: (id: string) => Habit;
  ligarContaAoCiclo: (id: string, habitId: string) => Habit;
  tirarContaDosCiclos: (id: string) => void;
  colocarRevisaoNosCiclos: () => Habit;
  tirarRevisaoDosCiclos: () => void;

  // ========== ASTROLÁBIO (src/stores/app/astrologia.ts) ==========
  pessoasDoAstrolabio: Pessoa[];
  salvarPessoa: (pessoa: Pessoa) => void;
  apagarPessoa: (id: string) => void;
  diarioDoCeu: NotaDoCeu[];
  salvarNotaDoCeu: (dia: string, texto: string, agora?: Date) => void;
  apagarNotaDoCeu: (dia: string) => void;

  // ========== OFÍCIO (src/stores/app/oficio.ts) ==========
  workJobs: Oficio[];
  workExceptions: Excecao[];
  workShifts: TurnoRegistrado[];
  addOficio: (entrada: EntradaOficio) => Oficio;
  updateOficio: (id: string, entrada: EntradaOficio, valeDesde?: string) => Oficio;
  removerVersaoFutura: (id: string, valeDesde: string) => void;
  encerrarOficio: (id: string, dia: string) => void;
  reabrirOficio: (id: string) => void;
  removeOficio: (id: string) => void;
  addExcecao: (oficioId: string, entrada: EntradaExcecao) => Excecao;
  removeExcecao: (id: string) => void;
  entrarNoPonto: (oficioId: string, date?: Date) => TurnoRegistrado;
  registrarTurnoAvulso: (oficioId: string, dia: string, inicio: string, minutos: number) => TurnoRegistrado;
  pausarPonto: (oficioId: string, date?: Date) => void;
  voltarAoPonto: (oficioId: string, date?: Date) => void;
  sairDoPonto: (oficioId: string, date?: Date) => TurnoRegistrado | null;
  removeTurnoRegistrado: (id: string) => void;
  prepararConclusaoDoOficio: (habit: Habit, date: Date) => { conclusao: ConclusaoDoOficio; previstoMinutos: number } | null;
  soltarPrevistosDoOficio: (habit: Habit, date: Date) => void;
  // Os campos do dia por profissão: só para acompanhar, nunca mudam pontos.
  anotarNoDia: (oficioId: string, dia: string, campoId: string, valor: unknown) => void;
  escolherFamiliaDoOficio: (oficioId: string, familia: IdDaFamilia | 'nenhuma' | null) => void;
  ligarCampoDoOficio: (oficioId: string, campoId: string, ligado: boolean) => void;
  criarCampoDoOficio: (oficioId: string, entrada: { nome: string; tipo: TipoDeCampo; opcoes?: readonly string[] }) => void;
  tirarCampoDoOficio: (oficioId: string, campoId: string) => void;
  registrarAutoavaliacao: (oficioId: string, dia: string, avaliacao: { foco?: number; desgaste?: number; nota?: string }) => void;

  // ========== ALIMENTAÇÃO (src/stores/app/alimentacao.ts) ==========
  foodEntries: Lancamento[];
  pantryFoods: Alimento[];
  alimentosEmCasa: import('@/lib/alimentacao/em-casa').AlimentoEmCasa[];
  porEmCasa: (entrada: import('@/lib/alimentacao/em-casa').EntradaEmCasa) => import('@/lib/alimentacao/em-casa').AlimentoEmCasa;
  ajustarEmCasa: (id: string, entrada: import('@/lib/alimentacao/em-casa').EntradaEmCasa) => void;
  abrirEmCasa: (id: string, ate: string) => void;
  tirarDeCasa: (id: string, quanto?: number) => { acabou: boolean };
  voltarParaCasa: (item: import('@/lib/alimentacao/em-casa').AlimentoEmCasa) => void;
  alimentacaoSettings: () => AlimentacaoSettings;
  renomearCicloDoCaldeirao: () => void;
  addFood: (destino: Destino, alimento: Alimento, origem: 'taco' | 'despensa' | 'receita', quanto: Quantidade) => Lancamento;
  saveRecipe: (entrada: EntradaDeReceita, id?: string) => Alimento;
  saveSavedMeal: (nome: string, entradaIds: readonly string[]) => void;
  addSavedMeal: (id: string, destino: Destino) => void;
  removeSavedMeal: (id: string) => void;
  removeDoseFoods: (dose: string) => void;
  addQuickFood: (destino: Destino, entrada: { nome?: string; kcal: number; proteina?: number | null }) => Lancamento;
  repeatFoods: (origemIds: readonly string[], destino: { dia: string; refeicaoId?: string; meta?: Meta | null }) => number;
  skipMeal: (destino: Destino) => void;
  removeFoodEntry: (id: string) => void;
  savePantryFood: (entrada: EntradaDeAlimento, id?: string) => Alimento;
  setPantryFoodArchived: (id: string, arquivado: boolean) => void;
  toggleFavoriteFood: (id: string) => void;
  saveFoodProfile: (patch: Partial<AlimentacaoSettings>) => void;
  saveMeals: (lista: readonly Refeicao[]) => void;
  removeAllFood: () => void;
  putCaldeiraoInCycles: () => Habit;
  takeCaldeiraoOutOfCycles: () => void;

  // ========== REPOUSO (src/stores/app/repouso.ts) ==========
  sleepEntries: RegistroDeSono[];
  repousoSettings: () => RepousoSettings;
  metaDoSono: (dia: string) => number;
  addSono: (entrada: EntradaDeSono) => RegistroDeSono;
  updateSono: (id: string, entrada: EntradaDeSono) => RegistroDeSono;
  removeSono: (id: string) => void;
  removeAllSono: () => void;
  setMetaDoSono: (minutos: number) => void;
  putRepousoInCycles: () => Habit;
  takeRepousoOutOfCycles: () => void;
  addSonho: (entrada: EntradaDeSonho) => RegistroDeSono;
  updateSonho: (id: string, entrada: Omit<EntradaDeSonho, 'dia'>) => RegistroDeSono;
  marcarNaoLembro: (dia: string) => RegistroDeSono | null;
  putSonhosInCycles: () => Habit;
  takeSonhosOutOfCycles: () => void;

  // ========== MARÉ (src/stores/app/mare.ts) ==========
  mares: RegistroMare[];
  addMare: (entrada: EntradaMare, date?: Date) => RegistroMare;
  updateMare: (id: string, entrada: EntradaMare) => RegistroMare;
  removeMare: (id: string) => void;
  removeAllMares: () => void;
  ensureMareHabit: () => Habit;
  putMareInCycles: () => Habit;
  takeMareOutOfCycles: () => void;
  addBook: (entrada: EntradaLivro) => Livro;
  updateBook: (bookId: string, entrada: EntradaLivro) => Livro;
  removeBook: (bookId: string) => void;
  startReading: (bookId: string, plano: PlanoDeLeitura) => void;
  stopReading: () => void;
  trocarLivroDaVez: (bookId: string) => void;
  registrarLeitura: (date: Date, registro: { pagina?: number; foco?: FocoDaLeitura }) => void;
  alinharPagina: (antes: readonly import('@/types').HabitCompletion[], date?: Date) => void;
  relerLivro: (bookId: string) => void;

  // ========== TIMER ==========
  timer: TimerState;
  startTimer: (entityId: string, entityType: 'TASK' | 'HABIT', activityDate?: Date) => void;
  pauseTimer: () => void;
  resumeTimer: () => void;
  stopTimer: () => number; // retorna segundos decorridos
  tickTimer: () => void;
  
  // ========== PONTUAÇÕES ==========
  getElementScores: () => ElementScore[];
  getAreaScores: () => AreaScore[];
  getOutsideAreaScores: () => OutsideAreasEntry[];
  getOficioElementScores: () => Record<ElementId, number>;
  getTotalScore: () => number;
  
  // ========== ESTATÍSTICAS ==========
  getCompletedTasksToday: () => number;
  getCompletedTasksThisWeek: () => number;
  getCompletedHabitsToday: () => number;
  getStreak: () => number;
  updateStreak: () => void;
  
  // ========== CRIAÇÃO RÁPIDA ==========
  quickCreate: (title: string, type: 'ACTION' | 'HABIT' | 'DRAFT') => string;
}

/** The `set` every slice receives: it rebuilds what is derived (`src/stores/appStore.ts`). */
export type StoreSet = StoreApi<AppState>['setState'];
export type StoreGet = StoreApi<AppState>['getState'];
