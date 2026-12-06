/**
 * Aparência de um item da Botica (Matheus, 06/12/2026): o ícone que a pessoa reconhece de relance.
 * A forma (comprimido, gotas, creme...) decide o desenho; a pessoa escolhe as cores e, no comprimido, o formato.
 * Só aparência: não muda dose, agenda, estoque nem pontuação.
 */
import type { FormaBotica } from './itens';

export interface CorBotica { id: string; rotulo: string; hex: string }
/** Cores com nome (a escolha nunca depende só da cor: cada uma tem texto). */
export const CORES: ReadonlyArray<CorBotica> = [
  { id: 'branco', rotulo: 'Branco', hex: '#f4f1ea' }, { id: 'amarelo', rotulo: 'Amarelo', hex: '#f2cf4b' },
  { id: 'laranja', rotulo: 'Laranja', hex: '#f08a3c' }, { id: 'vermelho', rotulo: 'Vermelho', hex: '#d8453f' },
  { id: 'rosa', rotulo: 'Rosa', hex: '#ee8fb0' }, { id: 'roxo', rotulo: 'Roxo', hex: '#8b6bc7' },
  { id: 'azul', rotulo: 'Azul', hex: '#4a8fd8' }, { id: 'verde', rotulo: 'Verde', hex: '#58ad6b' },
  { id: 'marrom', rotulo: 'Marrom', hex: '#8a5a3b' }, { id: 'cinza', rotulo: 'Cinza', hex: '#9aa3ad' },
];
export const corPorId = (id: string | undefined): CorBotica | undefined => CORES.find(cor => cor.id === id);

export type FormatoComprimido = 'redondo' | 'oval' | 'alongado';
export const FORMATOS_COMPRIMIDO: ReadonlyArray<{ id: FormatoComprimido; rotulo: string }> = [
  { id: 'redondo', rotulo: 'Redondo' }, { id: 'oval', rotulo: 'Oval' }, { id: 'alongado', rotulo: 'Alongado' },
];

export interface AparenciaBotica {
  /** Só vale para comprimido; as outras formas têm um desenho só. */
  formato?: FormatoComprimido;
  cor: string;
  /** Segunda cor: a outra metade da cápsula, a tampa do frasco, o miolo do adesivo. */
  cor2?: string;
}

/** Cores de partida por forma: o que a pessoa vê antes de escolher. */
const PADRAO: Record<FormaBotica, { formato?: FormatoComprimido; cor: string; cor2: string }> = {
  comprimido: { formato: 'redondo', cor: 'branco', cor2: 'cinza' }, capsula: { cor: 'azul', cor2: 'branco' },
  liquido: { cor: 'laranja', cor2: 'cinza' }, gotas: { cor: 'azul', cor2: 'cinza' }, spray: { cor: 'azul', cor2: 'cinza' },
  inalador: { cor: 'azul', cor2: 'cinza' }, po: { cor: 'branco', cor2: 'verde' }, sache: { cor: 'verde', cor2: 'branco' },
  creme: { cor: 'branco', cor2: 'azul' }, gel: { cor: 'azul', cor2: 'branco' }, shampoo: { cor: 'roxo', cor2: 'branco' },
  colirio: { cor: 'branco', cor2: 'azul' }, adesivo: { cor: 'rosa', cor2: 'branco' }, injecao: { cor: 'branco', cor2: 'vermelho' },
  capsula_gel: { cor: 'amarelo', cor2: 'branco' }, topico: { cor: 'branco', cor2: 'azul' }, aparelho: { cor: 'cinza', cor2: 'azul' },
  espuma: { cor: 'azul', cor2: 'branco' }, goma: { cor: 'vermelho', cor2: 'branco' }, locao: { cor: 'branco', cor2: 'rosa' },
  pomada: { cor: 'branco', cor2: 'verde' }, supositorio: { cor: 'branco', cor2: 'cinza' }, outro: { cor: 'cinza', cor2: 'branco' },
};

/** Aparência completa de um item: o que a pessoa escolheu, completado pelo padrão da forma. Nunca falha com dado malformado. */
export function aparenciaDe(forma: FormaBotica, escolhida?: unknown): Required<Pick<AparenciaBotica, 'cor' | 'cor2'>> & Pick<AparenciaBotica, 'formato'> {
  const padrao = PADRAO[forma] ?? PADRAO.comprimido;
  const dado = escolhida && typeof escolhida === 'object' ? escolhida as Record<string, unknown> : {};
  const cor = corPorId(typeof dado.cor === 'string' ? dado.cor : undefined)?.id ?? padrao.cor;
  const cor2 = corPorId(typeof dado.cor2 === 'string' ? dado.cor2 : undefined)?.id ?? padrao.cor2;
  const formato = forma === 'comprimido'
    ? FORMATOS_COMPRIMIDO.find(item => item.id === dado.formato)?.id ?? padrao.formato
    : undefined;
  return { cor, cor2, ...(formato ? { formato } : {}) };
}

/** Valida o que a pessoa escolheu ao salvar; id de cor ou formato desconhecido é erro, não é descartado em silêncio. */
export function validarAparencia(forma: FormaBotica, entrada: unknown): AparenciaBotica | undefined {
  if (entrada === undefined || entrada === null) return undefined;
  if (typeof entrada !== 'object') throw new Error('Aparência inválida.');
  const dado = entrada as Record<string, unknown>;
  if (dado.cor !== undefined && !corPorId(String(dado.cor))) throw new Error('Escolha uma cor da lista.');
  if (dado.cor2 !== undefined && !corPorId(String(dado.cor2))) throw new Error('Escolha uma cor da lista.');
  if (forma === 'comprimido' && dado.formato !== undefined && !FORMATOS_COMPRIMIDO.some(item => item.id === dado.formato)) throw new Error('Escolha o formato da lista.');
  const completa = aparenciaDe(forma, dado);
  return { cor: completa.cor, cor2: completa.cor2, ...(completa.formato ? { formato: completa.formato } : {}) };
}
