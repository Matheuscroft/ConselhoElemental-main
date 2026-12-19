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

const ORDEM_DO_NIVEL: Record<NivelDoTopico, number> = { base: 0, intermediario: 1, avancado: 2 };
const naOrdem = (a: Topico, b: Topico) => ORDEM_DO_NIVEL[a.nivel] - ORDEM_DO_NIVEL[b.nivel] || a.ordem - b.ordem || a.id.localeCompare(b.id);

/**
 * O próximo tópico do plano (fase 5), como a torre do Idiomas: o que está em estudo, depois o que pede revisão, depois o
 * primeiro que a pessoa ainda não viu, sempre do nível mais básico para cima. `null` com tudo dominado ou sem plano.
 */
export function proximoTopico(topicos: readonly Topico[]): Topico | null {
  const visiveis = topicos.filter(item => !item.oculto).sort(naOrdem);
  return visiveis.find(item => item.estado === 'estudando') ?? visiveis.find(item => item.estado === 'revisar') ?? visiveis.find(item => item.estado === 'nao-vi') ?? null;
}

/** O nível em que a pessoa está: o mais básico que ainda tem algo por dominar. `null` sem plano ou com tudo dominado. */
export function nivelAtual(topicos: readonly Topico[]): { nivel: NivelDoTopico; domino: number; total: number } | null {
  return progressoPorNivel(topicos).find(linha => linha.domino < linha.total) ?? null;
}

/** A fila do nivelamento guiado: os tópicos visíveis que a pessoa ainda não marcou, do mais básico para cima. */
export const filaDoNivelamento = (topicos: readonly Topico[]): Topico[] => topicos.filter(item => !item.oculto && item.estado === 'nao-vi').sort(naOrdem);
