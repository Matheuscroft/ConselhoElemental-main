/**
 * Saldo, visão do mês e vencimentos (ADR-016). saldo = último saldo informado + entradas − saídas.
 * O que entra ou sai sozinho não é gravado: sai das datas. Nada calculado é guardado. Puro.
 */
import { chaveDe, fimDoMes, inicioDoMes, mesmoPeriodo, ocorrencias, somarDias, dataDe, type Ocorrencia } from './datas';
import { vencimentosDaDivida } from './dividas';
import type { ItemDoCofre, Lancamento, Repeticao } from './tipos';

export interface Movimento {
  /** O id do lançamento ou, no que é automático e nunca foi mexido, o id que ele teria. */
  id: string;
  kind: 'in' | 'out';
  valor: number;
  dia: string;
  descricao: string;
  /** Entrou ou saiu sozinho (renda cadastrada ou assinatura). */
  automatico: boolean;
  registradoEm: string;
  itemId?: string;
  periodo?: string;
}

const sozinho = (item: ItemDoCofre) => item.kind === 'income' || item.kind === 'subscription';
export const idDoPeriodo = (itemId: string, periodo: string) => `${itemId}:${periodo}`;

/** O começo mais antigo que interessa às ocorrências: o que houver de mais velho no item. */
const comecoDo = (item: ItemDoCofre) => [item.primeira, ...(item.historico ?? []).map(versao => versao.primeira)].sort()[0];

/** Tudo o que entrou e saiu entre dois dias, do mais antigo ao mais novo. */
export function movimentos(itens: readonly ItemDoCofre[], lancamentos: readonly Lancamento[], de: string, ate: string): Movimento[] {
  const nomes = new Map(itens.map(item => [item.id, item.nome]));
  const metas = new Set(itens.filter(item => item.kind === 'goal').map(item => item.id));
  const titulo = (item: Lancamento) => item.itemId && metas.has(item.itemId) ? `${item.kind === 'out' ? 'Guardado' : 'Retirado'}: ${nomes.get(item.itemId)}` : undefined;
  const gravados = new Set(lancamentos.map(item => item.id));
  const saida: Movimento[] = lancamentos
    .filter(item => item.kind !== 'balance' && !item.naoAconteceu && item.dia >= de && item.dia <= ate)
    .map(item => ({ id: item.id, kind: item.kind as 'in' | 'out', valor: item.valor, dia: item.dia, registradoEm: item.registradoEm,
      descricao: titulo(item) || (item.itemId && nomes.get(item.itemId)) || item.descricao || (item.kind === 'in' ? 'Entrada' : 'Saída'),
      automatico: !!item.automatico, ...(item.itemId ? { itemId: item.itemId } : {}), ...(item.periodo ? { periodo: item.periodo } : {}) }));
  for (const item of itens) {
    if (!sozinho(item)) continue;
    for (const ocorrencia of ocorrencias(item, de, ate)) {
      const id = idDoPeriodo(item.id, ocorrencia.periodo);
      // Cobrada dentro de uma fatura: já está nela.
      if (ocorrencia.cobradaEm || gravados.has(id)) continue;
      saida.push({ id, kind: item.kind === 'income' ? 'in' : 'out', valor: ocorrencia.valor, dia: ocorrencia.vencimento, descricao: item.nome,
        automatico: true, registradoEm: '', itemId: item.id, periodo: ocorrencia.periodo });
    }
  }
  return saida.sort((a, b) => a.dia.localeCompare(b.dia) || a.registradoEm.localeCompare(b.registradoEm) || a.descricao.localeCompare(b.descricao, 'pt-BR'));
}

const ordemDoSaldo = (a: Lancamento, b: Lancamento) => a.dia.localeCompare(b.dia) || a.registradoEm.localeCompare(b.registradoEm) || a.id.localeCompare(b.id);
export const saldosInformados = (lancamentos: readonly Lancamento[], ate: string) => lancamentos.filter(item => item.kind === 'balance' && item.dia <= ate).sort(ordemDoSaldo);
export const ultimoSaldo = (lancamentos: readonly Lancamento[], hoje: string): Lancamento | null => saldosInformados(lancamentos, hoje).at(-1) ?? null;

/** Se o movimento veio depois do saldo informado. O automático do próprio dia já estava no número digitado. */
const depoisDe = (movimento: Movimento, saldo: Lancamento) =>
  movimento.dia > saldo.dia || (movimento.dia === saldo.dia && !movimento.automatico && movimento.registradoEm >= saldo.registradoEm);
const somar = (lista: readonly Movimento[]) => lista.reduce((total, item) => total + (item.kind === 'in' ? item.valor : -item.valor), 0);

/** O saldo de hoje, ou `null` enquanto a pessoa não informou nenhum. */
export function saldoEm(itens: readonly ItemDoCofre[], lancamentos: readonly Lancamento[], hoje: string): number | null {
  const base = ultimoSaldo(lancamentos, hoje);
  if (!base) return null;
  return base.valor + somar(movimentos(itens, lancamentos, base.dia, hoje).filter(item => depoisDe(item, base)));
}

/** A diferença de cada acerto em relação ao que o Cofre tinha: o "não anotado". O primeiro não tem. */
export function naoAnotado(itens: readonly ItemDoCofre[], lancamentos: readonly Lancamento[], hoje: string): { saldo: Lancamento; diferenca: number | null }[] {
  const informados = saldosInformados(lancamentos, hoje);
  return informados.map((saldo, indice) => {
    const anterior = informados[indice - 1];
    if (!anterior) return { saldo, diferenca: null };
    const meio = movimentos(itens, lancamentos, anterior.dia, saldo.dia).filter(item => depoisDe(item, anterior) && !depoisDe(item, saldo));
    return { saldo, diferenca: saldo.valor - (anterior.valor + somar(meio)) };
  });
}

/** Um vencimento que se paga com "Paguei": conta fixa ou parcela de dívida (fora de fatura). */
export interface Vencimento extends Ocorrencia {
  item: ItemDoCofre;
  pagamento: Lancamento | null;
}

export const pagamentoDe = (lancamentos: readonly Lancamento[], itemId: string, periodo: string): Lancamento | null =>
  lancamentos.find(item => item.itemId === itemId && !item.naoAconteceu && item.kind === 'out' && !!item.periodo && mesmoPeriodo(item.periodo, periodo)) ?? null;

/** Os vencimentos até um dia, pagos e não pagos, do mais antigo ao mais novo. Olha no máximo dois anos para trás. */
export function vencimentos(itens: readonly ItemDoCofre[], lancamentos: readonly Lancamento[], hoje: string, ate: string): Vencimento[] {
  const corte = somarDias(hoje, -730);
  return itens.flatMap(item => {
    if ((item.kind !== 'bill' && item.kind !== 'debt') || item.cobradaEm) return [];
    const lista = item.kind === 'debt' ? vencimentosDaDivida(item, lancamentos, hoje, ate) : ocorrencias(item, comecoDo(item) > corte ? comecoDo(item) : corte, ate);
    return lista.map(ocorrencia => ({ ...ocorrencia, item, pagamento: pagamentoDe(lancamentos, item.id, ocorrencia.periodo) }));
  }).sort((a, b) => a.vencimento.localeCompare(b.vencimento) || a.item.nome.localeCompare(b.item.nome, 'pt-BR'));
}

export interface VisaoDoMes {
  saldo: number | null;
  aindaEntra: number;
  aindaSai: number;
  /** `null` sem saldo informado. */
  sobra: number | null;
  entrou: number;
  saiu: number;
}

export function visaoDoMes(itens: readonly ItemDoCofre[], lancamentos: readonly Lancamento[], hoje: string): VisaoDoMes {
  const fim = fimDoMes(hoje), inicio = inicioDoMes(hoje);
  const passou = movimentos(itens, lancamentos, inicio, hoje);
  const porVir = hoje < fim ? movimentos(itens, lancamentos, somarDias(hoje, 1), fim) : [];
  const total = (lista: readonly Movimento[], kind: 'in' | 'out') => lista.filter(item => item.kind === kind).reduce((soma, item) => soma + item.valor, 0);
  const aPagar = vencimentos(itens, lancamentos, hoje, fim).filter(item => !item.pagamento).reduce((soma, item) => soma + item.valor, 0);
  const saldo = saldoEm(itens, lancamentos, hoje);
  const aindaEntra = total(porVir, 'in'), aindaSai = aPagar + total(porVir, 'out');
  return { saldo, aindaEntra, aindaSai, sobra: saldo === null ? null : saldo + aindaEntra - aindaSai, entrou: total(passou, 'in'), saiu: total(passou, 'out') };
}

export interface Proximo { id: string; itemId: string; nome: string; dia: string; valor: number; tipo: 'conta' | 'parcela' | 'assinatura'; atrasado: boolean; estimado: boolean }

/** O que vence nos próximos dias (mesmo no mês seguinte), com o que ficou atrasado na frente. */
export function proximos(itens: readonly ItemDoCofre[], lancamentos: readonly Lancamento[], hoje: string, dias = 7): Proximo[] {
  const ate = somarDias(hoje, dias);
  const aPagar: Proximo[] = vencimentos(itens, lancamentos, hoje, ate).filter(item => !item.pagamento).map(item => ({
    id: idDoPeriodo(item.item.id, item.periodo), itemId: item.item.id, nome: item.item.nome, dia: item.vencimento, valor: item.valor,
    tipo: item.item.kind === 'debt' ? 'parcela' : 'conta', atrasado: item.vencimento < hoje, estimado: !!item.item.estimado }));
  const assinaturas: Proximo[] = movimentos(itens, lancamentos, hoje, ate)
    .filter(item => item.kind === 'out' && item.automatico && item.itemId)
    .map(item => ({ id: item.id, itemId: item.itemId!, nome: item.descricao, dia: item.dia, valor: item.valor, tipo: 'assinatura', atrasado: false, estimado: false }));
  return [...aPagar, ...assinaturas].sort((a, b) => a.dia.localeCompare(b.dia) || a.nome.localeCompare(b.nome, 'pt-BR'));
}

const POR_ANO: Record<Repeticao, number> = { semanal: 52, mensal: 12, trimestral: 4, semestral: 2, anual: 1 };
/** Totais das assinaturas ativas: a anual entra no mês dividida por 12 (média). */
export function totaisDeAssinaturas(itens: readonly ItemDoCofre[]): { mes: number; ano: number; temMedia: boolean } {
  const ativas = itens.filter(item => item.kind === 'subscription' && !item.estado);
  const ano = ativas.reduce((soma, item) => soma + item.valor * POR_ANO[item.repeticao], 0);
  return { mes: Math.round(ano / 12), ano, temMedia: ativas.some(item => item.repeticao !== 'mensal') };
}

export const DIAS_DO_AVISO_DO_TESTE = 3;
export const DIAS_DO_AVISO_ANUAL = 15;
/** Teste grátis que acaba em até 3 dias, ou renovação anual em até 15: há tempo para cancelar. */
export function avisoDaAssinatura(item: ItemDoCofre, hoje: string): { tipo: 'teste' | 'renovacao'; dia: string; dias: number } | null {
  if (item.kind !== 'subscription' || item.estado) return null;
  const faltam = (dia: string) => Math.round((dataDe(dia).getTime() - dataDe(hoje).getTime()) / 86_400_000);
  if (item.testeAte && item.testeAte >= hoje && faltam(item.testeAte) <= DIAS_DO_AVISO_DO_TESTE) return { tipo: 'teste', dia: item.testeAte, dias: faltam(item.testeAte) };
  if (item.repeticao !== 'anual') return null;
  const proxima = ocorrencias(item, hoje, somarDias(hoje, DIAS_DO_AVISO_ANUAL))[0];
  return proxima ? { tipo: 'renovacao', dia: proxima.vencimento, dias: faltam(proxima.vencimento) } : null;
}

export const hojeLocal = () => chaveDe(new Date());
