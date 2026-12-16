/** Dívidas do Cofre: quanto falta, quando acaba e o simulador. São estimativas: sem multa, IOF, tarifas ou limites legais. Puro. */
import { dataNumero, fimDoMes, mesSeguinte, ocorrencias, type Ocorrencia } from './datas';
import type { ItemDoCofre, Lancamento } from './tipos';

const LIMITE_DE_MESES = 600;
const taxa = (juros?: number) => (juros ?? 0) / 100;
const jurosDoMes = (saldo: number, juros?: number) => Math.round(saldo * taxa(juros));

/** Os pagamentos que abatem a dívida: os dela ou, na compra dentro de uma fatura, os da fatura. Só do primeiro vencimento em diante. */
export function pagamentosDaDivida(divida: ItemDoCofre, lancamentos: readonly Lancamento[]): Lancamento[] {
  const dono = divida.cobradaEm ?? divida.id, desde = divida.primeira.slice(0, 7);
  return lancamentos.filter(item => item.kind === 'out' && item.itemId === dono && !!item.periodo && !item.naoAconteceu && item.periodo.slice(0, 7) >= desde);
}

export interface SituacaoDaDivida {
  /** Quanto falta pagar hoje (parcelada: a soma das parcelas). */
  falta: number;
  parcelas: number | null;
  /** `YYYY-MM` em que quita, ou `null` quando o pagamento não cobre os juros. */
  quitaEm: string | null;
  /** Juros estimados até quitar. */
  juros: number | null;
  quitada: boolean;
}

/** O valor de hoje de `n` parcelas com juros: é o "saldo" de uma parcelada no simulador. */
export function valorPresente(parcela: number, n: number, juros?: number): number {
  const i = taxa(juros);
  return i > 0 ? Math.round(parcela * (1 - (1 + i) ** -n) / i) : parcela * n;
}

/** Quanto falta numa dívida de saldo: juros correm mês a mês e cada pagamento abate. */
function saldoRestante(divida: ItemDoCofre, lancamentos: readonly Lancamento[], hoje: string): { saldo: number; proximoMes: string } {
  const pagos = pagamentosDaDivida(divida, lancamentos);
  let mes = divida.primeira.slice(0, 7), saldo = divida.saldo ?? 0;
  const ultimoPago = pagos.map(item => item.periodo!.slice(0, 7)).sort().at(-1) ?? '';
  for (let n = 0; n < LIMITE_DE_MESES && saldo > 0; n++, mes = mesSeguinte(mes)) {
    const doMes = pagos.filter(item => item.periodo!.slice(0, 7) === mes);
    const vencimento = dataNumero(divida.primeira, 'mensal', n);
    if (mes > ultimoPago && vencimento >= hoje) break;
    saldo = Math.max(0, saldo + jurosDoMes(saldo, divida.juros) - doMes.reduce((soma, item) => soma + item.valor, 0));
  }
  return { saldo, proximoMes: mes };
}

export interface Projecao { meses: number; juros: number }
/** Em quantos meses um saldo acaba pagando um valor fixo; `null` quando o pagamento não cobre os juros. */
export function projetar(saldo: number, juros: number | undefined, pagamento: number): Projecao | null {
  let resta = saldo, total = 0, meses = 0;
  while (resta > 0) {
    const doMes = jurosDoMes(resta, juros);
    if (pagamento <= doMes || meses >= LIMITE_DE_MESES) return null;
    total += doMes;
    resta = Math.max(0, resta + doMes - pagamento);
    meses++;
  }
  return { meses, juros: total };
}

export function situacaoDaDivida(divida: ItemDoCofre, lancamentos: readonly Lancamento[], hoje: string): SituacaoDaDivida {
  if (divida.tipo === 'saldo') {
    const { saldo, proximoMes } = saldoRestante(divida, lancamentos, hoje);
    const plano = projetar(saldo, divida.juros, divida.valor);
    return { falta: saldo, parcelas: null, quitada: saldo <= 0, juros: plano?.juros ?? null,
      quitaEm: saldo <= 0 ? null : plano ? mesSeguinte(proximoMes, plano.meses - 1) : null };
  }
  const total = divida.restantes ?? 0, parcelas = Math.max(0, total - pagamentosDaDivida(divida, lancamentos).length);
  const ultima = dataNumero(divida.primeira, 'mensal', Math.max(0, total - 1)).slice(0, 7);
  return { falta: parcelas * divida.valor, parcelas, quitada: parcelas === 0, quitaEm: parcelas ? ultima : null,
    juros: divida.juros ? parcelas * divida.valor - valorPresente(divida.valor, parcelas, divida.juros) : null };
}

/** Os vencimentos de uma dívida até um dia: a parcelada acaba na última parcela, a de saldo quando zera. */
export function vencimentosDaDivida(divida: ItemDoCofre, lancamentos: readonly Lancamento[], hoje: string, ate: string): Ocorrencia[] {
  const todas = ocorrencias(divida, divida.primeira, ate);
  const situacao = situacaoDaDivida(divida, lancamentos, hoje);
  const pago = (periodo: string) => pagamentosDaDivida(divida, lancamentos).some(item => item.periodo === periodo);
  if (divida.tipo !== 'saldo') return todas.slice(0, divida.restantes ?? 0);
  return todas.filter(item => pago(item.periodo) || !situacao.quitada).map(item => pago(item.periodo) || item.vencimento > fimDoMes(hoje)
    ? item : { ...item, valor: Math.min(item.valor, situacao.falta + jurosDoMes(situacao.falta, divida.juros)) });
}

export interface DividaNoSimulador { id: string; saldo: number; juros?: number; pagamento: number }
export type Ordem = 'juro' | 'saldo';
export interface Simulacao {
  meses: number;
  juros: number;
  /** O mês em que a primeira dívida acaba. */
  primeira: number;
  quitadas: { id: string; mes: number }[];
}

/**
 * "E se eu pagar R$ X a mais por mês?" Cada dívida paga o seu valor; o que sobra (o extra e a parcela do que já foi quitado)
 * vai para a primeira da ordem: o maior juro ou o menor saldo. A comparação "sem pagar a mais" é o extra zero, em que a
 * parcela quitada também passa adiante (é a conta do exemplo do ADR-016). `null` quando não acaba nunca.
 */
export function simular(dividas: readonly DividaNoSimulador[], extra: number, ordem: Ordem): Simulacao | null {
  const fila = dividas.filter(item => item.saldo > 0).map(item => ({ ...item }))
    .sort((a, b) => ordem === 'juro' ? (b.juros ?? 0) - (a.juros ?? 0) || a.saldo - b.saldo : a.saldo - b.saldo || (b.juros ?? 0) - (a.juros ?? 0));
  if (!fila.length) return null;
  const orcamento = fila.reduce((soma, item) => soma + item.pagamento, 0) + extra;
  const quitadas: Simulacao['quitadas'] = [];
  let juros = 0;
  for (let mes = 1; mes <= LIMITE_DE_MESES; mes++) {
    let sobra = orcamento;
    const abertas = fila.filter(item => item.saldo > 0);
    for (const item of abertas) { const doMes = jurosDoMes(item.saldo, item.juros); item.saldo += doMes; juros += doMes; }
    for (const item of abertas) { const pago = Math.min(item.pagamento, item.saldo); item.saldo -= pago; sobra -= pago; }
    for (const item of abertas) { const pago = Math.min(sobra, item.saldo); item.saldo -= pago; sobra -= pago; }
    for (const item of abertas) if (item.saldo <= 0) quitadas.push({ id: item.id, mes });
    if (fila.every(item => item.saldo <= 0)) return { meses: mes, juros, primeira: quitadas[0].mes, quitadas };
    if (fila.some(item => item.saldo > 1e13)) break;
  }
  return null;
}

/** O que entra no simulador: cada dívida em aberto com o que falta hoje e quanto se paga por mês. */
export function paraSimular(itens: readonly ItemDoCofre[], lancamentos: readonly Lancamento[], hoje: string): DividaNoSimulador[] {
  return itens.filter(item => item.kind === 'debt').flatMap(divida => {
    const situacao = situacaoDaDivida(divida, lancamentos, hoje);
    if (situacao.quitada) return [];
    const saldo = divida.tipo === 'saldo' ? situacao.falta : valorPresente(divida.valor, situacao.parcelas!, divida.juros);
    return [{ id: divida.id, saldo, juros: divida.juros, pagamento: divida.valor }];
  });
}
