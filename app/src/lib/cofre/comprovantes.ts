/**
 * Fatura e comprovante de cada pagamento do Cofre (ADR-033, fase 2). Moram em `listasItens`, à parte do lançamento: a fatura chega
 * antes de pagar, e corrigir ou desfazer o pagamento (até numa versão antiga do app) não apaga os arquivos. O registro guarda só os
 * endereços do espaço privado `documentos`. Nada aqui muda saldo nem paga ponto. Puro.
 */
import { ID_DOS_COMPROVANTES, LIMITES, itensDaLista, type ComprovanteDoPagamento, type ItemDeLista, type RegistroDasListas } from '@/lib/listas/tipos';
import { mesmoPeriodo } from './datas';
import type { ItemDoCofre, Lancamento } from './tipos';

export type PapelDoPagamento = keyof Pick<ComprovanteDoPagamento, 'faturas' | 'comprovantes'>;
export const PAPEIS: ReadonlyArray<{ id: PapelDoPagamento; nome: string; juntar: string }> = [
  { id: 'faturas', nome: 'Fatura', juntar: 'Juntar a fatura' }, { id: 'comprovantes', nome: 'Comprovante', juntar: 'Juntar o comprovante' },
];
export const ARQUIVOS_POR_PAPEL = 4;
export const ROTA_DOS_COMPROVANTES = '/cofre?ver=comprovantes';

/** De que pagamento se fala. `id` é o do lançamento, ou o que ele terá (`<item>:<período>`) quando ainda não foi pago. */
export interface AlvoDoComprovante { id: string; nome: string; /** O vencimento ou, no avulso, o dia do lançamento. */ dia: string; /** Entrada só tem comprovante. */ entrada?: true; itemId?: string; periodo?: string }
export type RegistroDeComprovante = ItemDeLista & { comprovante: ComprovanteDoPagamento };

export const idDoComprovante = (alvo: Pick<AlvoDoComprovante, 'id'>) => `comprovante:${alvo.id}`;
export const comprovantesDe = (registros: readonly RegistroDasListas[]): RegistroDeComprovante[] =>
  itensDaLista(registros, ID_DOS_COMPROVANTES).filter((item): item is RegistroDeComprovante => !!item.comprovante);
/** Pelo id ou pela conta e o período: a semana pode ter sido escrita com outro dia. */
export const comprovanteDe = (registros: readonly RegistroDasListas[], alvo: Pick<AlvoDoComprovante, 'id' | 'itemId' | 'periodo'>): RegistroDeComprovante | undefined => {
  const todos = comprovantesDe(registros);
  return todos.find(item => item.id === idDoComprovante(alvo))
    ?? (alvo.itemId && alvo.periodo ? todos.find(({ comprovante: { itemId, periodo } }) => itemId === alvo.itemId && !!periodo && mesmoPeriodo(periodo, alvo.periodo!)) : undefined);
};
export const arquivosDoComprovante = (registro: Pick<RegistroDeComprovante, 'comprovante'> | undefined): string[] =>
  [...registro?.comprovante.faturas ?? [], ...registro?.comprovante.comprovantes ?? []];

const semVazios = (comprovante: ComprovanteDoPagamento): ComprovanteDoPagamento =>
  Object.fromEntries(Object.entries(comprovante).filter(([, valor]) => valor !== undefined && !(Array.isArray(valor) && !valor.length))) as ComprovanteDoPagamento;

export function comArquivo(antes: RegistroDeComprovante | undefined, alvo: AlvoDoComprovante, papel: PapelDoPagamento, arquivo: string, hoje: string): RegistroDeComprovante {
  const atuais = antes?.comprovante[papel] ?? [];
  if (alvo.entrada && papel === 'faturas') throw new Error('O que entrou só tem comprovante.');
  if (atuais.length >= ARQUIVOS_POR_PAPEL) throw new Error(`Junte até ${ARQUIVOS_POR_PAPEL} arquivos.`);
  const base = antes ?? {
    id: idDoComprovante(alvo), kind: 'item' as const, paiId: ID_DOS_COMPROVANTES, nome: alvo.nome.slice(0, LIMITES.nome), cadastro: hoje,
    comprovante: semVazios({ dia: alvo.dia, itemId: alvo.itemId, periodo: alvo.periodo, entrada: alvo.entrada }),
  };
  return { ...base, comprovante: { ...base.comprovante, [papel]: [...atuais, arquivo] } };
}
/** Sem o arquivo. `null` quando era o último: o registro some junto. */
export function semArquivo(antes: RegistroDeComprovante, arquivo: string): RegistroDeComprovante | null {
  const sem = (lista?: string[]) => lista?.filter(outro => outro !== arquivo);
  const depois = { ...antes, comprovante: semVazios({ ...antes.comprovante, faturas: sem(antes.comprovante.faturas), comprovantes: sem(antes.comprovante.comprovantes) }) };
  return arquivosDoComprovante(depois).length ? depois : null;
}

export interface ComprovanteGuardado { alvo: AlvoDoComprovante; arquivos: number; valor?: number; /** O dia em que foi pago. */ pago?: string; /** Conta ou parcela ainda sem pagamento. */ emAberto: boolean }
export interface MesDeComprovantes { /** `2026-12` */ mes: string; itens: ComprovanteGuardado[] }
/** Tudo o que tem fatura ou comprovante, do mês mais novo ao mais antigo, com o nome que a conta tem hoje. */
export function comprovantesPorMes(registros: readonly RegistroDasListas[], itens: readonly ItemDoCofre[], lancamentos: readonly Lancamento[]): MesDeComprovantes[] {
  const meses = new Map<string, ComprovanteGuardado[]>();
  for (const registro of comprovantesDe(registros)) {
    const { itemId, periodo, dia, entrada } = registro.comprovante, id = registro.id.slice(idDoComprovante({ id: '' }).length), item = itens.find(outro => outro.id === itemId);
    const lancamento = lancamentos.find(outro => !outro.naoAconteceu && (outro.id === id || (!!itemId && outro.itemId === itemId && !!periodo && !!outro.periodo && mesmoPeriodo(outro.periodo, periodo))));
    // No avulso, vale o dia que o lançamento tem hoje; na conta, o do vencimento.
    const quando = !itemId && lancamento ? lancamento.dia : dia, guardado: ComprovanteGuardado = {
      alvo: { id, nome: item?.nome ?? registro.nome, dia: quando, ...(entrada ? { entrada } : {}), ...(itemId ? { itemId } : {}), ...(periodo ? { periodo } : {}) },
      arquivos: arquivosDoComprovante(registro).length, emAberto: !lancamento && (item?.kind === 'bill' || item?.kind === 'debt'), ...(lancamento ? { valor: lancamento.valor, pago: lancamento.dia } : {}),
    };
    meses.set(quando.slice(0, 7), [...meses.get(quando.slice(0, 7)) ?? [], guardado]);
  }
  return [...meses.entries()].sort(([a], [b]) => b.localeCompare(a))
    .map(([mes, doMes]) => ({ mes, itens: doMes.sort((a, b) => b.alvo.dia.localeCompare(a.alvo.dia) || a.alvo.nome.localeCompare(b.alvo.nome, 'pt-BR') || a.alvo.id.localeCompare(b.alvo.id)) }));
}
