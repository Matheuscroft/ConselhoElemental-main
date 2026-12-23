import { collectLedger, xpByElement, xpGuardado, roundXp, AREA_SOURCES } from '@/lib/domain/ledger';
import { ElementScoreExplorer } from '@/components/elemental/ElementScoreExplorer';
import { ArcaneIcon, ElementIcon } from '@/components/elemental/ArcaneIcon';
import React, { useMemo, useState } from 'react';
import type { Area, ElementId, ExecutionLog, Habit, Project, Quest, Task } from '@/types';
import { AREAS, ELEMENTS } from '@/constants';

import type { Livro } from '@/lib/leitura/livros';
import type { Preservado } from '@/lib/domain/preservados';

interface ScoreHierarchyPanelProps {
  presentation?: 'default' | 'showcase' | 'explorer';
  tasks: Task[];
  habits: Habit[];
  /** The rest of what the ledger reads, so these points are the same XP every other screen shows. */
  quests?: Quest[];
  projects?: Project[];
  executionLogs?: ExecutionLog[];
  books?: Livro[];
  /** O que itens apagados já tinham pago (preservados.ts). */
  pontosPreservados?: Preservado[];
  customAreas?: Area[];
  customSubareas?: Record<string, Area[]>;
}

const SEM_LIVROS: Livro[] = [];

type AreaWithSubareas = Area & { mergedSubareas: Area[] };

const ELEMENT_ORDER: ElementId[] = ['terra', 'fogo', 'agua', 'ar'];

const format = (value: number) => value.toLocaleString('pt-BR', { maximumFractionDigits: 2 });

export const ScoreHierarchyPanel: React.FC<ScoreHierarchyPanelProps> = ({
  tasks,
  habits,
  quests = [],
  projects = [],
  executionLogs = [],
  books = SEM_LIVROS,
  pontosPreservados,
  customAreas = [],
  customSubareas = {},
  presentation = 'default',
}) => {
  const [selectedElement, setSelectedElement] = useState<ElementId | null>(null);
  const [selectedAreaId, setSelectedAreaId] = useState<string | null>(null);

  const mergedAreas = useMemo<AreaWithSubareas[]>(() => {
    const allTopAreas = [...AREAS, ...customAreas];

    return allTopAreas.map((area) => {
      const builtInSubareas = (area.subareas || []).filter((sub) => sub.parentId === area.id);
      const persistedCustomSubareas = customSubareas[area.id] || [];
      const uniqueSubareas = Array.from(
        new Map([...builtInSubareas, ...persistedCustomSubareas].map((sub) => [sub.id, sub])).values()
      );

      return {
        ...area,
        mergedSubareas: uniqueSubareas,
      };
    });
  }, [customAreas, customSubareas]);

  // Pontos elementais are the ledger's XP (Matheus, 01/12/2026): per element with every bonus; per area and
  // subarea only what was executed there (the elemental bonuses belong to no area).
  const scoreData = useMemo(() => {
    const events = collectLedger({ core: { tasks, habits, quests, projects, executionLogs, books, user: { pontosPreservados } } as unknown as Record<string, unknown> });
    const totals = xpByElement(events);
    const areaScores = new Map<string, number>();
    const subareaScores = new Map<string, number>();
    const add = (map: Map<string, number>, id: string | null, xp: number) => { if (id) map.set(id, roundXp((map.get(id) || 0) + xp)); };
    for (const event of events) {
      if (!AREA_SOURCES.includes(event.source)) continue;
      add(areaScores, event.areaId, event.xp);
      add(subareaScores, event.subareaId, event.xp);
    }
    return {
      elementScores: ELEMENT_ORDER.map((elementId) => ({ elementId, score: roundXp(totals[elementId]) })),
      guardado: xpGuardado(events),
      areaScoresById: areaScores,
      subareaScoresById: subareaScores,
    };
  }, [tasks, habits, quests, projects, executionLogs, books, pontosPreservados]);

  const elementScores = scoreData.elementScores;
  const areaScoresById = scoreData.areaScoresById;
  const subareaScoresById = scoreData.subareaScoresById;

  const areasForElement = useMemo(() => {
    if (!selectedElement) return [];
    return mergedAreas.filter((area) => area.elementId === selectedElement);
  }, [mergedAreas, selectedElement]);

  const selectedArea = useMemo(() => {
    if (!selectedAreaId) return null;
    return areasForElement.find((area) => area.id === selectedAreaId) || null;
  }, [areasForElement, selectedAreaId]);

  const maxElementScore = Math.max(1, ...elementScores.map((item) => item.score));
  const maxAreaScore = Math.max(
    1,
    ...areasForElement.map((area) => areaScoresById.get(area.id) || 0)
  );
  const maxSubareaScore = Math.max(
    1,
    ...(selectedArea?.mergedSubareas || []).map((subarea) => subareaScoresById.get(subarea.id) || 0)
  );

  const handleSelectElement = (elementId: ElementId) => {
    setSelectedElement((current) => {
      if (current === elementId) {
        setSelectedAreaId(null);
        return null;
      }
      return elementId;
    });
    setSelectedAreaId(null);
  };

  const breadcrumb = [
    selectedElement ? ELEMENTS[selectedElement].name : null,
    selectedArea?.name || null,
  ].filter(Boolean).join(' > ');

  if (presentation === 'explorer') {
    return <ElementScoreExplorer scores={elementScores} areas={mergedAreas} areaScores={areaScoresById} subareaScores={subareaScoresById} selectedElement={selectedElement} selectedAreaId={selectedAreaId} onSelectElement={handleSelectElement} onSelectArea={id => setSelectedAreaId(current => current === id ? null : id)} />;
  }

  const fio = (value: number): React.CSSProperties => ({ '--medidor-valor': Math.min(Math.max(value, 0), 1) } as React.CSSProperties);

  return (
    <div className={`mb-4 space-y-3 ${presentation === 'showcase' ? 'score-elemental-showcase' : ''}`}>
      <section>
        <div className="ds-secao" data-nivel="2">
          <h3>Pontuacao por elemento</h3>
          <small className="ds-contagem">Total {format(roundXp(elementScores.reduce((acc, item) => acc + item.score, 0)))} pts</small>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {elementScores.map((item) => {
            const element = ELEMENTS[item.elementId];
            const isActive = selectedElement === item.elementId;

            return (
              <button
                key={item.elementId}
                type="button"
                aria-pressed={isActive}
                data-element={item.elementId}
                onClick={() => handleSelectElement(item.elementId)}
                className="ds-runa score-element-card"
              >
                {presentation === 'showcase' && <img className="score-element-art" src={`/sanctuary/elements/${item.elementId}-v1.webp`} alt="" loading="lazy" width={96} height={96} />}
                <span className="ds-meta"><span><ElementIcon element={element.id} size={16} /> {element.name}</span></span>
                <span className="ds-cifra">{format(item.score)}</span>
                <span className="ds-medidor" data-forma="fio" role="presentation" style={fio(item.score / maxElementScore)} />
              </button>
            );
          })}
        </div>
        {scoreData.guardado > 0 && <p className="ds-nota">+{format(scoreData.guardado)} pts guardados em itens sem área: dê uma área a eles para os pontos irem ao elemento dela.</p>}
      </section>

      {selectedElement && (
        <section data-element={selectedElement}>
          <div className="ds-secao" data-nivel="2">
            <h3>Areas de {ELEMENTS[selectedElement].name}</h3>
            {breadcrumb && <small className="ds-contagem">{breadcrumb}</small>}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {areasForElement.map((area) => {
              const score = areaScoresById.get(area.id) || 0;
              const isActive = selectedAreaId === area.id;

              return (
                <button
                  key={area.id}
                  type="button"
                  aria-pressed={isActive}
                  data-element={selectedElement}
                  onClick={() => setSelectedAreaId((current) => (current === area.id ? null : area.id))}
                  className="ds-runa score-area-card"
                >
                  <span className="ds-runa-titulo">{area.name}</span>
                  <span className="ds-cifra">{format(score)}</span>
                  <span className="ds-medidor" data-forma="fio" role="presentation" style={fio(score / maxAreaScore)} />
                  {area.mergedSubareas.length > 0 && <ArcaneIcon name="chevron" size={16} className="ds-runa-chevron" />}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {selectedArea && selectedArea.mergedSubareas.length > 0 && (
        <section data-element={selectedElement ?? undefined}>
          <div className="ds-secao" data-nivel="2">
            <h3>Subareas de {selectedArea.name}</h3>
            <small className="ds-contagem">{selectedArea.mergedSubareas.length} itens</small>
          </div>

          <div>
            {selectedArea.mergedSubareas.map((subarea) => {
              const score = subareaScoresById.get(subarea.id) || 0;
              return (
                <div key={subarea.id} className="ds-linha" data-densa>
                  <div className="min-w-0">
                    <p>{subarea.name}</p>
                    <span className="ds-medidor" data-forma="fio" role="presentation" style={fio(score / maxSubareaScore)} />
                  </div>
                  <span className="ds-linha-valor">{score}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
