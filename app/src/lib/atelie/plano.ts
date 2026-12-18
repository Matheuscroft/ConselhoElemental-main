/**
 * Plano de ensino do Ateliê (ADR-022, fase 2): o estado de cada tópico e a revisão espaçada, com os mesmos intervalos
 * de Idiomas e do Liceu (1, 3, 7, 14, 30 e 60 dias). Nada disso dá pontos. Puro: sem loja, armazenamento ou rede.
 */
import { INTERVALOS_DE_REVISAO, somarDias } from '../idiomas/conveniencia';
import type { EstadoDoTopico, ItemDoAtelie, NivelDoTopico, Topico } from './tipos';

export const ESTADOS_DO_TOPICO: readonly { id: EstadoDoTopico; nome: string }[] = [
  { id: 'nao-vi', nome: 'Não vi' }, { id: 'estudando', nome: 'Estudando' }, { id: 'domino', nome: 'Domino' }, { id: 'revisar', nome: 'Revisar' },
];

/**
 * A pessoa escolheu o estado. "Domino" entra na revisão (volta amanhã, depois cada vez mais tarde); "Revisar" fica
 * para hoje; "Não vi" e "Estudando" saem dela.
 */
export function comEstado(topico: Topico, estado: EstadoDoTopico, hoje: string): Topico {
  if (estado === topico.estado) return topico;
  const { proxima: _antes, ...resto } = topico;
  void _antes;
  if (estado === 'domino') return { ...resto, estado, caixa: 1, proxima: somarDias(hoje, INTERVALOS_DE_REVISAO[0]) };
  if (estado === 'revisar') return { ...resto, estado, caixa: 0, proxima: hoje };
  return { ...resto, estado, caixa: 0 };
}

/** Lembrou: fica "domino" e espaça mais. Não lembrou: "revisar" e volta amanhã. */
export function revisado(topico: Topico, lembrou: boolean, hoje: string): Topico {
  const caixa = lembrou ? Math.min((topico.caixa ?? 0) + 1, INTERVALOS_DE_REVISAO.length) : 0;
  return { ...topico, estado: lembrou ? 'domino' : 'revisar', caixa, proxima: somarDias(hoje, lembrou ? INTERVALOS_DE_REVISAO[caixa - 1] : 1) };
}

/** O que vence hoje ou antes nas artes pedidas, o mais atrasado primeiro. Tópico escondido não entra. */
export const paraRevisar = (itens: readonly ItemDoAtelie[], artes: ReadonlySet<string>, hoje: string) => itens
  .filter((item): item is Topico => item.kind === 'topico' && !item.oculto && artes.has(item.paiId) && !!item.proxima && item.proxima <= hoje)
  .sort((a, b) => a.proxima!.localeCompare(b.proxima!) || a.ordem - b.ordem);

/** Quantos tópicos (visíveis) de cada nível a pessoa domina: "Base: 4 de 9". */
export function progressoPorNivel(topicos: readonly Topico[]): { nivel: NivelDoTopico; domino: number; total: number }[] {
  return (['base', 'intermediario', 'avancado'] as const).map(nivel => {
    const doNivel = topicos.filter(item => item.nivel === nivel && !item.oculto);
    return { nivel, domino: doNivel.filter(item => item.estado === 'domino').length, total: doNivel.length };
  }).filter(linha => linha.total > 0);
}
