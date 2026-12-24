import { toast } from 'sonner';
import { PONTEIRO_FINO } from '@/lib/design/ponteiro';
import { operationalDateKey, dateToInput } from '@/lib/temporal/recurrence';
import { TaskCompletionFeedback } from '@/components/rewards/TaskCompletionFeedback';
import { CartaDeRitual } from '@/components/rituals/CartaDeRitual';
import { CenaRituais } from '@/components/rituals/CenaRituais';
import { BuscaRituais } from '@/components/rituals/BuscaRituais';
import { AlternadorRituais } from '@/components/rituals/AlternadorRituais';
import { EstadoVazioRitual, type SugestaoDeRitual } from '@/components/rituals/EstadoVazioRitual';
import { CelebracaoRitual } from '@/components/rituals/CelebracaoRitual';
import { Contagem } from '@/components/motion/Contagem';
import '@/components/rituals/rituals.css';
import { ritualView } from '@/components/quests/quest-navigation';
import { ActivityGuide } from '@/components/quests/ActivityGuide';
import { buildQuestTrails } from '@/components/quests/quest-path';
import { RitualCreateSheet } from '@/components/rituals/RitualCreateSheet';
import { ArcaneIcon, ElementIcon } from '@/components/elemental/ArcaneIcon';
import { ElementalTimer } from '@/components/elemental/ElementalTimer';
import React, { useState, useMemo } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { QuestHub } from '@/components/quests/QuestHub';
import { AppLayout } from '@/components/layout';
import { LedgerScorePanel } from '@/components/cards/LedgerScorePanel';
import { useAppStore } from '@/stores/appStore';
import { 
  formatDuration, 
  formatTime,
  ELEMENTS,
  EFFORT_LABELS,
  AREAS,
} from '@/constants';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { TaskItem, ElementId } from '@/types';

import { CapaDeAba } from '@/components/ui/CapaDeAba';
import { APP_ROUTES } from '@/lib/app-routes';
import { CampoDaIntencao } from '@/components/altar/CampoDaIntencao';
import { useIntencao } from '@/components/altar/useIntencao';
import { PrazoDoEncargo, type PrazoValue } from '@/components/temporal/PrazoDoEncargo';

const rota = APP_ROUTES.find(r => r.id === 'rituais')!;

export const Rituais: React.FC = () => {
  const navigate = useNavigate();
  const [questParams, setQuestParams] = useSearchParams();
  const showQuestList = ritualView(questParams) === 'lista';
  const { 
    tasks, 
    habits,
    customAreas,
    customSubareas,
    completeTask, 
    uncompleteTask,
    deleteTask,
    addTask,
    addTaskItem,
    deleteTaskItem,
    completeTaskItem,
    uncompleteTaskItem,
    toggleTaskItemExpansion,
    moveTaskItemUp,
    moveTaskItemDown,
    startTimer,
    stopTimer,
    timer,
    toggleTaskExpansion,
    moveTaskUp,
    moveTaskDown,
    reorderTasks,
    duplicateTask,
    createHabitFromTask,
  } = useAppStore();
  
  const allAreasForEdit = useMemo(() => {
    const mergedAreas = [...AREAS, ...customAreas];
    const originalIndex = new Map(mergedAreas.map((area, index) => [area.id, index]));
    const elementOrder: Record<ElementId, number> = {
      terra: 0,
      fogo: 1,
      agua: 2,
      ar: 3,
    };

    return [...mergedAreas].sort((a, b) => {
      const elementDiff = elementOrder[a.elementId] - elementOrder[b.elementId];
      if (elementDiff !== 0) return elementDiff;

      const customDiff = Number(Boolean(a.isCustom)) - Number(Boolean(b.isCustom));
      if (customDiff !== 0) return customDiff;

      return (originalIndex.get(a.id) ?? 0) - (originalIndex.get(b.id) ?? 0);
    });
  }, [customAreas]);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterElement, setFilterElement] = useState<ElementId | null>(null);
  const [activeTab, setActiveTab] = useState('pending');
  // Só uma carta fica aberta por vez; as outras são fitas. undefined = ainda não escolheu (abre a primeira).
  const [cartaEscolhida, setCartaEscolhida] = useState<string | null | undefined>(undefined);
  const [manualActiveTask, setActiveTask] = useState<string | null>(null);
  const [manualShowTimer, setShowTimer] = useState(false);
  const returnedTask = questParams.get('cronometro') === '1' && timer.entityType === 'TASK'
    ? tasks.find(task => task.id === questParams.get('atividade') && task.id === timer.entityId && !task.isCompleted && !task.childItems?.length) : undefined;
  const activeTask = returnedTask?.id ?? manualActiveTask;
  const showTimer = manualShowTimer || !!returnedTask;
  const [completedTaskId, setCompletedTaskId] = useState<string | null>(null);
  const [earnedPoints, setEarnedPoints] = useState(0);
  const [newItemTitle, setNewItemTitle] = useState('');
  const [newItemValue, setNewItemValue] = useState(1);
  const [newItemMinutes, setNewItemMinutes] = useState('');
  const [activeAddItemTarget, setActiveAddItemTarget] = useState<{
    taskId: string;
    parentItemId: string | null;
  } | null>(null);
  const [showQuickCreate, setShowQuickCreate] = useState(false);
  const [quickCreateName, setQuickCreateName] = useState('');
  const [quickElement, setQuickElement] = useState<ElementId>('terra');
  const [quickAreaId, setQuickAreaId] = useState<string | null>(null);
  const [quickSubareaId, setQuickSubareaId] = useState<string | null>(null);
  const [quickEffort, setQuickEffort] = useState(1);
  const [quickMinutes, setQuickMinutes] = useState(0);
  // The steps of Journeys and Great Works live in Trilhas; here they are hidden unless asked for.
  const [mostrarEtapas, setMostrarEtapas] = useState(false);
  const [editElement, setEditElement] = useState<ElementId>('terra');
  const [showQuickEdit, setShowQuickEdit] = useState(false);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const intencaoNova = useIntencao('encargo'), intencaoDoEditado = useIntencao('encargo', editingTaskId);
  const [editingItemId, setEditingItemId] = useState<string | null>(null); // 🎯 ID do TaskItem sendo editado
  const [editingItemTaskId, setEditingItemTaskId] = useState<string | null>(null); // 🎯 TaskId do pai do item
  const [editName, setEditName] = useState('');
  const [editDueDate, setEditDueDate] = useState('');
  const [editDueScope, setEditDueScope] = useState<PrazoValue['scope']>('day');
  const [editDateError, setEditDateError] = useState('');
  const [editArea, setEditArea] = useState<string>('none');
  const [editSubarea, setEditSubarea] = useState<string>('none');
  const [editAreaSecondary, setEditAreaSecondary] = useState<string>('none');
  const [editSubareaSecondary, setEditSubareaSecondary] = useState<string>('none');
  const [editAreaTertiary, setEditAreaTertiary] = useState<string>('none');
  const [editSubareaTertiary, setEditSubareaTertiary] = useState<string>('none');
  const [enableSecondary, setEnableSecondary] = useState(false);
  const [enableTertiary, setEnableTertiary] = useState(false);
  const [editPoints, setEditPoints] = useState(1);
  const [editTimeMinutes, setEditTimeMinutes] = useState<number>(0);
  const [editTimeSeconds, setEditTimeSeconds] = useState<number>(0);
  const [hasTime, setHasTime] = useState(false);
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [dragOverTaskId, setDragOverTaskId] = useState<string | null>(null);

  const destinyTaskId = questParams.get('atividade');
  const [appliedDestinyIntent, setAppliedDestinyIntent] = useState<string | null>(null);
  const destinyIntent = destinyTaskId ?? null;
  // Adjust view state once per incoming identity, including late store hydration.
  if (destinyIntent !== appliedDestinyIntent) {
    const task = tasks.find(item => item.id === destinyTaskId);
    if (!destinyIntent || task) {
      setAppliedDestinyIntent(destinyIntent);
      if (task) {
        setMostrarEtapas(true);
        setSearchQuery(task.title);
        setFilterElement(null);
        setActiveTab(task.isCompleted ? 'completed' : 'pending');
        setCartaEscolhida(task.id);
      }
    }
  }



  // Rituais are one-off tasks. The steps of a Journey or Great Work belong to its trail: they are listed in Trilhas, not here.
  const questsDoApp = useAppStore(state => state.quests);
  const projetosDoApp = useAppStore(state => state.projects);
  const trilhas = useMemo(() => buildQuestTrails({ tasks, habits, quests: questsDoApp, projects: projetosDoApp }), [tasks, habits, questsDoApp, projetosDoApp]);
  const idsDeEtapas = useMemo(() => new Set(trilhas.flatMap(trilha => trilha.steps.filter(step => step.kind === 'task').map(step => step.id))), [trilhas]);
  const trilhasAbertas = trilhas.filter(trilha => !trilha.archived && !trilha.completed).length;
  const etapasEmTrilhas = tasks.filter(task => idsDeEtapas.has(task.id));
  const tasksDaLista = mostrarEtapas ? tasks : tasks.filter(task => !idsDeEtapas.has(task.id));

  // Filter tasks: texto e elemento valem para todos; o estado só separa pendentes de selados.
  const matchingTasks = tasksDaLista.filter((task) => {
    if (searchQuery && !task.title.toLowerCase().includes(searchQuery.toLowerCase())) {
      return false;
    }
    if (filterElement && task.elementId !== filterElement) return false;
    return true;
  }).sort((a, b) => a.sortOrder - b.sortOrder); // Ordenação manual salva, intacta.
  const filteredTasks = matchingTasks.filter((task) => activeTab === 'completed' ? task.isCompleted : !task.isCompleted);
  // Selados: os concluídos aparecem recolhidos no fim de Pendentes; só muda a exibição, não a ordem.
  const sealedTasks = matchingTasks.filter((task) => task.isCompleted);
  const cartaAbertaId = cartaEscolhida === undefined ? (activeTab === 'pending' ? filteredTasks[0]?.id ?? null : null) : cartaEscolhida;
  const alternarCarta = (taskId: string) => setCartaEscolhida(cartaAbertaId === taskId ? null : taskId);
  const faixaDaTrilha = (taskId: string) => {
    const trilha = trilhas.find(item => item.steps.some(step => step.kind === 'task' && step.id === taskId));
    return trilha ? `${trilha.kind === 'quest' ? 'Jornada' : 'Grande Obra'} · ${trilha.title}` : undefined;
  };

  // Stats
  const pendingCount = tasksDaLista.filter(t => !t.isCompleted).length;
  const completedCount = tasksDaLista.filter(t => t.isCompleted).length;

  // Start task timer
  const handleStartTask = (taskId: string) => {
    const active = useAppStore.getState().timer;
    if (active.entityId && (active.entityId !== taskId || active.entityType !== 'TASK')) { toast.info('Retome ou conclua o cronômetro atual antes de iniciar outro.'); return; }
    setActiveTask(taskId);
    startTimer(taskId, 'TASK');
    setShowTimer(true);
  };



  // Stop and complete task
  const handleStopAndComplete = () => {
    if (!activeTask) return;
    
    const elapsedSeconds = stopTimer();
    const timeSpentMinutes = elapsedSeconds / 60;
    
    const points = completeTask(activeTask, timeSpentMinutes);
    setEarnedPoints(points);
    setCompletedTaskId(activeTask);
    setShowTimer(false);
    setActiveTask(null);
    
    setTimeout(() => {
      setCompletedTaskId(null);
      setEarnedPoints(0);
    }, 3000);
  };

  // Opening keeps the clock as it is; closing minimises the focus screen to the floating bar.
  const handleTimerOpenChange = (open: boolean) => {
    setShowTimer(open);
    if (!open) { setActiveTask(null); const next = new URLSearchParams(questParams); next.delete('cronometro'); setQuestParams(next, { replace: true, preventScrollReset: true }); }
  };

  // Add item to task
  const handleAddItem = (taskId: string, parentItemId: string | null) => {
    if (!newItemTitle.trim()) return;

    const parsedMinutes = newItemMinutes.trim() ? Number(newItemMinutes) : null;

    addTaskItem(
      taskId,
      {
        title: newItemTitle.trim(),
        semanticType: 'valuable',
        baseValue: newItemValue > 0 ? newItemValue : 1,
        plannedTimeMinutes: parsedMinutes && parsedMinutes > 0 ? parsedMinutes : null,
      },
      parentItemId
    );
    
    setNewItemTitle('');
    setNewItemValue(1);
    setNewItemMinutes('');
    setActiveAddItemTarget(null);
  };

  const handleTaskDragStart = (taskId: string) => {
    setDraggedTaskId(taskId);
  };

  const handleTaskDragOver = (taskId: string) => {
    if (taskId !== draggedTaskId) {
      setDragOverTaskId(taskId);
    }
  };

  const handleTaskDrop = (targetTaskId: string) => {
    if (!draggedTaskId || draggedTaskId === targetTaskId) {
      setDraggedTaskId(null);
      setDragOverTaskId(null);
      return;
    }

    const orderedTasks = [...tasks].sort((a, b) => a.sortOrder - b.sortOrder);
    const fromIndex = orderedTasks.findIndex((task) => task.id === draggedTaskId);
    const toIndex = orderedTasks.findIndex((task) => task.id === targetTaskId);

    if (fromIndex < 0 || toIndex < 0) {
      setDraggedTaskId(null);
      setDragOverTaskId(null);
      return;
    }

    const [movedTask] = orderedTasks.splice(fromIndex, 1);
    orderedTasks.splice(toIndex, 0, movedTask);

    reorderTasks(orderedTasks.map((task) => task.id));

    setDraggedTaskId(null);
    setDragOverTaskId(null);
  };

  const handleTaskDragEnd = () => {
    setDraggedTaskId(null);
    setDragOverTaskId(null);
  };

  // Quick create ritual
  const handleQuickCreate = () => {
    if (!quickCreateName.trim()) return;
    
    const area = quickAreaId ? allAreasForEdit.find((entry) => entry.id === quickAreaId) : undefined;
    const criado = addTask({
      title: quickCreateName.trim(),
      areaId: area?.id ?? null,
      ...(area && quickSubareaId ? { subareaId: quickSubareaId } : {}),
      baseValue: quickEffort,
      elementId: area?.elementId ?? 'terra', // sem área: sem categoria, sob Terra como no resto do app
      plannedTimeMinutes: quickMinutes > 0 ? quickMinutes : null, // Sem tempo por padrão
    });
    
    intencaoNova.gravar(criado.id, criado.title);
    setQuickCreateName('');
    setQuickAreaId(null);
    setQuickSubareaId(null);
    setQuickEffort(1);
    setQuickMinutes(0);
    setShowQuickCreate(false);
  };

  // Duplicate task
  const handleDuplicate = (taskId: string) => {
    duplicateTask(taskId);
  };

  // Convert task to habit/cycle and navigate to Ciclos page
  const handleConvertToCycle = (taskId: string) => {
    createHabitFromTask(taskId, new Date());
    navigate('/ciclos');
  };

  // Save edit
  const handleSaveEdit = () => {
    if (!editingTaskId && !editingItemId) return;

    const useSecondary = enableSecondary;
    const useTertiary = enableSecondary && enableTertiary && editAreaSecondary !== 'none';
    
    // Editando um Task (pai)
    if (editingTaskId) {
      const { updateTask } = useAppStore.getState();
      const task = tasks.find(t => t.id === editingTaskId);
      const hasChildren = Boolean(task && task.childItems.length > 0);

      const nextAreaPrimaryId = hasChildren
        ? (task?.areaId ?? null)
        : (editArea === 'none' ? null : editArea || null);
      const nextSubareaId = hasChildren
        ? (task?.subareaId ?? null)
        : (editSubarea === 'none' ? null : editSubarea || null);
      const nextAreaSecondaryId1 = hasChildren
        ? (task?.areaSecondaryId1 ?? null)
        : (useSecondary ? (editAreaSecondary === 'none' ? null : editAreaSecondary || null) : null);
      const nextAreaSecondaryId2 = hasChildren
        ? (task?.areaSecondaryId2 ?? null)
        : (useTertiary ? (editAreaTertiary === 'none' ? null : editAreaTertiary || null) : null);
      const nextSubareaSecondaryId1 = hasChildren
        ? (task?.subareaSecondaryId1 ?? null)
        : (useSecondary ? (editSubareaSecondary === 'none' ? null : editSubareaSecondary || null) : null);
      const nextSubareaSecondaryId2 = hasChildren
        ? (task?.subareaSecondaryId2 ?? null)
        : (useTertiary ? (editSubareaTertiary === 'none' ? null : editSubareaTertiary || null) : null);
      const nextPlannedTimeMinutes = hasChildren
        ? (task?.plannedTimeMinutes ?? null)
        : (hasTime && (editTimeMinutes > 0 || editTimeSeconds > 0) 
            ? editTimeMinutes + (editTimeSeconds / 60) 
            : null);
      
      let plannedDate: string | null;
      try { plannedDate = operationalDateKey(editDueDate); }
      catch { setEditDateError('Escolha uma data válida.'); return; }
      updateTask(editingTaskId, {
        title: editName.trim(),
        dueDate: plannedDate,
        dueScope: plannedDate && editDueScope !== 'day' ? editDueScope : null,
        areaId: nextAreaPrimaryId,
        ...(!hasChildren ? { elementId: editElement } : {}),
        subareaId: nextSubareaId,
        areaSecondaryId1: nextAreaSecondaryId1,
        areaSecondaryId2: nextAreaSecondaryId2,
        subareaSecondaryId1: nextSubareaSecondaryId1,
        subareaSecondaryId2: nextSubareaSecondaryId2,
        // Se tem filhos, não permite editar baseValue (agregador puro)
        baseValue: hasChildren ? 0 : editPoints,
        plannedTimeMinutes: nextPlannedTimeMinutes,
      });
      intencaoDoEditado.gravar(editingTaskId, editName.trim());
    }
    // Editando um TaskItem (filho/neto)
    else if (editingItemId && editingItemTaskId) {
      const { updateTaskItem } = useAppStore.getState();
      
      // Buscar o item para verificar se tem filhos (é agregador)
      const findItemById = (items: TaskItem[], id: string): TaskItem | null => {
        for (const item of items) {
          if (item.id === id) return item;
          if (item.childItems.length > 0) {
            const found = findItemById(item.childItems, id);
            if (found) return found;
          }
        }
        return null;
      };
      
      const task = tasks.find(t => t.id === editingItemTaskId);
      const item = task ? findItemById(task.childItems, editingItemId) : null;
      const hasChildren = Boolean(item && item.childItems.length > 0);
      
      const nextAreaPrimaryId = hasChildren
        ? (item?.areaId ?? null)
        : (editArea === 'none' ? null : editArea || null);
      const nextSubareaId = hasChildren
        ? (item?.subareaId ?? null)
        : (editSubarea === 'none' ? null : editSubarea || null);
      const nextAreaSecondaryId1 = hasChildren
        ? (item?.areaSecondaryId1 ?? null)
        : (useSecondary ? (editAreaSecondary === 'none' ? null : editAreaSecondary || null) : null);
      const nextAreaSecondaryId2 = hasChildren
        ? (item?.areaSecondaryId2 ?? null)
        : (useTertiary ? (editAreaTertiary === 'none' ? null : editAreaTertiary || null) : null);
      const nextSubareaSecondaryId1 = hasChildren
        ? (item?.subareaSecondaryId1 ?? null)
        : (useSecondary ? (editSubareaSecondary === 'none' ? null : editSubareaSecondary || null) : null);
      const nextSubareaSecondaryId2 = hasChildren
        ? (item?.subareaSecondaryId2 ?? null)
        : (useTertiary ? (editSubareaTertiary === 'none' ? null : editSubareaTertiary || null) : null);
      const nextPlannedTimeMinutes = hasChildren
        ? (item?.plannedTimeMinutes ?? null)
        : (hasTime && (editTimeMinutes > 0 || editTimeSeconds > 0) 
            ? editTimeMinutes + (editTimeSeconds / 60) 
            : null);
      
      updateTaskItem(editingItemTaskId, editingItemId, {
        title: editName.trim(),
        areaId: nextAreaPrimaryId,
        ...(!hasChildren ? { elementId: editElement } : {}),
        subareaId: nextSubareaId,
        areaSecondaryId1: nextAreaSecondaryId1,
        areaSecondaryId2: nextAreaSecondaryId2,
        subareaSecondaryId1: nextSubareaSecondaryId1,
        subareaSecondaryId2: nextSubareaSecondaryId2,
        baseValue: hasChildren ? 0 : editPoints,
        plannedTimeMinutes: nextPlannedTimeMinutes,
      });
    }
    
    setShowQuickEdit(false);
    setEditingTaskId(null);
    setEditingItemId(null);
    setEditingItemTaskId(null);
    setEditName('');
    setEditArea('none');
    setEditSubarea('none');
    setEditAreaSecondary('none');
    setEditSubareaSecondary('none');
    setEditAreaTertiary('none');
    setEditSubareaTertiary('none');
    setEnableSecondary(false);
    setEnableTertiary(false);
    setEditPoints(1);
    setEditTimeMinutes(0);
    setHasTime(false);
  };

  // Open edit for existing task
  const handleOpenEdit = (taskId: string) => {
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    
    setEditingTaskId(taskId);
    setEditingItemId(null);
    setEditingItemTaskId(null);
    setEditName(task.title);
    setEditDueDate(dateToInput(task.dueDate));
    setEditDueScope(task.dueScope ?? 'day');
    setEditDateError('');
    setEditArea(task.areaId || 'none');
    setEditElement(allAreasForEdit.find(area => area.id === task.areaId)?.elementId ?? task.elementId);
    setEditSubarea(task.subareaId || 'none');
    const hasSecondary = Boolean(task.areaSecondaryId1);
    const hasTertiary = Boolean(task.areaSecondaryId2);
    setEditAreaSecondary(task.areaSecondaryId1 || 'none');
    setEditSubareaSecondary(task.subareaSecondaryId1 || 'none');
    setEditAreaTertiary(task.areaSecondaryId2 || 'none');
    setEditSubareaTertiary(task.subareaSecondaryId2 || 'none');
    setEnableSecondary(hasSecondary || hasTertiary);
    setEnableTertiary(hasTertiary);
    setEditPoints(task.baseValue || 1);
    const totalMinutes = task.plannedTimeMinutes || 0;
    setEditTimeMinutes(Math.floor(totalMinutes));
    setEditTimeSeconds(Math.round((totalMinutes % 1) * 60));
    setHasTime(totalMinutes > 0);
    setShowQuickEdit(true);
  };

  // Open edit for existing TaskItem (filho/neto)
  const handleOpenEditItem = (taskId: string, itemId: string) => {
    // Buscar o item recursivamente
    const findItemById = (items: TaskItem[], id: string): TaskItem | null => {
      for (const item of items) {
        if (item.id === id) return item;
        if (item.childItems.length > 0) {
          const found = findItemById(item.childItems, id);
          if (found) return found;
        }
      }
      return null;
    };
    
    const task = tasks.find(t => t.id === taskId);
    if (!task) return;
    
    const item = findItemById(task.childItems, itemId);
    if (!item) return;
    
    setEditingTaskId(null);
    setEditingItemId(itemId);
    setEditingItemTaskId(taskId);
    setEditName(item.title);
    setEditArea(item.areaId || 'none');
    setEditElement(allAreasForEdit.find(area => area.id === item.areaId)?.elementId ?? item.elementId ?? task.elementId);
    setEditSubarea(item.subareaId || 'none');
    const hasSecondary = Boolean(item.areaSecondaryId1);
    const hasTertiary = Boolean(item.areaSecondaryId2);
    setEditAreaSecondary(item.areaSecondaryId1 || 'none');
    setEditSubareaSecondary(item.subareaSecondaryId1 || 'none');
    setEditAreaTertiary(item.areaSecondaryId2 || 'none');
    setEditSubareaTertiary(item.subareaSecondaryId2 || 'none');
    setEnableSecondary(hasSecondary || hasTertiary);
    setEnableTertiary(hasTertiary);
    setEditPoints(item.baseValue || 1);
    const totalMinutes = item.plannedTimeMinutes || 0;
    setEditTimeMinutes(Math.floor(totalMinutes));
    setEditTimeSeconds(Math.round((totalMinutes % 1) * 60));
    setHasTime(totalMinutes > 0);
    setShowQuickEdit(true);
  };

  // Get active task data
  const activeTaskData = activeTask ? tasks.find((t) => t.id === activeTask) : null;
  
  // 🎯 Detectar se está editando um agregador (pai com filhos OU filho com netos)
  const editingTask = editingTaskId ? tasks.find(t => t.id === editingTaskId) : null;
  
  // Helper para buscar TaskItem recursivamente
  const findTaskItemById = (items: TaskItem[], id: string): TaskItem | null => {
    for (const item of items) {
      if (item.id === id) return item;
      if (item.childItems.length > 0) {
        const found = findTaskItemById(item.childItems, id);
        if (found) return found;
      }
    }
    return null;
  };
  
  const editingItem = editingItemId && editingItemTaskId
    ? (() => {
        const task = tasks.find(t => t.id === editingItemTaskId);
        return task ? findTaskItemById(task.childItems, editingItemId) : null;
      })()
    : null;
  
  const isEditingTaskAggregator = Boolean(editingTask && editingTask.childItems.length > 0);
  const isEditingItemAggregator = Boolean(editingItem && editingItem.childItems.length > 0);
  const isEditingParentTask = Boolean(editingTaskId && !editingItemId);
  const isAggregatorLocked = !!((isEditingParentTask && isEditingTaskAggregator) || (editingItemId && isEditingItemAggregator));



  const getMergedSubareasForArea = (areaId: string) => {
    const selectedArea = allAreasForEdit.find((area) => area.id === areaId);
    const builtInSubareas = allAreasForEdit
      .flatMap((rootArea) => rootArea.subareas || [])
      .filter((subarea) => subarea.parentId === areaId);

    const inlineSubareas = (selectedArea?.subareas || []).filter(
      (subarea) => subarea.parentId === areaId
    );

    const persistedCustomSubareas = customSubareas[areaId] || [];
    const uniqueById = new Map(
      [...builtInSubareas, ...inlineSubareas, ...persistedCustomSubareas].map((subarea) => [
        subarea.id,
        subarea,
      ])
    );

    return Array.from(uniqueById.values());
  };
  
  const selectedAreaForEdit = editArea !== 'none' ? allAreasForEdit.find((area) => area.id === editArea) : null;
  const dynamicSubareasForEdit = selectedAreaForEdit ? getMergedSubareasForArea(selectedAreaForEdit.id) : [];
  const selectedAreaSecondaryForEdit = editAreaSecondary !== 'none'
    ? allAreasForEdit.find((area) => area.id === editAreaSecondary)
    : null;
  const dynamicSubareasSecondaryForEdit = selectedAreaSecondaryForEdit
    ? getMergedSubareasForArea(selectedAreaSecondaryForEdit.id)
    : [];
  const selectedAreaTertiaryForEdit = editAreaTertiary !== 'none'
    ? allAreasForEdit.find((area) => area.id === editAreaTertiary)
    : null;
  const dynamicSubareasTertiaryForEdit = selectedAreaTertiaryForEdit
    ? getMergedSubareasForArea(selectedAreaTertiaryForEdit.id)
    : [];

  return (
    <AppLayout>
      <MotionConfig reducedMotion="user">
      <div className="ritual-page">
      {showQuestList && (
        <CapaDeAba capa="rituais" variante="difusa" titulo={rota.label} subtitulo={`${rota.description}.`} acao={
          <button
            type="button"
            className="rit-novo"
            data-tipo="primario"
            onClick={() => { setQuickElement(filterElement ?? 'terra'); setShowQuickCreate(true); }}
          >
            <span className="rit-novo-placa">
              <span className="rit-novo-gema" aria-hidden="true"><ArcaneIcon name="criar" size={14} /></span>
              Novo encargo
            </span>
          </button>
        } />
      )}
      <AlternadorRituais ativa={showQuestList ? 'lista' : 'trilhas'} pendentes={pendingCount} trilhas={trilhasAbertas} />
      {showQuestList && <TaskCompletionFeedback />}
      {!showQuestList && <QuestHub onManageTask={id => {
        const task = tasks.find(item => item.id === id);
        setMostrarEtapas(true);
        setQuestParams({ view: 'lista' });
        setSearchQuery(task?.title ?? '');
        setFilterElement(null);
        setActiveTab(task?.isCompleted ? 'completed' : 'pending');
        setCartaEscolhida(id);
      }} />}
      {showQuestList && <CenaRituais>
      {etapasEmTrilhas.length > 0 && (
        <p className="rit-trilhas-aviso" data-aberto={mostrarEtapas || undefined}>
          <ArcaneIcon name="jornada" size={16} />
          <span>{etapasEmTrilhas.length} {etapasEmTrilhas.length === 1 ? 'etapa' : 'etapas'} de Jornadas e Grandes Obras {mostrarEtapas ? 'aparecem aqui junto' : 'ficam em Trilhas'}</span>
          <button type="button" aria-pressed={mostrarEtapas} onClick={() => setMostrarEtapas(v => !v)}>{mostrarEtapas ? 'Ocultar' : 'Mostrar aqui'}</button>
          <Link to="/rituais?view=trilhas">Ver trilhas</Link>
        </p>
      )}

      <ActivityGuide />

      <section className="rit-moldura ds-moldura" aria-labelledby="rit-mesa-titulo">
      <h2 id="rit-mesa-titulo" className="ds-titulo-ornado">Mesa de encargos</h2>
      {/* Busca (ds-campo) e filtro por elemento (casas de latão) */}
      <BuscaRituais busca={searchQuery} aoBuscar={setSearchQuery} filtro={filterElement} aoFiltrar={setFilterElement} />

      {/* Abas: Pendentes (com Selados recolhido no fim) e Feitos (concluídos direto, sem recolher) */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="ds-abas-guia rit-abas" data-ativa={activeTab}>
          <TabsTrigger value="pending">
            Pendentes <span className="rit-contador"><Contagem valor={pendingCount} beat="settle" /></span>
          </TabsTrigger>
          <TabsTrigger value="completed">
            Feitos <span className="rit-contador"><Contagem valor={completedCount} beat="settle" /></span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="pending">
          <AnimatePresence mode="popLayout">
            {filteredTasks.length > 0 ? (
              <div className="rit-lista">
                {filteredTasks.map((task) => (
                  <CartaDeRitual 
                    key={task.id} 
                    task={task}
                    aberta={cartaAbertaId === task.id}
                    onAlternar={() => alternarCarta(task.id)}
                    faixaTrilha={faixaDaTrilha(task.id)}
                    tempoDecorrido={timer.entityType === 'TASK' && timer.entityId === task.id ? timer.elapsedSeconds : undefined}
                    customAreas={customAreas}
                    customSubareas={customSubareas}
                    onStart={() => handleStartTask(task.id)}
                    onComplete={() => {
                      const points = completeTask(task.id);
                      setEarnedPoints(points);
                      setCompletedTaskId(task.id);
                      setTimeout(() => {
                        setCompletedTaskId(null);
                        setEarnedPoints(0);
                      }, 3000);
                    }}
                    onDelete={() => deleteTask(task.id)}
                                        onDuplicate={() => handleDuplicate(task.id)}
                                        onConvertToCycle={() => handleConvertToCycle(task.id)}
                    onToggleExpand={() => toggleTaskExpansion(task.id)}
                    onStartAddItem={(parentItemId) => {
                      // Toggle: se já está aberto para este item, fecha; senão abre
                      if (activeAddItemTarget?.taskId === task.id && activeAddItemTarget?.parentItemId === parentItemId) {
                        setActiveAddItemTarget(null);
                      } else {
                        setActiveAddItemTarget({ taskId: task.id, parentItemId });
                      }
                    }}
                    onCancelAddItem={() => setActiveAddItemTarget(null)}
                    onSubmitItem={(parentItemId) => handleAddItem(task.id, parentItemId)}
                    addItemTarget={
                      activeAddItemTarget?.taskId === task.id ? activeAddItemTarget : null
                    }
                    newItemTitle={newItemTitle}
                    setNewItemTitle={setNewItemTitle}
                    newItemValue={newItemValue}
                    setNewItemValue={setNewItemValue}
                    newItemMinutes={newItemMinutes}
                    setNewItemMinutes={setNewItemMinutes}
                    onCompleteItem={(itemId) => completeTaskItem(task.id, itemId)}
                    onUncompleteItem={(itemId) => uncompleteTaskItem(task.id, itemId)}
                    onDeleteItem={(itemId) => deleteTaskItem(task.id, itemId)}
                    onToggleItemExpand={(itemId) => toggleTaskItemExpansion(task.id, itemId)}
                    onMoveItemUp={(itemId) => moveTaskItemUp(task.id, itemId)}
                    onMoveItemDown={(itemId) => moveTaskItemDown(task.id, itemId)}
                    onOpenEdit={() => handleOpenEdit(task.id)}
                    onOpenEditItem={handleOpenEditItem}
                    onMoveUp={() => moveTaskUp(task.id)}
                    onMoveDown={() => moveTaskDown(task.id)}
                    draggable={!task.isCompleted && PONTEIRO_FINO}
                    isDragOver={dragOverTaskId === task.id}
                    onDragStart={() => handleTaskDragStart(task.id)}
                    onDragOver={() => handleTaskDragOver(task.id)}
                    onDrop={() => handleTaskDrop(task.id)}
                    onDragEnd={handleTaskDragEnd}
                  />
                ))}
              </div>
            ) : (
              <EmptyState type="pending" filtered={!!searchQuery || !!filterElement} onClear={() => { setSearchQuery(''); setFilterElement(null); }} elemento={filterElement} onCreate={sugestao => { setQuickElement(sugestao?.elemento ?? filterElement ?? 'terra'); if (sugestao) { setQuickCreateName(sugestao.texto); setQuickAreaId(null); } setShowQuickCreate(true); }} />
            )}
          </AnimatePresence>

          {sealedTasks.length > 0 && (
            <details className="ds-grupo rit-selados">
              <summary>
                <span>Selados</span>
                <small>({sealedTasks.length})</small>
                <ArcaneIcon name="chevron" size={16} />
              </summary>
              <div className="rit-lista">
                {sealedTasks.map((task) => (
                  <CartaDeRitual 
                    key={task.id} 
                    task={task}
                    aberta={cartaAbertaId === task.id}
                    onAlternar={() => alternarCarta(task.id)}
                    faixaTrilha={faixaDaTrilha(task.id)}
                    tempoDecorrido={timer.entityType === 'TASK' && timer.entityId === task.id ? timer.elapsedSeconds : undefined}
                    customAreas={customAreas}
                    customSubareas={customSubareas}
                    completed
                    onUncomplete={() => uncompleteTask(task.id)}
                  />
                ))}
              </div>
            </details>
          )}
        </TabsContent>

        <TabsContent value="completed">
          <AnimatePresence mode="popLayout">
            {filteredTasks.length > 0 ? (
              <div className="rit-lista">
                {filteredTasks.map((task) => (
                  <CartaDeRitual 
                    key={task.id} 
                    task={task}
                    aberta={cartaAbertaId === task.id}
                    onAlternar={() => alternarCarta(task.id)}
                    faixaTrilha={faixaDaTrilha(task.id)}
                    tempoDecorrido={timer.entityType === 'TASK' && timer.entityId === task.id ? timer.elapsedSeconds : undefined}
                    customAreas={customAreas}
                    customSubareas={customSubareas}
                    completed
                    onUncomplete={() => uncompleteTask(task.id)}
                  />
                ))}
              </div>
            ) : (
              <EmptyState type="completed" filtered={!!searchQuery || !!filterElement} onClear={() => { setSearchQuery(''); setFilterElement(null); }} elemento={filterElement} />
            )}
          </AnimatePresence>
        </TabsContent>
      </Tabs>
      </section>
      <details className="rit-evolucao ds-moldura">
        <summary>
          <span className="ds-titulo-ornado">Sua evolução elemental</span>
          <ArcaneIcon name="chevron" size={16} />
        </summary>
        <LedgerScorePanel presentation="showcase" />
      </details>
      </CenaRituais>}

      {/* Timer Modal */}
      <Dialog open={showTimer} onOpenChange={handleTimerOpenChange}>
        <DialogContent className="foco-dialog" showCloseButton={false}>
          <DialogHeader className="sr-only">
            <DialogTitle>
              Encargo em Andamento
            </DialogTitle>
            <DialogDescription className="sr-only">
              Acompanhe o tempo do seu encargo
            </DialogDescription>
          </DialogHeader>
          
          {activeTaskData && <ElementalTimer
              alvo={`encargo:${activeTaskData.id}`}
              title={activeTaskData.title}
              element={activeTaskData.elementId}
              time={formatTime(timer.elapsedSeconds)}
              running={timer.isRunning}
              plannedLabel={activeTaskData.plannedTimeMinutes && activeTaskData.plannedTimeMinutes > 0 ? formatDuration(activeTaskData.plannedTimeMinutes) : undefined}
              effortLabel={EFFORT_LABELS[activeTaskData.effortLevel || 2].label}
              elapsedSeconds={timer.elapsedSeconds}
              plannedMinutes={activeTaskData.plannedTimeMinutes ?? undefined}
              onToggle={() => timer.isRunning ? useAppStore.getState().pauseTimer() : useAppStore.getState().resumeTimer()}
              onComplete={handleStopAndComplete}
              onMinimize={() => handleTimerOpenChange(false)}
            />}
        </DialogContent>
      </Dialog>

      {/* Completion Feedback */}
      <AnimatePresence>
        {completedTaskId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed bottom-24 left-4 right-4 z-50"
          >
            <CelebracaoRitual elemento={tasks.find((task) => task.id === completedTaskId)?.elementId ?? 'terra'} pontos={earnedPoints} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Quick Create Modal */}
      <Dialog open={showQuickCreate} onOpenChange={setShowQuickCreate}>
        <DialogContent className="cycle-dialog cycle-composer-dialog cr-dialogo" aria-labelledby="ritual-create-title" aria-describedby="ritual-create-description">
          <DialogHeader>
            <DialogTitle id="ritual-create-title">Novo encargo</DialogTitle>
            <DialogDescription id="ritual-create-description">
              Uma tarefa pontual. Para algo que se repete, use Ciclos; para etapas de uma meta maior, use Trilhas.
            </DialogDescription>
          </DialogHeader>
          <RitualCreateSheet name={quickCreateName} onNameChange={setQuickCreateName}
            areas={allAreasForEdit} elemento={quickElement} areaId={quickAreaId}
            onArea={(area) => { setQuickAreaId(area?.id ?? null); setQuickSubareaId(null); if (area) setQuickElement(area.elementId); }}
            subareas={quickAreaId ? getMergedSubareasForArea(quickAreaId) : []} subareaId={quickSubareaId} onSubarea={(sub) => setQuickSubareaId(sub?.id ?? null)}
            esforco={quickEffort} onEsforco={setQuickEffort} minutos={quickMinutes} onMinutos={setQuickMinutes} extra={<CampoDaIntencao intencao={intencaoNova} />}
            onSubmit={handleQuickCreate} onCancel={() => setShowQuickCreate(false)}
            aoCriarExemplo={(exemplo) => { setShowQuickCreate(false); navigate('/invocar', { state: { exemplo } }); }} />
        </DialogContent>
      </Dialog>

      {/* Edit Modal */}
      <Dialog open={showQuickEdit} onOpenChange={setShowQuickEdit}>
        <DialogContent className="ds-folha ritual-edit-dialog">
          <DialogHeader>
            <DialogTitle>
              {editingItemId ? 'Editar Subitem' : 'Editar Encargo'}
            </DialogTitle>
            <DialogDescription>
              {editingItemId ? 'Atualize as informações do subitem' : 'Atualize as informações do encargo'}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            {isAggregatorLocked && (
              <div className="ds-nota" role="note">
                Este encargo é agregador (tem filhos). Áreas, tempo e pontuação base são herdados/somados dos subitens e não podem ser alterados aqui.
              </div>
            )}

            {/* Nome */}
            <label className="ds-campo">
              <span>Nome</span>
              <Input
                placeholder="Nome do encargo..."
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && editName.trim()) {
                    e.preventDefault();
                    handleSaveEdit();
                  }
                }}
              />
            </label>

            {editingTaskId && <div className="space-y-2">
              <PrazoDoEncargo rotulo="Prazo (opcional)" value={{ scope: editDueScope, date: editDueDate }}
                onChange={next => { setEditDueScope(next.scope); setEditDueDate(next.date); setEditDateError(''); }} />
              <p className="ds-nota">Aparece no Temporal {editDueScope === 'day' ? 'nesta data' : 'na lista do período'}. A data de cadastro e o histórico são preservados.</p>
              {editDateError && <p role="alert" className="ds-nota" style={{ color: 'var(--ds-perigo)' }}>{editDateError}</p>}
            </div>}

            {editingTaskId && <CampoDaIntencao intencao={intencaoDoEditado} />}
            {editArea === 'none' && !isAggregatorLocked && <RitualElementChoice value={editElement} onChange={setEditElement} />}
            {/* Área Primária e Subárea Primária */}
            <div className="grid grid-cols-2 gap-3 pb-4">
              <div className="ds-campo">
                <span>Área Primária</span>
                <Select 
                  value={editArea} 
                  onValueChange={(value) => {
                    setEditArea(value);
                    const area = allAreasForEdit.find(area => area.id === value);
                    if (area) setEditElement(area.elementId);
                    setEditSubarea('none');
                    if (value === 'none') setEditSubarea('none');
                  }}
                  disabled={isAggregatorLocked}
                >
                  <SelectTrigger
                    className="ds-campo-controle"
                    style={selectedAreaForEdit ? { borderColor: `${selectedAreaForEdit.color}80` } : undefined}
                  >
                    <SelectValue placeholder="Sem categoria" />
                  </SelectTrigger>
                  <SelectContent className="ds-menu">
                    <SelectItem value="none">Sem categoria (+1 pt)</SelectItem>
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

              <div className="ds-campo">
                <span>Subárea Primária</span>
                <Select
                  value={editSubarea}
                  onValueChange={setEditSubarea}
                  disabled={isAggregatorLocked || !editArea || editArea === 'none'}
                >
                  <SelectTrigger
                    className="ds-campo-controle"
                    style={selectedAreaForEdit ? { borderColor: `${selectedAreaForEdit.color}60` } : undefined}
                  >
                    <SelectValue placeholder="Selecione..." />
                  </SelectTrigger>
                  <SelectContent className="ds-menu">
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
            </div>

            {/* Área Secundária e Subárea Secundária */}
            <div className="space-y-3 py-4">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="enableSecondary"
                  checked={enableSecondary}
                  onChange={(e) => {
                    const isEnabled = e.target.checked;
                    setEnableSecondary(isEnabled);
                    if (!isEnabled) {
                      setEditAreaSecondary('none');
                      setEditSubareaSecondary('none');
                      setEnableTertiary(false);
                      setEditAreaTertiary('none');
                      setEditSubareaTertiary('none');
                    }
                  }}
                  disabled={isAggregatorLocked}
                  className="w-5 h-5 cursor-pointer"
                />
                <label htmlFor="enableSecondary" className={`flex min-h-11 flex-1 cursor-pointer items-center ${isAggregatorLocked ? 'opacity-50' : ''}`}>
                  Ativar área secundária
                </label>
              </div>

              {enableSecondary && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="ds-campo">
                    <span>Área Secundária</span>
                    <Select 
                      value={editAreaSecondary} 
                      onValueChange={(value) => {
                        setEditAreaSecondary(value);
                        if (value === 'none') {
                          setEditSubareaSecondary('none');
                          setEnableTertiary(false);
                          setEditAreaTertiary('none');
                          setEditSubareaTertiary('none');
                        }
                      }}
                      disabled={isAggregatorLocked}
                    >
                      <SelectTrigger
                        className="ds-campo-controle"
                        style={selectedAreaSecondaryForEdit ? { borderColor: `${selectedAreaSecondaryForEdit.color}80` } : undefined}
                      >
                        <SelectValue placeholder="Nenhuma" />
                      </SelectTrigger>
                      <SelectContent className="ds-menu">
                        <SelectItem value="none">Nenhuma</SelectItem>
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

                  <div className="ds-campo">
                    <span>Subárea Secundária</span>
                    <Select
                      value={editSubareaSecondary}
                      onValueChange={setEditSubareaSecondary}
                      disabled={isAggregatorLocked || !editAreaSecondary || editAreaSecondary === 'none'}
                    >
                      <SelectTrigger
                        className="ds-campo-controle"
                        style={selectedAreaSecondaryForEdit ? { borderColor: `${selectedAreaSecondaryForEdit.color}60` } : undefined}
                      >
                        <SelectValue placeholder="Selecione..." />
                      </SelectTrigger>
                      <SelectContent className="ds-menu">
                        <SelectItem value="none">Nenhuma</SelectItem>
                        {dynamicSubareasSecondaryForEdit.map((subarea) => (
                          <SelectItem key={subarea.id} value={subarea.id}>
                            <span className="flex items-center gap-2">
                              <span
                                className="w-2.5 h-2.5 rounded-full opacity-70"
                                style={{ backgroundColor: selectedAreaSecondaryForEdit?.color || '#FFFFFF' }}
                              />
                              <span style={{ color: selectedAreaSecondaryForEdit?.color || '#FFFFFF' }}>{subarea.name}</span>
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}
            </div>

            {enableSecondary && (
              <>
            {/* Área Terciária e Subárea Terciária */}
            <div className="space-y-3 pt-4">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="enableTertiary"
                  checked={enableTertiary}
                  onChange={(e) => {
                    const isEnabled = e.target.checked;
                    setEnableTertiary(isEnabled);
                    if (!isEnabled) {
                      setEditAreaTertiary('none');
                      setEditSubareaTertiary('none');
                    }
                  }}
                  disabled={isAggregatorLocked || !enableSecondary || editAreaSecondary === 'none'}
                  className="w-5 h-5 cursor-pointer"
                />
                <label htmlFor="enableTertiary" className={`flex min-h-11 flex-1 cursor-pointer items-center ${(isAggregatorLocked || !enableSecondary || editAreaSecondary === 'none') ? 'opacity-50' : ''}`}>
                  Ativar área terciária
                </label>
              </div>

              {enableTertiary && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="ds-campo">
                    <span>Área Terciária</span>
                    <Select 
                      value={editAreaTertiary} 
                      onValueChange={(value) => {
                        setEditAreaTertiary(value);
                        if (value === 'none') setEditSubareaTertiary('none');
                      }}
                      disabled={isAggregatorLocked}
                    >
                      <SelectTrigger
                        className="ds-campo-controle"
                        style={selectedAreaTertiaryForEdit ? { borderColor: `${selectedAreaTertiaryForEdit.color}80` } : undefined}
                      >
                        <SelectValue placeholder="Nenhuma" />
                      </SelectTrigger>
                      <SelectContent className="ds-menu">
                        <SelectItem value="none">Nenhuma</SelectItem>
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

                  <div className="ds-campo">
                    <span>Subárea Terciária</span>
                    <Select
                      value={editSubareaTertiary}
                      onValueChange={setEditSubareaTertiary}
                      disabled={isAggregatorLocked || !editAreaTertiary || editAreaTertiary === 'none'}
                    >
                      <SelectTrigger
                        className="ds-campo-controle"
                        style={selectedAreaTertiaryForEdit ? { borderColor: `${selectedAreaTertiaryForEdit.color}60` } : undefined}
                      >
                        <SelectValue placeholder="Selecione..." />
                      </SelectTrigger>
                      <SelectContent className="ds-menu">
                        <SelectItem value="none">Nenhuma</SelectItem>
                        {dynamicSubareasTertiaryForEdit.map((subarea) => (
                          <SelectItem key={subarea.id} value={subarea.id}>
                            <span className="flex items-center gap-2">
                              <span
                                className="w-2.5 h-2.5 rounded-full opacity-70"
                                style={{ backgroundColor: selectedAreaTertiaryForEdit?.color || '#FFFFFF' }}
                              />
                              <span style={{ color: selectedAreaTertiaryForEdit?.color || '#FFFFFF' }}>{subarea.name}</span>
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              )}
            </div>
              </>
            )}

            {/* Pontuação */}
            <div className="ds-campo">
              <span>Pontuação Base</span>
              <Input
                type="number"
                min="1"
                max="100"
                aria-label="Pontuação base"
                value={editPoints}
                onChange={(e) => setEditPoints(Math.max(1, parseInt(e.target.value) || 1))}
                disabled={isAggregatorLocked}
              />
              {isAggregatorLocked && (
                <p className="ds-nota">
                  <ArcaneIcon name="alerta" /> Este item é agregador (tem filhos). Pontuação vem dos subitens.
                </p>
              )}
            </div>

            {/* Tempo */}
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="hasTime"
                  checked={hasTime}
                  onChange={(e) => setHasTime(e.target.checked)}
                  disabled={isAggregatorLocked}
                  className="w-5 h-5 cursor-pointer"
                />
                <label htmlFor="hasTime" className={`flex min-h-11 flex-1 cursor-pointer items-center ${isAggregatorLocked ? 'opacity-50' : ''}`}>
                  Adicionar tempo estimado
                </label>
              </div>

              {hasTime && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="ds-campo">
                    <span>Minutos</span>
                    <Input
                      type="number"
                      min="0"
                      max="300"
                      placeholder="Ex: 30"
                      aria-label="Minutos estimados"
                      value={editTimeMinutes === 0 ? '' : editTimeMinutes}
                      onChange={(e) => {
                        const value = e.target.value === '' ? 0 : parseInt(e.target.value) || 0;
                        setEditTimeMinutes(Math.max(0, Math.min(300, value)));
                      }}
                      onFocus={(e) => {
                        if (editTimeMinutes === 0) {
                          e.target.select();
                        }
                      }}
                      disabled={isAggregatorLocked}
                    />
                  </div>
                  <div className="ds-campo">
                    <span>Segundos</span>
                    <Input
                      type="number"
                      min="0"
                      max="59"
                      placeholder="Ex: 30"
                      aria-label="Segundos estimados"
                      value={editTimeSeconds === 0 ? '' : editTimeSeconds}
                      onChange={(e) => {
                        const value = e.target.value === '' ? 0 : parseInt(e.target.value) || 0;
                        setEditTimeSeconds(Math.max(0, Math.min(59, value)));
                      }}
                      onFocus={(e) => {
                        if (editTimeSeconds === 0) {
                          e.target.select();
                        }
                      }}
                      disabled={isAggregatorLocked}
                    />
                  </div>
                </div>
              )}
            </div>

          </div>
          <div className="ds-folha-pe">
            <button type="button" className="ds-botao" data-tipo="fantasma" onClick={() => setShowQuickEdit(false)}>
              Cancelar
            </button>
            <button type="button" className="ds-botao" data-tipo="primario" onClick={handleSaveEdit} disabled={!editName.trim()}>
              Salvar
            </button>
          </div>
        </DialogContent>
      </Dialog>
      </div>
      </MotionConfig>
    </AppLayout>
  );
};

interface EmptyStateProps {
  type: 'pending' | 'completed';
  filtered?: boolean;
  onClear?: () => void;
  elemento?: ElementId | null;
  onCreate?: (sugestao?: SugestaoDeRitual) => void;
}

const EmptyState: React.FC<EmptyStateProps> = ({ type, onCreate, filtered, onClear, elemento }) => (
  <EstadoVazioRitual tipo={type} filtrado={filtered} elemento={elemento} aoLimpar={onClear} aoCriar={onCreate} />
);

/** Explicit selection, independent of optional life-area categorization. */
function RitualElementChoice({ value, onChange }: { value: ElementId; onChange: (element: ElementId) => void }) {
  return <fieldset className="space-y-2">
    <legend className="ds-nota">Elemento do encargo</legend>
    <div className="grid grid-cols-4 gap-2">
      {(Object.keys(ELEMENTS) as ElementId[]).map(id => <button key={id} type="button"
        className="ds-botao h-auto flex-col gap-1 px-1 py-2" data-element={id} data-tipo={value === id ? 'secundario' : 'fantasma'}
        aria-pressed={value === id} onClick={() => onChange(id)}>
        <ElementIcon element={id} size={24} /><span>{ELEMENTS[id].name}</span>
      </button>)}
    </div>
  </fieldset>;
}
