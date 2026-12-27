/**
 * Lutas e os elementos (ADR-031, fase 2; Matheus, 23/12/2026).
 * - Um treino comum de luta continua 100% Terra. A divisão só existe quando a pessoa marca, naquele treino, que praticou
 *   com o elemento: Terra sempre primeiro, depois o elemento. A Água da espiritualidade só entra se ela marcar também que
 *   foi prática espiritual (Matheus, 24/12/2026). A divisão fica no recibo: o treino já feito não muda.
 * - O total do treino não muda. Só a parte da sessão que foi luta se divide; o resto continua Terra.
 * - O elemento de cada luta é uma leitura do app, não doutrina dela (05-Tradicoes, seção 17). Quem pratica pode trocar.
 * Puro.
 */
import type { ElementId } from '../../types';

export interface ParteDoTreino { elementId: ElementId; xp: number }
/** O que a pessoa marcou na sessão. A intenção vem antes; a nota, depois. */
export interface PraticaDaLuta { elementId: ElementId; /** Só gravada quando a pessoa marca. */ espiritual?: true; intencao?: string; nota?: string }

export const LIMITE_DA_INTENCAO = 200;
export const LIMITE_DA_NOTA = 600;

type Divisao = Record<ElementId, readonly (readonly [ElementId, number])[]>;
const COM_ELEMENTO: Divisao = {
  fogo: [['terra', 70], ['fogo', 30]],
  ar: [['terra', 70], ['ar', 30]],
  agua: [['terra', 70], ['agua', 30]],
  terra: [['terra', 100]],
};
const ESPIRITUAL: Divisao = {
  fogo: [['terra', 60], ['fogo', 25], ['agua', 15]],
  ar: [['terra', 60], ['ar', 25], ['agua', 15]],
  agua: [['terra', 70], ['agua', 30]],
  terra: [['terra', 70], ['agua', 30]],
};
export const divisaoDaLuta = ({ elementId, espiritual }: Pick<PraticaDaLuta, 'elementId' | 'espiritual'>) => (espiritual ? ESPIRITUAL : COM_ELEMENTO)[elementId];

export const LUTAS_POR_ELEMENTO: Readonly<Record<ElementId, readonly string[]>> = {
  agua: ['Tai chi', 'Aikido', 'Judô', 'Jiu-jitsu', 'Jiu-jitsu tradicional', 'Hapkido'],
  terra: ['Hung Gar', 'Sumô', 'Luta olímpica', 'Luta greco-romana', 'Luta livre', 'Sambo'],
  fogo: ['Shaolin do Norte', 'Karatê', 'Boxe', 'Muay Thai', 'Kickboxing', 'Sanda', 'Lethwei', 'Krav Maga'],
  ar: ['Baguazhang', 'Capoeira', 'Taekwondo', 'Savate', 'Esgrima'],
};
/** Sem elemento sugerido: a pessoa escolhe. */
export const LUTAS_SEM_SUGESTAO: readonly string[] = ['MMA', 'Kung fu / Wushu', 'Pencak Silat', 'Kendo', 'Xingyiquan'];

const ELEMENTO_POR_LUTA = new Map((Object.keys(LUTAS_POR_ELEMENTO) as ElementId[]).flatMap(id => LUTAS_POR_ELEMENTO[id].map(nome => [nome, id] as const)));

/** Aceita o nome da luta ou o do exercício do catálogo ("Boxe · prática técnica"). */
export const elementoDaLuta = (nome: string | undefined): ElementId | undefined => ELEMENTO_POR_LUTA.get((nome ?? '').split(' · ')[0].trim());

interface ExercicioLido { modality?: string; exerciseNameSnapshot: string }
const luta = (exercicio: { modality?: string }) => exercicio.modality === 'martial_arts';

export const temLuta = (exercicios: readonly { modality?: string }[]) => exercicios.some(luta);

/** O elemento da primeira luta da sessão que tenha um. */
export function sugestaoDaSessao(exercicios: readonly ExercicioLido[]): ElementId | undefined {
  for (const exercicio of exercicios) {
    const sugerido = luta(exercicio) ? elementoDaLuta(exercicio.exerciseNameSnapshot) : undefined;
    if (sugerido) return sugerido;
  }
  return undefined;
}

/** Que parte do que foi feito é luta (0 a 1). `volumes` vem na ordem dos exercícios, só com as séries concluídas. */
export function fracaoDeLuta(exercicios: readonly { modality?: string }[], volumes: readonly number[]): number {
  const total = volumes.reduce((soma, volume) => soma + volume, 0);
  return total > 0 ? exercicios.reduce((soma, exercicio, i) => soma + (luta(exercicio) ? volumes[i] : 0), 0) / total : 0;
}

const milesimos = (valor: number) => Math.round(valor * 1000) / 1000;

/** As partes do treino, a Terra primeiro e com o resto, para a soma ser o total. Sem luta, ou só com Terra, `undefined`: tudo Terra. */
export function dividirTreino(total: number, pratica: Pick<PraticaDaLuta, 'elementId' | 'espiritual'>, fracao = 1): ParteDoTreino[] | undefined {
  if (!(total > 0) || !(fracao > 0)) return undefined;
  const outras = divisaoDaLuta(pratica).slice(1).map(([id, parte]) => ({ elementId: id, xp: milesimos(total * Math.min(1, fracao) * parte / 100) })).filter(parte => parte.xp > 0);
  if (!outras.length) return undefined;
  return [{ elementId: 'terra', xp: total - outras.reduce((soma, parte) => soma + parte.xp, 0) }, ...outras];
}

const ELEMENTOS: readonly unknown[] = ['fogo', 'agua', 'ar', 'terra'];

/** As partes gravadas num recibo, se fecham com o total dele. Qualquer outra coisa é um treino comum. */
export function partesDoTreino(recibo: { executedValue?: unknown; elementShares?: unknown }): ParteDoTreino[] | undefined {
  const partes = recibo.elementShares as ParteDoTreino[] | undefined;
  if (!Array.isArray(partes) || partes.length < 2 || typeof recibo.executedValue !== 'number') return undefined;
  if (!partes.every(parte => !!parte && ELEMENTOS.includes(parte.elementId) && typeof parte.xp === 'number' && parte.xp > 0)) return undefined;
  if (partes[0].elementId !== 'terra' || new Set(partes.map(parte => parte.elementId)).size !== partes.length) return undefined;
  return Math.abs(partes.reduce((soma, parte) => soma + parte.xp, 0) - recibo.executedValue) < 1e-6 ? partes : undefined;
}
