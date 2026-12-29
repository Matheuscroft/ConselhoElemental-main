import type { ElementId } from '@/types';

/**
 * A cor do horizonte dos botões em cada módulo: a do elemento em que ele mora, o mesmo do mapa de páginas.
 * Treinos é a exceção: o braseiro e as janelas dele são de fogo, e cada modalidade traz o elemento dela.
 * As telas gerais (Santuário, Encargos, Ciclos, o tempo, o Grimório) ficam de fora e usam a luz de vela da casa.
 * O Oráculo e o Cassino têm luz própria.
 */
const MODULOS: Readonly<Record<ElementId, readonly string[]>> = {
  terra: ['botica', 'caldeirao', 'cofre', 'documentos', 'enfermaria', 'espelho', 'jardim', 'listas', 'morada', 'repouso'],
  fogo: ['atelie', 'carreira', 'dominios', 'fitness', 'negocio', 'oficio', 'treinos'],
  agua: ['altar', 'arcadia', 'astrolabio', 'bestiario', 'chakras', 'corpos', 'diario', 'hidratacao', 'lacos', 'mare'],
  ar: ['biblioteca', 'idiomas', 'liceu', 'sopro'],
};

const ELEMENTO_DO_MODULO = new Map((Object.keys(MODULOS) as ElementId[]).flatMap(elemento => MODULOS[elemento].map(modulo => [modulo, elemento] as const)));

/** O elemento do módulo, pelo primeiro nome do endereço dele (`morada`, `oficio`); nas telas gerais, nenhum. */
export const horizonteDoModulo = (modulo: string): ElementId | undefined => ELEMENTO_DO_MODULO.get(modulo);

/** O elemento que acende os botões neste caminho. Dentro de Pilares, é o elemento aberto. */
export function horizonteDoCaminho(caminho: string): ElementId | undefined {
  const [modulo = '', parte = ''] = caminho.split('/').filter(Boolean);
  if (modulo === 'pilares') return Object.hasOwn(MODULOS, parte) ? parte as ElementId : undefined;
  return horizonteDoModulo(modulo);
}
