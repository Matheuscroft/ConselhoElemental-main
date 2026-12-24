/**
 * O passeio contado no Treinos (ADR-030). Aprovado por Matheus em 23/12/2026: vale 10 pontos de Terra, como uma caminhada de esforço 1,
 * e paga num lugar só. Um passeio com dois bichos é uma sessão. Fica fora das lojas porque mexe nas duas.
 */
import { useAppStore } from '@/stores/appStore';
import { useWorkoutStore } from '@/stores/workoutStore';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { diaDaRotina } from './rotina';
import { bichosDe, type RegistroDaRotina } from './tipos';

const juntar = (nomes: readonly string[]) => nomes.length > 1 ? `${nomes.slice(0, -1).join(', ')} e ${nomes.at(-1)}` : nomes[0];

/** Registra a caminhada no Treinos e resolve o passeio de hoje dos bichos escolhidos. Devolve os pontos de Terra. */
export function contarPasseioNoTreino(itensIds: readonly string[], minutos: number): number {
  const { bestiarioItens, bestiarioRegistros, lacosItens } = useAppStore.getState();
  if (!itensIds.length) throw new Error('Escolha quem passeou.');
  const linhas = diaDaRotina(bestiarioItens, bestiarioRegistros, dailyDateKey(new Date())).linhas.filter(linha => itensIds.includes(linha.item.id));
  if (linhas.length !== itensIds.length || linhas.some(linha => linha.item.tipo !== 'passeio' || linha.resolvida)) throw new Error('Este passeio já está resolvido.');
  const bichos = bichosDe(lacosItens, bestiarioItens), nomes = linhas.flatMap(linha => bichos.find(bicho => bicho.id === linha.item.paiId)?.apelido ?? []);
  const sessao = useWorkoutStore.getState().registrarCaminhada({ nome: nomes.length ? `Passeio com ${juntar(nomes)}` : 'Passeio', minutos });
  useAppStore.getState().marcarPasseioNoTreino(itensIds, sessao.id);
  return useAppStore.getState().executionLogs.find(log => log.id === sessao.coreExecutionLogId)?.executedValue ?? 0;
}

/** Desfaz a marca. Se era a última do passeio contado no Treinos, a sessão e os pontos dela saem junto. */
export function desfazerDaRotina(registro: RegistroDaRotina) {
  useAppStore.getState().desmarcarRotina(registro.id);
  const { sessaoId } = registro;
  if (sessaoId && !useAppStore.getState().bestiarioRegistros.some(outro => outro.kind === 'feito' && outro.sessaoId === sessaoId)) useWorkoutStore.getState().desfazerSessaoAvulsa(sessaoId);
}
