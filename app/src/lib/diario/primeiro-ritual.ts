import type { DiarioLocal } from './armazenamento.ts';
import { temHistorico } from './capitulos.ts';
import { ritualPago, type AcaoLida, type HabitoLido } from './provas.ts';

/**
 * O primeiro ritual: qual sugerir, quando mostrar o cartão e quando celebrar.
 * Funções puras: nada aqui escreve em store, backup ou pontuação.
 */

export type ElementoDoRitual = 'terra' | 'fogo' | 'agua' | 'ar';
export const ORDEM_DOS_ELEMENTOS: readonly ElementoDoRitual[] = ['terra', 'fogo', 'agua', 'ar'];
export const NOME_DO_ELEMENTO: Record<ElementoDoRitual, string> = { terra: 'Terra', fogo: 'Fogo', agua: 'Água', ar: 'Ar' };
/** Fogo e Ar são masculinos; Terra e Água, femininos. */
export const ARTIGO_DO_ELEMENTO: Record<ElementoDoRitual, 'o' | 'a'> = { terra: 'a', fogo: 'o', agua: 'a', ar: 'o' };

/** Os quatro textos aprovados. Cabem em 5 minutos. */
export const TEXTO_DO_PRIMEIRO_RITUAL: Record<ElementoDoRitual, string> = {
  terra: 'Beber um copo d\'água e alongar o corpo',
  fogo: 'Escrever a tarefa mais importante de hoje',
  agua: 'Mandar uma mensagem para alguém querido',
  ar: 'Ler uma página de algo que você quer aprender',
};

/**
 * A área de cada sugestão (10/12/2026): sem área não há elemento e os pontos ficam guardados, então o primeiro
 * encargo, que existe para mostrar o elemento subindo, nasce na área que combina com o texto dele.
 */
export const AREA_DO_PRIMEIRO_RITUAL: Record<ElementoDoRitual, string> = {
  terra: 'area-saude-fisica',
  fogo: 'area-alta-performance',
  agua: 'area-relacionamentos',
  ar: 'area-estudos',
};

/** Esforço Leve e 5 minutos: o que o primeiro ritual vale, sem exceção. */
export const PRIMEIRO_RITUAL_ESFORCO = 1;
export const PRIMEIRO_RITUAL_MINUTOS = 5;

/**
 * Elemento com mais áreas escolhidas no foco (empate: a ordem Terra, Fogo, Água, Ar);
 * senão o do signo; senão Terra.
 */
export function elementoDoPrimeiroRitual(contagem: Partial<Record<ElementoDoRitual, number>>, signo?: ElementoDoRitual | null): ElementoDoRitual {
  let melhor: ElementoDoRitual | null = null;
  for (const el of ORDEM_DOS_ELEMENTOS) {
    const n = contagem[el] ?? 0;
    if (n > 0 && (melhor === null || n > (contagem[melhor] ?? 0))) melhor = el;
  }
  return melhor ?? signo ?? 'terra';
}

/** A primeira área escolhida daquele elemento, na ordem em que a pessoa as escolheu; sem nenhuma, sem área. */
export function areaDoPrimeiroRitual(escolhidas: readonly string[], areasDoElemento: readonly string[]): string | null {
  const dele = new Set(areasDoElemento);
  return escolhidas.find((id) => dele.has(id)) ?? null;
}

export interface EntradaDoCartao {
  contaAntiga: boolean;
  /** O capítulo aberto agora (derivado), ou null quando os cinco estão selados. */
  capituloAtual: string | null;
  /** Já existe ritual pago na conta. */
  haRitualPago: boolean;
  local: Pick<DiarioLocal, 'primeiroRitual'>;
  /** Há um cronômetro em curso: o cartão não disputa a tela com ele. */
  cronometroEmCurso?: boolean;
  /** "Agora não" vale só para esta sessão. */
  agoraNao?: boolean;
}

/** Conta nova, capítulo 2 aberto, nenhum ritual concluído e nada celebrado. Conta antiga nunca. */
export function mostrarPrimeiroRitual(e: EntradaDoCartao): boolean {
  if (e.contaAntiga || e.agoraNao || e.cronometroEmCurso) return false;
  if (e.capituloAtual !== 'ritual') return false;
  if (e.haRitualPago || e.local.primeiroRitual?.celebrado) return false;
  return true;
}

/** O cartão "Próximo capítulo": depois da cerimônia, até abrir Ciclos, dispensar ou já ter um ciclo. */
export function mostrarProximoCapitulo(e: { contaAntiga: boolean; local: Pick<DiarioLocal, 'primeiroRitual'>; haCiclo: boolean }): boolean {
  if (e.contaAntiga || e.haCiclo) return false;
  const p = e.local.primeiroRitual;
  return p?.celebrado === true && p.proximoDispensado !== true;
}

export interface LeituraDeConta {
  readonly acoes: readonly AcaoLida[];
  readonly habitos: readonly HabitoLido[];
}

export interface PrimeiraConclusao {
  elemento: ElementoDoRitual;
  /** O que o ritual pagou, em pontos do elemento. */
  ganho: number;
}

/**
 * A mudança de estado é a primeira conclusão paga da conta? Só se antes não havia nenhum ritual pago, agora há,
 * a conta não é antiga e a cerimônia ainda não foi vista. Devolve o que a cerimônia precisa dizer.
 */
export function primeiraConclusaoPaga(antes: LeituraDeConta, depois: LeituraDeConta, local: DiarioLocal, agora: Date = new Date()): PrimeiraConclusao | null {
  if (local.primeiroRitual?.celebrado) return null;
  const antiga = local.antiga === true || (local.primeiraCarga === undefined && temHistorico(antes, agora));
  if (antiga) return null;
  // Pontos guardados (sem área) ainda não subiram nenhum elemento: a cerimônia espera a primeira conclusão que sobe.
  const sobe = (a: AcaoLida) => ritualPago(a) && a.completionXp?.guardado !== true;
  if (antes.acoes.some(sobe)) return null;
  const nova = depois.acoes.find(sobe);
  const xp = nova?.completionXp;
  if (!nova || !xp) return null;
  if (!(ORDEM_DOS_ELEMENTOS as readonly string[]).includes(xp.elementId)) return null;
  return { elemento: xp.elementId as ElementoDoRitual, ganho: Math.round(xp.amount) };
}

export interface PremioDoPrimeiroRitual {
  elemento: ElementoDoRitual;
  sobretitulo: string;
  titulo: string;
  numero: { rotulo: string; de: number; para: number };
  destrave: { titulo: string; detalhe: string };
}

/** O texto da cerimônia, com a concordância do elemento. O formato é o de `Premio`. */
export function premioDoPrimeiroRitual(c: PrimeiraConclusao, xpAntes: number, xpDepois: number): PremioDoPrimeiroRitual {
  const nome = NOME_DO_ELEMENTO[c.elemento];
  return {
    elemento: c.elemento,
    sobretitulo: 'Capítulo 2 · Primeiro encargo',
    titulo: 'Seu primeiro encargo',
    numero: { rotulo: `pontos de ${nome}`, de: Math.round(xpAntes), para: Math.round(xpDepois) },
    destrave: { titulo: 'O Conselho', detalhe: `Você ganhou ${c.ganho === 1 ? '1 ponto' : c.ganho} de ${nome}. Isso faz ${ARTIGO_DO_ELEMENTO[c.elemento]} ${nome} subir.` },
  };
}
