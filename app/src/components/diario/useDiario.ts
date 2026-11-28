import { useEffect, useMemo, useState } from 'react';
import { AREAS } from '@/constants';
import { buildQuestTrails } from '@/lib/quest-trails';
import { hasSeenAwakening } from '@/lib/sanctuary/first-run';
import { derivarDiario, gravarDiario, lerDiario, type DiarioDerivado, type EstadoDoDiario } from '@/lib/diario';
import { useAppStore } from '@/stores/appStore';

/**
 * O Diário do Aprendiz lido do estado da conta. Só leitura: a única coisa gravada é a marca local por conta
 * (primeira carga e selos), e nunca a conta, o backup ou a pontuação.
 */
export function useDiario(): DiarioDerivado {
  const contaId = useAppStore((s) => s.currentAccountId);
  const habits = useAppStore((s) => s.habits);
  const actions = useAppStore((s) => s.actions);
  const tasks = useAppStore((s) => s.tasks);
  const quests = useAppStore((s) => s.quests);
  const projects = useAppStore((s) => s.projects);
  const drafts = useAppStore((s) => s.drafts);
  const commitments = useAppStore((s) => s.commitments);
  const customAreas = useAppStore((s) => s.customAreas);
  const areasEscolhidas = useAppStore((s) => s.onboarding.selectedAreas.length);
  const [local, setLocal] = useState(() => lerDiario(contaId));

  const derivado = useMemo(() => {
    const trilhas = buildQuestTrails({ tasks, habits, quests, projects }).map((t) => ({ archived: t.archived, total: t.total, done: t.done }));
    const estado: EstadoDoDiario = {
      entrou: contaId !== null || hasSeenAwakening(),
      areasEscolhidas,
      areasConhecidas: [...AREAS, ...customAreas].map((a) => a.id),
      habitos: habits, acoes: actions, trilhas,
      rascunhos: drafts.length, compromissos: commitments.length, visitas: {},
    };
    return derivarDiario(estado, local, new Date());
  }, [contaId, habits, actions, tasks, quests, projects, drafts, commitments, customAreas, areasEscolhidas, local]);

  // Guarda o que a leitura selou. Atualizar o estado durante o render é o padrão do React para "ajustar a partir de uma leitura".
  if (derivado.mudou) setLocal(derivado.local);
  useEffect(() => {
    if (local.primeiraCarga) gravarDiario(contaId, local);
  }, [local, contaId]);

  return derivado;
}
