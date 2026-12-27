/**
 * As ligações do Sopro com o resto do app (ADR-039, fase 2). Cada módulo convida para o momento que combina com ele, e a volta leva ao
 * mesmo lugar. É só convite: não guarda nada, não paga e não promete efeito. Puro.
 */
import type { RegistroDoAltar } from '@/lib/altar/tipos';
import { PRATICAS_DO_SOPRO, praticaDoSopro, type PraticaDoSopro } from './praticas';

/** De onde a pessoa veio. `antes` é o lugar anterior: quem saiu do Ofício e escolheu um momento volta ao momento e, depois, ao Ofício. */
export interface DeOnde { para: string; nome: string; antes?: DeOnde }
export interface Ligacao { para: string; nome: string; texto: string; de: DeOnde }

export const LIGACOES = {
  repouso: { para: '/sopro?grupo=noite', nome: 'Antes de dormir, no Sopro', texto: 'Soltar o corpo ou preparar um sonho', de: { para: '/repouso', nome: 'Repouso' } },
  sonhos: { para: '/sopro?grupo=noite', nome: 'Preparar um sonho, no Sopro', texto: 'Sonho lúcido e projeção, com guia', de: { para: '/repouso?aba=sonhos', nome: 'Sonhos' } },
  chakras: { para: '/sopro', nome: 'Mais jeitos, no Sopro', texto: 'Outros ritmos, sons e imagens, com guia', de: { para: '/chakras', nome: 'Chakras' } },
  mare: { para: '/sopro?momento=acalmar', nome: 'Respirar um pouco, no Sopro', texto: 'Só se quiser. Um minuto já serve', de: { para: '/mare', nome: 'Maré' } },
  treino: { para: '/sopro?pratica=longa', nome: 'Desacelerar, no Sopro', texto: 'Uns minutos soltando o ar devagar', de: { para: '/treinos', nome: 'Treinos' } },
  oficio: { para: '/sopro?momento=pausar', nome: 'Uma pausa com guia, no Sopro', texto: 'O ponto continua como está', de: { para: '/oficio', nome: 'Ofício' } },
  liceu: { para: '/sopro?momento=focar', nome: 'Juntar a atenção, no Sopro', texto: 'Uns minutos antes de estudar', de: { para: '/liceu', nome: 'Liceu' } },
  foco: { para: '/sopro?momento=pausar', nome: 'Respirar nesta pausa', texto: 'O tempo do foco fica guardado', de: { para: '/ciclos', nome: 'Ciclos' } },
} as const satisfies Record<string, Ligacao>;
export type LigacaoId = keyof typeof LIGACOES;

/** Lê o que veio na navegação, sem confiar: só endereços de dentro do app. */
export function lerDeOnde(valor: unknown, fundo = 0): DeOnde | undefined {
  const { para, nome, antes } = (valor ?? {}) as Partial<DeOnde>;
  if (typeof para !== 'string' || !/^\/(?!\/)/.test(para) || typeof nome !== 'string' || !nome) return undefined;
  const anterior = fundo < 3 ? lerDeOnde(antes, fundo + 1) : undefined;
  return { para, nome, ...(anterior ? { antes: anterior } : {}) };
}
/** O lugar de fora que mandou a pessoa ao Sopro, se foi algum: ao terminar, é para lá que se volta. */
export function origemDe(de: DeOnde | undefined): DeOnde | undefined {
  for (let atual = de; atual; atual = atual.antes) if (!atual.para.startsWith('/sopro')) return atual;
  return undefined;
}

/** A porta de cada prática do Altar que tem mais de um guia. Quem tem um só vai direto a ele. */
const PORTA_DE: Readonly<Record<string, string>> = { respiracao: 'respirar', meditacao: 'meditar', visualizacao: 'imaginar' };
/** O endereço do guia de uma prática do Altar. Sem guia, nada. */
export function guiaDaPratica(id: string | undefined): string | undefined {
  const praticas = PRATICAS_DO_SOPRO.filter(item => item.vale === id && item.porta !== 'noite');
  return !id || !praticas.length ? undefined : praticas.length === 1 ? `/sopro?pratica=${praticas[0].id}` : `/sopro?porta=${PORTA_DE[id]}`;
}
/** O guia de um ciclo que repete uma prática do Altar (`sourceRefId` "pratica:respiracao"). */
export const guiaDoCiclo = (habit: { sourceModule?: string; sourceRefId?: string }) =>
  habit.sourceModule === 'modulo_altar' && habit.sourceRefId?.startsWith('pratica:') ? guiaDaPratica(habit.sourceRefId.slice('pratica:'.length)) : undefined;

/** O preparo de sonho da noite que acabou naquele dia, anotado ou ainda por anotar. Só serve para perguntar: nunca marca o selo sozinho. */
export function preparoDaNoite(registros: readonly RegistroDoAltar[], pendente: { pratica: string; dia: string } | null, dia: string): PraticaDoSopro | undefined {
  const vespera = new Date(Date.parse(`${dia}T12:00:00Z`) - 86_400_000).toISOString().slice(0, 10);
  const feitos = registros.flatMap(item => item.kind === 'feito' && !item.apagado && item.guia ? [{ pratica: item.guia, dia: item.dia }] : []);
  if (pendente) feitos.push({ pratica: pendente.pratica, dia: pendente.dia });
  const daNoite = feitos.filter(item => (item.dia === dia || item.dia === vespera) && praticaDoSopro(item.pratica)?.sonho);
  return praticaDoSopro(daNoite.sort((a, b) => b.dia.localeCompare(a.dia))[0]?.pratica);
}

const de = (escolher: (pratica: PraticaDoSopro) => boolean) => PRATICAS_DO_SOPRO.filter(escolher);
/** Os guias que cabem num passo de ritual. Ficam de fora os da noite, que levam ao sono, e os que pedem música ou frequência. */
export const GUIAS_DO_PASSO: Readonly<Record<string, readonly PraticaDoSopro[]>> = {
  respiracao: de(item => item.porta === 'respirar'), visualizacao: de(item => item.porta === 'imaginar'),
  meditacao: de(item => item.vale === 'meditacao' && !item.mudo && !item.hz), silencio: de(item => ['redor', 'atencao', 'silencio'].includes(item.id)),
};
/** O guia do passo, se ele ainda combina com o tipo. */
export const guiaDoPasso = (passo: { tipo: string; guia?: string }) => GUIAS_DO_PASSO[passo.tipo]?.find(item => item.id === passo.guia);
