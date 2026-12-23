/**
 * A prateleira do Espelho (ADR-024, fase 3): produtos, validade depois de aberto e quando acaba. Só registro e conta de datas:
 * nada paga, o app não indica produto nem diz se ativos combinam. Puro.
 */
import { somarDias } from '../temporal/ultima-vez';
import {
  SUBAREA_BARBA, SUBAREA_CABELO, SUBAREA_HIGIENE, SUBAREA_MAQUIAGEM, SUBAREA_PELE, SUBAREA_PERFUME, SUBAREA_UNHAS,
  type InterruptorId, type Interruptores, type Pote, type Produto,
} from './tipos';

export interface TipoDeProduto { id: string; nome: string; subarea: string; /** Aparece se algum estiver ligado; vazio, aparece sempre. */ interruptores: readonly InterruptorId[] }
export const TIPOS_DE_PRODUTO: readonly TipoDeProduto[] = [
  { id: 'limpador', nome: 'Limpador', subarea: SUBAREA_PELE, interruptores: ['pele'] },
  { id: 'hidratante', nome: 'Hidratante', subarea: SUBAREA_PELE, interruptores: ['pele'] },
  { id: 'protetor', nome: 'Protetor solar', subarea: SUBAREA_PELE, interruptores: ['pele'] },
  { id: 'serum', nome: 'Sérum', subarea: SUBAREA_PELE, interruptores: ['pele'] },
  { id: 'shampoo', nome: 'Shampoo', subarea: SUBAREA_CABELO, interruptores: ['cabelo'] },
  { id: 'condicionador', nome: 'Condicionador', subarea: SUBAREA_CABELO, interruptores: ['cabelo'] },
  { id: 'pomada', nome: 'Pomada ou finalizador', subarea: SUBAREA_CABELO, interruptores: ['cabelo'] },
  { id: 'oleo-de-barba', nome: 'Óleo de barba', subarea: SUBAREA_BARBA, interruptores: ['barba'] },
  { id: 'unhas', nome: 'Esmalte ou base', subarea: SUBAREA_UNHAS, interruptores: ['unhas'] },
  { id: 'maquiagem', nome: 'Maquiagem', subarea: SUBAREA_MAQUIAGEM, interruptores: ['maquiagem'] },
  { id: 'perfume', nome: 'Perfume', subarea: SUBAREA_PERFUME, interruptores: ['perfume'] },
  { id: 'higiene', nome: 'Higiene', subarea: SUBAREA_HIGIENE, interruptores: [] },
  { id: 'outro', nome: 'Outro', subarea: SUBAREA_HIGIENE, interruptores: [] },
];
export const tipoDeProduto = (id: string) => TIPOS_DE_PRODUTO.find(item => item.id === id);
export const tiposVisiveis = (interruptores: Interruptores) => TIPOS_DE_PRODUTO.filter(tipo => !tipo.interruptores.length || tipo.interruptores.some(id => interruptores[id]));
/** O produto de um tipo que a pessoa desligou some das telas e dos recados (nada é apagado). */
export const produtoVisivel = (produto: Pick<Produto, 'tipo'>, interruptores: Interruptores) => {
  const tipo = tipoDeProduto(produto.tipo);
  return !tipo || !tipo.interruptores.length || tipo.interruptores.some(id => interruptores[id]);
};

/** O símbolo do potinho aberto: 6M, 12M, 24M (e o que mais a embalagem trouxer). */
export const VALIDADES_EM_MESES = [3, 6, 9, 12, 18, 24, 36] as const;
/** Com quantos dias de antecedência "perto de acabar" começa. */
export const AVISA_FIM_EM_DIAS = 7;

export const poteAberto = (produto: Pick<Produto, 'potes'>): Pote | undefined => produto.potes.find(pote => !pote.acabou);
const utc = (chave: string) => { const [a, m, d] = chave.split('-').map(Number); return Date.UTC(a, m - 1, d); };
const entre = (de: string, ate: string) => Math.round((utc(ate) - utc(de)) / 86_400_000);
/** Soma meses sem pular de mês: 31/08 + 6 meses é o fim de fevereiro. */
export function somarMeses(chave: string, meses: number): string {
  const [a, m, d] = chave.split('-').map(Number), ultimo = new Date(Date.UTC(a, m - 1 + meses + 1, 0)).getUTCDate();
  return new Date(Date.UTC(a, m - 1 + meses, Math.min(d, ultimo))).toISOString().slice(0, 10);
}

/** A duração real: a média dos potes que acabaram, a partir de dois. */
export function duracaoReal(produto: Pick<Produto, 'potes'>): number | null {
  const dias = produto.potes.flatMap(pote => pote.acabou ? [Math.max(1, entre(pote.aberto, pote.acabou))] : []);
  return dias.length >= 2 ? Math.round(dias.reduce((soma, dia) => soma + dia, 0) / dias.length) : null;
}
/** Quanto o pote costuma durar: o real quando há, senão o que a pessoa disse. */
export const duracaoEmDias = (produto: Pick<Produto, 'potes' | 'duracaoDias'>): number | null => duracaoReal(produto) ?? produto.duracaoDias ?? null;

export interface SituacaoDoProduto {
  aberto: Pote | null;
  /** Fim estimado do pote aberto e quantos dias faltam (negativo: já passou da estimativa). */
  fim: string | null; faltam: number | null;
  /** Último dia bom depois de aberto, e se passou. */
  validade: string | null; vencido: boolean;
  perto: boolean;
}
export function situacaoDoProduto(produto: Pick<Produto, 'potes' | 'duracaoDias' | 'validadeMeses'>, hoje: string): SituacaoDoProduto {
  const aberto = poteAberto(produto) ?? null;
  if (!aberto) return { aberto, fim: null, faltam: null, validade: null, vencido: false, perto: false };
  const dias = duracaoEmDias(produto);
  const fim = dias ? somarDias(aberto.aberto, dias) : null, faltam = fim ? entre(hoje, fim) : null;
  const validade = produto.validadeMeses ? somarMeses(aberto.aberto, produto.validadeMeses) : null;
  return { aberto, fim, faltam, validade, vencido: !!validade && hoje > validade, perto: faltam !== null && faltam <= AVISA_FIM_EM_DIAS };
}

/** Quanto resta no pote, de 0 a 1, pela conta dos dias; nulo quando não há conta a fazer. Sem pote aberto, não resta nada. */
export function restaNoPote(produto: Pick<Produto, 'potes' | 'duracaoDias'>, situacao: SituacaoDoProduto): number | null {
  if (!situacao.aberto) return 0;
  const dias = duracaoEmDias(produto);
  return dias && situacao.faltam !== null ? Math.min(1, Math.max(0, situacao.faltam / dias)) : null;
}
/** Uma linha sobre o pote, para ler de relance. */
export function comoEsta(situacao: SituacaoDoProduto): string {
  if (!situacao.aberto) return 'Nenhum pote aberto';
  if (situacao.vencido) return 'Passou da validade depois de aberto';
  const { faltam } = situacao;
  if (faltam === null) return 'Aberto, sem previsão de fim';
  return faltam < 0 ? 'Já deve ter acabado' : faltam === 0 ? 'Acaba hoje, pela sua conta' : faltam === 1 ? 'Acaba amanhã, pela sua conta' : `Dá para mais ${faltam} dias`;
}
/** A ordem fixa da prateleira: por tipo e depois por nome, para cada frasco ficar sempre no mesmo lugar. */
export const naPrateleira = (produtos: readonly Produto[]): Produto[] => {
  const lugar = (produto: Produto) => { const onde = TIPOS_DE_PRODUTO.findIndex(tipo => tipo.id === produto.tipo); return onde < 0 ? TIPOS_DE_PRODUTO.length : onde; };
  return [...produtos].sort((a, b) => lugar(a) - lugar(b) || a.nome.localeCompare(b.nome));
};
/** Quem pede atenção primeiro: o vencido, depois o que acaba antes. Sem nenhum, o primeiro da prateleira. */
export function quemOlharPrimeiro(produtos: readonly Produto[], hoje: string): string | undefined {
  const vencido = produtos.find(produto => situacaoDoProduto(produto, hoje).vencido);
  return (vencido ?? proximoAAcabar(produtos, hoje)?.produto ?? produtos[0])?.id;
}

export interface ProdutoComSituacao { produto: Produto; situacao: SituacaoDoProduto }
/** O pote aberto que acaba primeiro (para o cartão do Santuário). */
export const proximoAAcabar = (produtos: readonly Produto[], hoje: string): ProdutoComSituacao | null => produtos
  .filter(produto => !produto.arquivado)
  .map(produto => ({ produto, situacao: situacaoDoProduto(produto, hoje) }))
  .filter(item => item.situacao.faltam !== null)
  .sort((a, b) => (a.situacao.faltam as number) - (b.situacao.faltam as number) || a.produto.nome.localeCompare(b.produto.nome))[0] ?? null;
