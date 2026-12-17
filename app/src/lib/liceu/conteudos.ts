/**
 * Conteúdos e anotações do Liceu (ADR-018, fase 3). O estado de cada conteúdo e a revisão espaçada, com os mesmos
 * intervalos de Idiomas. Nada disso dá pontos. Puro: sem loja, armazenamento ou rede.
 */
import { INTERVALOS_DE_REVISAO, somarDias } from '../idiomas/conveniencia';
import type { Anotacao, Conteudo, EstadoDoConteudo, ItemDoLiceu } from './tipos';

export const ESTADOS_DO_CONTEUDO: readonly { id: EstadoDoConteudo; nome: string }[] = [
  { id: 'nao-vi', nome: 'Não vi' }, { id: 'estudando', nome: 'Estudando' }, { id: 'domino', nome: 'Domino' }, { id: 'revisar', nome: 'Revisar' },
];

/**
 * A pessoa escolheu o estado. "Domino" entra na revisão (volta amanhã, depois cada vez mais tarde); "Revisar" fica
 * para hoje; "Não vi" e "Estudando" saem dela.
 */
export function comEstado(conteudo: Conteudo, estado: EstadoDoConteudo, hoje: string): Conteudo {
  if (estado === conteudo.estado) return conteudo;
  const { proxima: _antes, ...resto } = conteudo;
  void _antes;
  if (estado === 'domino') return { ...resto, estado, caixa: 1, proxima: somarDias(hoje, INTERVALOS_DE_REVISAO[0]) };
  if (estado === 'revisar') return { ...resto, estado, caixa: 0, proxima: hoje };
  return { ...resto, estado, caixa: 0 };
}

/** Lembrou: fica "domino" e espaça mais. Não lembrou: "revisar" e volta amanhã. */
export function revisado(conteudo: Conteudo, lembrou: boolean, hoje: string): Conteudo {
  const caixa = lembrou ? Math.min((conteudo.caixa ?? 0) + 1, INTERVALOS_DE_REVISAO.length) : 0;
  return { ...conteudo, estado: lembrou ? 'domino' : 'revisar', caixa, proxima: somarDias(hoje, lembrou ? INTERVALOS_DE_REVISAO[caixa - 1] : 1) };
}

export const conteudosDe = (itens: readonly ItemDoLiceu[], disciplinaId: string) => itens
  .filter((item): item is Conteudo => item.kind === 'conteudo' && item.paiId === disciplinaId).sort((a, b) => a.ordem - b.ordem);

/** O que vence hoje ou antes nas disciplinas pedidas, o mais atrasado primeiro. */
export const paraRevisar = (itens: readonly ItemDoLiceu[], disciplinas: ReadonlySet<string>, hoje: string) => itens
  .filter((item): item is Conteudo => item.kind === 'conteudo' && disciplinas.has(item.paiId) && !!item.proxima && item.proxima <= hoje)
  .sort((a, b) => a.proxima!.localeCompare(b.proxima!) || a.ordem - b.ordem);

/** As anotações de uma disciplina, da mais nova para a mais antiga. */
export const anotacoesDe = (itens: readonly ItemDoLiceu[], disciplinaId: string) => itens
  .filter((item): item is Anotacao => item.kind === 'anotacao' && item.paiId === disciplinaId)
  .sort((a, b) => b.dia.localeCompare(a.dia) || a.id.localeCompare(b.id));

/** Uma anotação por aula: id fixo, para os dois aparelhos escreverem na mesma linha. */
export const idDaAnotacaoDeAula = (horarioId: string, dia: string) => `anotacao:${horarioId}:${dia}`;
