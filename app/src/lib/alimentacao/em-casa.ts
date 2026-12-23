/**
 * "Em casa" (ADR-011): os alimentos que a pessoa quer acompanhar pela validade. Não é um inventário: entra só o que ela anota, um
 * registro por embalagem, e lançar uma refeição não desconta nada. A data é sempre a que ela informou; o app não diz se ainda dá
 * para comer. Nada paga. Puro: sem loja, armazenamento ou rede.
 */
import { chaveDoNome } from '@/lib/listas/corredores';
import type { CorredorId, ItemDeLista } from '@/lib/listas/tipos';
import { quantidadeEscrita } from '@/lib/listas/regras';
import { somarMeses } from '@/lib/liceu/estrutura';

export interface AlimentoEmCasa {
  id: string; nome: string; /** O alimento da despensa, se houver. */ alimentoId?: string;
  /** AAAA-MM-DD, a data da embalagem ou o prazo que a pessoa deu. */ validade: string;
  quantidade?: number; unidade?: string;
  /** Depois de aberto, vale o que vencer primeiro: o prazo novo ou a validade. */ aberto?: { dia: string; ate: string };
  cadastro: string;
}
export interface EntradaEmCasa { nome: string; validade: string; quantidade?: number | null; unidade?: string }
export const LIMITES_DA_CASA = { nome: 80, unidade: 20, quantidade: 9999 } as const;

const ms = (dia: string) => Date.parse(`${dia}T12:00:00Z`);
export const diaValido = (dia: unknown): dia is string => typeof dia === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dia) && !Number.isNaN(ms(dia)) && new Date(ms(dia)).toISOString().startsWith(dia);
export const somarDiasNaChave = (dia: string, dias: number) => new Date(ms(dia) + dias * 86_400_000).toISOString().slice(0, 10);
const faltam = (de: string, ate: string) => Math.round((ms(ate) - ms(de)) / 86_400_000);

export type PrazoId = '3-dias' | '1-semana' | '1-mes';
export const PRAZOS: ReadonlyArray<{ id: PrazoId; nome: string }> = [{ id: '3-dias', nome: '3 dias' }, { id: '1-semana', nome: '1 semana' }, { id: '1-mes', nome: '1 mês' }];
export const diaDoPrazo = (prazo: PrazoId, hoje: string) => prazo === '1-mes' ? somarMeses(hoje, 1) : somarDiasNaChave(hoje, prazo === '3-dias' ? 3 : 7);

export const venceEm = (item: Pick<AlimentoEmCasa, 'validade' | 'aberto'>) => item.aberto && item.aberto.ate < item.validade ? item.aberto.ate : item.validade;

const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
/** Até um mês, contar os dias diz mais do que a data. */
const CONTA_ATE = 31;
/** "4 de janeiro"; o ano só aparece quando está longe. */
export function dataFalada(dia: string, hoje: string): string {
  const [ano, mes, numero] = dia.split('-').map(Number);
  return `${numero === 1 ? '1º' : numero} de ${MESES[mes - 1]}${Math.abs(faltam(hoje, dia)) > 330 ? ` de ${ano}` : ''}`;
}
/** Só a data, sem julgamento: "venceu ontem", "vence sexta", "vence em 12 dias", "vence em 14 de fevereiro". */
export function prazoFalado(dia: string, hoje: string): string {
  const dias = faltam(hoje, dia);
  if (dias < 0) return dias === -1 ? 'venceu ontem' : dias >= -CONTA_ATE ? `venceu há ${-dias} dias` : `venceu em ${dataFalada(dia, hoje)}`;
  if (dias < 2) return dias === 0 ? 'vence hoje' : 'vence amanhã';
  if (dias < 7) return `vence ${SEMANA[new Date(ms(dia)).getUTCDay()]}`;
  return `vence em ${dias <= CONTA_ATE ? `${dias} dias` : dataFalada(dia, hoje)}`;
}
/** O prazo e, quando ele não diz, a data: "vence em 12 dias, 4 de janeiro". */
export const prazoComData = (dia: string, hoje: string) => Math.abs(faltam(hoje, dia)) > CONTA_ATE ? prazoFalado(dia, hoje) : `${prazoFalado(dia, hoje)}, ${dataFalada(dia, hoje)}`;
/** Para caber numa etiqueta: "Hoje", "Sexta", "12 dias", "14 fev", "Há 3 dias". */
export function prazoNaEtiqueta(dia: string, hoje: string): string {
  const dias = faltam(hoje, dia), maiuscula = (texto: string) => texto.charAt(0).toLocaleUpperCase('pt-BR') + texto.slice(1);
  if (Math.abs(dias) > CONTA_ATE) return `${Number(dia.slice(8))} ${MESES[Number(dia.slice(5, 7)) - 1].slice(0, 3)}`;
  if (dias < 0) return dias === -1 ? 'Ontem' : `Há ${-dias} dias`;
  return dias < 2 ? dias ? 'Amanhã' : 'Hoje' : dias < 7 ? maiuscula(SEMANA[new Date(ms(dia)).getUTCDay()]) : `${dias} dias`;
}

export type FaixaDaValidade = 'vencidos' | 'semana' | 'depois';
export const FAIXAS: ReadonlyArray<{ id: FaixaDaValidade; nome: string }> = [{ id: 'vencidos', nome: 'Vencidos' }, { id: 'semana', nome: 'Esta semana' }, { id: 'depois', nome: 'Depois' }];
/** "Esta semana" são hoje e os seis dias seguintes. */
export const faixaDe = (dia: string, hoje: string): FaixaDaValidade => { const dias = faltam(hoje, dia); return dias < 0 ? 'vencidos' : dias < 7 ? 'semana' : 'depois'; };
export function porValidade(itens: readonly AlimentoEmCasa[], hoje: string): Array<{ id: FaixaDaValidade; nome: string; itens: AlimentoEmCasa[] }> {
  const ordem = [...itens].sort((a, b) => venceEm(a).localeCompare(venceEm(b)) || a.nome.localeCompare(b.nome, 'pt-BR'));
  return FAIXAS.flatMap(faixa => { const deles = ordem.filter(item => faixaDe(venceEm(item), hoje) === faixa.id); return deles.length ? [{ ...faixa, itens: deles }] : []; });
}

/** Contar embalagens ("2 caixas") permite usar ou abrir uma de cada vez; peso e volume, não. */
const MEDIDA = /^(kg|quilos?|g|gramas?|l|litros?|ml)$/i;
export const saoEmbalagens = (item: Pick<AlimentoEmCasa, 'quantidade' | 'unidade'>) => Number.isInteger(item.quantidade) && item.quantidade! >= 2 && !MEDIDA.test(item.unidade ?? '');
/** Uma embalagem só não precisa ser dita ("1 caixas"); peso, volume e mais de uma, sim. */
export const quantoDizer = (item: Pick<AlimentoEmCasa, 'quantidade' | 'unidade'>): string =>
  item.quantidade === 1 && !MEDIDA.test(item.unidade ?? '') ? '' : quantidadeEscrita(item);

export function validarEmCasa(entrada: EntradaEmCasa): Pick<AlimentoEmCasa, 'nome' | 'validade' | 'quantidade' | 'unidade'> {
  const nome = entrada.nome.replace(/\s+/g, ' ').trim().slice(0, LIMITES_DA_CASA.nome), quantidade = entrada.quantidade ?? undefined;
  if (!nome) throw new Error('Diga qual é o alimento.');
  if (!diaValido(entrada.validade)) throw new Error('Escolha até quando ele vale.');
  if (quantidade !== undefined && !(quantidade > 0 && quantidade <= LIMITES_DA_CASA.quantidade)) throw new Error('Informe uma quantidade válida.');
  const unidade = quantidade === undefined ? undefined : entrada.unidade?.trim().slice(0, LIMITES_DA_CASA.unidade) || undefined;
  return { nome, validade: entrada.validade, ...(quantidade !== undefined ? { quantidade } : {}), ...(unidade ? { unidade } : {}) };
}

/** O alimento da despensa com o mesmo nome, para o "Pôr no mercado" apontar para ele. */
export const daDespensa = (nome: string, despensa: ReadonlyArray<{ id: string; nome: string; arquivado?: boolean; receita?: unknown }>) =>
  despensa.find(item => !item.arquivado && !item.receita && chaveDoNome(item.nome) === chaveDoNome(nome))?.id;

const DE_COMER: readonly CorredorId[] = ['hortifruti', 'padaria', 'carnes', 'laticinios', 'mercearia', 'congelados', 'bebidas'];
/** Dos itens comprados, só comida e bebida ganham a oferta de validade. */
export const ehDeComer = (item: Pick<ItemDeLista, 'corredor' | 'origem'>) =>
  item.origem ? item.origem.modulo === 'caldeirao' : !!item.corredor && DE_COMER.includes(item.corredor);

/** Quantos pedem atenção: o que venceu e o que vence nesta semana. */
export function resumoDaCasa(itens: readonly AlimentoEmCasa[], hoje: string): { vencidos: number; semana: number; proximo: string | null } {
  const faixas = itens.map(item => faixaDe(venceEm(item), hoje));
  const futuros = itens.map(venceEm).filter(dia => dia >= hoje).sort();
  return { vencidos: faixas.filter(faixa => faixa === 'vencidos').length, semana: faixas.filter(faixa => faixa === 'semana').length, proximo: futuros[0] ?? null };
}
