import React, { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import { ArcaneIcon } from '@/components/elemental/ArcaneIcon';
import { SeloElemental } from '@/components/elemental/SeloElemental';
import { MarcaElemento, Medidor } from '@/components/elemental/blocos';
import { CycleSigil } from '@/components/cycles/CycleSigil';
import { useMotionPreference } from '@/components/motion/useMotionPreference';
import { beatUnless } from '@/lib/motion/motion';
import { ativarSom, tocarPonto, tocarSelo } from '@/lib/audio';
import { QUADRANTES_DO_SELO, TEXTO_DA_DICA_DE_SELAR, dicaDeSelarJaVista, marcarDicaDeSelarVista, TEMPO_DE_SELAR_MS, VIBRACAO_DO_SELO_MS, escalaDoSelo, estourarSelo, fracaoNoRecuo, progressoDeSelar, rotuloDoSelo, tremidaDoSelo } from './selar';
import './carta-de-ritual.css';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { getAreaById, formatDuration, ELEMENTS, AREAS } from '@/constants';
import type { Task, TaskItem, Area, ElementId } from '@/types';

export interface CartaDeRitualProps {
  task: Task;
  customAreas: Area[];
  customSubareas: Record<string, Area[]>;
  completed?: boolean;
  onStart?: () => void;
  onComplete?: () => void;
  onUncomplete?: () => void;
  onDelete?: () => void;
    onDuplicate?: () => void;
    onConvertToCycle?: () => void;
  onToggleExpand?: () => void;
  onStartAddItem?: (parentItemId: string | null) => void;
  onCancelAddItem?: () => void;
  onSubmitItem?: (parentItemId: string | null) => void;
  addItemTarget?: { taskId: string; parentItemId: string | null } | null;
  newItemTitle?: string;
  setNewItemTitle?: (value: string) => void;
  newItemValue?: number;
  setNewItemValue?: (value: number) => void;
  newItemMinutes?: string;
  setNewItemMinutes?: (value: string) => void;
  onCompleteItem?: (itemId: string) => void;
  onUncompleteItem?: (itemId: string) => void;
  onDeleteItem?: (itemId: string) => void;
  onToggleItemExpand?: (itemId: string) => void;
  onMoveItemUp?: (itemId: string) => void;
  onMoveItemDown?: (itemId: string) => void;
  onOpenEdit?: () => void;
  onOpenEditItem?: (taskId: string, itemId: string) => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  draggable?: boolean;
  isDragOver?: boolean;
  onDragStart?: () => void;
  onDragOver?: () => void;
  onDrop?: () => void;
  onDragEnd?: () => void;
  /** Só uma carta fica aberta por vez; as outras são fitas. Estado de tela, nada é gravado. */
  aberta?: boolean;
  onAlternar?: () => void;
  /** Segundos do cronômetro quando é este ritual que está rodando. */
  tempoDecorrido?: number;
  /** Faixa de latão no topo para etapa de trilha, por exemplo "Jornada · Nome". */
  faixaTrilha?: string;
}

const CENTRO = 22;
const ponto = (raio: number, graus: number) => {
  const rad = (graus * Math.PI) / 180;
  return `${(CENTRO + raio * Math.sin(rad)).toFixed(2)} ${(CENTRO - raio * Math.cos(rad)).toFixed(2)}`;
};
/** Quatro quadrantes em torno do losango central, cada um nas diagonais do selo. */
const QUADRANTES = [0, 1, 2, 3].map((n) => {
  const a0 = n * 90 + 7;
  const a1 = n * 90 + 83;
  return `M${ponto(8, a0)} L${ponto(15, a0)} A15 15 0 0 1 ${ponto(15, a1)} L${ponto(8, a1)} A8 8 0 0 0 ${ponto(8, a0)} Z`;
});

const BRASAS = [0, 1, 2, 3, 4, 5, 6, 7];

/** Arrastar o cartão pelo navegador só com mouse: no toque, segurar o selo disparava o arrasto do cartão. */
const PONTEIRO_FINO = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

interface SeloDeConclusaoProps {
  titulo: string;
  elemento: ElementId;
  concluido: boolean;
  grande?: boolean;
  /** 0 a 100: tempo decorrido sobre o planejado, quando o ritual está em andamento. */
  progresso?: number | null;
  /** Chamado ao completar a segurada (o mesmo handler de concluir de sempre). */
  onConcluir?: () => void;
  /** Toque simples: só desfaz a conclusão de um ritual já selado. */
  onDesfazer?: () => void;
  /** Frase do estouro ao completar (padrão: a de ritual). */
  mensagem?: string;
  /** Sem o rótulo "Segure para selar" (o aro pulsante do convite continua). Usado em Ciclos. */
  semRotuloDeDica?: boolean;
}

/**
 * Selo de conclusão: anel de latão, losango no centro e quatro quadrantes. Para concluir é preciso SEGURAR
 * (TEMPO_DE_SELAR_MS): um quadrante acende por fatia e o anel avança junto; soltar antes cancela.
 * Nunca é dourado cheio: o único botão dourado da tela é "Novo ritual".
 */
export function SeloDeConclusao({ titulo, elemento, concluido, grande = false, progresso = null, onConcluir, onDesfazer, mensagem, semRotuloDeDica = false }: SeloDeConclusaoProps) {
  const reduzido = useMotionPreference();
  const idDica = useId();
  const botao = useRef<HTMLButtonElement>(null);
  /** Instante (performance.now) do pointerdown: o progresso é função exata de agora menos isto. */
  const inicio = useRef<number | null>(null);
  const quadro = useRef(0);
  const acesosRef = useRef(0);
  const fracaoRef = useRef(0);
  const porTeclado = useRef(false);
  /** Soltar o dedo depois de selar gera um clique no mesmo selo, que já virou 'feito': ele não pode desfazer. */
  const ignorarCliqueDeSoltar = useRef(false);
  const [segurando, setSegurando] = useState(false);
  const [estourou, setEstourou] = useState(false);
  const [anuncio, setAnuncio] = useState('');
  const [rotulo, setRotulo] = useState('');
  const rotuloRef = useRef('');
  /** No toque o dedo cobre o selo: o progresso é espelhado acima do dedo, fora do cartão (que recorta o que sai dele). */
  const espelho = useRef<HTMLDivElement>(null);
  const [posEspelho, setPosEspelho] = useState<{ x: number; y: number } | null>(null);
  const [dicaVista, setDicaVista] = useState(() => dicaDeSelarJaVista());
  const [naTela, setNaTela] = useState(false);
  // O aro só pulsa enquanto o selo está na tela.
  useEffect(() => {
    const el = botao.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;
    const obs = new IntersectionObserver(([e]) => setNaTela(e.isIntersecting));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  const mostrarDica = !concluido && !dicaVista;

  /** Escreve o estado visual direto no elemento: nada de React nem de transição CSS no meio do gesto. */
  const pintar = useCallback((fracao: number, escala: number, x: number, giro: number) => {
    const el = botao.current;
    if (!el) return;
    fracaoRef.current = fracao;
    el.style.setProperty('--selar', fracao.toFixed(4));
    espelho.current?.style.setProperty('--selar', fracao.toFixed(4));
    el.style.setProperty('--selo-escala', escala.toFixed(4));
    el.style.setProperty('--selo-x', `${x.toFixed(2)}px`);
    el.style.setProperty('--selo-giro', `${giro.toFixed(2)}deg`);
  }, []);

  /** Soltar ou cancelar: o progresso recua curto e proporcional, em rAF, sem salto. */
  const parar = useCallback(() => {
    if (inicio.current === null) return;
    cancelAnimationFrame(quadro.current);
    inicio.current = null;
    acesosRef.current = 0;
    setAnuncio('');
    const de = fracaoRef.current;
    const solto = performance.now();
    const recuar = () => {
      if (inicio.current !== null) return;
      const f = fracaoNoRecuo(de, performance.now() - solto);
      pintar(f, reduzido ? 1 : escalaDoSelo(f), 0, 0);
      if (f > 0) { quadro.current = requestAnimationFrame(recuar); return; }
      setSegurando(false);
    };
    recuar();
  }, [pintar, reduzido]);
  useEffect(() => () => cancelAnimationFrame(quadro.current), []);
  // Desfazer a conclusão (ou concluir por fora) devolve o selo ao repouso.
  useEffect(() => {
    cancelAnimationFrame(quadro.current);
    inicio.current = null;
    pintar(0, 1, 0, 0);
  }, [concluido, pintar]);
  // Rolar a página durante o hold cancela, como o navegador já faz com pointercancel.
  useEffect(() => {
    if (!segurando) return undefined;
    window.addEventListener('scroll', parar, { capture: true, passive: true });
    return () => window.removeEventListener('scroll', parar, { capture: true });
  }, [segurando, parar]);

  const comecar = () => {
    if (concluido || inicio.current !== null) return;
    cancelAnimationFrame(quadro.current);
    // O relógio começa antes de qualquer outra coisa: ativar o áudio pode custar quadros, e o tempo segurado não pode.
    inicio.current = performance.now();
    void ativarSom();
    acesosRef.current = 0;
    rotuloRef.current = '';
    setSegurando(true);
    const passo = () => {
      if (inicio.current === null) return;
      const decorrido = performance.now() - inicio.current;
      const estado = progressoDeSelar(decorrido);
      const tremida = reduzido ? null : tremidaDoSelo(decorrido);
      pintar(estado.fracao, reduzido ? 1 : escalaDoSelo(estado.fracao), tremida?.x ?? 0, tremida?.giro ?? 0);
      const texto = rotuloDoSelo(estado.fracao);
      if (texto !== rotuloRef.current) { rotuloRef.current = texto; setRotulo(texto); }
      if (estado.acesos !== acesosRef.current) {
        acesosRef.current = estado.acesos;
        if (estado.acesos > 0 && !estado.completo) {
          tocarPonto(elemento, estado.acesos - 1);
          setAnuncio(`Segurando, ${Math.round((estado.acesos / QUADRANTES_DO_SELO) * 100)}%`);
        }
      }
      if (estado.completo) {
        // Mesmo quadro: último bloco cheio, tremida e escala zeradas, e a conclusão.
        pintar(1, 1, 0, 0);
        estourarSelo(botao.current, elemento, reduzido, mensagem);
        ignorarCliqueDeSoltar.current = true;
        window.setTimeout(() => { ignorarCliqueDeSoltar.current = false; }, 700);
        tocarSelo();
        if (!reduzido && typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') { try { navigator.vibrate(VIBRACAO_DO_SELO_MS); } catch { /* sem vibração */ } }
        setEstourou(true);
        marcarDicaDeSelarVista();
        setDicaVista(true);
        setSegurando(false);
        setAnuncio('Concluído.');
        inicio.current = null;
        onConcluir?.();
        return;
      }
      quadro.current = requestAnimationFrame(passo);
    };
    quadro.current = requestAnimationFrame(passo);
  };

  return <>
    <button
      ref={botao}
      type="button"
      className="rc-selo-concluir"
      data-tamanho={grande ? 'grande' : undefined}
      data-segurando={segurando ? '' : undefined}
      data-estouro={estourou && concluido ? '' : undefined}
      data-dica={mostrarDica && naTela && !segurando ? '' : undefined}
      aria-pressed={concluido ? true : undefined}
      aria-label={concluido ? `Desfazer conclusão de ${titulo}` : `Segure para concluir ${titulo}`}
      aria-describedby={concluido ? undefined : idDica}
      title={concluido ? 'Desfazer conclusão' : 'Segure para concluir'}
      onClick={concluido ? () => { if (ignorarCliqueDeSoltar.current) { ignorarCliqueDeSoltar.current = false; return; } onDesfazer?.(); } : undefined}
      onContextMenu={(evento) => evento.preventDefault()}
      onPointerDown={(evento) => { if (evento.button === 0) { porTeclado.current = false; if (evento.pointerType === 'touch' && botao.current) { const r = botao.current.getBoundingClientRect(); setPosEspelho({ x: r.left + r.width / 2, y: r.top < 150 ? r.bottom + 28 : r.top - 92 }); } comecar(); } }}
      onPointerUp={parar}
      onPointerCancel={parar}
      onPointerLeave={parar}
      onKeyDown={(evento) => {
        if ((evento.key === 'Enter' || evento.key === ' ') && !concluido) { evento.preventDefault(); if (!evento.repeat) { porTeclado.current = true; comecar(); } }
      }}
      onKeyUp={(evento) => { if (evento.key === 'Enter' || evento.key === ' ') parar(); }}
      onBlur={() => { if (porTeclado.current) parar(); }}
    >
      <span className="rc-brasas" aria-hidden="true">
        {BRASAS.map((b) => <i key={b} style={{ '--b': b } as CSSProperties} />)}
      </span>
      {mostrarDica && !semRotuloDeDica && !segurando && <span className="rc-selo-dica" aria-hidden="true">{TEXTO_DA_DICA_DE_SELAR}</span>}
      {segurando && !reduzido && rotulo && <span className="rc-selo-rotulo" aria-hidden="true">{rotulo}</span>}
      <svg viewBox="0 0 44 44" aria-hidden="true" focusable="false">
        <circle className="rc-anel" cx={CENTRO} cy={CENTRO} r="19.5" />
        {progresso != null && !concluido && <circle className="rc-anel-tempo" cx={CENTRO} cy={CENTRO} r="19.5" pathLength={100} strokeDasharray={`${Math.max(0, Math.min(100, progresso))} 100`} transform={`rotate(-90 ${CENTRO} ${CENTRO})`} />}
        <circle className="rc-anel-selar" cx={CENTRO} cy={CENTRO} r="19.5" pathLength={100} transform={`rotate(-90 ${CENTRO} ${CENTRO})`} />
        {QUADRANTES.map((d, n) => <g key={n} style={{ '--q': n } as CSSProperties}>
          <path className="rc-quadrante" d={d} />
          <path className="rc-quadrante-luz" d={d} />
        </g>)}
        <path className="rc-losango" d="M22 17 L27 22 L22 27 L17 22 Z" />
      </svg>
    </button>
    {segurando && !reduzido && posEspelho && createPortal(<div ref={espelho} className="rc-selo-espelho" aria-hidden="true" data-element={elemento} style={{ left: posEspelho.x, top: posEspelho.y }}><i />{rotulo && <b>{rotulo}</b>}</div>, document.body)}
    <span className="sr-only" role="status" aria-live="polite">{anuncio}</span>
    {!concluido && <span id={idDica} className="sr-only">Mantenha pressionado por {(TEMPO_DE_SELAR_MS / 1000).toLocaleString('pt-BR')} segundos. Enter ou Espaço também funcionam. Em Opções, Concluir agora é instantâneo.</span>}
  </>;
}

export const CartaDeRitual: React.FC<CartaDeRitualProps> = ({
  task,
  customAreas,
  customSubareas,
  completed = false,
  onStart,
  onComplete,
  onUncomplete,
  onDelete,
    onDuplicate,
    onConvertToCycle,
  onToggleExpand,
  onStartAddItem,
  onCancelAddItem,
  onSubmitItem,
  addItemTarget,
  newItemTitle = '',
  setNewItemTitle,
  newItemValue = 1,
  setNewItemValue,
  newItemMinutes = '',
  setNewItemMinutes,
  onCompleteItem,
  onUncompleteItem,
  onDeleteItem,
  onOpenEditItem,
  onToggleItemExpand,
  onMoveItemUp,
  onMoveItemDown,
  onOpenEdit,
  onMoveUp,
  onMoveDown,
  draggable = false,
  isDragOver = false,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  aberta = false,
  onAlternar,
  tempoDecorrido,
  faixaTrilha,
}) => {
  const idCorpo = useId();
  const reduzido = useMotionPreference();
  const topAreasForDisplay = useMemo(() => [...AREAS, ...customAreas], [customAreas]);
  const areaLookup = useMemo(() => {
    const map = new Map<string, Area>();

    topAreasForDisplay.forEach((area) => {
      map.set(area.id, area);
      (area.subareas || []).forEach((subarea) => map.set(subarea.id, subarea));
    });

    Object.values(customSubareas).forEach((subareas) => {
      subareas.forEach((subarea) => map.set(subarea.id, subarea));
    });

    return map;
  }, [topAreasForDisplay, customSubareas]);

  const area = task.areaPrimaryId ? areaLookup.get(task.areaPrimaryId) : null;
  const element = area ? ELEMENTS[area.elementId] : ELEMENTS[task.elementId];
  const primarySubareaId = task.subareaPrimaryId
    || (task.areaSecondaryId1?.startsWith('subarea-') ? task.areaSecondaryId1 : null);
  const subarea = primarySubareaId ? areaLookup.get(primarySubareaId) : null;
  const secondaryAreaId = task.areaSecondaryId1 && !task.areaSecondaryId1.startsWith('subarea-')
    ? task.areaSecondaryId1
    : null;
  const tertiaryAreaId = task.areaSecondaryId2 && !task.areaSecondaryId2.startsWith('subarea-')
    ? task.areaSecondaryId2
    : null;
  const secondaryArea = secondaryAreaId ? areaLookup.get(secondaryAreaId) : null;
  const tertiaryArea = tertiaryAreaId ? areaLookup.get(tertiaryAreaId) : null;
  const secondarySubarea = task.subareaSecondaryId1 ? areaLookup.get(task.subareaSecondaryId1) : null;
  const tertiarySubarea = task.subareaSecondaryId2 ? areaLookup.get(task.subareaSecondaryId2) : null;

  // 🎯 Calcular score a partir dos filhos quando é agregador
  const getTotalValueFromChildren = (items: TaskItem[]): number => {
    return items.reduce((total, item) => {
      if (item.childItems.length > 0) {
        return total + getTotalValueFromChildren(item.childItems);
      }
      return total + (item.semanticType === 'valuable' ? (item.baseValue || 0) : 0);
    }, 0);
  };

  const totalItems = task.childItems.length;
  const isAggregator = totalItems > 0;
  const aggregatedValue = isAggregator ? getTotalValueFromChildren(task.childItems) : 0;
  const score = isAggregator 
    ? aggregatedValue // Para agregador, usar valor total dos filhos
    : (task.baseValue || 1) * (task.effortLevel ? [1, 1.2, 1.5, 2, 2.8][task.effortLevel - 1] : 1);

  const completedItems = task.childItems.filter(i => i.isCompleted).length;

  // Display names with fallback for legacy IDs and unclassified items
  const areaDisplayName = area?.name || 'Sem Categoria';
  const subareaDisplayName = subarea?.name || null;
  const secondaryAreaDisplayName = secondaryArea?.name || null;
  const tertiaryAreaDisplayName = tertiaryArea?.name || null;
  const secondarySubareaDisplayName = secondarySubarea?.name || null;
  const tertiarySubareaDisplayName = tertiarySubarea?.name || null;

  // 🎯 Badge label com pontuação correta (agregada se for agregador)
  // Se não for agregador, mostrar seu próprio score
  // Se for agregador, será calculado depois baseado nos filhos
  const primaryAreaBadgeLabel = task.areaPrimaryId && !isAggregator
    ? `+${Math.round(score)} ${areaDisplayName}${subareaDisplayName ? ` | ${subareaDisplayName}` : ''}`
    : null;
  const secondaryAreaBadgeLabel = secondaryAreaDisplayName && !isAggregator
    ? `+2 ${secondaryAreaDisplayName}${secondarySubareaDisplayName ? ` | ${secondarySubareaDisplayName}` : ''}`
    : null;
  const tertiaryAreaBadgeLabel = tertiaryAreaDisplayName && !isAggregator
    ? `+3 ${tertiaryAreaDisplayName}${tertiarySubareaDisplayName ? ` | ${tertiarySubareaDisplayName}` : ''}`
    : null;

  // 🎯 Calcular áreas agregadas dos filhos
  const getAggregatedAreas = (items: TaskItem[]): Record<string, { points: number; subareaId?: string | null }> => {
    const areaTotals: Record<string, { points: number; subareaIds: Set<string | null> }> = {};
    const processItem = (item: TaskItem) => {
      if (item.childItems.length > 0) {
        // Se tem filhos, processar recursivamente
        item.childItems.forEach(processItem);
      } else {
        // Leaf node - contar área se tiver valor
        const itemValue = item.semanticType === 'valuable' ? (item.baseValue || 0) : 0;
        if (item.areaPrimaryId && itemValue > 0) {
          if (!areaTotals[item.areaPrimaryId]) {
            areaTotals[item.areaPrimaryId] = { points: 0, subareaIds: new Set() };
          }
          areaTotals[item.areaPrimaryId].points += itemValue;
          areaTotals[item.areaPrimaryId].subareaIds.add(item.subareaPrimaryId || null);
        }
      }
    };
    items.forEach(processItem);
    
    // Converter para formato final: se há apenas uma subarea única, incluir; senão, sem subarea
    const result: Record<string, { points: number; subareaId?: string | null }> = {};
    for (const [areaId, data] of Object.entries(areaTotals)) {
      result[areaId] = {
        points: data.points,
        subareaId: data.subareaIds.size === 1 ? Array.from(data.subareaIds)[0] : undefined
      };
    }
    return result;
  };

  const aggregatedAreas = totalItems > 0 ? getAggregatedAreas(task.childItems) : {};
  const aggregatedAreaList = Object.entries(aggregatedAreas)
    .sort((a, b) => {
      // Colocar "sem-categoria" por último
      if (a[0] === 'sem-categoria') return 1;
      if (b[0] === 'sem-categoria') return -1;
      // Demais: ordenar por valor (maior primeiro)
      return b[1].points - a[1].points;
    });

  const isAddTargetFor = (parentItemId: string | null) =>
    addItemTarget?.taskId === task.id && addItemTarget?.parentItemId === parentItemId;

  const getItemAggregate = (item: TaskItem): { value: number; time: number } => {
    if (item.childItems.length > 0) {
      return item.childItems.reduce(
        (acc, child) => {
          const childAgg = getItemAggregate(child);
          return {
            value: acc.value + childAgg.value,
            time: acc.time + childAgg.time,
          };
        },
        { value: 0, time: 0 }
      );
    }

    return {
      value: item.semanticType === 'valuable' ? (item.baseValue || 0) : 0,
      time: item.plannedTimeMinutes || 0,
    };
  };

  /** Formulário de novo item ou subitem: campos de 48, alvos de 44, quebra de linha no celular. */
  const renderAddRow = (parentItemId: string | null, kind: 'item' | 'subitem') => (
    <div className="flex flex-wrap items-center gap-2 min-w-0">
      <label className="ds-campo flex-1 basis-48 min-w-0">
        <span className="sr-only">Nome do {kind}</span>
        <Input
          value={newItemTitle}
          onChange={(e) => setNewItemTitle?.(e.target.value)}
          placeholder={kind === 'subitem' ? 'Novo subitem...' : 'Novo item...'}
          aria-label={`Nome do ${kind}`}
          autoFocus
          onKeyDown={(e) => {
            if (e.key === 'Enter') onSubmitItem?.(parentItemId);
            if (e.key === 'Escape') onCancelAddItem?.();
          }}
        />
      </label>
      <label className="ds-campo w-24">
        <span className="sr-only">Pontos</span>
        <Input
          type="number"
          min={1}
          value={newItemValue}
          onChange={(e) => setNewItemValue?.(Number(e.target.value))}
          placeholder="Pts"
          aria-label="Valor do item em pontos"
        />
      </label>
      <label className="ds-campo w-24">
        <span className="sr-only">Minutos</span>
        <Input
          type="number"
          min={0}
          value={newItemMinutes}
          onChange={(e) => setNewItemMinutes?.(e.target.value)}
          placeholder="Min"
          aria-label="Duração prevista em minutos"
        />
      </label>
      <button type="button" className="ds-botao" data-icone="" data-tipo="fantasma" onClick={() => onCancelAddItem?.()} title="Cancelar" aria-label="Cancelar">
        <ArcaneIcon name="fechar" size={16} />
      </button>
      <button type="button" className="ds-botao" data-icone="" data-tipo="secundario" aria-label={`Adicionar ${kind}`} onClick={() => onSubmitItem?.(parentItemId)}>
        <ArcaneIcon name="criar" size={18} />
      </button>
    </div>
  );

  const renderTaskItems = (items: TaskItem[], depth = 0, parentItemId: string | null = null) => {
    const sortedItems = [...items].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

    return (
      <div className={depth > 0 ? 'ml-4 pl-3' : ''}>
        {sortedItems.map((item) => {
          const hasChildren = item.childItems.length > 0;
          const isExpanded = item.isExpanded ?? false;
          const showAddInput = isAddTargetFor(item.id);
          const itemAggregate = getItemAggregate(item);
          
          // Badge unificado de área para filhos/netos (mesmo padrão do pai)
          const itemArea = item.areaPrimaryId ? areaLookup.get(item.areaPrimaryId) : null;
          const itemSubarea = item.subareaPrimaryId ? areaLookup.get(item.subareaPrimaryId) : null;
          const itemAreaDisplayName = itemArea?.name || 'Sem Categoria';
          const itemSubareaDisplayName = itemSubarea?.name || null;
          
          // Se é agregador (tem filhos), não mostra seu próprio badge, só os agregados dos netos
          const itemPrimaryBadgeLabel = item.areaPrimaryId && !hasChildren
            ? `+${Math.round(itemAggregate.value)} ${itemAreaDisplayName}${itemSubareaDisplayName ? ` | ${itemSubareaDisplayName}` : ''}`
            : null;
          
          // 🎯 Calcular badges agregados dos netos (se for agregador)
          const itemAggregatedAreas = hasChildren ? getAggregatedAreas(item.childItems) : {};
          const itemAggregatedAreaList = Object.entries(itemAggregatedAreas)
            .sort((a, b) => {
              // Colocar "sem-categoria" por último
              if (a[0] === 'sem-categoria') return 1;
              if (b[0] === 'sem-categoria') return -1;
              // Demais: ordenar por valor (maior primeiro)
              return b[1].points - a[1].points;
            });

          return (
            <React.Fragment key={item.id}>
              <div className="ds-linha" data-densa="" data-estado={item.isCompleted ? 'selado' : undefined} data-element={element.id}>
                <div className="flex min-w-0 items-center gap-1">
                  {!item.isCompleted ? (
                    <button
                      type="button"
                      className="ds-selo"
                      data-tamanho="filho"
                      onClick={() => onCompleteItem?.(item.id)}
                      aria-label={`Concluir ${item.title}`}
                    >
                      <CycleSigil element={element.id} size="trail" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="ds-selo"
                      data-tamanho="filho"
                      aria-pressed="true"
                      onClick={() => onUncompleteItem?.(item.id)}
                      aria-label={`Desmarcar ${item.title}`}
                      title="Desmarcar"
                    >
                      <CycleSigil element={element.id} size="trail" filled />
                    </button>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="m-0">{item.title}</p>
                    <div className="ds-meta">
                      {itemArea && itemPrimaryBadgeLabel && (
                        <Badge 
                          style={{ 
                            backgroundColor: `${itemArea.color}20`, 
                            color: itemArea.color,
                            borderColor: `${itemArea.color}80`
                          }}
                          className="px-1.5 py-0 border"
                        >
                          {itemPrimaryBadgeLabel}
                        </Badge>
                      )}
                      {/* 🎯 Badges agregados dos netos (se for agregador) */}
                      {hasChildren && itemAggregatedAreaList.map(([areaId, data]) => {
                        const aggArea = areaLookup.get(areaId);
                        const aggSubarea = data.subareaId ? areaLookup.get(data.subareaId) : undefined;
                        const aggAreaName = aggArea?.name || (areaId === 'sem-categoria' ? 'Sem Categoria' : null);
                        if (!aggAreaName) return null;
                        return (
                          <Badge 
                            key={areaId}
                            style={{ 
                              backgroundColor: `${aggArea?.color || '#9CA3AF'}10`, 
                              color: aggArea?.color || '#D1D5DB',
                              borderColor: `${aggArea?.color || '#9CA3AF'}50`
                            }}
                            className="px-1.5 py-0 border"
                          >
                            +{Math.round(data.points)} {aggAreaName}
                            {aggSubarea ? ` | ${aggSubarea.name}` : ''}
                          </Badge>
                        );
                      })}
                      {itemAggregate.time > 0 && (
                        <span>
                          <ArcaneIcon name="relogio" size={12} />
                          {itemAggregate.time < 1 
                            ? `${Math.round(itemAggregate.time * 60)}s`
                            : `${itemAggregate.time}min`
                          }
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center">
                  {hasChildren && (
                    <button
                      type="button"
                      className="ds-botao"
                      data-icone=""
                      data-tipo="fantasma"
                      onClick={() => onToggleItemExpand?.(item.id)}
                      aria-expanded={isExpanded}
                      aria-label={`Subitens de ${item.title}`}
                    >
                      <ArcaneIcon name="chevron" size={16} style={isExpanded ? { transform: 'rotate(180deg)' } : undefined} />
                    </button>
                  )}

                  <button
                    type="button"
                    className="ds-botao"
                    data-icone=""
                    data-tipo="fantasma"
                    onClick={() => onStartAddItem?.(item.id)}
                    title="Adicionar subitem"
                    aria-label={`Adicionar subitem em ${item.title}`}
                  >
                    <ArcaneIcon name="criar" size={16} />
                  </button>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button
                        type="button"
                        className="ds-botao"
                        data-icone=""
                        data-tipo="fantasma"
                        title="Mais opções"
                        aria-label={`Mais opções de ${item.title}`}
                      >
                        <ArcaneIcon name="mais" size={16} />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="ds-menu w-48">
                      <DropdownMenuItem onClick={() => onOpenEditItem?.(task.id, item.id)}>
                        <ArcaneIcon name="editar" size={16} />
                        Editar
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onMoveItemUp?.(item.id)}>
                        <ArcaneIcon name="seta" size={16} style={{ transform: 'rotate(-90deg)' }} />
                        Mover para cima
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => onMoveItemDown?.(item.id)}>
                        <ArcaneIcon name="seta" size={16} style={{ transform: 'rotate(90deg)' }} />
                        Mover para baixo
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem 
                        onClick={() => onDeleteItem?.(item.id)}
                        style={{ color: 'var(--ds-perigo)' }}
                      >
                        <ArcaneIcon name="excluir" size={16} />
                        Excluir
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>

              {showAddInput && (
                <div className="pl-7 py-2">
                  {renderAddRow(item.id, 'subitem')}
                </div>
              )}

              {hasChildren && isExpanded && (
                <div className="mt-2">
                  {renderTaskItems(item.childItems, depth + 1, item.id)}
                </div>
              )}
            </React.Fragment>
          );
        })}

        {parentItemId === null && isAddTargetFor(parentItemId) && (
          <div className="mt-2">
            {renderAddRow(null, 'item')}
          </div>
        )}
      </div>
    );
  };

  const dueLabel = task.dueDate ? task.dueDate.split('-').reverse().slice(0, 2).join('/') : null;
  const xpOfCompletion = completed ? task.completionXp?.amount : undefined;
  const emAndamento = !completed && task.isInProgress;
  const segundos = tempoDecorrido ?? task.elapsedSeconds ?? 0;
  const planejado = task.plannedTimeMinutes && task.plannedTimeMinutes > 0 ? task.plannedTimeMinutes : null;
  const progresso = emAndamento && planejado ? Math.round((segundos / (planejado * 60)) * 100) : null;
  const metaDaFita = [
    emAndamento ? `Em andamento · ${Math.floor(segundos / 60)} min` : null,
    element.name,
    planejado ? formatDuration(planejado) : null,
    xpOfCompletion != null ? `+${xpOfCompletion} XP` : `+${Math.round(score)} pts`,
    dueLabel ? `Prazo ${dueLabel}` : null,
    totalItems > 0 ? `${completedItems}/${totalItems} itens` : null,
  ].filter(Boolean).join(' · ');
  const estado = completed ? 'selado' : emAndamento ? 'andamento' : 'pendente';
  const selo = <SeloDeConclusao
    titulo={task.title}
    elemento={element.id}
    concluido={completed}
    grande={aberta}
    progresso={progresso}
    onConcluir={onComplete}
    onDesfazer={onUncomplete}
  />;

  return (
    <motion.div
      layout="position"
      transition={beatUnless(reduzido, 'settle')}
      draggable={draggable && PONTEIRO_FINO}
      onDragStart={onDragStart}
      onDragOver={(event) => {
        event.preventDefault();
        onDragOver?.();
      }}
      onDrop={(event) => {
        event.preventDefault();
        onDrop?.();
      }}
      onDragEnd={onDragEnd}
      className={`rc-casca ${isDragOver ? 'is-drag-over' : ''}`}
      data-drag-over={isDragOver ? 'true' : undefined}
    >
      <article className="rc ds-pane" data-element={element.id} data-estado={estado} data-aberta={aberta ? '' : undefined} data-luz>
        <span className="rit-borda" aria-hidden="true" />
        <span className="rit-brilho" aria-hidden="true" />
        {faixaTrilha && <p className="rc-faixa-trilha">{faixaTrilha}</p>}
        <div className="rc-fita">
          <button type="button" className="rc-fita-corpo" aria-expanded={aberta} aria-controls={idCorpo} onClick={onAlternar}>
            <SeloElemental element={element.id} size="aba" decorativo />
            <span className="rc-fita-texto">
              <strong className="rc-titulo">{task.title}</strong>
              <span className="rc-meta">{metaDaFita}</span>
            </span>
            <ArcaneIcon name="chevron" size={16} className="rc-chevron" />
          </button>
          {!aberta && selo}
        </div>

        {aberta && (
          <motion.div
            className="rc-corpo"
            id={idCorpo}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={beatUnless(reduzido, 'settle')}
          >
            <div className="rc-miolo">
              <div className="rc-janela" aria-hidden="true">
                <SeloElemental element={element.id} size="vazio" diametro={44} decorativo />
              </div>
              <div className="rc-texto">
                {task.description && <p className="ds-nota rc-descricao">{task.description}</p>}
                <ul className="ds-meta">
                  <li><MarcaElemento elemento={element.id} /></li>
                  {xpOfCompletion != null
                    ? <li>+{xpOfCompletion} XP</li>
                    : <li>+{Math.round(score)} pts</li>}
                  {dueLabel && <li><ArcaneIcon name="relogio" size={12} />Prazo {dueLabel}</li>}
                  {totalItems > 0 && <li>{completedItems} de {totalItems}</li>}
                  {planejado && <li><ArcaneIcon name="relogio" size={12} />{formatDuration(planejado)}</li>}
                  {emAndamento && <li>Em andamento · {Math.floor(segundos / 60)} min</li>}
                </ul>
                {/* Badges de área (cores vêm dos dados da área) */}
                <div className="ds-meta">
                  {primaryAreaBadgeLabel && (
                    <Badge
                      variant="outline"
                      style={{
                        backgroundColor: task.areaPrimaryId ? `${(area?.color || element.color)}15` : 'rgba(255,255,255,0.05)',
                        borderColor: task.areaPrimaryId ? `${(area?.color || element.color)}40` : 'rgba(255,255,255,0.1)',
                        color: task.areaPrimaryId ? (area?.color || element.color) : '#ffffff'
                      }}
                    >
                      {primaryAreaBadgeLabel}
                    </Badge>
                  )}

                  {secondaryAreaBadgeLabel && (
                    <Badge
                      variant="outline"
                      style={{
                        backgroundColor: `${(secondaryArea?.color || element.color)}12`,
                        borderColor: `${(secondaryArea?.color || element.color)}30`,
                        color: secondaryArea?.color || element.color
                      }}
                    >
                      {secondaryAreaBadgeLabel}
                    </Badge>
                  )}

                  {tertiaryAreaBadgeLabel && (
                    <Badge
                      variant="outline"
                      style={{
                        backgroundColor: `${(tertiaryArea?.color || element.color)}12`,
                        borderColor: `${(tertiaryArea?.color || element.color)}30`,
                        color: tertiaryArea?.color || element.color
                      }}
                    >
                      {tertiaryAreaBadgeLabel}
                    </Badge>
                  )}

                  {/* 🎯 Badges de áreas agregadas dos filhos (formato unificado: +X AreaName) */}
                  {totalItems > 0 && aggregatedAreaList.map(([areaId, data]) => {
                    const aggArea = AREAS.find(a => a.id === areaId);
                    const aggSubarea = data.subareaId ? getAreaById(data.subareaId) : undefined;
                    if (!aggArea) return null;
                    return (
                      <Badge
                        key={areaId}
                        variant="outline"
                        style={{
                          backgroundColor: `${aggArea.color}10`,
                          borderColor: `${aggArea.color}50`,
                          color: aggArea.color
                        }}
                      >
                        +{Math.round(data.points)} {aggArea.name}
                        {aggSubarea ? ` | ${aggSubarea.name}` : ''}
                      </Badge>
                    );
                  })}
                </div>
              </div>
            </div>

            {totalItems === 0 && isAddTargetFor(null) && (
              <div>
                {renderAddRow(null, 'item')}
              </div>
            )}

            {/* Resumo dos subitens: fio no acento do elemento */}
            {totalItems > 0 && (
              <div className="flex items-center gap-2" data-element={element.id}>
                <button
                  type="button"
                  className="ds-botao"
                  data-tipo="fantasma"
                  onClick={onToggleExpand}
                  aria-expanded={!!task.isExpanded}
                >
                  <ArcaneIcon name="chevron" size={16} style={task.isExpanded ? { transform: 'rotate(180deg)' } : undefined} />
                  {completedItems}/{totalItems} itens
                </button>
                <div className="flex-1">
                  <Medidor valor={completedItems / totalItems} rotulo={`${completedItems} de ${totalItems} itens concluídos`} />
                </div>
              </div>
            )}

            {/* Subitens expandidos */}
            {task.isExpanded && totalItems > 0 && (
              <div>
                {renderTaskItems(task.childItems)}
              </div>
            )}

            <div className="rc-acoes">
              {!completed && onStart && (
                <button type="button" className="rc-iniciar" data-tipo="secundario" onClick={onStart}>
                  <span className="rc-iniciar-placa">
                    <span className="rc-iniciar-gema" aria-hidden="true"><ArcaneIcon name="iniciar" size={14} /></span>
                    {emAndamento ? 'Continuar' : 'Iniciar'}
                  </span>
                </button>
              )}
              {selo}
              {!completed && (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button type="button" className="ds-botao" data-icone="" data-tipo="fantasma" aria-label={`Opções de ${task.title}`}>
                      <ArcaneIcon name="mais" size={16} />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="ds-menu">
                    <DropdownMenuItem onClick={onComplete}>
                      <ArcaneIcon name="concluir" size={16} />
                      Concluir agora
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={onOpenEdit}>
                      <ArcaneIcon name="editar" size={16} />
                      Editar
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => onStartAddItem?.(null)}>
                      <ArcaneIcon name="criar" size={16} />
                      Adicionar item
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={onDuplicate}>
                      <ArcaneIcon name="ritual" size={16} />
                      Duplicar
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={onConvertToCycle}>
                      <ArcaneIcon name="ciclo" size={16} />
                      Transformar em Ciclo
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={onMoveUp}>
                      <ArcaneIcon name="seta" size={16} style={{ transform: 'rotate(-90deg)' }} />
                      Mover para cima
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={onMoveDown}>
                      <ArcaneIcon name="seta" size={16} style={{ transform: 'rotate(90deg)' }} />
                      Mover para baixo
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={onDelete} style={{ color: 'var(--ds-perigo)' }}>
                      <ArcaneIcon name="excluir" size={16} />
                      Excluir
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              )}
            </div>
          </motion.div>
        )}
      </article>
    </motion.div>
  );
};
