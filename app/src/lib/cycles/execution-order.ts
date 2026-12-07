import type { Habit } from '@/types';
import { subitemKind } from '@/components/cycles/subitem-semantics';

export interface PassoDaExecucao { item: Habit; caminho: string[] }

const emOrdem = (itens: readonly Habit[]) => [...itens].sort((a, b) =>
  (a.sortOrder ?? Number.MAX_SAFE_INTEGER) - (b.sortOrder ?? Number.MAX_SAFE_INTEGER) || a.title.localeCompare(b.title));

/**
 * A fila do "Executar": os itens acionáveis de todos os níveis, na ordem da árvore. Quem tem itens acionáveis
 * abaixo não é um passo (é feito quando eles são); notas nunca entram. `caminho` são os nomes acima do passo.
 */
export function filaDeExecucao(filhos: readonly Habit[], caminho: string[] = []): PassoDaExecucao[] {
  return emOrdem(filhos).filter((item) => subitemKind(item) !== 'text').flatMap((item) => {
    const abaixo = filaDeExecucao(item.childHabits, [...caminho, item.title]);
    return abaixo.length ? abaixo : [{ item, caminho }];
  });
}
