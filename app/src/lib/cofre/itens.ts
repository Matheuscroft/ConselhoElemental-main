/** Criar e mudar itens e lançamentos do Cofre, com as conferências. Puro. */
import { CHAVE, proximaData } from './datas';
import type { ItemDoCofre, Lancamento, Repeticao, TipoDeItem, Versao } from './tipos';

export const LIMITE_DO_NOME = 80;
const MAIOR_VALOR = 100_000_000_000;
export const REPETICOES: readonly { id: Repeticao; nome: string }[] = [
  { id: 'semanal', nome: 'Toda semana' }, { id: 'mensal', nome: 'Todo mês' }, { id: 'trimestral', nome: 'A cada 3 meses' },
  { id: 'semestral', nome: 'A cada 6 meses' }, { id: 'anual', nome: 'Todo ano' },
];

export interface EntradaDeItem {
  kind: TipoDeItem;
  nome: string;
  valor: number;
  repeticao: Repeticao;
  primeira: string;
  estimado?: boolean;
  categoria?: string;
  cobradaEm?: string;
  testeAte?: string;
  estado?: 'pausada' | 'cancelada';
  tipo?: 'parcelada' | 'saldo';
  restantes?: number;
  saldo?: number;
  juros?: number;
  inicial?: number;
  prazo?: string;
  reserva?: boolean;
}

const texto = (valor: string | undefined, limite = LIMITE_DO_NOME) => (valor ?? '').trim().replace(/\s+/g, ' ').slice(0, limite);
export function centavos(valor: number, { zero = false, negativo = false } = {}): number {
  if (!Number.isInteger(valor) || Math.abs(valor) > MAIOR_VALOR || (!negativo && valor < 0) || (!zero && valor === 0)) throw new Error('Informe um valor válido.');
  return valor;
}
export function dia(valor: string): string {
  if (!CHAVE.test(valor)) throw new Error('Informe a data.');
  return valor;
}

/** O item como se grava: campo vazio não existe. */
export function validarItem(entrada: EntradaDeItem, id: string, criadoEm: string): ItemDoCofre {
  const nome = texto(entrada.nome);
  if (!nome) throw new Error('Dê um nome.');
  const divida = entrada.kind === 'debt';
  const item: ItemDoCofre = {
    id, kind: entrada.kind, nome, criadoEm, valor: centavos(entrada.valor), primeira: dia(entrada.primeira),
    repeticao: divida ? 'mensal' : entrada.repeticao,
  };
  if (!REPETICOES.some(opcao => opcao.id === item.repeticao)) throw new Error('Escolha a repetição.');
  if (entrada.kind === 'goal') {
    item.repeticao = 'mensal';
    if (entrada.inicial) item.inicial = centavos(entrada.inicial);
    if (entrada.prazo) item.prazo = dia(entrada.prazo);
    if (entrada.reserva) item.reserva = true;
  }
  if (entrada.kind === 'bill' && entrada.estimado) item.estimado = true;
  if (entrada.kind === 'subscription') {
    if (entrada.testeAte) item.testeAte = dia(entrada.testeAte);
    if (entrada.estado) item.estado = entrada.estado;
  }
  if ((entrada.kind === 'subscription' || entrada.kind === 'bill') && texto(entrada.categoria, 40)) item.categoria = texto(entrada.categoria, 40);
  if (divida) {
    item.tipo = entrada.tipo === 'saldo' ? 'saldo' : 'parcelada';
    if (entrada.juros) {
      if (!(entrada.juros > 0 && entrada.juros <= 100)) throw new Error('Os juros ao mês vão de 0 a 100%.');
      item.juros = entrada.juros;
    }
    if (item.tipo === 'saldo') item.saldo = centavos(entrada.saldo ?? 0);
    else {
      if (!Number.isInteger(entrada.restantes) || entrada.restantes! < 1 || entrada.restantes! > 600) throw new Error('Informe quantas parcelas faltam.');
      item.restantes = entrada.restantes;
    }
  }
  if (entrada.cobradaEm && (entrada.kind === 'subscription' || (divida && item.tipo === 'parcelada'))) item.cobradaEm = entrada.cobradaEm;
  return item;
}

/**
 * A mudança vale de `hoje` em diante: o que entra ou sai sozinho guarda como era antes (valor, datas, pausa e fatura),
 * e o preço antigo não se perde.
 */
export function mudarItem(atual: ItemDoCofre, entrada: EntradaDeItem, hoje: string): ItemDoCofre {
  // Campo de data que a pessoa não mexeu volta como a próxima data: o dia original (31) fica.
  const primeira = atual.kind !== 'debt' && entrada.primeira === proximaData(atual, hoje) && entrada.repeticao === atual.repeticao ? atual.primeira : entrada.primeira;
  const novo = validarItem({ ...entrada, kind: atual.kind, primeira }, atual.id, atual.criadoEm);
  if (atual.historico) novo.historico = atual.historico;
  const mudou = atual.valor !== novo.valor || atual.primeira !== novo.primeira || atual.repeticao !== novo.repeticao || atual.estado !== novo.estado || atual.cobradaEm !== novo.cobradaEm;
  if (!mudou || (atual.kind !== 'income' && atual.kind !== 'subscription' && atual.kind !== 'bill')) return novo;
  const anterior: Versao = { ate: hoje, valor: atual.valor, primeira: atual.primeira, repeticao: atual.repeticao, ativa: !atual.estado, ...(atual.cobradaEm ? { cobradaEm: atual.cobradaEm } : {}) };
  const historico = atual.historico ?? [];
  // Duas mudanças no mesmo dia: fica a versão que valia até ontem.
  return { ...novo, historico: historico.at(-1)?.ate === hoje ? historico : [...historico, anterior] };
}

export interface EntradaDeLancamento { kind: 'in' | 'out'; valor: number; dia: string; descricao?: string }

export function novoLancamento(entrada: EntradaDeLancamento, id: string, registradoEm: string, hoje: string): Lancamento {
  if (dia(entrada.dia) > hoje) throw new Error('Anote o que já aconteceu: a data não pode ser no futuro.');
  const descricao = texto(entrada.descricao);
  return { id, kind: entrada.kind, valor: centavos(entrada.valor), dia: entrada.dia, registradoEm, ...(descricao ? { descricao } : {}) };
}
