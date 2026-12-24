/**
 * "Para doar" (ADR-028, 23/12/2026): o que a pessoa separou, da casa, do armário ou da estante, até entregar. Separar
 * não paga; a entrega é um encargo comum, um por dia e lugar (Matheus, 24/12/2026). O que é de um módulo continua lá, com o nome de lá; a lista guarda a ligação. Puro.
 */
import type { Livro } from '@/lib/leitura/livros';
import type { ItemDoEspelho } from '@/lib/espelho/tipos';
import type { ItemDaMorada } from '@/lib/morada/tipos';
import { ID_DA_DOACAO, itensDaLista, type ItemDeLista, type OrigemDaDoacao, type RegistroDasListas } from './tipos';

export interface FontesDaDoacao { espelhoItens?: readonly ItemDoEspelho[]; moradaItens?: readonly ItemDaMorada[]; books?: readonly Livro[] }
export const DE_ONDE: Record<OrigemDaDoacao['modulo'], string> = { espelho: 'Do guarda-roupa', morada: 'Da Morada', biblioteca: 'Da Biblioteca' };

export const idDaDoacao = (id: string) => `doar:${id}`;
/** Previsível, para dois aparelhos não separarem a mesma peça duas vezes. */
export const idDaDoacaoDe = ({ modulo, id }: OrigemDaDoacao) => idDaDoacao(`${modulo}:${id}`);

/** O nome de hoje no módulo. Sem ele lá, `undefined`. */
export function nomeDeOrigem({ modulo, id }: OrigemDaDoacao, fontes: FontesDaDoacao): string | undefined {
  if (modulo === 'biblioteca') return fontes.books?.find(livro => livro.id === id)?.titulo;
  const achado = modulo === 'espelho' ? fontes.espelhoItens?.find(item => item.kind === 'peca' && item.id === id) : fontes.moradaItens?.find(item => item.kind === 'bem' && item.id === id);
  return achado && 'nome' in achado ? achado.nome : undefined;
}
export const nomeDaDoacao = (item: Pick<ItemDeLista, 'nome' | 'doar' | 'entregue'>, fontes: FontesDaDoacao) =>
  (!item.entregue && item.doar && nomeDeOrigem(item.doar, fontes)) || item.nome;

/** A peça que já saiu do armário por outro caminho ("Doei", "Vendi") não espera mais entrega. */
const jaSaiu = (item: ItemDeLista, fontes: FontesDaDoacao) => item.doar?.modulo === 'espelho'
  && !!fontes.espelhoItens?.some(peca => peca.kind === 'peca' && peca.id === item.doar!.id && peca.saida);
export const aindaParaDoar = (registros: readonly RegistroDasListas[], fontes: FontesDaDoacao): ItemDeLista[] =>
  itensDaLista(registros, ID_DA_DOACAO).filter(item => !item.entregue && !jaSaiu(item, fontes));
export const separadoPara = (registros: readonly RegistroDasListas[], origem: OrigemDaDoacao, fontes: FontesDaDoacao) =>
  aindaParaDoar(registros, fontes).find(item => item.doar?.modulo === origem.modulo && item.doar.id === origem.id);

/** O título do encargo da entrega. Com o dia, é o que junta no mesmo encargo o que foi ao mesmo lugar. */
export const tituloDaEntrega = (para?: string) => para ? `Entregar doação · ${para}` : 'Entregar doação';

export interface Entrega { dia: string; para?: string; itens: ItemDeLista[] }
/** O histórico por entrega (o mesmo dia e o mesmo lugar), da mais nova para a mais antiga. */
export function entregas(registros: readonly RegistroDasListas[]): Entrega[] {
  const grupos = new Map<string, Entrega>();
  for (const item of itensDaLista(registros, ID_DA_DOACAO)) {
    if (!item.entregue) continue;
    const { dia, para } = item.entregue, chave = `${dia}|${para ?? ''}`, grupo = grupos.get(chave);
    if (grupo) grupo.itens.push(item); else grupos.set(chave, { dia, ...(para ? { para } : {}), itens: [item] });
  }
  return [...grupos.values()].sort((a, b) => b.dia.localeCompare(a.dia) || (a.para ?? '').localeCompare(b.para ?? '', 'pt-BR'));
}
