import { completionDay } from '@/lib/cycles/completion-day';
import { cronometroDoCiclo, minutosDaConclusao, tempoMedioMin } from '@/lib/cycles/tempo-da-conclusao';
import { filaDeExecucao } from '@/lib/cycles/execution-order';
import { cycleDateNavigation, isCycleDateSelection } from '@/components/cycles/cycle-date-navigation';
import { PONTEIRO_FINO } from '@/lib/design/ponteiro';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import { ReelMomentos } from '@/components/momentos/ReelMomentos';
import { chaveDoDia } from '@/lib/momentos/momento';
import {
  ESPERA_ROLAGEM_MAX_MS,
  FilaDeAscensoes,
  intervaloEntreCerimonias,
  planoDaCerimonia,
  precisaRolarAteOReel,
  reelAssentou,
  type AscensaoDoReel,
} from '@/lib/momentos/ascensao';
import { assinarAscensoes, emitirAscensao } from '@/lib/progresso/canal';
import type { AscensaoNova } from '@/lib/progresso/eventos';
import { nivelDeVfx, nivelForcado } from '@/lib/momentos/nivel-vfx';
import { conclusoesDoApp, elementoDaSemana } from '@/lib/momentos/elemento-da-semana';
import { DURATION, beatUnless, stagger } from '@/lib/motion/motion';
import { useLuzDoToque, useParalaxe } from '@/components/sanctuary/useCenaViva';
import { useEntradaCiclos } from '@/components/cycles/useEntradaCiclos';
import { PlacarElemental } from '@/components/cycles/PlacarElemental';
import { MaestriaDosCiclos } from '@/components/cycles/MaestriaDosCiclos';
import { AbasDeslizantes } from '@/components/cycles/AbasDeslizantes';
import { ACENTO, AURA, type ElementoId } from '@/lib/design/palette';
import { CycleSigil } from '@/components/cycles/CycleSigil';
import { CabecalhoDoCordao } from '@/components/cycles/ContaDoFio';
import { CartaoDetalhado, CartaoLinha, ContaDoCiclo, MarcaDoCiclo, estiloDoElemento, type AcoesDoCartao, type PecasDoCartao } from '@/components/cycles/CartaoDoCiclo';
import { ExtraAreaFields, SEM_AREAS_EXTRAS, type AreaExtra } from '@/components/cycles/ExtraAreaFields';
import { areasAgregadas, estadoDaMarca, modeloDoCartao, type ContextoDoModelo, type SequenciaDoCartao } from '@/components/cycles/cycle-card-model';
import { readCycleDensity, saveCycleDensity, type CycleDensity } from '@/components/cycles/cycle-density';
import { agruparPorElemento, semanaDoCiclo } from '@/components/cycles/conta-do-fio';
import { BotaoLua } from '@/components/cycles/ceu/BotaoLua';
import { BotaoEstacao } from '@/components/cycles/ceu/BotaoEstacao';
import { lunarSnapshot } from '@/components/temporal/celestial/lunar-presentation';
import { fimDaEstacao, instanteDoCeu, rotuloDeData } from '@/lib/temporal/ceu-dos-ciclos';
import { CycleCalendarNavigation } from '@/components/cycles/CycleCalendarNavigation';
import { RecurrenceEditor, resumoDaAgenda, type RecurrenceEditorValue } from '@/components/cycles/RecurrenceEditor';
import { validateRecurrence, dateToInput } from '@/lib/temporal/recurrence';
import { advanceDailyView } from '@/lib/cycles/daily-view';
import { HydrationCycleLink } from '@/components/hidratacao/HydrationCycleLink';
import { AguaDoCiclo, FundoDeAgua } from '@/components/hidratacao/AguaDoCiclo';
import { findHydrationHabit, goalOf as metaDaAgua } from '@/stores/app/hydration';
import { dailyQuantity } from '@/lib/cycles/daily-tracking';
import { UNIDADE_AGUA, registrosAoDesmarcar } from '@/lib/hidratacao/meta';
import { DosesDoCiclo } from '@/components/botica/DosesDoCiclo';
import { doseAindaNaoChegou, readBoticaSettings } from '@/lib/botica/itens';
import { BoticaDoseCartao, doseTomada, linhasDeDose, type LinhaDeDose } from '@/components/botica/BoticaDoseLinha';
import { subitemKind } from '@/components/cycles/subitem-semantics';
import { CycleSubitemIdentity } from '@/components/cycles/CycleSubitemIdentity';
import { CycleCreationForm } from '@/components/cycles/CycleCreationForm';
import { CycleCreationWizard } from '@/components/cycles/CycleCreationWizard';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { ElementalTimer } from '@/components/elemental/ElementalTimer';
import { getSequencePositionForDate } from '@/lib/temporal/sequence-position';
import { toast } from 'sonner';
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { parseDestinyDate } from '@/components/destiny/destiny-options';
import { CycleSequenceShowcase } from '@/components/cycles/CycleSequenceShowcase';
import { CycleRoutineToolbar } from '@/components/cycles/CycleRoutineToolbar';
import { CycleSubitemComposer } from '@/components/cycles/CycleSubitemComposer';
import { hasCycleFilters, matchesCycleFilters, normalizeCycleSearch, type CycleFilters as CycleFilterState } from '@/components/cycles/cycle-discovery';
import { cycleViewOf, cycleViewState, readDefaultCycleView, saveDefaultCycleView, type CycleLayout, type CycleView } from '@/components/cycles/cycle-views';
import { groupByDayPeriod } from '@/components/cycles/cycle-time';
import './ciclos.css';
import '@/components/cycles/ciclos-uau.css';
import '@/components/elemental/element-discovery.css';
import { 
  Plus, SkipForward, Search,
  ChevronLeft, 
  ChevronDown,
  Play, 
  Pause, 
  Check,
  X,
  Clock,
  ArrowUp,
  ArrowDown,
  MoreVertical,
  Edit2,
  Trash2,
  PlusCircle,
  ListTodo
} from 'lucide-react';
import { AppLayout } from '@/components/layout';
import { LedgerScorePanel } from '@/components/cards/LedgerScorePanel';
import { TreinoNoCiclo, type TreinoDoCartao } from '@/components/workout/TreinoNoCiclo';
import { useAppStore } from '@/stores/appStore';
import { useWorkoutStore } from '@/stores/workoutStore';
import { 
  getAreaById,
  formatDuration, 
  formatTime,
  getSeason,
  getHemisphereFromLatitude,
  WEEKDAYS,
  WEEKDAYS_SHORT,
  AREAS,
} from '@/constants';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { LeituraDoCiclo } from '@/components/leitura/LeituraDoCiclo';
import { EstudoDoCiclo } from '@/components/idiomas/EstudoDoCiclo';
import { LiceuDoCiclo } from '@/components/liceu/LiceuDoCiclo';
import { MareDoCiclo } from '@/components/mare/MareDoCiclo';
import { RepousoDoCiclo } from '@/components/repouso/RepousoDoCiclo';
import { CaldeiraoDoCiclo } from '@/components/caldeirao/CaldeiraoDoCiclo';
import { OficioDoCiclo } from '@/components/oficio/OficioDoCiclo';
import { ListaDoPeriodo } from '@/components/temporal/ListaDoPeriodo';
import { periodOf } from '@/lib/temporal/periodo';
import { EncargosDoDia } from '@/components/temporal/EncargosDoDia';
import { oficioEmFolga } from '@/stores/app/oficio';
import { useCalendarioLocal } from '@/components/oficio/useCalendarioLocal';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import type { Habit, SemanticType } from '@/types';

type ChildExecutionType = SemanticType;
type HabitSemanticMetadata = Habit & {
  executionType?: ChildExecutionType;
  semanticType?: ChildExecutionType;
  semanticValueBackup?: {
    plannedPoints: number;
    plannedTimeMinutes: number;
  } | null;
  semanticStructuralBackup?: {
    plannedPoints: number;
    plannedTimeMinutes: number;
  } | null;
};

type ExecutionTiming = {
  startedAtCycleSeconds: number;
  endedAtCycleSeconds: number;
  elapsedSeconds: number;
};

const findHabitById = (items: Habit[], id: string): Habit | null => {
  for (const item of items) {
    if (item.id === id) return item;
    if (item.childHabits.length > 0) {
      const found = findHabitById(item.childHabits, id);
      if (found) return found;
    }
  }
  return null;
};

import { CapaDeAba } from '@/components/ui/CapaDeAba';
import { vidroRef } from '@/lib/design/vidro-cartao';
import { APP_ROUTES } from '@/lib/app-routes';

const rota = APP_ROUTES.find(r => r.id === 'ciclos')!;
/** A classe de cada densidade no cartão da rotina; a Conta é a de sempre. */
const CLASSE_DA_DENSIDADE: Record<CycleDensity, string> = { detalhado: 'cyc-detalhado ds-runa', linha: 'cyc-linha', conta: 'cyc-conta' };

export const Ciclos: React.FC = () => {
  const reducedMotion = useMotionPreference();
  /** Two ways to look at the same days: the calendar, or the moments kept in them. */
  const navigate = useNavigate();
  const location = useLocation();
  const [destinyParams, setDestinyParams] = useSearchParams();
  const [appliedDestinyIntent, setAppliedDestinyIntent] = useState<string | null>(null);
  const insightsRef = useRef<HTMLDetailsElement>(null);
  const {
    habits,
    customAreas,
    customSubareas,
    completeHabit, 
    uncompleteHabit,
    deleteHabit,
    duplicateHabit,
    moveHabitUp,
    moveHabitDown,
    getHabitsForDate,
    cycleSequences,
    sequenceMemberships,
    createCycleSequence,
    updateCycleSequence,
    toggleCycleSequenceActive,
    reorderHabitsInSequence,
    resetCycleSequenceToStart, skipCycleSequence,
    deleteCycleSequence,
    addHabitToSequence,
    removeHabitFromSequence,
    updateHabit,
    updateHabitChild,
    addHabitChild,
    deleteHabitChild,
    completeHabitChild,
    uncompleteHabitChild,
    toggleHabitChildExpansion,
    moveHabitChildUp,
    moveHabitChildDown,
    reorderHabitChildren,
    promoteHabitChildLevel,
    startTimer,
    stopTimer,
    timer,
    addHabit,
  } = useAppStore();
  
  const normalizeDate = (date: Date) => {
    const normalized = new Date(date);
    normalized.setHours(0, 0, 0, 0);
    return normalized;
  };

  const [selectedDate, setSelectedDate] = useState(() => normalizeDate(new Date()));
  const [visibleDaysCenterDate, setVisibleDaysCenterDate] = useState(() => normalizeDate(new Date()));
  const [manualActiveHabit, setActiveHabit] = useState<string | null>(null);
  const [manualShowTimer, setShowTimer] = useState(false);
  const returnHabit = destinyParams.get('cronometro') === '1' && timer.entityType === 'HABIT'
    ? findHabitById(habits, destinyParams.get('atividade') ?? '') : undefined;
  const resumedHabit = returnHabit?.id === timer.entityId && returnHabit?.childHabits.length === 0 ? returnHabit : undefined;
  const activeHabit = resumedHabit?.id ?? manualActiveHabit;
  const showTimer = manualShowTimer || !!resumedHabit;
  const [showExecutionMode, setShowExecutionMode] = useState(false);
  const [executionCurrentIndex, setExecutionCurrentIndex] = useState(0);
  const [newChildHabitName, setNewChildHabitName] = useState('');
  const [newChildHabitPoints, setNewChildHabitPoints] = useState(1);
  const [newChildHabitMinutes, setNewChildHabitMinutes] = useState('');
  const [activeAddHabitTarget, setActiveAddHabitTarget] = useState<string | null>(null);
  const [showQuickEdit, setShowQuickEdit] = useState(false);
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);
  const [editingHabitIsChild, setEditingHabitIsChild] = useState(false);
  const [editName, setEditName] = useState('');
  const [editArea, setEditArea] = useState<string>('none');
  const [editSubarea, setEditSubarea] = useState<string>('none');
  const [editExtras, setEditExtras] = useState<readonly [AreaExtra, AreaExtra]>(SEM_AREAS_EXTRAS);
  const [editChildType, setEditChildType] = useState<ChildExecutionType>('valuable');
  const [editPoints, setEditPoints] = useState(1);
  const [editTimeMinutes, setEditTimeMinutes] = useState<number>(0);
  const [editTimeSeconds, setEditTimeSeconds] = useState<number>(0);
  const [hasTime, setHasTime] = useState(false);
  const [showQuickCreateCycle, setShowQuickCreateCycle] = useState(false);
  const [quickCreateElement, setQuickCreateElement] = useState<ElementoId | null>(null);
  const [quickCreateAreaId, setQuickCreateAreaId] = useState<string | null>(null);
  const [quickCreateSubareaId, setQuickCreateSubareaId] = useState<string | null>(null);
  const [quickCreateEffort, setQuickCreateEffort] = useState(1);
  const [quickCreateMinutes, setQuickCreateMinutes] = useState(0);
  const [quickCreateCycleName, setQuickCreateCycleName] = useState('');
  const [quickCreateCycleSchedule, setQuickCreateCycleSchedule] = useState<RecurrenceEditorValue>({ type: 'DAILY', config: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] } });
  const [quickCreateCycleError, setQuickCreateCycleError] = useState('');
  const [showQuickCreateSequence, setShowQuickCreateSequence] = useState(false);
  const [quickCreateSequenceName, setQuickCreateSequenceName] = useState('');
  const [quickSequenceRestriction, setQuickSequenceRestriction] = useState<'ANY' | 'WORKOUT'>('ANY');
  const [quickCreateSequenceDaysOfWeek, setQuickCreateSequenceDaysOfWeek] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [draggedMixedCard, setDraggedMixedCard] = useState<{ type: 'habit' | 'sequence'; id: string } | null>(null);
  const [dragOverMixedCard, setDragOverMixedCard] = useState<{ type: 'habit' | 'sequence'; id: string } | null>(null);
  // Presentation only: ids whose seal is playing (cleared by a timer, never by an animation event) and the "Selados" group fold.
  const [selando, setSelando] = useState<ReadonlySet<string>>(() => new Set());
  // Só uma conta fica aberta por vez; as outras seguem fitas. Estado de tela, nada é gravado.
  const [contaAberta, setContaAberta] = useState<string | null>(null);
  const marcarSelando = useCallback((habitId: string) => {
    setSelando((prev) => new Set(prev).add(habitId));
    window.setTimeout(() => setSelando((prev) => { const next = new Set(prev); next.delete(habitId); return next; }), DURATION.settle);
  }, []);
  const [workspaceView, setWorkspaceView] = useState<'routine' | 'sequences'>('routine');
  // A visão da rotina (Todos, Pendentes, Feitos, Elementos) abre na que o usuário deixou como padrão neste aparelho.
  const [defaultCycleView, setDefaultCycleView] = useState<CycleView>(readDefaultCycleView);
  const [cycleLayout, setCycleLayout] = useState<CycleLayout>(() => cycleViewState(defaultCycleView).layout);
  const [cycleFilters, setCycleFilters] = useState<CycleFilterState>(() => ({ query: '', element: 'all', status: cycleViewState(defaultCycleView).status }));
  const [sequenceQuery, setSequenceQuery] = useState('');
  const cycleView = cycleViewOf(cycleFilters.status, cycleLayout);
  const handleCycleView = (view: CycleView) => {
    const next = cycleViewState(view);
    setCycleLayout(next.layout);
    setCycleFilters((prev) => ({ ...prev, status: next.status }));
  };
  const handleDefaultCycleView = (view: CycleView) => { saveDefaultCycleView(view); setDefaultCycleView(view); };
  // A densidade dos cartões (Detalhado, Linha compacta, Conta): a última escolha deste aparelho, em qualquer visão.
  const [cycleDensity, setCycleDensity] = useState<CycleDensity>(readCycleDensity);
  const handleCycleDensity = (density: CycleDensity) => { saveCycleDensity(density); setCycleDensity(density); };
  // O cartão da Botica mostra o que o item vale hoje, também nos ciclos criados antes da regra.
  useEffect(() => { useAppStore.getState().alinharPontosDaBotica(); }, []);
  const drinkWaterAmount = useAppStore(state => state.drinkWaterAmount);
  const [selectedSequenceId, setSelectedSequenceId] = useState<string | null>(null);
  // Nada é apagado em um toque: o menu só abre a pergunta.
  const [exclusao, setExclusao] = useState<{ nome: string; aviso: string; excluir: () => void } | null>(null);
  const pedirExclusao = (nome: string, aviso: string, excluir: () => void) => setExclusao({ nome, aviso, excluir });
  const [sequenceNameDraft, setSequenceNameDraft] = useState('');
  const [sequenceDraftDaysOfWeek, setSequenceDraftDaysOfWeek] = useState<number[]>([0, 1, 2, 3, 4, 5, 6]);
  const [sequenceDraftMemberIds, setSequenceDraftMemberIds] = useState<string[]>([]);
  const [sequenceHabitToAdd, setSequenceHabitToAdd] = useState<string>('none');
  const [editSchedule, setEditSchedule] = useState<RecurrenceEditorValue>({ type: 'DAILY', config: {} });
  const [editScheduleChanged, setEditScheduleChanged] = useState(false);
  const [editScheduleError, setEditScheduleError] = useState('');
  const [draggedSequenceHabitId, setDraggedSequenceHabitId] = useState<string | null>(null);
  const [dragOverSequenceHabitId, setDragOverSequenceHabitId] = useState<string | null>(null);
  const [draggedChildHabit, setDraggedChildHabit] = useState<{ habitId: string; parentId: string } | null>(null);
  const [dragOverChildHabitId, setDragOverChildHabitId] = useState<string | null>(null);
  const [dragOverPromoteParentId, setDragOverPromoteParentId] = useState<string | null>(null);
  const newCycleTriggerRef = useRef<HTMLButtonElement | null>(null);
  const newSequenceTriggerRef = useRef<HTMLButtonElement | null>(null);
  const [userLatitude, setUserLatitude] = useState<number | null>(() => {
    if (typeof window === 'undefined') return null;
    const cachedLatitude = localStorage.getItem('ce:user-latitude');
    if (!cachedLatitude) return null;

    const parsed = Number(cachedLatitude);
    return Number.isNaN(parsed) ? null : parsed;
  });
  const [executionTaskStartCycleSeconds, setExecutionTaskStartCycleSeconds] = useState<number | null>(null);
  const [executionTimings, setExecutionTimings] = useState<Record<string, ExecutionTiming>>({});
  const executionFullRunRef = useRef(false);
  const executionEarnedPointsRef = useRef(0);
  const completionActionLockRef = useRef<Record<string, number>>({});

  const destinyHabitId = destinyParams.get('atividade');
  const destinyDate = destinyParams.get('data');
  const destinyIntent = destinyHabitId ? `${destinyHabitId}:${destinyDate}` : destinyDate ? `day:${destinyDate}` : null;
  if (destinyIntent !== appliedDestinyIntent) {
    const habit = destinyHabitId ? findHabitById(habits, destinyHabitId) : null;
    const date = parseDestinyDate(destinyDate);
    if (!destinyIntent || (date && (!destinyHabitId || habit))) {
      setAppliedDestinyIntent(destinyIntent);
      if (date) {
        setSelectedDate(date);
        const internalSelection = isCycleDateSelection(location.state, destinyIntent);
        if (!internalSelection || appliedDestinyIntent === null) setVisibleDaysCenterDate(date);
        if (!internalSelection) {
          setWorkspaceView('routine');
          setCycleFilters({ query: habit ? habit.title || habit.title : '', element: 'all', status: 'all' });
        }
      }
    }
  }

  const dayShortcuts = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
  const dayWindowShift = 7;

  const toggleWeekday = (
    day: number,
    setter: React.Dispatch<React.SetStateAction<number[]>>
  ) => {
    setter((current) => {
      const hasDay = current.includes(day);
      if (hasDay) {
        // Mantem ao menos um dia selecionado.
        if (current.length <= 1) return current;
        return current.filter((item) => item !== day);
      }
      return [...current, day].sort((a, b) => a - b);
    });
  };

  useEffect(() => {
    if (!navigator.geolocation) {
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const latitude = position.coords.latitude;
        setUserLatitude(latitude);
        localStorage.setItem('ce:user-latitude', String(latitude));
      },
      () => {},
      {
        enableHighAccuracy: false,
        timeout: 8000,
        maximumAge: 1000 * 60 * 60 * 6,
      }
    );
  }, []);

  const handleQuickCreateCycle = () => {
    if (!quickCreateCycleName.trim()) return false;
    try {
      validateRecurrence(quickCreateCycleSchedule.type, quickCreateCycleSchedule.config, selectedDate);
      const quickCreateArea = quickCreateAreaId ? allAreasForEdit.find((area) => area.id === quickCreateAreaId) : undefined;
      addHabit({
        title: quickCreateCycleName.trim(), areaId: quickCreateArea?.id ?? 'sem-categoria', subareaId: quickCreateSubareaId, elementId: quickCreateArea?.elementId ?? 'terra',
        startDate: new Date(selectedDate), recurrenceType: quickCreateCycleSchedule.type,
        recurrenceConfig: quickCreateCycleSchedule.config, plannedPoints: quickCreateEffort, plannedTimeMinutes: quickCreateMinutes,
      });
    } catch (error) { setQuickCreateCycleError(error instanceof Error ? error.message : 'Não foi possível criar o ciclo. Seu preenchimento foi mantido.'); return false; }
    setQuickCreateCycleName('');
    setQuickCreateElement(null);
    setQuickCreateAreaId(null);
    setQuickCreateSubareaId(null);
    setQuickCreateEffort(1);
    setQuickCreateMinutes(0);
    setQuickCreateCycleSchedule({ type: 'DAILY', config: { daysOfWeek: [0, 1, 2, 3, 4, 5, 6] } });
    setQuickCreateCycleError('');
    setShowQuickCreateCycle(false);
    return true;
  };

  const handleQuickCreateSequence = () => {
    if (!quickCreateSequenceName.trim()) return;

    const creationDate = new Date(selectedDate);

    createCycleSequence({
      name: quickCreateSequenceName.trim(),
      memberRestriction: quickSequenceRestriction,
      startDate: creationDate,
      recurrenceType: 'DAILY',
      recurrenceConfig: { daysOfWeek: quickCreateSequenceDaysOfWeek },
    });

    setQuickCreateSequenceName('');
    setQuickSequenceRestriction('ANY');
    setQuickCreateSequenceDaysOfWeek([0, 1, 2, 3, 4, 5, 6]);
    setShowQuickCreateSequence(false);
  };

  const handleMixedCardDragStart = (
    event: React.DragEvent<HTMLDivElement>,
    type: 'habit' | 'sequence',
    id: string
  ) => {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', `${type}:${id}`);
    setDraggedMixedCard({ type, id });
  };

  const handleMixedCardDragOver = (
    event: React.DragEvent<HTMLDivElement>,
    targetType: 'habit' | 'sequence',
    targetId: string
  ) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    if (!draggedMixedCard) return;
    if (draggedMixedCard.type === targetType && draggedMixedCard.id === targetId) return;
    setDragOverMixedCard({ type: targetType, id: targetId });
  };

  const applyMixedCardOrder = (orderedKeys: string[]) => {
    orderedKeys.forEach((key, index) => {
      const [kind, itemId] = key.split(':') as ['habit' | 'sequence', string];
      const nextOrder = index + 1;

      if (kind === 'habit') {
        const targetHabit = habits.find((habit) => habit.id === itemId);
        if (targetHabit && (targetHabit.sortOrder ?? 0) !== nextOrder) {
          updateHabit(itemId, { sortOrder: nextOrder });
        }
        return;
      }

      const targetSequence = cycleSequences.find((sequence) => sequence.id === itemId);
      if (targetSequence && (targetSequence.displayOrder ?? 0) !== nextOrder) {
        updateCycleSequence(itemId, { displayOrder: nextOrder });
      }
    });
  };

  const handleMoveMixedCard = (
    type: 'habit' | 'sequence',
    id: string,
    direction: 'up' | 'down'
  ) => {
    const orderedKeys = mixedCards.map((card) => `${card.type}:${card.id}`);
    const sourceKey = `${type}:${id}`;
    const fromIndex = orderedKeys.findIndex((key) => key === sourceKey);
    if (fromIndex < 0) return;

    const toIndex = direction === 'up' ? fromIndex - 1 : fromIndex + 1;
    if (toIndex < 0 || toIndex >= orderedKeys.length) return;

    const reorderedKeys = [...orderedKeys];
    const [moved] = reorderedKeys.splice(fromIndex, 1);
    reorderedKeys.splice(toIndex, 0, moved);
    applyMixedCardOrder(reorderedKeys);
  };

  const handleMixedCardDrop = (targetType: 'habit' | 'sequence', targetId: string) => {
    if (!draggedMixedCard) {
      setDragOverMixedCard(null);
      return;
    }

    if (draggedMixedCard.type === targetType && draggedMixedCard.id === targetId) {
      setDraggedMixedCard(null);
      setDragOverMixedCard(null);
      return;
    }

    const orderedKeys = mixedCards.map((card) => `${card.type}:${card.id}`);
    const sourceKey = `${draggedMixedCard.type}:${draggedMixedCard.id}`;
    const targetKey = `${targetType}:${targetId}`;

    const fromIndex = orderedKeys.findIndex((key) => key === sourceKey);
    const toIndex = orderedKeys.findIndex((key) => key === targetKey);

    if (fromIndex < 0 || toIndex < 0) {
      setDraggedMixedCard(null);
      setDragOverMixedCard(null);
      return;
    }

    const reorderedKeys = [...orderedKeys];
    const [moved] = reorderedKeys.splice(fromIndex, 1);
    reorderedKeys.splice(toIndex, 0, moved);

    applyMixedCardOrder(reorderedKeys);

    setDraggedMixedCard(null);
    setDragOverMixedCard(null);
  };

  const handleMixedCardDragEnd = () => {
    setDraggedMixedCard(null);
    setDragOverMixedCard(null);
  };

  const handleSequenceMemberDragStart = (habitId: string) => {
    setDraggedSequenceHabitId(habitId);
  };

  const handleSequenceMemberDragOver = (habitId: string) => {
    if (draggedSequenceHabitId && draggedSequenceHabitId !== habitId) {
      setDragOverSequenceHabitId(habitId);
    }
  };

  const handleSequenceMemberDrop = (targetHabitId: string) => {
    if (!selectedSequenceSummary || !draggedSequenceHabitId || draggedSequenceHabitId === targetHabitId) {
      setDraggedSequenceHabitId(null);
      setDragOverSequenceHabitId(null);
      return;
    }

    const orderedHabitIds = sequenceDraftMemberIds;
    const fromIndex = orderedHabitIds.findIndex((id) => id === draggedSequenceHabitId);
    const toIndex = orderedHabitIds.findIndex((id) => id === targetHabitId);

    if (fromIndex < 0 || toIndex < 0) {
      setDraggedSequenceHabitId(null);
      setDragOverSequenceHabitId(null);
      return;
    }

    const nextOrder = [...orderedHabitIds];
    const [moved] = nextOrder.splice(fromIndex, 1);
    nextOrder.splice(toIndex, 0, moved);

    setSequenceDraftMemberIds(nextOrder);

    setDraggedSequenceHabitId(null);
    setDragOverSequenceHabitId(null);
  };

  const handleSequenceMemberDragEnd = () => {
    setDraggedSequenceHabitId(null);
    setDragOverSequenceHabitId(null);
  };

  const handleChildHabitDragStart = (habitId: string, parentId: string) => {
    setDraggedChildHabit({ habitId, parentId });
  };

  const handleChildHabitDragOver = (habitId: string, parentId: string) => {
    if (!draggedChildHabit || draggedChildHabit.parentId !== parentId || draggedChildHabit.habitId === habitId) {
      return;
    }
    setDragOverChildHabitId(habitId);
  };

  const handleChildHabitDrop = (targetHabitId: string, parentId: string, siblingHabits: Habit[]) => {
    if (!draggedChildHabit || draggedChildHabit.parentId !== parentId || draggedChildHabit.habitId === targetHabitId) {
      setDraggedChildHabit(null);
      setDragOverChildHabitId(null);
      setDragOverPromoteParentId(null);
      return;
    }

    const orderedSiblingIds = [...siblingHabits]
      .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
      .map((habit) => habit.id);
    const fromIndex = orderedSiblingIds.findIndex((id) => id === draggedChildHabit.habitId);
    const toIndex = orderedSiblingIds.findIndex((id) => id === targetHabitId);

    if (fromIndex < 0 || toIndex < 0) {
      setDraggedChildHabit(null);
      setDragOverChildHabitId(null);
      setDragOverPromoteParentId(null);
      return;
    }

    const nextOrder = [...orderedSiblingIds];
    const [moved] = nextOrder.splice(fromIndex, 1);
    nextOrder.splice(toIndex, 0, moved);
    reorderHabitChildren(parentId, nextOrder);

    setDraggedChildHabit(null);
    setDragOverChildHabitId(null);
    setDragOverPromoteParentId(null);
  };

  const handlePromoteDragOver = (parentId: string) => {
    if (!draggedChildHabit || draggedChildHabit.parentId !== parentId) return;
    setDragOverPromoteParentId(parentId);
  };

  const handlePromoteDrop = (parentId: string) => {
    if (!draggedChildHabit || draggedChildHabit.parentId !== parentId) {
      setDraggedChildHabit(null);
      setDragOverChildHabitId(null);
      setDragOverPromoteParentId(null);
      return;
    }

    promoteHabitChildLevel(draggedChildHabit.habitId);
    setDraggedChildHabit(null);
    setDragOverChildHabitId(null);
    setDragOverPromoteParentId(null);
  };

  const handleChildHabitDragEnd = () => {
    setDraggedChildHabit(null);
    setDragOverChildHabitId(null);
    setDragOverPromoteParentId(null);
  };

  // Get habits for selected date
  useCalendarioLocal();
  // Ofício de folga (feriado, folga, férias, afastamento): aparece já preenchido, só para avisar. Nunca é falha nem pendência.
  const habitsForDate = (() => {
    const doDia = getHabitsForDate(selectedDate), estado = useAppStore.getState();
    const folgas = habits.filter(habit => habit.sourceModule === 'modulo_oficio' && !doDia.some(item => item.id === habit.id) && oficioEmFolga(estado, habit, selectedDate));
    return folgas.length ? [...doDia, ...folgas] : doDia;
  })();

  const activeNativeSession = useWorkoutStore((state) => state.activeNativeSession);

  // Check if habit is completed for selected date
  const isHabitCompleted = useCallback((habit: Habit) => {
    if (habit.sourceModule === 'modulo_oficio' && oficioEmFolga(useAppStore.getState(), habit, selectedDate)) return true;
    return habit.completions.some(
      (c) => completionDay(c).toDateString() === selectedDate.toDateString()
    );
  }, [selectedDate]);

  // Get completion for date
  const getCompletionForDate = useCallback((habit: Habit) => {
    return habit.completions.find(
      (c) => completionDay(c).toDateString() === selectedDate.toDateString()
    );
  }, [selectedDate]);

  const selectCalendarDate = useCallback((date: Date, recenter = true, keepActivity = false) => {
    const day = normalizeDate(date);
    setSelectedDate(day);
    if (recenter) setVisibleDaysCenterDate(day);
    const destination = cycleDateNavigation(destinyParams.toString(), day, location.state, keepActivity);
    navigate(destination.href, destination.options);
  }, [destinyParams, location.state, navigate]);

  // Navigate days
  const goToPreviousDay = () => {
    const nextCenterDate = new Date(visibleDaysCenterDate);
    nextCenterDate.setDate(nextCenterDate.getDate() - dayWindowShift);
    setVisibleDaysCenterDate(normalizeDate(nextCenterDate));
  };

  const goToNextDay = () => {
    const nextCenterDate = new Date(visibleDaysCenterDate);
    nextCenterDate.setDate(nextCenterDate.getDate() + dayWindowShift);
    setVisibleDaysCenterDate(normalizeDate(nextCenterDate));
  };

  const goToToday = () => {
    const today = normalizeDate(new Date());
    selectCalendarDate(today);
  };

  const selectRelativeVisibleDay = (offset: number) => {
    const nextDate = new Date(visibleDaysCenterDate);
    nextDate.setDate(nextDate.getDate() + offset);
    const normalized = normalizeDate(nextDate);
    selectCalendarDate(normalized, false);
  };

  const isSameDay = (a: Date, b: Date) => {
    return (
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate()
    );
  };

  const formatExecutionSnapshot = (seconds?: number | null) => {
    if (seconds == null) return '--:--:--';
    return formatTime(seconds);
  };

  const beginExecutionTaskTracking = useCallback((task: Habit | null, startCycleSeconds?: number) => {
    if (!task || isHabitCompleted(task)) {
      setExecutionTaskStartCycleSeconds(null);
      return;
    }

    const snapshot = startCycleSeconds ?? timer.elapsedSeconds;
    setExecutionTaskStartCycleSeconds(snapshot);
  }, [isHabitCompleted, timer.elapsedSeconds]);

  const resetExecutionTracking = useCallback(() => {
    setExecutionTaskStartCycleSeconds(null);
    setExecutionTimings({});
    executionEarnedPointsRef.current = 0;
  }, []);

  // Start habit timer
  const handleStartHabit = (habitId: string) => {
    const active = useAppStore.getState().timer;
    if (active.entityId && (active.entityId !== habitId || active.entityType !== 'HABIT')) { toast.info('Retome ou conclua o cronômetro atual antes de iniciar outro.'); return; }
    const targetHabit = findHabitById(habits, habitId);
    if (!targetHabit) return;

    const { actionable } = getExecutionChildren(targetHabit);

    // Caso 2: ciclo com filhos acionáveis entra no Execution Mode.
    if (actionable.length > 0) {
      if (activeHabit && activeHabit !== habitId) {
        stopTimer();
      }

      executionFullRunRef.current = !actionable.some((child) => isHabitCompleted(child));
      const firstPendingIndex = actionable.findIndex((child) => !isHabitCompleted(child));
      const initialIndex = firstPendingIndex >= 0 ? firstPendingIndex : 0;

      setActiveHabit(habitId);
      setExecutionCurrentIndex(initialIndex);
      startTimer(habitId, 'HABIT', selectedDate);
      const initialTask = actionable[initialIndex] ?? null;
      beginExecutionTaskTracking(initialTask, useAppStore.getState().timer.elapsedSeconds);
      setExecutionTimings({});
      executionEarnedPointsRef.current = 0;
      setShowExecutionMode(true);
      setShowTimer(false);
      return;
    }

    // Caso 1: ciclo sem filhos mantém fluxo simples atual.


    if (activeHabit && activeHabit !== habitId) {
      stopTimer();
    }

    setActiveHabit(habitId);
    startTimer(habitId, 'HABIT', selectedDate);
    setShowTimer(true);
    setShowExecutionMode(false);
  };



  const closeExecutionMode = useCallback(() => {
    setShowExecutionMode(false);
    setExecutionCurrentIndex(0);
    setActiveHabit(null);
    resetExecutionTracking();
  }, [resetExecutionTracking]);

  const handleExecutionModalChange = (open: boolean) => {
    if (open) {
      setShowExecutionMode(true);
      return;
    }

    if (!activeHabit) {
      setShowExecutionMode(false);
      return;
    }

    const shouldCancel = window.confirm('Deseja cancelar a execucao deste ciclo?');
    if (!shouldCancel) return;

    stopTimer();
    closeExecutionMode();
  };

  const finalizeExecutionCycle = useCallback((medidoAntes?: unknown) => {
    if (!activeHabit) return;

    // Concluir o último item já marca o ciclo e zera o cronômetro: quem chama passa o total lido antes.
    const elapsedSeconds = Math.max(stopTimer(), typeof medidoAntes === 'number' ? medidoAntes : 0);
    const timeSpentMinutes = Math.max(1, Math.ceil(elapsedSeconds / 60));

    const latestHabit = findHabitById(useAppStore.getState().habits, activeHabit);
    const alreadyCompleted = latestHabit ? isHabitCompleted(latestHabit) : false;
    // O total só entra na média quando a execução cobriu o ciclo inteiro (começou sem nenhum item feito).
    const total = executionFullRunRef.current ? elapsedSeconds : 0;
    if (!alreadyCompleted) completeHabit(activeHabit, timeSpentMinutes, selectedDate, { timedSeconds: total });
    else if (latestHabit && total > 0) {
      // O pai já foi marcado pelos itens (só estado): anota o tempo medido, sem mexer em pontos.
      updateHabit(activeHabit, { completions: latestHabit.completions.map((c) =>
        completionDay(c).toDateString() === selectedDate.toDateString() ? { ...c, timedSeconds: total } : c) });
    }

    closeExecutionMode();
  }, [activeHabit, stopTimer, isHabitCompleted, completeHabit, selectedDate, closeExecutionMode]);

  const handleExecutionCompleteCurrentTask = () => {
    if (!activeHabit) return;

    const executionHabit = findHabitById(habits, activeHabit);
    const { actionable } = getExecutionChildren(executionHabit);
    if (actionable.length === 0) {
      finalizeExecutionCycle();
      return;
    }

    const currentTask = actionable[executionCurrentIndex];

    // Se por qualquer motivo o indice atual nao estiver valido, finaliza quando nao houver mais pendencias.
    if (!currentTask) {
      const hasPending = actionable.some((task) => !isHabitCompleted(task));
      if (!hasPending) {
        finalizeExecutionCycle();
      }
      return;
    }

    let nextExecutionEarnedPoints = executionEarnedPointsRef.current;

    const predictedCompletedIds = new Set(
      actionable.filter((task) => isHabitCompleted(task)).map((task) => task.id)
    );

    if (!isHabitCompleted(currentTask)) {
      const endedAtCycleSeconds = timer.elapsedSeconds;
      const startedAtCycleSeconds = executionTaskStartCycleSeconds ?? endedAtCycleSeconds;
      const elapsedSeconds = Math.max(0, endedAtCycleSeconds - startedAtCycleSeconds);
      const timeSpentMinutes = Math.max(1, Math.ceil(elapsedSeconds / 60));

      const points = completeHabitChild(currentTask.id, timeSpentMinutes, selectedDate, {
        startedAtCycleSeconds,
        endedAtCycleSeconds,
        timedSeconds: elapsedSeconds,
      });
      nextExecutionEarnedPoints += points;
      executionEarnedPointsRef.current = nextExecutionEarnedPoints;

      setExecutionTimings((prev) => ({
        ...prev,
        [currentTask.id]: {
          startedAtCycleSeconds,
          endedAtCycleSeconds,
          elapsedSeconds,
        },
      }));

      predictedCompletedIds.add(currentTask.id);
    }

    const latestExecutionHabit = findHabitById(useAppStore.getState().habits, activeHabit);
    const { actionable: latestActionable } = getExecutionChildren(latestExecutionHabit);

    const currentTaskLatestIndex = latestActionable.findIndex((task) => task.id === currentTask.id);
    const nextPendingAfterCurrent = latestActionable.findIndex(
      (task, index) => index > currentTaskLatestIndex && !isHabitCompleted(task)
    );
    const firstPendingIndex = latestActionable.findIndex((task) => !isHabitCompleted(task));
    const nextPendingIndex = nextPendingAfterCurrent >= 0 ? nextPendingAfterCurrent : firstPendingIndex;

    // Ultima pendencia concluida: encerra o ciclo no mesmo clique.
    if (nextPendingIndex < 0) {
      finalizeExecutionCycle(timer.elapsedSeconds);
      return;
    }

    setExecutionCurrentIndex(nextPendingIndex);
    const nextTask = latestActionable[nextPendingIndex] ?? null;
    beginExecutionTaskTracking(nextTask, timer.elapsedSeconds);
  };

  const handleExecutionBackTask = () => {
    setExecutionCurrentIndex((prev) => {
      const nextIndex = Math.max(0, prev - 1);
      const previousTask = executionActionableChildren[nextIndex] ?? null;
      beginExecutionTaskTracking(previousTask);
      return nextIndex;
    });
  };

  const handleExecutionTogglePause = () => {
    if (timer.isRunning) {
      useAppStore.getState().pauseTimer();
      return;
    }
    useAppStore.getState().resumeTimer();
  };

  const handleExecutionCancel = () => {
    if (!activeHabit) return;

    const shouldCancel = window.confirm('Deseja cancelar a execucao deste ciclo?');
    if (!shouldCancel) return;

    stopTimer();
    closeExecutionMode();
  };

  const handleTimerModalChange = (open: boolean) => {
    if (!open) { setActiveHabit(null); const next = new URLSearchParams(destinyParams); next.delete('cronometro'); setDestinyParams(next, { replace: true, preventScrollReset: true, state: location.state }); }
    setShowTimer(open);
  };

  const observedDay = useRef(new Date().toDateString());
  useEffect(() => {
    const refreshDay = () => {
      if (activeHabit || document.hidden) return;
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const previousDay = observedDay.current;
      if (today.toDateString() === previousDay) return;
      observedDay.current = today.toDateString();
      const nextDate = advanceDailyView(selectedDate, previousDay, today);
      if (nextDate !== selectedDate) selectCalendarDate(nextDate, false, true);
      setVisibleDaysCenterDate(current => advanceDailyView(current, previousDay, today));
    };
    const timeout = window.setTimeout(refreshDay, 0);
    const interval = window.setInterval(refreshDay, 30_000);
    window.addEventListener('focus', refreshDay);
    document.addEventListener('visibilitychange', refreshDay);
    return () => { window.clearTimeout(timeout); window.clearInterval(interval); window.removeEventListener('focus', refreshDay); document.removeEventListener('visibilitychange', refreshDay); };
  }, [activeHabit, selectedDate, selectCalendarDate]);

  // Complete habit directly without opening timer.
  const withCompletionLock = (habitId: string, action: () => void) => {
    const lockKey = `${habitId}-${normalizeDate(selectedDate).toDateString()}`;
    const isLocked = (completionActionLockRef.current[lockKey] || 0) > 0;

    if (isLocked) {
      return;
    }

    completionActionLockRef.current[lockKey] = 1;

    action();

    setTimeout(() => {
      delete completionActionLockRef.current[lockKey];
    }, 700);
  };

  // Marcar com o cronômetro aberto neste ciclo encerra-o e usa o tempo medido; sem ele, vale o previsto.
  const tempoAoMarcar = (habit: Habit) => {
    const segundos = cronometroDoCiclo(useAppStore.getState().timer, habit.id, selectedDate) ? stopTimer() : null;
    if (activeHabit === habit.id) {
      if (segundos === null) stopTimer();
      setShowTimer(false);
      setActiveHabit(null);
    }
    return { minutos: minutosDaConclusao(segundos, habit.plannedTimeMinutes), medido: segundos ? { timedSeconds: segundos } : undefined };
  };

  // O ciclo do módulo de Hidratação: o checkbox fala de água (um segundo ciclo vindo de outro aparelho segue comum).
  const ehCicloDaAgua = (habit: Habit) => habit.id === findHydrationHabit(useAppStore.getState().habits)?.id;

  // O ciclo de um item da Botica: o checkbox do cartão fala de todas as doses do dia.
  const itemDaBotica = (habit: Habit) => habit.sourceModule === 'modulo_botica'
    ? readBoticaSettings(useAppStore.getState().user.botica).itens.find((item) => item.id === habit.sourceRefId) : undefined;
  const marcarDoses = (habit: Habit, marcar: boolean) => {
    const item = itemDaBotica(habit);
    if (!item) return;
    const cedo = item.horarios.filter((h) => doseAindaNaoChegou(selectedDate, h.hora, new Date())).map((h) => h.hora);
    if (marcar && cedo.length && !window.confirm(`Marcar também o que ainda não chegou (${cedo.join(', ')})?`)) return;
    const { takeBoticaDose, undoBoticaDose } = useAppStore.getState();
    try { item.horarios.forEach((h) => { if (marcar) takeBoticaDose(item.id, h.id, selectedDate); else undoBoticaDose(item.id, h.id, selectedDate); }); }
    catch (error) { toast.error(error instanceof Error ? error.message : 'Não foi possível marcar.'); }
  };

  // O ciclo da Maré conclui pelo registro do dia: o checkbox abre o registro em vez de marcar por conta própria.
  const abrirMare = (habit: Habit) => { if (habit.sourceModule !== 'modulo_mare') return false; navigate(`/mare?dia=${chaveDoDia(selectedDate)}&registrar=1`); return true; };

  // O Sono da noite só conclui pela noite registrada: o checkbox abre o registro.
  const abrirRepouso = (habit: Habit) => { if (habit.sourceModule !== 'modulo_sono') return false; navigate(`/repouso?dia=${chaveDoDia(selectedDate)}&registrar=1`); return true; };

  // O Sustento do dia só conclui pelo dia registrado: o checkbox abre o Caldeirão.
  const abrirCaldeirao = (habit: Habit) => { if (habit.sourceModule !== 'modulo_alimentacao') return false; navigate(`/caldeirao?dia=${chaveDoDia(selectedDate)}`); return true; };

  const handleQuickCompleteHabit = (habit: Habit) => {
    if (abrirMare(habit) || abrirRepouso(habit) || abrirCaldeirao(habit)) return;
    withCompletionLock(habit.id, () => {
    const { minutos, medido } = tempoAoMarcar(habit);
    if (ehCicloDaAgua(habit)) useAppStore.getState().completeHydrationDay(selectedDate, minutos, medido);
    else if (itemDaBotica(habit)) marcarDoses(habit, true);
    else if (habit.childHabits.length > 0) completeHabitChild(habit.id, minutos, selectedDate, medido);
    else completeHabit(habit.id, minutos, selectedDate, medido);
    });
  };

  const handleQuickUncompleteHabit = (habit: Habit) => {
    if (habit.sourceModule === 'modulo_oficio' && oficioEmFolga(useAppStore.getState(), habit, selectedDate)) { toast('Dia de folga: nada a desfazer.'); return; }
    if (habit.sourceModule === 'modulo_mare') { toast('A conclusão da Maré acompanha os registros: apague o último registro do dia na Maré para desfazer.'); navigate(`/mare?dia=${chaveDoDia(selectedDate)}`); return; }
    if (habit.sourceModule === 'modulo_sono') { toast('A conclusão acompanha a noite registrada: corrija ou apague a noite no Repouso para desfazer.'); navigate(`/repouso?dia=${chaveDoDia(selectedDate)}`); return; }
    if (habit.sourceModule === 'modulo_alimentacao') { toast('A conclusão acompanha o diário: apague um lançamento no Caldeirão para desfazer.'); navigate(`/caldeirao?dia=${chaveDoDia(selectedDate)}`); return; }
    withCompletionLock(habit.id, () => {
      if (itemDaBotica(habit)) { marcarDoses(habit, false); return; }
      if (!ehCicloDaAgua(habit)) { uncompleteHabit(habit.id, selectedDate); return; }
      const { items } = dailyQuantity(habit.dailyEntries ?? [], selectedDate, UNIDADE_AGUA);
      const { mlBebidos } = registrosAoDesmarcar(items, metaDaAgua(habit, selectedDate));
      // Goles registrados à mão só saem com um sim.
      if (mlBebidos > 0 && !window.confirm(`Desmarcar apaga ${mlBebidos.toLocaleString('pt-BR')} ml dos últimos registros de água. Continuar?`)) return;
      useAppStore.getState().uncheckHydrationDay(selectedDate);
    });
  };

  const handleQuickCompleteChildHabit = (child: Habit) => {
    withCompletionLock(child.id, () => {
      const { minutos, medido } = tempoAoMarcar(child);
      completeHabitChild(child.id, minutos, selectedDate, medido);
    });
  };

  const handleQuickUncompleteChildHabit = (child: Habit) => {
    withCompletionLock(child.id, () => {
      uncompleteHabitChild(child.id, selectedDate);
    });
  };

  // Stop and complete habit from simple timer modal.
  const handleStopAndComplete = () => {
    if (!activeHabit) return;

    const elapsedSeconds = stopTimer();
    const timeSpentMinutes = Math.max(1, Math.ceil(elapsedSeconds / 60));

    completeHabit(activeHabit, timeSpentMinutes, selectedDate, { timedSeconds: elapsedSeconds });
    setShowTimer(false);
    setActiveHabit(null);

  };

  const handleAddChildHabit = (parentHabitId: string) => {
    if (!newChildHabitName.trim()) return;

    const parsedMinutes = newChildHabitMinutes.trim() ? Number(newChildHabitMinutes) : null;

    addHabitChild(parentHabitId, {
      title: newChildHabitName.trim(),
      semanticType: 'valuable',
      plannedPoints: newChildHabitPoints > 0 ? newChildHabitPoints : 1,
      plannedTimeMinutes: parsedMinutes && parsedMinutes > 0 ? parsedMinutes : undefined,
    });

    setNewChildHabitName('');
    setNewChildHabitPoints(1);
    setNewChildHabitMinutes('');
    setActiveAddHabitTarget(null);
  };

  const getChildExecutionType = (child: Habit): ChildExecutionType => {
    return subitemKind(child as HabitSemanticMetadata);
  };

  const buildChildTypeTransition = (child: Habit, targetType: ChildExecutionType) => {
    const metadata = child as HabitSemanticMetadata;
    const currentType = getChildExecutionType(child);
    if (currentType === targetType) return {};

    const currentSnapshot = {
      plannedPoints: Math.max(0, child.plannedPoints ?? 0),
      plannedTimeMinutes: Math.max(0, child.plannedTimeMinutes ?? 0),
    };

    const updates: Partial<Habit> & {
      semanticType?: ChildExecutionType;
      semanticValueBackup?: HabitSemanticMetadata['semanticValueBackup'];
      semanticStructuralBackup?: HabitSemanticMetadata['semanticStructuralBackup'];
    } = {
      semanticType: targetType,
      semanticValueBackup: metadata.semanticValueBackup ?? null,
      semanticStructuralBackup: metadata.semanticStructuralBackup ?? null,
    };

    if (currentType === 'valuable') {
      updates.semanticValueBackup = currentSnapshot;
    }

    if (currentType === 'structural') {
      updates.semanticStructuralBackup = currentSnapshot;
    }

    return updates;
  };

  const handleSelectEditChildType = (targetType: ChildExecutionType) => {
    if (targetType === 'valuable' && editingHabit) {
      const metadata = editingHabit as HabitSemanticMetadata;
      const currentType = getChildExecutionType(editingHabit);
      const restored = currentType === 'valuable'
        ? { plannedPoints: editPoints, plannedTimeMinutes: hasTime ? editTimeMinutes + editTimeSeconds / 60 : 0 }
        : metadata.semanticValueBackup;
      setEditPoints(Math.max(1, restored?.plannedPoints || 1));
      const minutes = Math.max(0, restored?.plannedTimeMinutes || 0);
      setHasTime(minutes > 0);
      setEditTimeMinutes(Math.floor(minutes));
      setEditTimeSeconds(Math.round((minutes % 1) * 60));
    } else if (targetType !== 'valuable') {
      setHasTime(false);
    }
    setEditChildType(targetType);
  };

  const getExecutionChildren = (habit: Habit | null) => {
    if (!habit) {
      return {
        actionable: [] as Habit[],
        textItems: [] as Habit[],
      };
    }

    const orderedChildren = [...habit.childHabits].sort((a, b) => {
      const aOrder = a.sortOrder ?? Number.MAX_SAFE_INTEGER;
      const bOrder = b.sortOrder ?? Number.MAX_SAFE_INTEGER;
      if (aOrder !== bOrder) return aOrder - bOrder;
      return a.title.localeCompare(b.title);
    });

    const actionable = filaDeExecucao(habit.childHabits).map((passo) => passo.item);
    const textItems = orderedChildren.filter((child) => getChildExecutionType(child) === 'text');

    return { actionable, textItems };
  };

  const getMembersForSequence = (sequenceId: string) => {
    return sequenceMemberships
      .filter((membership) => membership.sequenceId === sequenceId)
      .sort((a, b) => a.position - b.position);
  };
  const canSkipSequence = (sequence: typeof cycleSequences[number]) => {
    const members = getMembersForSequence(sequence.id);
    return selectedDate.toDateString() === new Date().toDateString() && sequence.status === 'ACTIVE' && members.length > 0 &&
      (!sequence.lastCompletedDate || new Date(sequence.lastCompletedDate).toDateString() !== selectedDate.toDateString()) &&
      !members.some((member) => {
        const habit = findHabitById(habits, member.habitId);
        return habit?.completions.some((completion) => completionDay(completion).toDateString() === selectedDate.toDateString()) ||
          habit?.isInProgress || (activeNativeSession && (activeNativeSession.coreHabitId === member.habitId || (!activeNativeSession.coreHabitId && activeNativeSession.templateId === habit?.sourceRefId)));
      });
  };
  const handleSkipSequence = (sequenceId: string) => {
    const sequence = cycleSequences.find((item) => item.id === sequenceId);
    if (!sequence || !canSkipSequence(sequence)) return;
    try { skipCycleSequence(sequenceId, selectedDate); }
    catch (error) { toast.error(error instanceof Error ? error.message : 'Não foi possível pular a vez.'); }
  };

  const sequenceSummaries = cycleSequences.filter((sequence) => sequence.status !== 'PLANNING').map((sequence, index) => {
    const members = getMembersForSequence(sequence.id);
    const totalMembers = members.length;
    const displayPosition = getSequencePositionForDate(sequence, totalMembers, selectedDate);
    const currentMembership = totalMembers > 0
      ? members[displayPosition]
      : null;
    const currentHabit = currentMembership ? findHabitById(habits, currentMembership.habitId) : null;

    return {
      sequence,
      displayOrder: sequence.displayOrder ?? habits.length + index + 1,
      totalMembers,
      currentHabit,
      currentHabitName: currentHabit?.title || 'Sem ciclo atual',
      currentPositionLabel: totalMembers > 0
        ? `${displayPosition + 1}/${totalMembers}`
        : '0/0',
    };
  }).sort((a, b) => a.displayOrder - b.displayOrder);

  const selectedSequenceSummary = selectedSequenceId
    ? sequenceSummaries.find((item) => item.sequence.id === selectedSequenceId) || null
    : null;

  const openCycleSequenceEditor = (sequenceId: string) => {
    const sequence = cycleSequences.find((item) => item.id === sequenceId);
    if (!sequence) return;
    setSequenceNameDraft(sequence.name);
    setSequenceDraftDaysOfWeek([...(sequence.recurrenceConfig.daysOfWeek ?? [0, 1, 2, 3, 4, 5, 6])]);
    setSequenceDraftMemberIds(getMembersForSequence(sequenceId).map((membership) => membership.habitId));
    setSequenceHabitToAdd('none');
    setWorkspaceView('sequences');
    setSelectedSequenceId(sequenceId);
  };

  const selectedSequenceMembers = selectedSequenceSummary
    ? sequenceDraftMemberIds.map((habitId, position) => ({
        membership: sequenceMemberships.find((item) => item.sequenceId === selectedSequenceSummary.sequence.id && item.habitId === habitId)
          ?? { id: `draft-${habitId}`, sequenceId: selectedSequenceSummary.sequence.id, habitId, position, addedAt: new Date(0) },
        habit: findHabitById(habits, habitId),
      }))
    : [];

  const availableSequenceHabits = selectedSequenceSummary
    ? habits
        .filter((habit) => !habit.controlledBySequenceId || habit.controlledBySequenceId === selectedSequenceSummary.sequence.id)
        .filter((habit) => !sequenceDraftMemberIds.includes(habit.id))
        .sort((a, b) => a.title.localeCompare(b.title))
    : [];

  const moveDraftSequenceMember = (habitId: string, direction: 'up' | 'down') => {
    setSequenceDraftMemberIds((current) => {
      const index = current.indexOf(habitId);
      const target = index + (direction === 'up' ? -1 : 1);
      if (index < 0 || target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  };

  const handleSaveCycleSequenceDraft = () => {
    if (!selectedSequenceSummary || !sequenceNameDraft.trim()) return;
    const { sequence } = selectedSequenceSummary;
    const currentMemberIds = useAppStore.getState().sequenceMemberships
      .filter((membership) => membership.sequenceId === sequence.id)
      .map((membership) => membership.habitId);
    const targetMemberIds = sequenceDraftMemberIds;

    updateCycleSequence(sequence.id, {
      name: sequenceNameDraft.trim(),
      recurrenceType: 'DAILY',
      recurrenceConfig: { ...sequence.recurrenceConfig, daysOfWeek: sequenceDraftDaysOfWeek },
    });
    currentMemberIds.filter((id) => !targetMemberIds.includes(id)).forEach((id) => removeHabitFromSequence(sequence.id, id));
    targetMemberIds.filter((id) => !currentMemberIds.includes(id)).forEach((id) => addHabitToSequence(sequence.id, id));
    reorderHabitsInSequence(sequence.id, targetMemberIds);
    setSelectedSequenceId(null);
    setSequenceHabitToAdd('none');
    toast.success('Sequência atualizada.');
  };

  const standaloneHabitsForDate = useMemo(() => {
    const seenIds = new Set<string>();

    return habitsForDate
      .filter((habit) => !habit.controlledBySequenceId)
      .filter((habit) => {
        if (seenIds.has(habit.id)) {
          return false;
        }
        seenIds.add(habit.id);
        return true;
      });
  }, [habitsForDate]);
  const visibleSequenceIdsForDate = useMemo(() => new Set(
    habitsForDate
      .map((habit) => habit.controlledBySequenceId)
      .filter((sequenceId): sequenceId is string => Boolean(sequenceId))
  ), [habitsForDate]);

  const mixedCards = (() => {
    const habitCards = standaloneHabitsForDate.map((habit) => ({
      type: 'habit' as const,
      id: habit.id,
      order: habit.sortOrder ?? 0,
      habit,
    }));

    const sequenceCards = sequenceSummaries
      .filter((summary) => summary.sequence.status === 'ACTIVE' && visibleSequenceIdsForDate.has(summary.sequence.id))
      .map((summary) => ({
        type: 'sequence' as const,
        id: summary.sequence.id,
        order: summary.displayOrder,
        summary,
      }));

    return [...habitCards, ...sequenceCards].sort((a, b) => {
      if (a.order !== b.order) return a.order - b.order;
      if (a.type === b.type) return a.id.localeCompare(b.id);
      return a.type === 'sequence' ? -1 : 1;
    });
  })();

  const isMixedCardCompleted = (card: (typeof mixedCards)[number]): boolean => {
    if (card.type === 'habit') {
      return isHabitCompleted(card.habit);
    }

    const currentHabit = card.summary?.currentHabit;
    if (!currentHabit) return false;
    return isHabitCompleted(currentHabit);
  };

  // The stored order is the only order here; each view only filters it or splits it for reading.
  const displayedMixedCards = mixedCards;

  const allAreasForEdit = useMemo(() => {
    const elementOrder = ['terra', 'fogo', 'agua', 'ar'] as const;

    return elementOrder.flatMap((elementId) => [
      ...AREAS.filter((area) => area.elementId === elementId),
      ...customAreas.filter((area) => area.elementId === elementId),
    ]);
  }, [customAreas]);

  const getMergedSubareasForArea = (areaId: string) => {
    const selectedArea = allAreasForEdit.find((area) => area.id === areaId);
    const builtInSubareas = (selectedArea?.subareas || []).filter((subarea) => subarea.parentId === areaId);
    const persistedSubareas = customSubareas[areaId] || [];

    const uniqueById = new Map(
      [...builtInSubareas, ...persistedSubareas].map((subarea) => [subarea.id, subarea])
    );

    return Array.from(uniqueById.values());
  };

  const handleOpenEditHabit = (habitId: string, isChild = false) => {
    const habit = findHabitById(habits, habitId);
    if (!habit) return;

    setEditingHabitId(habitId);
    setEditingHabitIsChild(isChild);
    setEditName(habit.title);
    setEditArea(habit.areaId || 'none');
    setEditSubarea(habit.subareaId || 'none');
    setEditExtras([
      { areaId: habit.areaSecondaryId1 || 'none', subareaId: habit.subareaSecondaryId1 || 'none' },
      { areaId: habit.areaTertiaryId1 || 'none', subareaId: habit.subareaTertiaryId1 || 'none' },
    ]);
    setEditPoints(habit.plannedPoints || 1);
    setEditChildType(isChild ? getChildExecutionType(habit) : 'valuable');
    setEditSchedule({ type: habit.recurrenceType, config: { ...habit.recurrenceConfig } });
    setEditScheduleChanged(false);
    setEditScheduleError('');
    const totalMinutes = habit.plannedTimeMinutes || 0;
    setEditTimeMinutes(Math.floor(totalMinutes));
    setEditTimeSeconds(Math.round((totalMinutes % 1) * 60));
    setHasTime(totalMinutes > 0);
    setShowQuickEdit(true);
  };

  const handleSaveEdit = () => {
    if (!editingHabitId || !editName.trim()) return;

    const habit = findHabitById(habits, editingHabitId);
    if (!habit) return;

    if (editScheduleChanged && !editingHabitIsChild) {
      try { validateRecurrence(editSchedule.type, editSchedule.config, habit.startDate ?? habit.createdAt); }
      catch (error) { setEditScheduleError(error instanceof Error ? error.message : 'Confira a agenda.'); return; }
    }

    const isAggregatorLocked = habit.childHabits.length > 0;
    const targetChildType = editingHabitIsChild ? editChildType : getChildExecutionType(habit);
    const isEditingNonValuable = editingHabitIsChild && targetChildType !== 'valuable';
    const nextPlannedTimeMinutes = isAggregatorLocked
      ? habit.plannedTimeMinutes
      : (!isEditingNonValuable && hasTime && (editTimeMinutes > 0 || editTimeSeconds > 0)
        ? editTimeMinutes + (editTimeSeconds / 60)
        : 0);

    const nextAreaId = isEditingNonValuable ? 'sem-categoria' : editArea === 'none' ? habit.areaId : editArea;
    const selectedSubareaId = editSubarea === 'none' ? null : editSubarea || null;
    const selectedSubareaBelongsToArea = Boolean(
      selectedSubareaId && getMergedSubareasForArea(nextAreaId).some((subarea) => subarea.id === selectedSubareaId)
    );
    const nextSubareaId = isEditingNonValuable
      ? null
      : isAggregatorLocked
        ? habit.subareaId
        : selectedSubareaBelongsToArea ? selectedSubareaId : null;
    // Extras sem repetição e sem buraco: sem a secundária, a terciária passa a ser a secundária.
    const extras = isEditingNonValuable || nextAreaId === 'sem-categoria' ? [] : editExtras.filter((extra, index) =>
      extra.areaId !== 'none' && extra.areaId !== nextAreaId && editExtras.findIndex((other) => other.areaId === extra.areaId) === index);
    const subareaDaExtra = (extra?: AreaExtra) => extra && getMergedSubareasForArea(extra.areaId).some((item) => item.id === extra.subareaId) ? extra.subareaId : null;

    const transition = editingHabitIsChild ? buildChildTypeTransition(habit, targetChildType) : {};
    const payload: Partial<Habit> = {
      ...transition,
      title: editName.trim(),
      ...(editingHabitIsChild ? { semanticType: targetChildType } : {}),
      areaId: nextAreaId,
      subareaId: nextSubareaId,
      // Um agregador não paga pontos próprios: as áreas extras dele só servem de herança para as etapas novas.
      ...(isAggregatorLocked ? {} : {
        areaSecondaryId1: extras[0]?.areaId ?? null, subareaSecondaryId1: subareaDaExtra(extras[0]),
        areaTertiaryId1: extras[1]?.areaId ?? null, subareaTertiaryId1: subareaDaExtra(extras[1]),
      }),
      plannedPoints: isEditingNonValuable ? 0 : isAggregatorLocked ? habit.plannedPoints : Math.max(1, editPoints),
      baseValue: isEditingNonValuable ? 0 : habit.baseValue,
      ...(!editingHabitIsChild ? {
        recurrenceType: editScheduleChanged ? editSchedule.type : habit.recurrenceType,
        recurrenceConfig: editScheduleChanged ? editSchedule.config : habit.recurrenceConfig,
      } : {}),
      plannedTimeMinutes: nextPlannedTimeMinutes,
      elementId: (allAreasForEdit.find((area) => area.id === nextAreaId)?.elementId || habit.elementId),
    };

    if (editingHabitIsChild) {
      updateHabitChild(editingHabitId, payload);
    } else {
      updateHabit(editingHabitId, payload);
    }

    setShowQuickEdit(false);
    setEditingHabitId(null);
    setEditingHabitIsChild(false);
    setEditChildType('valuable');
    setEditName('');
    setEditArea('none');
    setEditSubarea('none');
    setEditExtras(SEM_AREAS_EXTRAS);
    setEditScheduleChanged(false);
    setEditScheduleError('');
    setEditPoints(1);
    setEditTimeMinutes(0);
    setEditTimeSeconds(0);
    setHasTime(false);
  };

  // Get active habit data
  const activeHabitData = activeHabit ? findHabitById(habits, activeHabit) : null;
  const executionChildren = getExecutionChildren(activeHabitData);
  const executionActionableChildren = executionChildren.actionable;
  const executionTextChildren = executionChildren.textItems;
  const executionCurrentTask = executionActionableChildren[executionCurrentIndex] || null;
  const executionCurrentPath = activeHabitData && executionCurrentTask
    ? filaDeExecucao(activeHabitData.childHabits).find((passo) => passo.item.id === executionCurrentTask.id)?.caminho.join(' › ')
    : '';
  const executionPreviousTask = executionCurrentIndex > 0
    ? executionActionableChildren[executionCurrentIndex - 1]
    : null;
  const executionPreviousTaskCompletion = executionPreviousTask
    ? getCompletionForDate(executionPreviousTask)
    : undefined;
  const executionPreviousTimingFromSession = executionPreviousTask
    ? executionTimings[executionPreviousTask.id]
    : undefined;
  const executionNextTask = executionActionableChildren.find(
    (task, index) => index > executionCurrentIndex && !isHabitCompleted(task)
  ) || null;
  const executionCompletedCount = executionActionableChildren.filter((child) => isHabitCompleted(child)).length;
  const executionProgressPercent = executionActionableChildren.length > 0
    ? (executionCompletedCount / executionActionableChildren.length) * 100
    : 0;
  const executionTaskElapsedSeconds = useMemo(() => {
    if (!showExecutionMode || executionTaskStartCycleSeconds == null) return 0;
    return Math.max(0, timer.elapsedSeconds - executionTaskStartCycleSeconds);
  }, [showExecutionMode, executionTaskStartCycleSeconds, timer.elapsedSeconds]);

  // The ascension ceremony: one at a time. The page first brings the Reel into
  // view (the person may be scrolled far down), waits for it to arrive, and only
  // then hands the ascension to the Reel, so the animation is seen happening.
  const reelBlocoRef = useRef<HTMLDivElement>(null);
  const reducedMotionRef = useRef(reducedMotion);
  const [ascensaoDoReel, setAscensaoDoReel] = useState<AscensaoDoReel | null>(null);
  useEffect(() => { reducedMotionRef.current = reducedMotion; });
  useEffect(() => {
    const fila = new FilaDeAscensoes<AscensaoNova>();
    const timers = new Set<number>();
    let frame = 0;
    let vivo = true;
    let tocando = false;
    let emPreparo: AscensaoNova | null = null;
    let contador = 0;

    const depois = (ms: number, fn: () => void) => {
      const id = window.setTimeout(() => { timers.delete(id); fn(); }, ms);
      timers.add(id);
    };

    const tocar = (proxima: AscensaoNova) => {
      const reduzido = reducedMotionRef.current;
      const plano = planoDaCerimonia(proxima.nivel, reduzido);
      const comecar = () => {
        if (!vivo) return;
        emPreparo = null;
        contador += 1;
        setAscensaoDoReel({ n: contador, elemento: proxima.elemento, nivel: proxima.nivel });
        depois(intervaloEntreCerimonias(proxima.nivel, reduzido), () => { tocando = false; seguir(); });
      };
      const rolarEEsperar = (bloco: HTMLElement) => {
        const caixa = bloco.getBoundingClientRect();
        if (!precisaRolarAteOReel(caixa.top, caixa.bottom, window.innerHeight)) { comecar(); return; }
        bloco.scrollIntoView({ block: 'center', behavior: plano.rolagem });
        const inicio = performance.now();
        let ultimo = Number.NaN;
        let parado = 0;
        const medir = () => {
          frame = 0;
          if (!vivo) return;
          const r = bloco.getBoundingClientRect();
          const centro = r.top + r.height / 2;
          parado = Math.abs(centro - ultimo) < 0.5 ? parado + 1 : 0;
          ultimo = centro;
          if (reelAssentou(centro, window.innerHeight, parado) || performance.now() - inicio > ESPERA_ROLAGEM_MAX_MS) { comecar(); return; }
          frame = requestAnimationFrame(medir);
        };
        frame = requestAnimationFrame(medir);
      };
      // The Reel may still be loading: wait for its block to exist.
      const esperarOReel = () => {
        if (!vivo) return;
        const bloco = reelBlocoRef.current;
        if (bloco && bloco.getBoundingClientRect().height > 0) rolarEEsperar(bloco);
        else depois(200, esperarOReel);
      };
      emPreparo = proxima;
      esperarOReel();
    };

    function seguir() {
      if (!vivo || tocando) return;
      const proxima = fila.proxima();
      if (!proxima) return;
      tocando = true;
      tocar(proxima);
    }

    const cancelar = assinarAscensoes((ascensao) => { fila.empurrar(ascensao); seguir(); });
    return () => {
      vivo = false;
      cancelar();
      timers.forEach((id) => window.clearTimeout(id));
      if (frame) cancelAnimationFrame(frame);
      // Whatever has not been shown yet is kept for the next time Ciclos opens.
      if (emPreparo) emitirAscensao(emPreparo);
      fila.esvaziar().forEach((resto) => emitirAscensao(resto));
    };
  }, []);

  useEffect(() => {
    if (!showExecutionMode || executionActionableChildren.length === 0) return;

    const hasPending = executionActionableChildren.some((task) => !isHabitCompleted(task));
    if (!hasPending) {
      const frame = window.requestAnimationFrame(() => finalizeExecutionCycle());
      return () => window.cancelAnimationFrame(frame);
    }

    const currentTask = executionActionableChildren[executionCurrentIndex];
    if (currentTask && !isHabitCompleted(currentTask)) return;

    const nextPendingAfterCurrent = executionActionableChildren.findIndex(
      (task, index) => index > executionCurrentIndex && !isHabitCompleted(task)
    );

    const firstPending = executionActionableChildren.findIndex(
      (task) => !isHabitCompleted(task)
    );

    const nextIndex = nextPendingAfterCurrent >= 0 ? nextPendingAfterCurrent : firstPending;
    if (nextIndex >= 0 && nextIndex !== executionCurrentIndex) {
      const frame = window.requestAnimationFrame(() => {
        setExecutionCurrentIndex(nextIndex);
        const nextTask = executionActionableChildren[nextIndex] ?? null;
        beginExecutionTaskTracking(nextTask, timer.elapsedSeconds);
      });
      return () => window.cancelAnimationFrame(frame);
    }
  }, [
    showExecutionMode,
    executionActionableChildren,
    executionCurrentIndex,
    timer.elapsedSeconds,
    beginExecutionTaskTracking,
    finalizeExecutionCycle,
    isHabitCompleted,
  ]);

  // Moon phase and season
  const season = getSeason(selectedDate, { latitude: userLatitude });
  // The sky buttons follow the day picked in the Reel; hemisphere comes from the same latitude as the season.
  const ceu = useMemo(() => {
    const south = getHemisphereFromLatitude(userLatitude) === 'south';
    const fim = fimDaEstacao(selectedDate, (dia) => getSeason(dia, { latitude: userLatitude }));
    return {
      south,
      lua: lunarSnapshot(instanteDoCeu(selectedDate, new Date())),
      fim: fim ? rotuloDeData(fim) : null,
    };
  }, [selectedDate, userLatitude]);

  // Stats
  const completedToday = habitsForDate.filter(isHabitCompleted).length;
  const totalToday = habitsForDate.length;

  // The frame of the open day evolves with the mastery of the day's element
  // (the Grimório's own scale). In development, ?vfx=1|2|3 forces a level.
  const xpDosElementos = useAppStore(state => state.user);
  const getMasteryProgress = useAppStore(state => state.getMasteryProgress);
  // getMasteryProgress reads the store's user, so the user is what invalidates it.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const maestria = useMemo(() => getMasteryProgress(), [getMasteryProgress, xpDosElementos]);
  const vfxForcado = import.meta.env.DEV ? nivelForcado(location.search) : null;
  // The frame's colour is the element the person finished most in the day's week
  // (Monday to Sunday), so it resets every Monday and follows where the week goes.
  const acoesDoApp = useAppStore(state => state.actions);
  const questsDoApp = useAppStore(state => state.quests);
  const projetosDoApp = useAppStore(state => state.projects);
  const conclusoes = useMemo(() => conclusoesDoApp(habits, acoesDoApp, [...questsDoApp, ...projetosDoApp]), [habits, acoesDoApp, questsDoApp, projetosDoApp]);

  // The room's light is the element leading the person's week, read from what
  // they already finished (same helper as the Sanctuary and Pillars; read-only,
  // nothing is written or scored). Gold while the week has no leader.
  const [hojeDaCena] = useState(() => new Date());
  const elementoDaCena = useMemo(() => elementoDaSemana(conclusoes, hojeDaCena).elemento, [conclusoes, hojeDaCena]);
  const luzDaSemana = {
    '--semana-acento': elementoDaCena ? ACENTO[elementoDaCena] : 'rgb(var(--el-gold))',
    '--semana-aura': elementoDaCena ? AURA[elementoDaCena] : '#d6b66f',
  } as React.CSSProperties;
  // Arrival once per opening of the app; coming back is only a short fade.
  const { entrada, abrindo } = useEntradaCiclos();
  const cenaRef = useRef<HTMLDivElement>(null);
  useLuzDoToque(cenaRef);
  useParalaxe(cenaRef, !reducedMotion);
  // How a block of the page arrives. The first time in an opening of the app it
  // rises in the order of the sequence (light, header, panel, days, then the
  // list); coming back it only fades. `atraso` is where in that sequence it sits.
  const chegada = (atraso: number) => ({
    initial: entrada === 'plena' ? { opacity: 0, y: 16 } : { opacity: 0 },
    animate: { opacity: 1, y: 0, transition: beatUnless(reducedMotion, entrada === 'plena' ? 'settle' : 'reveal', { delay: entrada === 'plena' ? atraso : 0 }) },
  });
  // A cycle card: in the opening it waits for the list, then each one a step
  // after the last; changing the day cascades them in at once. The delay lives
  // inside `animate`, so it never slows the layout moves of a reorder.
  const cartaoDeCiclo = (indice: number) => {
    if (abrindo && entrada === 'breve') {
      return { initial: { opacity: 0 }, animate: { opacity: 1, scale: 1, y: 0, transition: beatUnless(reducedMotion, 'reveal') } };
    }
    const atraso = (abrindo ? DURATION.conjure / 1000 : 0) + stagger(Math.min(indice, 8));
    return {
      initial: { opacity: 0, scale: 0.95, y: 12 },
      animate: { opacity: 1, scale: 1, y: 0, transition: beatUnless(reducedMotion, 'settle', { delay: atraso }) },
    };
  };

  // Read-only: how many cycles each day of the Reel has done, from the same
  // store data the routine below reads.
  const diasDoReel = useMemo(() => dayShortcuts.map((offset) => {
    const date = new Date(visibleDaysCenterDate);
    date.setDate(date.getDate() + offset);
    const doDia = getHabitsForDate(date);
    const ciclos = doDia.map((habit) => ({
      elementId: habit.elementId,
      feito: habit.completions.some(
        (completion) => completionDay(completion).toDateString() === date.toDateString(),
      ),
    }));
    const feitos = ciclos.filter((ciclo) => ciclo.feito).length;
    const elemento = elementoDaSemana(conclusoes, date).elemento;
    return {
      dia: chaveDoDia(date), data: date, feitos, total: doDia.length, hoje: isSameDay(date, new Date()),
      elemento,
      nivel: vfxForcado ?? nivelDeVfx(elemento ? maestria[elemento].level : null),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [visibleDaysCenterDate, getHabitsForDate, habits, maestria, vfxForcado, conclusoes]);

  const isAddTargetForHabit = (habitId: string) => activeAddHabitTarget === habitId;

  // `marcaNova`: nas densidades novas o checkbox do subitem tem três estados; na Conta segue o selo de sempre.
  const renderChildHabits = (childHabits: Habit[], depth = 0, parentHabitId?: string, marcaNova = false): React.ReactNode => {
    const sortedHabits = [...childHabits].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

    // Helper para renderizar badges de área/subárea de um child
    const renderChildAreaBadges = (child: Habit) => {
      const childType = getChildExecutionType(child);
      const childArea = allAreasForEdit.find((area) => area.id === child.areaId) || getAreaById(child.areaId);
      const childAreaDisplayName = childArea?.name || 'Sem Categoria';
      const childSubarea = child.subareaId ? getAreaById(child.subareaId) : undefined;
      const childHasChildren = child.childHabits.length > 0;

      if (childType === 'text') return null;
      
      // Se tem filhos, calcula e mostra badges agregados dos netos
      if (childHasChildren && child.areaId) {
        const childAggregatedAreaList = areasAgregadas(child.childHabits);

        return childAggregatedAreaList.map(([areaId, data]) => {
          const aggArea = allAreasForEdit.find((a) => a.id === areaId) || AREAS.find((a) => a.id === areaId);
          const aggSubarea = data.subareaId ? getAreaById(data.subareaId) : undefined;
          if (!aggArea) return null;
          const badgeLabel = `+${Math.round(data.points)} ${aggArea.name}${aggSubarea ? ` | ${aggSubarea.name}` : ''}`;
          return (
            <Badge 
              key={areaId}
              variant="outline"
              className="cycle-subitem-area-badge text-xs min-w-0 max-w-full"
              style={{ 
                backgroundColor: `${aggArea.color}10`, 
                borderColor: `${aggArea.color}50`,
                color: aggArea.color 
              }}
              title={badgeLabel}
            >
              <span>{badgeLabel}</span>
            </Badge>
          );
        });
      }
      
      // Se não tem filhos, mostra badge próprio
      if (child.areaId && childType === 'valuable') {
        const badgeLabel = `+${Math.round(child.plannedPoints)} ${childAreaDisplayName}${childSubarea ? ` | ${childSubarea.name}` : ''}`;
        return (
          <Badge
            key="own-area"
            variant="outline"
            className="cycle-subitem-area-badge text-xs min-w-0 max-w-full"
            style={{
              backgroundColor: `${(childArea?.color || '#808080')}20`,
              borderColor: `${(childArea?.color || '#808080')}80`,
              color: childArea?.color || '#808080',
            }}
            title={badgeLabel}
          >
            <span>{badgeLabel}</span>
          </Badge>
        );
      }
      return null;
    };

    return (
      <div className="cycle-child-tree" data-nested={depth > 0} data-deep={depth > 1}>
        {parentHabitId && draggedChildHabit?.parentId === parentHabitId && (
          <div
            onDragOver={(event) => {
              event.preventDefault();
              handlePromoteDragOver(parentHabitId);
            }}
            onDrop={(event) => {
              event.preventDefault();
              handlePromoteDrop(parentHabitId);
            }}
            className={`mb-2 rounded-lg border border-dashed px-3 py-1.5 text-xs transition-colors ${
              dragOverPromoteParentId === parentHabitId
                ? 'border-mystic-gold/70 bg-mystic-gold/15 text-mystic-gold'
                : 'border-white/20 text-white/50'
            }`}
          >
            Solte aqui para mover para o mesmo nivel do pai
          </div>
        )}
        {sortedHabits.map((child) => {
          const childType = subitemKind(child as HabitSemanticMetadata);
          const childIsCheckable = childType === 'valuable' || childType === 'structural';
          const childCompleted = isHabitCompleted(child);
          const childCompletion = getCompletionForDate(child);
          const hasChildren = child.childHabits.length > 0;
          const childExpanded = child.isExpanded ?? false;
          const childElementId: ElementoId = (allAreasForEdit.find((entry) => entry.id === child.areaId) || getAreaById(child.areaId))?.elementId ?? child.elementId;

          return (
            <div key={child.id} className="cycle-subitem-node space-y-2" data-kind={childType} data-completed={childType !== 'text' && childCompleted}>
              <div
                draggable={PONTEIRO_FINO}
                onDragStart={() => {
                  if (parentHabitId) {
                    handleChildHabitDragStart(child.id, parentHabitId);
                  }
                }}
                onDragOver={(event) => {
                  event.preventDefault();
                  if (parentHabitId) {
                    handleChildHabitDragOver(child.id, parentHabitId);
                  }
                }}
                onDrop={(event) => {
                  event.preventDefault();
                  if (parentHabitId) {
                    handleChildHabitDrop(child.id, parentHabitId, sortedHabits);
                  }
                }}
                onDragEnd={handleChildHabitDragEnd}
                className={`cycle-child-row ${
                  dragOverChildHabitId === child.id ? 'border border-mystic-gold/60 bg-mystic-gold/10' : ''
                }`}
              >
                {childIsCheckable && marcaNova ? (
                  <MarcaDoCiclo tamanho="filho" estado={estadoDaMarca(child, isHabitCompleted)} titulo={child.title}
                    onMarcar={() => handleQuickCompleteChildHabit(child)} onDesmarcar={() => handleQuickUncompleteChildHabit(child)} />
                ) : childIsCheckable ? (
                  <button type="button" role="checkbox" aria-checked={childCompleted}
                    onClick={(event) => {
                      event.stopPropagation();
                      if (childCompleted) handleQuickUncompleteChildHabit(child);
                      else handleQuickCompleteChildHabit(child);
                    }}
                    aria-label={`${childCompleted ? 'Desmarcar' : 'Concluir'} ${child.title}`}
                    className="ds-selo cycle-task-checkbox cycle-child-check" data-tamanho="filho">
                    <CycleSigil element={childElementId} size="child" filled={childCompleted} />
                    {childCompleted && <Check size={12} aria-hidden="true" />}
                  </button>
                ) : (
                  <span className="cycle-child-check-spacer" aria-hidden="true" />
                )}

                <div className="cycle-main-content flex-1 min-w-0">
                  <CycleSubitemIdentity name={child.title} kind={childType} completed={childCompleted}
                    expanded={childExpanded} onToggle={hasChildren ? () => toggleHabitChildExpansion(child.id) : undefined} />
                  <div className="cycle-subitem-metadata mt-1 text-xs">
                    {childType !== 'text' && (
                      <div className="cycle-subitem-area-row">
                        {renderChildAreaBadges(child)}
                      </div>
                    )}

                    {childType !== 'text' && tempoMedioMin(child.completions) !== null && (
                      <span className="text-white/50">média {formatDuration(tempoMedioMin(child.completions)!)}</span>
                    )}
                    {childType === 'valuable' && child.plannedTimeMinutes > 0 && (
                      <Badge variant="outline" className="bg-white/5 text-white/60 text-xs">
                        <Clock className="w-3 h-3 mr-1" />
                        {formatDuration(child.plannedTimeMinutes)}
                      </Badge>
                    )}
                  </div>
                  {childIsCheckable && childCompleted && childCompletion && childCompletion.timeSpentMinutes > 0 && (
                    <div className="mt-1 text-xs text-mystic-gold">
                      Completado em {childCompletion.timeSpentMinutes}min
                    </div>
                  )}
                </div>

                <div className="cycle-child-actions">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="p-1 rounded hover:bg-white/10" aria-label={`Ações de ${child.title}`} title="Mais opções">
                        <MoreVertical className="w-3 h-3 text-white/40" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="cycle-menu bg-mystic-purple border-white/10">
                      {childType !== 'text' && <DropdownMenuItem onClick={() => setActiveAddHabitTarget(child.id)}><PlusCircle className="w-4 h-4 mr-2" />Adicionar subitem</DropdownMenuItem>}
                      <DropdownMenuItem onClick={() => handleOpenEditHabit(child.id, true)}>
                        <Edit2 className="w-3 h-3 mr-2" />
                        Editar
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => moveHabitChildUp(child.id)}>
                        <ArrowUp className="w-3 h-3 mr-2" />
                        Mover para cima
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => moveHabitChildDown(child.id)}>
                        <ArrowDown className="w-3 h-3 mr-2" />
                        Mover para baixo
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => pedirExclusao(child.title, 'O subitem e o que estiver dentro dele serão apagados.', () => deleteHabitChild(child.id))} className="text-red-400">
                        <Trash2 className="w-3 h-3 mr-2" />
                        Excluir
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>

              {childType !== 'text' && isAddTargetForHabit(child.id) && (
                <CycleSubitemComposer name={newChildHabitName} points={newChildHabitPoints} minutes={newChildHabitMinutes}
                  onName={setNewChildHabitName} onPoints={setNewChildHabitPoints} onMinutes={setNewChildHabitMinutes}
                  onAdd={() => handleAddChildHabit(child.id)} onCancel={() => setActiveAddHabitTarget(null)} />
              )}

              {hasChildren && childExpanded && (
                <div className="mt-2">
                  {renderChildHabits(child.childHabits, depth + 1, child.id, marcaNova)}
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  // Computed variables for edit form
  const editingHabit = editingHabitId ? findHabitById(habits, editingHabitId) : null;
  const isEditingNote = Boolean(editingHabitIsChild && editChildType === 'text');
  const isEditingNonValuable = Boolean(editingHabitIsChild && editChildType !== 'valuable');
  const isEditAggregatorLocked = Boolean(editingHabit?.childHabits.length);
  const selectedAreaForEdit = editArea !== 'none' ? allAreasForEdit.find((area) => area.id === editArea) : null;
  const dynamicSubareasForEdit = selectedAreaForEdit ? getMergedSubareasForArea(selectedAreaForEdit.id) : [];

  // Presentation filters never change the scheduled collection or its stored order.
  const visibleCycleCards = displayedMixedCards.filter((card) => {
    const habit = card.type === 'habit' ? card.habit : card.summary.currentHabit;
    const area = habit ? allAreasForEdit.find((entry) => entry.id === habit.areaId) : undefined;
    return matchesCycleFilters({
      text: [habit?.title, habit?.description, area?.name, card.type === 'sequence' ? card.summary.sequence.name : ''].filter(Boolean).join(' '),
      element: area?.elementId ?? habit?.elementId,
      completed: isMixedCardCompleted(card),
    }, cycleFilters);
  });
  const visibleSequenceSummaries = sequenceSummaries.filter((item) => normalizeCycleSearch([item.sequence.name, item.sequence.description, item.currentHabitName].filter(Boolean).join(' ')).includes(normalizeCycleSearch(sequenceQuery)));
  // Moving a card swaps it with its neighbour in the stored order, which is only the visible neighbour in the flat, unfiltered view.
  const canReorderVisibleCards = !hasCycleFilters(cycleFilters) && cycleLayout === 'flat';
  const cardCurrentHabit = (card: (typeof visibleCycleCards)[number]) => card.type === 'habit' ? card.habit : card.summary?.currentHabit;
  const cardElementId = (card: (typeof visibleCycleCards)[number]): ElementoId => {
    const habit = cardCurrentHabit(card);
    if (!habit) return 'terra';
    const area = allAreasForEdit.find((entry) => entry.id === habit.areaId) || getAreaById(habit.areaId);
    return area?.elementId ?? habit.elementId;
  };
  // O que cada cartão mostra vem de um modelo só (cycle-card-model.ts), lido pelas três densidades.
  const areaDoModelo = (id: string | null | undefined) => (id ? allAreasForEdit.find((entry) => entry.id === id) || getAreaById(id) : undefined);
  const contextoDoModelo: ContextoDoModelo = { data: selectedDate, concluido: isHabitCompleted, areaDe: areaDoModelo, tempoGastoDe: (habit) => getCompletionForDate(habit)?.timeSpentMinutes };
  // O "+passo" da Linha compacta da Hidratação: um copo, pelo módulo.
  const somarAoDia = (habit: Habit) => {
    try {
      drinkWaterAmount(habit.dailyTracking?.step ?? 250, selectedDate);
    } catch (error) { toast.error(error instanceof Error ? error.message : 'Não foi possível registrar.'); }
  };
  // "Selados": completed cards are shown after the pending ones; the stored order is untouched. A card that was
  // just sealed stays in place until its seal animation ends.
  const isSealedInGroup = (card: (typeof visibleCycleCards)[number]) => {
    const habit = cardCurrentHabit(card);
    return isMixedCardCompleted(card) && !(habit && selando.has(habit.id));
  };
  const groupSealed = cycleFilters.status === 'all' && visibleCycleCards.some(isSealedInGroup);
  const pendingVisibleCards = groupSealed ? visibleCycleCards.filter((card) => !isSealedInGroup(card)) : visibleCycleCards;
  const sealedVisibleCards = groupSealed ? visibleCycleCards.filter(isSealedInGroup) : [];
  const orderedVisibleCards = [...pendingVisibleCards, ...sealedVisibleCards];

  return (
    <AppLayout>
      <MotionConfig reducedMotion="user">
      <div ref={cenaRef} className="cycles-workspace" data-entrada={entrada} style={luzDaSemana}>
      <CapaDeAba capa="ciclos" variante="difusa" titulo={rota.label} subtitulo="Hábitos nos dias da sua recorrência" acao={
        <button ref={newCycleTriggerRef} type="button" className="cyc-novo" data-tipo="primario" onClick={() => setShowQuickCreateCycle(true)}>
          <span className="cyc-novo-placa"><span className="cyc-novo-gema" aria-hidden="true"><ArcaneIcon name="criar" size={14} /></span>Novo ciclo</span>
        </button>
      } />
      <PlacarElemental aoAbrir={() => {
        const section = insightsRef.current;
        if (!section) return;
        section.open = true;
        section.querySelector('summary')?.focus({ preventScroll: true });
        section.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
      }} />
      <MaestriaDosCiclos />
      {/* Day Card: the one real pane of glass of this screen, with the week's light behind it. */}
      <div className="cycle-day-altar">
      <div className="cycle-day-luz" aria-hidden="true" />
      <div className="cycle-day-panel ds-pane material-vidro" ref={vidroRef} data-luz>
        <CycleCalendarNavigation selectedDate={selectedDate} onPrevious={goToPreviousDay} onNext={goToNextDay} onToday={goToToday}
          onSelect={date => selectCalendarDate(date)} />

        <div ref={reelBlocoRef}>
        <ReelMomentos
          ascensao={ascensaoDoReel}
          dias={diasDoReel}
          selecionado={dayShortcuts.findIndex((offset) => {
            const date = new Date(visibleDaysCenterDate);
            date.setDate(date.getDate() + offset);
            return isSameDay(selectedDate, date);
          })}
          aoEscolher={(indice) => {
            if (indice >= 0 && indice < dayShortcuts.length) {
              selectRelativeVisibleDay(dayShortcuts[indice]);
              return;
            }
            // One step past an end of the window: open that day and recentre on it.
            const date = new Date(visibleDaysCenterDate);
            date.setDate(date.getDate() + dayShortcuts[0] + indice);
            selectCalendarDate(date);
          }}
        />
        </div>

        <p className="sr-only">{completedToday} de {totalToday} ciclos concluídos nesta data</p>
      </div>
      </div>

      {/* Moon Phase & Season: outside the pane, so no blurred surface sits over another. */}
      <div className="cycle-sky-links">
        <BotaoLua
          nome={ceu.lua.name}
          phaseAngle={ceu.lua.phaseAngle}
          illuminated={ceu.lua.illuminated}
          waxing={ceu.lua.waxing}
          south={ceu.south}
          onAbrir={() => navigate('/lua')}
        />
        <BotaoEstacao nome={season.name} south={ceu.south} fim={ceu.fim} onAbrir={() => navigate('/estacoes')} />
      </div>

      <AbasDeslizantes className="cycles-view-switch" role="group" aria-label="Visão de Ciclos">
        <button type="button" aria-pressed={workspaceView === 'routine'} aria-controls="cycle-routine-panel" onClick={() => setWorkspaceView('routine')}><ArcaneIcon name="ritual" size={20} />Rotina<span>{displayedMixedCards.length}</span></button>
        <button type="button" aria-pressed={workspaceView === 'sequences'} aria-controls="cycle-library-panel" onClick={() => setWorkspaceView('sequences')}><ArcaneIcon name="ciclo" size={20} />Sequências<span>{sequenceSummaries.length}</span></button>
      </AbasDeslizantes>
      <section id="cycle-routine-panel" aria-label="Rotina da data selecionada" hidden={workspaceView !== 'routine'}>
      {/* Do período (ADR-009): ciclos 1× por semana, mês ou ano e encargos sem dia, até serem feitos; fora do dia impecável. */}
      {selectedDate.toDateString() === new Date().toDateString() && <div className="temporal-semana-planejada">
        {(['week', 'month', 'year'] as const).map(scope => <ListaDoPeriodo key={scope} range={periodOf(scope, selectedDate)} compacta soPendentes />)}
      </div>}
      {/* Encargos com prazo neste dia (Matheus, 10/12/2026): à parte dos ciclos, os mesmos que o fechamento do dia conta. */}
      <EncargosDoDia data={selectedDate} />
      {/* Habits List */}
      <motion.div {...chegada(DURATION.conjure / 1000)}>
        {displayedMixedCards.length > 0 && <CycleRoutineToolbar
          title={selectedDate.toDateString() === new Date().toDateString() ? 'Ciclos de hoje' : `Ciclos de ${selectedDate.toLocaleDateString('pt-BR')}`}
          agendaHref={`/temporal/semana?${new URLSearchParams({ data: dateToInput(selectedDate) })}`}
          filters={cycleFilters} onChange={setCycleFilters}
          total={displayedMixedCards.length} completed={displayedMixedCards.filter(isMixedCardCompleted).length}
          shown={visibleCycleCards.length}
          view={cycleView} defaultView={defaultCycleView} onView={handleCycleView} onDefaultView={handleDefaultCycleView}
          density={cycleDensity} onDensity={handleCycleDensity}
          selos={orderedVisibleCards.map((card) => ({ element: cardElementId(card), done: isMixedCardCompleted(card) }))}
        />}
        <AnimatePresence mode="popLayout">
          {visibleCycleCards.length > 0 ? (
            <div className="cyc-fio" data-densidade={cycleDensity}>
              {(() => {
              const renderCard = (card: (typeof visibleCycleCards)[number], sealedGroup: boolean) => {
                const cartao = cartaoDeCiclo(visibleCycleCards.indexOf(card));
                // Um cartão em qualquer densidade: o modelo é calculado uma vez, as peças (menu, contador, subitens) são as de
                // sempre, e a densidade só escolhe quem desenha. Concluir, desfazer, iniciar e somar são os handlers de hoje.
                const desenharCartao = (o: {
                  tipo: 'habit' | 'sequence'; id: string; habit: Habit; podeArrastar: (concluido: boolean) => boolean;
                  sequencia?: SequenciaDoCartao; horarioDe?: Habit['recurrenceConfig']; menu: React.ReactNode; onPular?: () => void; treino?: TreinoDoCartao;
                }) => {
                  const { habit } = o;
                  const base = modeloDoCartao({ habit, sequencia: o.sequencia, horarioDe: o.horarioDe }, contextoDoModelo);
                  const { treino } = o;
                  const modelo = treino ? treino.ajustar(base) : base;
                  // Folga do ofício: o cartão só avisa, então não mostra pontos, horário nem duração do dia normal.
                  const emFolga = habit.sourceModule === 'modulo_oficio' && oficioEmFolga(useAppStore.getState(), habit, selectedDate);
                  if (emFolga) Object.assign(modelo, { pontos: [], divisao: null, duracaoMin: 0, horario: null, dado: null });
                  const completed = modelo.concluido;
                  const aberta = contaAberta === habit.id;
                  const idCorpo = `conta-${habit.id}`;
                  const concluirPeloSelo = () => {
                    if (treino) { if (treino.marcar()) marcarSelando(habit.id); return; }
                    handleQuickCompleteHabit(habit); marcarSelando(habit.id);
                  };
                  const filhos = habit.childHabits || [];
                  const agua = ehCicloDaAgua(habit);
                  const botica = !!itemDaBotica(habit);
                  const acoes: AcoesDoCartao = {
                    onMarcar: concluirPeloSelo,
                    onDesmarcar: () => (treino ? treino.desmarcar() : handleQuickUncompleteHabit(habit)),
                    // Água e dose não se cronometram: o cartão delas registra em vez de executar. O treino tem o próprio Executar no placar.
                    onIniciar: agua || botica || treino || habit.sourceModule === 'modulo_mare' ? undefined : habit.sourceModule === 'modulo_oficio' || habit.sourceModule === 'modulo_sono' || habit.sourceModule === 'modulo_alimentacao' || (habit.sourceModule === 'modulo_liceu' && habit.sourceRefId === 'aulas') ? undefined : () => handleStartHabit(habit.id),
                    onSomar: modelo.origem === 'hidratacao' ? () => somarAoDia(habit) : undefined,
                    onPular: o.onPular,
                    onAlternarSubitens: () => toggleHabitChildExpansion(habit.id),
                  };
                  const pecas: PecasDoCartao = {
                    menu: completed ? null : o.menu,
                    selo: treino?.selo,
                    contador: treino ? treino.placar
                      : agua ? <AguaDoCiclo habit={habit} date={selectedDate} />
                      : habit.sourceModule === 'modulo_hidratacao' ? <HydrationCycleLink habit={habit} date={selectedDate} />
                      : habit.sourceModule === 'modulo_botica' ? <DosesDoCiclo habit={habit} date={selectedDate} />
                      : habit.sourceModule === 'modulo_leitura' ? <LeituraDoCiclo habit={habit} date={selectedDate} />
                      : habit.sourceModule === 'modulo_idiomas' ? <EstudoDoCiclo habit={habit} date={selectedDate} />
                      : habit.sourceModule === 'modulo_liceu' ? <LiceuDoCiclo habit={habit} date={selectedDate} />
                      : habit.sourceModule === 'modulo_mare' ? <MareDoCiclo date={selectedDate} />
                      : habit.sourceModule === 'modulo_sono' ? <RepousoDoCiclo date={selectedDate} />
                      : habit.sourceModule === 'modulo_alimentacao' ? <CaldeiraoDoCiclo date={selectedDate} />
                      : habit.sourceModule === 'modulo_oficio' ? <OficioDoCiclo habit={habit} date={selectedDate} /> : null,
                    compositor: isAddTargetForHabit(habit.id) ? <CycleSubitemComposer name={newChildHabitName} points={newChildHabitPoints} minutes={newChildHabitMinutes}
                      onName={setNewChildHabitName} onPoints={setNewChildHabitPoints} onMinutes={setNewChildHabitMinutes}
                      onAdd={() => handleAddChildHabit(habit.id)} onCancel={() => setActiveAddHabitTarget(null)} /> : null,
                    subitens: filhos.length > 0 ? renderChildHabits(filhos, 0, habit.id, cycleDensity !== 'conta') : null,
                  };
                  const arrastado = draggedMixedCard?.type === o.tipo && draggedMixedCard.id === o.id;
                  const alternar = () => setContaAberta(aberta ? null : habit.id);
                  return (
                    <motion.div
                      key={`${chaveDoDia(selectedDate)}:${o.tipo === 'sequence' ? `sequence-${o.id}` : o.id}`}
                      data-completed={completed} data-element={modelo.elemento} data-densidade={cycleDensity} data-agua={agua ? '' : undefined} data-botica={botica ? '' : undefined} data-treino={treino ? '' : undefined}
                      data-aberta={aberta && cycleDensity !== 'detalhado' ? '' : undefined}
                      data-em-andamento={activeHabit === habit.id ? 'true' : undefined}
                      data-selando={selando.has(habit.id) ? 'true' : undefined}
                      data-drag-over={dragOverMixedCard?.type === o.tipo && dragOverMixedCard.id === o.id ? 'true' : undefined}
                      style={estiloDoElemento(modelo.elemento)}
                      layout="position"
                      initial={cartao.initial}
                      animate={cartao.animate}
                      exit={{ opacity: 0, scale: 0.95 }}
                      data-luz
                      draggable={canReorderVisibleCards && o.podeArrastar(completed) && !sealedGroup && PONTEIRO_FINO}
                      onDragStart={(event) => handleMixedCardDragStart(event as unknown as React.DragEvent<HTMLDivElement>, o.tipo, o.id)}
                      onDragOver={sealedGroup ? undefined : (event) => handleMixedCardDragOver(event as unknown as React.DragEvent<HTMLDivElement>, o.tipo, o.id)}
                      onDrop={() => canReorderVisibleCards && !sealedGroup && handleMixedCardDrop(o.tipo, o.id)}
                      onDragEnd={handleMixedCardDragEnd}
                      className={`cycle-routine-card ${CLASSE_DA_DENSIDADE[cycleDensity]} ds-pane material-pedra relative${arrastado ? ' opacity-50 scale-[0.99]' : ''}`}
                    >
                      <span className="cycle-luz" aria-hidden="true" />
                      {agua && <FundoDeAgua habit={habit} date={selectedDate} />}
                      {cycleDensity === 'conta'
                        ? <ContaDoCiclo modelo={modelo} pecas={pecas} acoes={acoes} aberta={aberta} idCorpo={idCorpo} onAlternar={alternar} semana={semanaDoCiclo(habit.completions, selectedDate)} />
                        : cycleDensity === 'linha'
                          ? <CartaoLinha modelo={modelo} pecas={pecas} acoes={acoes} aberta={aberta} idCorpo={idCorpo} onAlternar={alternar} />
                          : <CartaoDetalhado modelo={modelo} pecas={pecas} acoes={acoes} />}
                    </motion.div>
                  );
                };

                if (card.type === 'sequence') {
                  const item = card.summary;
                  if (!item) return null;
                  const sequenceHabit = item.currentHabit;

                  if (!sequenceHabit) {
                    return (
                      <motion.div
                        key={`${chaveDoDia(selectedDate)}:sequence-${item.sequence.id}`}
                        layout
                        initial={cartao.initial}
                        animate={cartao.animate}
                        exit={{ opacity: 0, scale: 0.95 }}
                        data-luz
                        data-drag-over={dragOverMixedCard?.type === 'sequence' && dragOverMixedCard.id === item.sequence.id ? 'true' : undefined}
                        style={{ '--cycle-accent': 'var(--cyc-acento)' } as React.CSSProperties}
                        draggable={canReorderVisibleCards && !sealedGroup && PONTEIRO_FINO}
                        onDragStart={(event) => handleMixedCardDragStart(event as unknown as React.DragEvent<HTMLDivElement>, 'sequence', item.sequence.id)}
                        onDragOver={sealedGroup ? undefined : (event) => handleMixedCardDragOver(event as unknown as React.DragEvent<HTMLDivElement>, 'sequence', item.sequence.id)}
                        onDrop={() => canReorderVisibleCards && !sealedGroup && handleMixedCardDrop('sequence', item.sequence.id)}
                        onDragEnd={handleMixedCardDragEnd}
                        className="cycle-routine-card ds-runa ds-pane material-pedra relative p-4 transition-all cursor-grab active:cursor-grabbing"
                      >
                        <span className="cycle-luz" aria-hidden="true" />
                        <div className="flex items-center justify-between gap-3">
                          <p className="font-medium">{item.sequence.name}</p>
                          <span className="cycle-card-meta-note">Sem ciclo atual</span>
                        </div>
                      </motion.div>
                    );
                  }

                  const membros = sequenceMemberships.filter((membership) => membership.sequenceId === item.sequence.id).sort((a, b) => a.position - b.position)
                    .map((membership) => ({ id: membership.id, titulo: findHabitById(habits, membership.habitId)?.title || 'Item indisponível', atual: membership.habitId === sequenceHabit.id }));

                  const sequencia = { id: item.sequence.id, nome: item.sequence.name, passo: item.currentPositionLabel, podePular: canSkipSequence(item.sequence), membros };

                  if (sequenceHabit.sourceModule === 'modulo_treino') {
                    return <TreinoNoCiclo key={`${chaveDoDia(selectedDate)}:sequence-${item.sequence.id}`} habit={sequenceHabit} date={selectedDate}>{(treino) => desenharCartao({
                      tipo: 'sequence', id: item.sequence.id, habit: sequenceHabit, podeArrastar: () => true,
                      sequencia, horarioDe: item.sequence.recurrenceConfig, onPular: () => handleSkipSequence(item.sequence.id), treino,
                      menu: (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild><button aria-label={`Ações de ${sequenceHabit.title}`} className="p-1 rounded-lg hover:bg-white/10"><MoreVertical className="w-4 h-4 text-white/40" /></button></DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="cycle-menu bg-mystic-purple border-white/10">
                            {cycleDensity === 'linha' && <DropdownMenuItem disabled={!canSkipSequence(item.sequence)} onClick={() => handleSkipSequence(item.sequence.id)}><SkipForward className="w-4 h-4 mr-2" />Pular a vez</DropdownMenuItem>}
                            <DropdownMenuItem disabled={!canReorderVisibleCards} onClick={() => handleMoveMixedCard('sequence', item.sequence.id, 'up')}><ArrowUp className="w-4 h-4 mr-2" />Mover para cima</DropdownMenuItem>
                            <DropdownMenuItem disabled={!canReorderVisibleCards} onClick={() => handleMoveMixedCard('sequence', item.sequence.id, 'down')}><ArrowDown className="w-4 h-4 mr-2" />Mover para baixo</DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem onClick={() => navigate('/fitness')}><Edit2 className="w-4 h-4 mr-2" />Editar sequência em Treinos</DropdownMenuItem>
                            <DropdownMenuItem className="text-red-400" onClick={() => navigate('/fitness')}><Trash2 className="w-4 h-4 mr-2" />Excluir sequência em Treinos</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      ),
                    })}</TreinoNoCiclo>;
                  }

                  return desenharCartao({
                    tipo: 'sequence', id: item.sequence.id, habit: sequenceHabit, podeArrastar: () => true,
                    sequencia,
                    horarioDe: item.sequence.recurrenceConfig,
                    onPular: () => handleSkipSequence(item.sequence.id),
                    menu: (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <button aria-label={`Ações de ${sequenceHabit.title}`} className="p-1 rounded-lg hover:bg-white/10">
                            <MoreVertical className="w-4 h-4 text-white/40" />
                          </button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="cycle-menu bg-mystic-purple border-white/10">
                          {cycleDensity === 'linha' && <DropdownMenuItem disabled={!canSkipSequence(item.sequence)} onClick={() => handleSkipSequence(item.sequence.id)}><SkipForward className="w-4 h-4 mr-2" />Pular a vez</DropdownMenuItem>}
                          <DropdownMenuItem onClick={() => setActiveAddHabitTarget(sequenceHabit.id)}><PlusCircle className="w-4 h-4 mr-2" />Adicionar subitem</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => openCycleSequenceEditor(item.sequence.id)}>
                            <Edit2 className="w-4 h-4 mr-2" />Editar sequência
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem disabled={!canReorderVisibleCards} onClick={() => handleMoveMixedCard('sequence', item.sequence.id, 'up')}>
                            <ArrowUp className="w-4 h-4 mr-2" />
                            Mover para cima
                          </DropdownMenuItem>
                          <DropdownMenuItem disabled={!canReorderVisibleCards} onClick={() => handleMoveMixedCard('sequence', item.sequence.id, 'down')}>
                            <ArrowDown className="w-4 h-4 mr-2" />
                            Mover para baixo
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => removeHabitFromSequence(item.sequence.id, sequenceHabit.id)}>
                            <X className="w-4 h-4 mr-2" />
                            Remover da sequência
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => duplicateHabit(sequenceHabit.id)}>
                            <ListTodo className="w-4 h-4 mr-2" />
                            Duplicar
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => handleOpenEditHabit(sequenceHabit.id)}>
                            <Edit2 className="w-4 h-4 mr-2" />
                            Editar
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => pedirExclusao(sequenceHabit.title, 'O ciclo sai da rotina com os subitens e o histórico de dias dele.', () => deleteHabit(sequenceHabit.id))} className="text-red-400">
                            <Trash2 className="w-4 h-4 mr-2" />
                            Excluir
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ),
                  });
                }

                const habit = card.habit;
                if (!habit) return null;
                if (habit.sourceModule === 'modulo_treino') {
                  const abrirNoModulo = (acao: 'edit' | 'delete') => {
                    const template = useWorkoutStore.getState().templates.find((item) => item.id === habit.sourceRefId);
                    navigate(template ? `/fitness?modalidade=${template.modality}&${acao}=${template.id}` : '/fitness');
                  };
                  return <TreinoNoCiclo key={habit.id} habit={habit} date={selectedDate}>{(treino) => desenharCartao({
                    tipo: 'habit', id: habit.id, habit, podeArrastar: (completed) => !completed && !habit.controlledBySequenceId, treino,
                    menu: (
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild><button aria-label={`Ações de ${habit.title}`} className="p-1 rounded-lg hover:bg-white/10"><MoreVertical className="w-4 h-4 text-white/40" /></button></DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="cycle-menu bg-mystic-purple border-white/10">
                          {!habit.controlledBySequenceId && <>
                            <DropdownMenuItem disabled={!canReorderVisibleCards} onClick={() => moveHabitUp(habit.id)}><ArrowUp className="w-4 h-4 mr-2" />Mover para cima</DropdownMenuItem>
                            <DropdownMenuItem disabled={!canReorderVisibleCards} onClick={() => moveHabitDown(habit.id)}><ArrowDown className="w-4 h-4 mr-2" />Mover para baixo</DropdownMenuItem>
                            <DropdownMenuSeparator />
                          </>}
                          <DropdownMenuItem onClick={() => abrirNoModulo('edit')}><Edit2 className="w-4 h-4 mr-2" />Editar em Treinos</DropdownMenuItem>
                          <DropdownMenuItem className="text-red-400" onClick={() => abrirNoModulo('delete')}><Trash2 className="w-4 h-4 mr-2" />Excluir em Treinos</DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    ),
                  })}</TreinoNoCiclo>;
                }

                return desenharCartao({
                  tipo: 'habit', id: habit.id, habit, podeArrastar: (completed) => !completed && !habit.controlledBySequenceId,
                  menu: (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button aria-label={`Ações de ${habit.title}`} className="p-1 rounded-lg hover:bg-white/10">
                          <MoreVertical className="w-4 h-4 text-white/40" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end" className="cycle-menu bg-mystic-purple border-white/10">
                        <DropdownMenuItem onClick={() => setActiveAddHabitTarget(habit.id)}><PlusCircle className="w-4 h-4 mr-2" />Adicionar subitem</DropdownMenuItem>
                        {!habit.controlledBySequenceId && (
                          <>
                            <DropdownMenuItem disabled={!canReorderVisibleCards} onClick={() => moveHabitUp(habit.id)}>
                              <ArrowUp className="w-4 h-4 mr-2" />
                              Mover para cima
                            </DropdownMenuItem>
                            <DropdownMenuItem disabled={!canReorderVisibleCards} onClick={() => moveHabitDown(habit.id)}>
                              <ArrowDown className="w-4 h-4 mr-2" />
                              Mover para baixo
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                          </>
                        )}

                        {habit.controlledBySequenceId ? (
                          <>
                            <DropdownMenuItem
                              onClick={() => removeHabitFromSequence(habit.controlledBySequenceId!, habit.id)}
                            >
                              <X className="w-4 h-4 mr-2" />
                              Remover da sequência
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                          </>
                        ) : (
                          cycleSequences.length > 0 && (
                            <>
                              {cycleSequences.filter((sequence) => sequence.status !== 'PLANNING' &&
                                (sequence.memberRestriction !== 'WORKOUT' || habit.sourceModule === 'modulo_treino')).map((sequence) => (
                                <DropdownMenuItem
                                  key={`${habit.id}-${sequence.id}`}
                                  onClick={() => addHabitToSequence(sequence.id, habit.id)}
                                >
                                  <Plus className="w-4 h-4 mr-2" />
                                  Adicionar em: {sequence.name}
                                </DropdownMenuItem>
                              ))}
                              <DropdownMenuSeparator />
                            </>
                          )
                        )}

                        <DropdownMenuItem onClick={() => duplicateHabit(habit.id)}>
                          <ListTodo className="w-4 h-4 mr-2" />
                          Duplicar
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => handleOpenEditHabit(habit.id)}>
                          <Edit2 className="w-4 h-4 mr-2" />
                          Editar
                        </DropdownMenuItem>
                        <DropdownMenuItem onClick={() => pedirExclusao(habit.title, 'O ciclo sai da rotina com os subitens e o histórico de dias dele.', () => deleteHabit(habit.id))} className="text-red-400">
                          <Trash2 className="w-4 h-4 mr-2" />
                          Excluir
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  ),
                });
              };
              // Visões Todos, Pendentes e Feitos: uma lista só, na ordem do usuário; o que já foi selado desce para o fim.
              if (cycleLayout === 'flat') {
                return <div className="cyc-cordao-lista" data-plana="true">
                  {pendingVisibleCards.map((card) => renderCard(card, false))}
                  {sealedVisibleCards.length > 0 && <div className="cyc-selados-div" role="separator" aria-label={`Concluídos, ${sealedVisibleCards.length}`}><span>Concluídos</span><b>{sealedVisibleCards.length}</b></div>}
                  {sealedVisibleCards.map((card) => renderCard(card, true))}
                </div>;
              }
              // Visão Horário: uma seção por parte do dia, cada uma pela hora marcada; sem horário, no fim. Só leitura.
              if (cycleLayout === 'time') {
                // O ciclo de um item da Botica vira uma linha por dose, cada uma no seu horário.
                type LinhaHorario = { card: (typeof orderedVisibleCards)[number] } | { dose: LinhaDeDose };
                const linhas: LinhaHorario[] = orderedVisibleCards.flatMap((card): LinhaHorario[] => {
                  if (card.type === 'habit' && card.habit.sourceModule === 'modulo_botica') {
                    const doses = linhasDeDose(card.habit, useAppStore.getState().user.botica);
                    if (doses.length) return doses.map(dose => ({ dose }));
                  }
                  return [{ card }];
                });
                const feita = (linha: LinhaHorario) => 'dose' in linha ? doseTomada(linha.dose, selectedDate) : isMixedCardCompleted(linha.card);
                const secoes = groupByDayPeriod(linhas, (linha) => 'dose' in linha ? { time: linha.dose.horario.hora }
                  : linha.card.type === 'habit' ? linha.card.habit.recurrenceConfig : linha.card.summary.sequence.recurrenceConfig);
                return <>{secoes.map((secao, indice) => <React.Fragment key={secao.period ?? 'sem-horario'}>
                  {indice > 0 && <hr className="ds-filete" aria-hidden="true" />}
                  <section className="cyc-periodo" data-periodo={secao.period ?? 'nenhum'} aria-labelledby={`periodo-${secao.period ?? 'nenhum'}`}>
                    <header className="cyc-periodo-cab"><h4 id={`periodo-${secao.period ?? 'nenhum'}`}>{secao.label}</h4><span className="cyc-cordao-conta"><b>{secao.items.filter(feita).length}</b> de {secao.items.length}</span></header>
                    <div className="cyc-cordao-lista">{secao.items.map((linha) => 'dose' in linha
                      ? <BoticaDoseCartao key={`${linha.dose.item.id}:${linha.dose.horario.id}`} linha={linha.dose} date={selectedDate} densidade={cycleDensity} areaDe={areaDoModelo} />
                      : renderCard(linha.card, groupSealed && isSealedInGroup(linha.card)))}</div>
                  </section>
                </React.Fragment>)}</>;
              }
              // Visão Elementos: um cordão por elemento. Só apresentação; a ordem de dentro é a que já vinha.
              const cordoes = agruparPorElemento(orderedVisibleCards, cardElementId);
              return <>
                {cordoes.map((cordao, indice) => {
                  const idTitulo = `cordao-${cordao.element}`;
                  return <React.Fragment key={cordao.element}>
                    {indice > 0 && <hr className="ds-filete" aria-hidden="true" />}
                    <section className="cyc-cordao" data-element={cordao.element} aria-labelledby={idTitulo}>
                      <CabecalhoDoCordao id={idTitulo} element={cordao.element} feitos={cordao.itens.filter(isMixedCardCompleted).length} total={cordao.itens.length} />
                      <div className="cyc-cordao-lista">
                        {cordao.itens.map((card) => renderCard(card, groupSealed && isSealedInGroup(card)))}
                      </div>
                    </section>
                  </React.Fragment>;
                })}
              </>;
              })()}
            </div>
          ) : (
            displayedMixedCards.length > 0 ? <div className="cycle-filter-empty cycle-empty" data-compact="true"><SigilDiamond /><h3>Nenhum ciclo corresponde aos filtros</h3><p>Altere a busca ou veja todos os itens desta data.</p><button type="button" onClick={() => setCycleFilters({ query: '', element: 'all', status: 'all' })}>Ver todos os ciclos do dia</button></div> : <EmptyState onCreate={() => setShowQuickCreateCycle(true)} />
          )}
        </AnimatePresence>
      </motion.div>

      </section>
      <section id="cycle-library-panel" aria-label="Biblioteca de sequências" hidden={workspaceView !== 'sequences'}>
      {/* Sequences */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: stagger(2) }}
        className="cycle-library"
      >
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-mystic text-sm">Sequências</h3>
          <Button
            size="sm"
            variant="outline"
            className="h-8"
            ref={newSequenceTriggerRef}
            onClick={() => { setSequenceQuery(''); setShowQuickCreateSequence((prev) => !prev); }}
          >
            <Plus className="w-3 h-3 mr-1" />
            Nova Sequência
          </Button>
        </div>

        <Dialog open={showQuickCreateSequence} onOpenChange={setShowQuickCreateSequence}>
          <DialogContent className="cycle-dialog cycle-composer-dialog" onCloseAutoFocus={(event) => { event.preventDefault(); newSequenceTriggerRef.current?.focus(); }} aria-labelledby="cycle-new-sequence-title" aria-describedby="cycle-new-sequence-description">
            <DialogHeader><DialogTitle id="cycle-new-sequence-title">Criar sequência</DialogTitle><DialogDescription id="cycle-new-sequence-description">Dê um ritmo aos seus ciclos, um passo por vez.</DialogDescription></DialogHeader>
            <CycleCreationForm kind="sequence" name={quickCreateSequenceName} onNameChange={setQuickCreateSequenceName} days={quickCreateSequenceDaysOfWeek} onToggleDay={day => toggleWeekday(day, setQuickCreateSequenceDaysOfWeek)} startLabel={selectedDate.toLocaleDateString('pt-BR')} onSubmit={handleQuickCreateSequence} onCancel={() => setShowQuickCreateSequence(false)}>
              <label className="cycle-composer-name">Quais ciclos entram nesta sequência?<select value={quickSequenceRestriction} onChange={event => setQuickSequenceRestriction(event.target.value as 'ANY' | 'WORKOUT')}><option value="ANY">Geral — qualquer ciclo</option><option value="WORKOUT">Treinos — apenas treinos</option></select></label>
            </CycleCreationForm>
          </DialogContent>
        </Dialog>

        {sequenceSummaries.length > 0 && <><label className="cycle-search mb-4"><Search size={18} aria-hidden="true" /><span className="sr-only">Buscar sequências</span><input type="search" value={sequenceQuery} onChange={event => setSequenceQuery(event.target.value)} placeholder="Buscar sequência ou ciclo atual" /></label>
        <p className="cycle-library-count" role="status">{visibleSequenceSummaries.length} de {sequenceSummaries.length} sequências</p></>}
        {sequenceSummaries.length > 0 && visibleSequenceSummaries.length === 0 && <div className="cycle-filter-empty"><p>Nenhuma sequência encontrada.</p><button type="button" onClick={() => setSequenceQuery('')}>Limpar busca</button></div>}
        {sequenceSummaries.length === 0 ? (
          <div className="cycle-welcome-showcase"><span className="cycle-welcome-art seq-cadeia" aria-hidden="true"><i /><i /><i /></span><div><h3>Um passo leva ao próximo</h3><p>Reúna seus ciclos em uma sequência e acompanhe qual está na vez.</p><Button onClick={() => setShowQuickCreateSequence(true)} className="cycle-primary"><Plus size={18} aria-hidden="true" />Criar sequência</Button></div></div>
        ) : (
          <div className="space-y-2">
            <p className="text-xs text-white/45">Abra uma sequência para ver os passos e gerenciar sua execução. A ordem da rotina é ajustada na aba Rotina.</p>
            {visibleSequenceSummaries.map((item) => (
              <CycleSequenceShowcase key={item.sequence.id} active={item.sequence.status === 'ACTIVE'} onOpen={() => item.sequence.memberRestriction === 'WORKOUT' || item.currentHabit?.sourceModule === 'modulo_treino' ? navigate(`/fitness?sequence=${encodeURIComponent(item.sequence.id)}`) : openCycleSequenceEditor(item.sequence.id)} name={item.sequence.name} description={item.sequence.description}
                headerExtra={<Badge variant="outline" className="shrink-0 bg-white/5 text-xs">Passo {item.currentPositionLabel}</Badge>}
                members={getMembersForSequence(item.sequence.id).map((membership) => {
                  const member = findHabitById(habits, membership.habitId);
                  return { id: membership.id, name: member?.title || member?.title || 'Ciclo indisponível', current: member?.id === item.currentHabit?.id };
                })}>
                <div className="flex flex-wrap items-center gap-2">
                  <button type="button" title="Pular a vez" aria-label={`Pular a vez de ${item.sequence.name}`} disabled={!canSkipSequence(item.sequence)} onClick={() => handleSkipSequence(item.sequence.id)} className="grid h-8 w-8 place-items-center rounded-lg border border-white/10 text-fitness-primary hover:bg-white/5 disabled:opacity-30"><SkipForward size={15} /></button>
                  <Button size="sm" variant="outline" className="h-8 rounded-lg border-white/10 px-2.5 text-xs" onClick={() => toggleCycleSequenceActive(item.sequence.id)}>{item.sequence.status === 'ACTIVE' ? 'Pausar' : 'Retomar'}</Button>
                  <Button size="sm" variant="outline" className="h-8 rounded-lg border-white/10 px-2.5 text-xs" onClick={() => resetCycleSequenceToStart(item.sequence.id)}>Reiniciar</Button>
                  <Button size="sm" variant="outline" className="h-8 rounded-lg border-white/10 px-2.5 text-xs" onClick={() => item.sequence.memberRestriction === 'WORKOUT' || item.currentHabit?.sourceModule === 'modulo_treino' ? navigate(`/fitness?sequence=${encodeURIComponent(item.sequence.id)}`) : openCycleSequenceEditor(item.sequence.id)}>Detalhes</Button>
                </div>
              </CycleSequenceShowcase>
            ))}
          </div>
        )}
      </motion.div>

      </section>
      {/* An occasional notice, not the first thing under the calendar: today's cycles come first. */}

      <details ref={insightsRef} className="cycles-insights"><summary><ArcaneIcon name="conquista" size={22} /><span>Sua evolução<small>Distribuição dos pontos e atividade recente</small></span><ChevronDown size={20} aria-hidden="true" /></summary><div>
        <div className="cycle-score-showcase"><LedgerScorePanel presentation="explorer" /></div>
      </div></details>
      <details className="cycle-routine-guide cycle-guide"><summary>Ciclo, sequência ou subitem?<ChevronDown size={18} /></summary>
        <dl><div><dt>Ciclo: um hábito da rotina</dt><dd>Cada atividade da sua rotina pode ter seu próprio ciclo, disponível junto às demais no mesmo dia. Marque todos os dias da semana para uma rotina diária. As conclusões anteriores ficam no histórico. Depois de concluir, abra Feitos para acrescentar mais registros naquele dia.</dd></div>
        <div><dt>Sequência: um ciclo por vez</dt><dd>Alterna os ciclos nos dias programados, como treino A e B. Não reúne todas as tarefas do dia em uma lista.</dd></div>
        <div><dt>Subitens: etapas fixas</dt><dd>Organizam o que você repete na execução. Ao tocar em Executar, o cronômetro passa por elas na ordem e guarda o tempo de cada uma.</dd></div></dl>
      </details>
      {/* Timer Modal */}
      <Dialog open={showTimer} onOpenChange={handleTimerModalChange}>
        <DialogContent aria-labelledby="cycles-timer-title" aria-describedby="cycles-timer-description" className="foco-dialog" showCloseButton={false}>
          <DialogHeader className="sr-only">
            <DialogTitle id="cycles-timer-title" className="font-mystic text-center text-xl">
              Ciclo em Andamento
            </DialogTitle>
          <DialogDescription id="cycles-timer-description">Fechar mantém a contagem. Use Pausar para interromper ou Concluir quando terminar.</DialogDescription>
          </DialogHeader>
          
          {activeHabitData && <ElementalTimer
              title={activeHabitData.title}
              element={activeHabitData.elementId}
              time={formatTime(timer.elapsedSeconds)}
              running={timer.isRunning}
              plannedLabel={activeHabitData.plannedTimeMinutes > 0 ? formatDuration(activeHabitData.plannedTimeMinutes) : undefined}
              elapsedSeconds={timer.elapsedSeconds}
              plannedMinutes={activeHabitData.plannedTimeMinutes > 0 ? activeHabitData.plannedTimeMinutes : undefined}
              onToggle={() => timer.isRunning ? useAppStore.getState().pauseTimer() : useAppStore.getState().resumeTimer()}
              onComplete={handleStopAndComplete}
              onMinimize={() => handleTimerModalChange(false)}
            />}
        </DialogContent>
      </Dialog>

      {/* Execution Mode Modal (ciclo com filhos) */}
      <Dialog open={showExecutionMode} onOpenChange={handleExecutionModalChange}>
        <DialogContent aria-labelledby="cycles-execution-title" aria-describedby="cycles-execution-description" className="cycle-dialog max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle id="cycles-execution-title" className="font-mystic text-xl text-center">Executar ciclo</DialogTitle>
          <DialogDescription id="cycles-execution-description">Execute um passo por vez. O tempo total e o tempo da tarefa atual aparecem separados.</DialogDescription>
          </DialogHeader>

          {activeHabitData && (
            <div className="space-y-4 py-2">
              <div className="cycle-execution-clock">
                <ArcaneIcon name="ciclo" size={32} />
                <p>{activeHabitData.title}</p>
                <p role="timer" aria-label="Tempo total do ciclo">{formatTime(timer.elapsedSeconds)}</p>
                <p className="text-xs text-white/45 mt-1">Tempo total do ciclo</p>
              </div>

              <div className="rounded-xl border border-white/10 bg-black/20 p-3">
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-white/60">Progresso</span>
                  <span className="text-mystic-gold">{executionCompletedCount}/{executionActionableChildren.length} tarefas</span>
                </div>
                <div className="h-2 bg-black/30 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-mystic-gold to-orange-400"
                    style={{ width: `${executionProgressPercent}%` }}
                  />
                </div>
              </div>

              {executionPreviousTask && (executionPreviousTaskCompletion || executionPreviousTimingFromSession) && (
                <div className="rounded-lg border border-white/10 bg-black/15 px-2.5 py-2 text-xs text-white/70">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span>
                      Anterior: {executionPreviousTask.title} |
                      {' '}I {formatExecutionSnapshot(
                        executionPreviousTimingFromSession?.startedAtCycleSeconds
                        ?? executionPreviousTaskCompletion?.startedAtCycleSeconds
                      )}
                      {' '}F {formatExecutionSnapshot(
                        executionPreviousTimingFromSession?.endedAtCycleSeconds
                        ?? executionPreviousTaskCompletion?.endedAtCycleSeconds
                      )}
                    </span>
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-mystic-gold/40 bg-mystic-gold/10 p-3">
                {executionCurrentTask ? (
                  <>
                    <p className="text-xs text-white/50">Tarefa atual</p>
                    <h3 className="font-mystic text-base mt-1 leading-tight">{executionCurrentTask.title}</h3>
                    {executionCurrentPath && <p className="text-xs text-white/50 mt-0.5">em {executionCurrentPath}</p>}
                    <div className="mt-2 rounded-lg border border-white/15 bg-black/25 px-2.5 py-2">
                      <p className="text-xs text-white/55">Tempo da atual</p>
                      <p className="text-lg font-mono font-semibold text-mystic-gold mt-0.5">
                        {formatTime(executionTaskElapsedSeconds)}
                      </p>
                      <p className="text-xs text-white/45 mt-1">
                        Início no cronômetro: {formatExecutionSnapshot(executionTaskStartCycleSeconds)}
                      </p>
                    </div>
                    {executionCurrentTask.description && (
                      <p className="text-xs text-white/70 mt-2 leading-snug">{executionCurrentTask.description}</p>
                    )}
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {executionCurrentTask.plannedTimeMinutes > 0 && (
                        <Badge variant="outline" className="bg-white/5 text-xs">
                          <Clock className="w-3 h-3 mr-1" />
                          {formatDuration(executionCurrentTask.plannedTimeMinutes)}
                        </Badge>
                      )}
                      {tempoMedioMin(executionCurrentTask.completions) !== null && (
                        <Badge variant="outline" className="bg-white/5 text-xs">média {formatDuration(tempoMedioMin(executionCurrentTask.completions)!)}</Badge>
                      )}
                    </div>
                  </>
                ) : (
                  <p className="text-sm text-white/70">Não há tarefas acionáveis neste ciclo.</p>
                )}
              </div>

              <div className="rounded-lg border border-white/10 bg-black/15 px-2.5 py-2 text-xs text-white/70">
                {executionNextTask ? (
                  <span>
                    Próximo: <span className="text-mystic-gold">{executionNextTask.title}</span>
                  </span>
                ) : (
                  <span className="text-white/45">Próximo: fim da fila</span>
                )}
              </div>

              {executionTextChildren.length > 0 && (
                <div className="rounded-xl border border-white/10 bg-black/20 p-3">
                  <p className="text-xs text-white/50 mb-2">Notas e informações</p>
                  <div className="space-y-1.5">
                    {executionTextChildren.map((textItem) => (
                      <div key={textItem.id} className="text-sm text-white/75">
                        {textItem.title}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="space-y-2.5">
                <Button
                  onClick={handleExecutionCompleteCurrentTask}
                  className="w-full h-auto min-h-12 whitespace-normal justify-center bg-mystic-gold text-black hover:bg-mystic-gold/90"
                  disabled={!executionCurrentTask}
                >
                  <Check className="w-4 h-4 mr-1" />
                  Concluir
                </Button>

                <div className="grid grid-cols-2 gap-2.5">
                  <Button
                    onClick={handleExecutionBackTask}
                    variant="outline"
                    className="h-auto min-h-11 whitespace-normal justify-center"
                    disabled={executionCurrentIndex <= 0}
                  >
                    <ChevronLeft className="w-4 h-4 mr-1" />
                    Voltar
                  </Button>

                  <Button onClick={handleExecutionTogglePause} variant="outline" className="h-auto min-h-11 whitespace-normal justify-center">
                    {timer.isRunning ? (
                      <>
                        <Pause className="w-4 h-4 mr-1" />
                        Pausar
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 mr-1" />
                        Continuar
                      </>
                    )}
                  </Button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <Button onClick={() => finalizeExecutionCycle()} variant="outline" className="h-auto min-h-11 whitespace-normal justify-center">
                    <Check className="w-4 h-4 mr-1" />
                    Finalizar ciclo
                  </Button>

                  <Button onClick={handleExecutionCancel} variant="destructive" className="h-auto min-h-11 whitespace-normal justify-center">
                    <X className="w-4 h-4 mr-1" />
                    Cancelar
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Habit Modal */}
      <Dialog open={showQuickEdit} onOpenChange={setShowQuickEdit}>
        <DialogContent aria-labelledby="cycles-edit-title" aria-describedby="cycles-edit-description" className="cycle-dialog cycle-editor-dialog max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle id="cycles-edit-title" className="font-mystic text-xl">{editingHabitIsChild ? 'Editar subitem' : 'Editar Ciclo'}</DialogTitle>
          <DialogDescription id="cycles-edit-description">{isEditingNote ? 'Nota é um texto livre, sem área, pontuação ou checkbox.' : editingHabitIsChild && isEditingNonValuable ? 'Checklist registra conclusão sem área, tempo ou pontuação.' : editingHabitIsChild ? 'Ajuste este subitem. A frequência é herdada do ciclo agregador.' : 'Ajuste o ciclo e seus dias de execução. Itens com filhos mantêm os valores herdados.'}</DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {isEditAggregatorLocked && (
              <div className="rounded-md border border-yellow-400/30 bg-yellow-400/10 px-3 py-2 text-xs text-yellow-300">
                Este ciclo é agregador (tem filhos). Área, subárea, tempo e pontuação base são herdados/somados dos subitens e não podem ser alterados aqui.
              </div>
            )}

            <div>
              <label className="text-sm text-white/70 mb-2 block">{editingHabitIsChild ? 'Nome do subitem' : 'Nome do Ciclo'}</label>
              <Input
                aria-label={editingHabitIsChild ? 'Nome do subitem' : 'Nome do ciclo'} value={editName}
                onChange={(e) => setEditName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && editName.trim()) {
                    e.preventDefault();
                    handleSaveEdit();
                  }
                }}
                placeholder="Ex: Meditar"
                className="bg-white/5 border-white/10"
              />
            </div>

            {editingHabitIsChild && (
              <fieldset className="space-y-2">
                <legend className="text-sm text-white/70">Tipo de subitem</legend>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {([
                    { type: 'valuable', title: 'Pontuável', description: 'Área e recompensa' },
                    { type: 'structural', title: 'Checklist', description: 'Concluir sem pontuação' },
                    { type: 'text', title: 'Nota', description: 'Texto livre, sem checkbox' },
                  ] as const).map(({ type, title, description }) => {
                    const selected = editChildType === type;
                    return (
                      <button
                        key={type}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => handleSelectEditChildType(type)}
                        className={`rounded-lg border p-3 text-left transition-colors ${selected
                          ? 'border-mystic-arcane bg-mystic-arcane/20 text-white'
                          : 'border-white/10 bg-white/[0.03] text-white/70 hover:border-white/25 hover:bg-white/[0.07]'
                        }`}
                      >
                        <span className="block text-sm font-medium">{title}</span>
                        <span className="mt-1 block text-xs text-white/50">{description}</span>
                      </button>
                    );
                  })}
                </div>
                {isEditingNote && <p className="text-xs text-white/50">Notas não recebem pontuação, área ou checkbox de conclusão.</p>}
              </fieldset>
            )}

            {!isEditingNonValuable && <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-sm text-white/70 mb-2 block">Área Principal</label>
                <Select 
                  value={editArea} 
                  onValueChange={(value) => {
                    setEditArea(value);
                    if (value !== 'none') {
                      const validSubareas = getMergedSubareasForArea(value);
                      if (!validSubareas.some((subarea) => subarea.id === editSubarea)) {
                        setEditSubarea('none');
                      }
                    }
                  }}
                  disabled={isEditAggregatorLocked}
                >
                  <SelectTrigger aria-label="Área principal"
                    className="w-full min-w-0 bg-white/5 border-white/10"
                    style={selectedAreaForEdit ? { borderColor: `${selectedAreaForEdit.color}80` } : undefined}
                  >
                    <SelectValue placeholder="Selecione uma área" />
                  </SelectTrigger>
                  <SelectContent className="bg-mystic-purple border-white/10">
                    <SelectItem value="none">Manter atual</SelectItem>
                    {allAreasForEdit.map((area) => (
                      <SelectItem key={area.id} value={area.id}>
                        <span className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: area.color }} />
                          <span style={{ color: area.color }}>{area.name}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm text-white/70 mb-2 block">Subárea Primária</label>
                <Select
                  value={editSubarea}
                  onValueChange={setEditSubarea}
                  disabled={isEditAggregatorLocked || !editArea || editArea === 'none'}
                >
                  <SelectTrigger aria-label="Subárea primária"
                    className="w-full min-w-0 bg-white/5 border-white/10"
                    style={selectedAreaForEdit ? { borderColor: `${selectedAreaForEdit.color}60` } : undefined}
                  >
                    <SelectValue placeholder="Selecione..." />
                  </SelectTrigger>
                  <SelectContent className="bg-mystic-purple border-white/10">
                    <SelectItem value="none">Nenhuma</SelectItem>
                    {dynamicSubareasForEdit.map((subarea) => (
                      <SelectItem key={subarea.id} value={subarea.id}>
                        <span className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full opacity-70"
                            style={{ backgroundColor: selectedAreaForEdit?.color || '#FFFFFF' }}
                          />
                          <span style={{ color: selectedAreaForEdit?.color || '#FFFFFF' }}>{subarea.name}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>}

            {!isEditingNonValuable && !isEditAggregatorLocked && editingHabit?.sourceModule !== 'modulo_treino'
              && (editArea !== 'none' ? editArea : editingHabit?.areaId) !== 'sem-categoria' && (
              <ExtraAreaFields areas={allAreasForEdit} principal={editArea !== 'none' ? editArea : editingHabit?.areaId ?? 'none'}
                extras={editExtras} subareasDe={getMergedSubareasForArea} onChange={setEditExtras} />
            )}

            <RecurrenceEditor value={editSchedule} disabled={editingHabitIsChild} comPeriodo={editingHabit?.sourceModule === undefined}
              referenceDate={new Date(findHabitById(habits, editingHabitId || '')?.startDate ?? findHabitById(habits, editingHabitId || '')?.createdAt ?? Date.now())}
              onChange={value => { setEditSchedule(value); setEditScheduleChanged(true); setEditScheduleError(''); }} />
            {editScheduleError && <p role="alert" className="text-sm text-red-300">{editScheduleError}</p>}

            {!isEditingNonValuable && <div>
              <label className="text-sm text-white/70 mb-2 block">Pontuação Base</label>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  min="1"
                  max="100"
                  step="1"
                  aria-label="Pontuação base" value={editPoints}
                  onChange={(e) => setEditPoints(Math.max(1, Math.min(100, parseInt(e.target.value) || 1)))}
                  disabled={isEditAggregatorLocked}
                  className="bg-white/5 border-white/10 disabled:opacity-50 disabled:cursor-not-allowed"
                />
                <button type="button" aria-label="Diminuir pontuação" title="Diminuir pontuação"
                  onClick={() => setEditPoints((value) => Math.max(1, value - 1))}
                  disabled={isEditAggregatorLocked || editPoints <= 1}
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-white/15 text-white/75 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40">
                  <ArrowDown size={16} aria-hidden="true" />
                </button>
                <button type="button" aria-label="Aumentar pontuação" title="Aumentar pontuação"
                  onClick={() => setEditPoints((value) => Math.min(100, value + 1))}
                  disabled={isEditAggregatorLocked || editPoints >= 100}
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-lg border border-white/15 text-white/75 hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40">
                  <ArrowUp size={16} aria-hidden="true" />
                </button>
              </div>
              {Boolean(editingHabitId && habits.find((h) => h.id === editingHabitId)?.childHabits.length) && (
                <p className="text-xs text-yellow-400/70 mt-1">
                  Este ciclo é agregador (tem subciclos). Pontuação vem dos subitens.
                </p>
              )}
            </div>}

            {!isEditingNonValuable && <div className="space-y-3">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="hasTimeEditHabit"
                  checked={hasTime}
                  onChange={(e) => setHasTime(e.target.checked)}
                  disabled={isEditAggregatorLocked}
                  className="w-4 h-4 rounded cursor-pointer"
                />
                <label htmlFor="hasTimeEditHabit" className="text-sm cursor-pointer flex-1 text-white/70">
                  Adicionar tempo estimado
                </label>
              </div>

              {hasTime && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm text-white/70 mb-2 block">Minutos</label>
                    <Input
                      type="number"
                      min="0"
                      max="300"
                      aria-label="Minutos planejados" value={editTimeMinutes === 0 ? '' : editTimeMinutes}
                      onChange={(e) => {
                        const value = e.target.value === '' ? 0 : parseInt(e.target.value) || 0;
                        setEditTimeMinutes(Math.max(0, Math.min(300, value)));
                      }}
                      className="bg-white/5 border-white/10"
                    />
                  </div>
                  <div>
                    <label className="text-sm text-white/70 mb-2 block">Segundos</label>
                    <Input
                      type="number"
                      min="0"
                      max="59"
                      aria-label="Segundos planejados" value={editTimeSeconds === 0 ? '' : editTimeSeconds}
                      onChange={(e) => {
                        const value = e.target.value === '' ? 0 : parseInt(e.target.value) || 0;
                        setEditTimeSeconds(Math.max(0, Math.min(59, value)));
                      }}
                      className="bg-white/5 border-white/10"
                    />
                  </div>
                </div>
              )}
            </div>}

            <div className="flex gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => setShowQuickEdit(false)}
                className="flex-1 border-white/20"
              >
                Cancelar
              </Button>
              <Button
                onClick={handleSaveEdit}
                disabled={!editName.trim()}
                className="flex-1 bg-mystic-arcane hover:bg-mystic-arcane/80"
              >
                Salvar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Sequence Detail Modal */}
      <Dialog
        open={!!selectedSequenceSummary}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedSequenceId(null);
            setSequenceHabitToAdd('none');
          }
        }}
      >
        <DialogContent aria-labelledby="cycles-sequence-title" aria-describedby="cycles-sequence-description" className="cycle-dialog cycle-editor-dialog cycle-sequence-editor max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle id="cycles-sequence-title" className="font-mystic text-xl">
              Editar sequência
            </DialogTitle>
          <DialogDescription id="cycles-sequence-description">Edite o nome, os dias e a ordem dos ciclos. Salve as mudanças juntas ao terminar.</DialogDescription>
          </DialogHeader>

          {selectedSequenceSummary && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 text-xs text-white/70">
                <Badge variant="outline" className="bg-white/5">
                  {selectedSequenceSummary.sequence.status === 'ACTIVE' ? 'Ativa' : 'Pausada'}
                </Badge>
                <Badge variant="outline" className="bg-white/5">
                  Posição {selectedSequenceSummary.currentPositionLabel}
                </Badge>
              </div>

              <div className="cycle-sequence-name-field">
                <label className="cycle-composer-name min-w-0 flex-1">Nome da sequência
                  <Input value={sequenceNameDraft} onChange={(event) => setSequenceNameDraft(event.target.value)} maxLength={80} aria-label="Nome da sequência" />
                </label>
              </div>

              <div className="rounded-xl border border-white/10 p-3 bg-black/20">
                <p className="text-xs text-white/60 mb-2">Dias da semana da sequência</p>
                <div className="flex flex-wrap gap-1.5">
                  {WEEKDAYS_SHORT.map((label, dayIndex) => {
                    const selectedDays = sequenceDraftDaysOfWeek;
                    const active = selectedDays.includes(dayIndex);

                    return (
                      <button
                        key={`sequence-${selectedSequenceSummary.sequence.id}-day-${dayIndex}`}
                        type="button"
                        onClick={() => {
                          const nextDays = active
                            ? (selectedDays.length > 1 ? selectedDays.filter((day) => day !== dayIndex) : selectedDays)
                            : [...selectedDays, dayIndex].sort((a, b) => a - b);

                          setSequenceDraftDaysOfWeek(nextDays);
                        }}
                        className={`px-2 py-1 rounded-md text-xs border transition-colors ${
                          active
                            ? 'bg-mystic-gold/20 border-mystic-gold/50 text-mystic-gold'
                            : 'bg-white/5 border-white/15 text-white/60 hover:bg-white/10'
                        }`}
                        aria-pressed={active} aria-label={WEEKDAYS[dayIndex]} title={WEEKDAYS[dayIndex]}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-xl border border-white/10 p-3 bg-black/20">
                <p className="text-xs text-white/60 mb-2">Adicionar ciclo independente</p>
                <div className="flex items-center gap-2">
                  <Select value={sequenceHabitToAdd} onValueChange={setSequenceHabitToAdd}>
                    <SelectTrigger aria-label="Ciclo para adicionar à sequência" className="bg-white/5 border-white/10">
                      <SelectValue placeholder="Selecione um ciclo" />
                    </SelectTrigger>
                    <SelectContent className="bg-mystic-purple border-white/10">
                      <SelectItem value="none">Selecione...</SelectItem>
                      {availableSequenceHabits.filter((habit) => selectedSequenceSummary.sequence.memberRestriction !== 'WORKOUT' || habit.sourceModule === 'modulo_treino').map((habit) => (
                        <SelectItem key={habit.id} value={habit.id}>{habit.title}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    size="sm"
                    onClick={() => {
                      if (sequenceHabitToAdd === 'none') return;
                      setSequenceDraftMemberIds((current) => [...current, sequenceHabitToAdd]);
                      setSequenceHabitToAdd('none');
                    }}
                  >
                    Adicionar
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <p className="text-xs text-white/60">Membros da sequência</p>
                {selectedSequenceMembers.length === 0 ? (
                  <p className="text-xs text-white/50">Sem ciclos na sequência.</p>
                ) : (
                  selectedSequenceMembers.map(({ membership, habit }) => (
                    <div
                      key={membership.id}
                      draggable={PONTEIRO_FINO}
                      onDragStart={() => handleSequenceMemberDragStart(membership.habitId)}
                      onDragOver={(event) => {
                        event.preventDefault();
                        handleSequenceMemberDragOver(membership.habitId);
                      }}
                      onDrop={(event) => {
                        event.preventDefault();
                        handleSequenceMemberDrop(membership.habitId);
                      }}
                      onDragEnd={handleSequenceMemberDragEnd}
                      className={`cycle-sequence-member rounded-xl border bg-black/20 px-3 py-2 transition-colors ${
                        dragOverSequenceHabitId === membership.habitId
                          ? 'border-mystic-gold/60'
                          : 'border-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-sm">{habit?.title || 'Ciclo removido'}</p>
                      <p className="text-xs text-white/50">Posição {membership.position + 1}</p>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2"
                            aria-label={`Mover ${habit?.title || 'ciclo'} para cima`} onClick={() => moveDraftSequenceMember(membership.habitId, 'up')}
                          >
                            <ArrowUp className="w-3 h-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2"
                            aria-label={`Mover ${habit?.title || 'ciclo'} para baixo`} onClick={() => moveDraftSequenceMember(membership.habitId, 'down')}
                          >
                            <ArrowDown className="w-3 h-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 px-2 text-red-300"
                            aria-label={`Remover ${habit?.title || 'ciclo'} da sequência`} onClick={() => setSequenceDraftMemberIds((current) => current.filter((id) => id !== membership.habitId))}
                          >
                            <X className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                <Button
                  variant="outline"
                  className="border-red-400/40 text-red-300 hover:bg-red-500/10"
                  onClick={() => {
                    const { id, name } = selectedSequenceSummary.sequence;
                    pedirExclusao(name, 'Só a sequência é apagada; os ciclos dela continuam na rotina.', () => { deleteCycleSequence(id); setSelectedSequenceId(null); });
                  }}
                >
                  Excluir sequência
                </Button>

                <Button
                  variant="outline"
                  onClick={() => {
                    setSelectedSequenceId(null);
                    setSequenceHabitToAdd('none');
                  }}
                >
                  Cancelar
                </Button>
                <Button type="button" disabled={!sequenceNameDraft.trim()} onClick={handleSaveCycleSequenceDraft}>
                  Salvar alterações
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Quick Create Cycle Modal */}
      <Dialog open={showQuickCreateCycle} onOpenChange={setShowQuickCreateCycle}>
        <DialogContent onCloseAutoFocus={(event) => { event.preventDefault(); newCycleTriggerRef.current?.focus(); }} aria-labelledby="cycles-create-title" aria-describedby="cycles-create-description" className="cycle-dialog cycle-composer-dialog cr-dialogo">
          <DialogHeader><DialogTitle id="cycles-create-title">Criar ciclo</DialogTitle><DialogDescription id="cycles-create-description">Transforme uma pequena ação em parte da sua rotina.</DialogDescription></DialogHeader>
          <CycleCreationWizard name={quickCreateCycleName} onNameChange={setQuickCreateCycleName}
            areas={allAreasForEdit} elemento={quickCreateElement} areaId={quickCreateAreaId}
            onElemento={(elemento) => { setQuickCreateElement(elemento); setQuickCreateAreaId(null); setQuickCreateSubareaId(null); }}
            onArea={(area) => { setQuickCreateAreaId(area?.id ?? null); setQuickCreateSubareaId(null); if (area) setQuickCreateElement(area.elementId); }}
            subareas={quickCreateAreaId ? getMergedSubareasForArea(quickCreateAreaId) : []} subareaId={quickCreateSubareaId} onSubarea={(subarea) => setQuickCreateSubareaId(subarea?.id ?? null)}
            onSugestao={({ texto, areaId }) => { setQuickCreateCycleName(texto); setQuickCreateSubareaId(null); const area = allAreasForEdit.find((entry) => entry.id === areaId); if (area) { setQuickCreateElement(area.elementId); setQuickCreateAreaId(area.id); } }}
            ritmo={quickCreateCycleSchedule} onRitmo={value => { setQuickCreateCycleSchedule(value); setQuickCreateCycleError(''); }}
            editor={<RecurrenceEditor comPeriodo value={quickCreateCycleSchedule} referenceDate={selectedDate} onChange={value => { setQuickCreateCycleSchedule(value); setQuickCreateCycleError(''); }} />}
            esforco={quickCreateEffort} onEsforco={setQuickCreateEffort} minutos={quickCreateMinutes} onMinutos={setQuickCreateMinutes}
            startLabel={selectedDate.toLocaleDateString('pt-BR')} agendaResumo={resumoDaAgenda(quickCreateCycleSchedule, selectedDate)}
            aoCriarExemplo={(exemplo) => { setShowQuickCreateCycle(false); navigate('/invocar', { state: { exemplo } }); }}
            onSubmit={() => { if (handleQuickCreateCycle()) { setWorkspaceView('routine'); setCycleFilters({ query: '', element: 'all', status: 'all' }); } }}
            onCancel={() => { setShowQuickCreateCycle(false); setQuickCreateCycleError(''); }}
            erro={quickCreateCycleError ? <p role="alert">{quickCreateCycleError}</p> : null} />
        </DialogContent>
      </Dialog>
      </div>
      </MotionConfig>
      <AlertDialog open={!!exclusao} onOpenChange={(aberto) => { if (!aberto) setExclusao(null); }}>
        <AlertDialogContent className="cycle-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle className="break-words">Excluir {exclusao?.nome}?</AlertDialogTitle>
            <AlertDialogDescription>{exclusao?.aviso} Não dá para desfazer.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Manter</AlertDialogCancel>
            <AlertDialogAction className="bg-red-600 text-white hover:bg-red-700" onClick={() => exclusao?.excluir()}>Excluir</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </AppLayout>
  );
};

interface EmptyStateProps {
  onCreate: () => void;
}

const EmptyState: React.FC<EmptyStateProps> = ({ onCreate }) => (
  <motion.div
    initial={{ opacity: 0 }}
    animate={{ opacity: 1 }}
    className="cycle-welcome-showcase cycle-empty"
  >
    <SigilDiamond />
    <div>
    <h3 className="font-mystic text-lg mb-2">Seu próximo passo começa aqui</h3>
    <p className="text-white/50 text-sm mb-4">
      Esta data ainda não tem ciclos. Crie um hábito ou escolha outro dia no calendário.
    </p>
    <button type="button" className="cyc-vazio-acao ds-botao" data-tipo="secundario" onClick={onCreate}>Criar ciclo</button>
    </div>
  </motion.div>
);

/** Four alchemical triangles in a diamond: fire on top, water at the bottom, air and earth at the sides. */
const SigilDiamond: React.FC = () => (
  <div className="cycle-empty-diamond" aria-hidden="true">
    <CycleSigil element="fogo" size="card" />
    <CycleSigil element="ar" size="card" />
    <CycleSigil element="terra" size="card" />
    <CycleSigil element="agua" size="card" />
  </div>
);
