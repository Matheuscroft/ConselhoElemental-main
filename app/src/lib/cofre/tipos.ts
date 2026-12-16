/**
 * Cofre (ADR-016, fase 1): o que se repete ou está combinado (`cofreItens`) e o que aconteceu (`cofreLancamentos`).
 * Dinheiro sempre em centavos, número inteiro. Datas são o dia local, `YYYY-MM-DD`.
 */
export type Repeticao = 'semanal' | 'mensal' | 'trimestral' | 'semestral' | 'anual';
export type TipoDeItem = 'income' | 'bill' | 'subscription' | 'debt' | 'goal';

/** Como o item era antes de uma mudança: vale para os dias anteriores a `ate`, para o passado não mudar. */
export interface Versao {
  ate: string;
  valor: number;
  primeira: string;
  repeticao: Repeticao;
  ativa: boolean;
  cobradaEm?: string;
}

export interface ItemDoCofre {
  id: string;
  kind: TipoDeItem;
  nome: string;
  criadoEm: string;
  /** Renda, conta e assinatura: o valor. Dívida: a parcela ou o pagamento por mês. */
  valor: number;
  repeticao: Repeticao;
  /** O primeiro dia da contagem (próximo recebimento, vencimento ou cobrança, quando foi informado). */
  primeira: string;
  historico?: Versao[];
  /** Conta: o valor muda todo mês (a luz). */
  estimado?: boolean;
  categoria?: string;
  /** Assinatura ou compra parcelada dentro de uma fatura: o id da conta da fatura. */
  cobradaEm?: string;
  /** Assinatura em teste grátis: o dia em que o teste acaba. */
  testeAte?: string;
  /** Assinatura: ausente é ativa. */
  estado?: 'pausada' | 'cancelada';
  /** Dívida. */
  tipo?: 'parcelada' | 'saldo';
  /** Parcelada: quantas faltavam a partir de `primeira`. */
  restantes?: number;
  /** De saldo: quanto devia quando foi informado, antes do pagamento de `primeira`. */
  saldo?: number;
  /** Juros ao mês, em por cento (12 é 12%). */
  juros?: number;
  /** Meta (`valor` é o alvo): quanto já havia guardado quando foi criada. */
  inicial?: number;
  /** Meta: até quando. */
  prazo?: string;
  /** Meta: é a reserva de emergência. */
  reserva?: boolean;
}

export interface Lancamento {
  /** Pagamento e ajuste do que entra ou sai sozinho: `<id do item>:<período>`. Avulso e saldo: sorteado. */
  id: string;
  kind: 'in' | 'out' | 'balance';
  valor: number;
  dia: string;
  registradoEm: string;
  descricao?: string;
  itemId?: string;
  /** `2026-12`, `2026` (anual) ou o dia do vencimento (semanal). */
  periodo?: string;
  /** Ajuste do que entra ou sai sozinho (editado ou "não aconteceu"). */
  automatico?: boolean;
  naoAconteceu?: boolean;
}
