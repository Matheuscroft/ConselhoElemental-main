/** A frase que confirma um cadastro do Cofre antes de salvar: usa as mesmas contas da tela. Puro. */
import { monthName } from '@/lib/temporal/periodo';
import { proximaData } from './datas';
import { situacaoDaDivida } from './dividas';
import { REPETICOES } from './itens';
import { situacaoDaMeta } from './metas';
import { totaisDeAssinaturas } from './saldo';
import type { ItemDoCofre, Lancamento } from './tipos';

const dia = (chave: string, hoje: string) => {
  if (chave === hoje) return 'hoje';
  const [ano, mes, d] = chave.split('-').map(Number);
  return `em ${d === 1 ? '1º' : d} de ${monthName(mes)}${chave.slice(0, 4) === hoje.slice(0, 4) ? '' : ` de ${ano}`}`;
};
const mesDe = (chave: string) => `${monthName(Number(chave.slice(5, 7)))} de ${chave.slice(0, 4)}`;

export function fraseDoItem(item: ItemDoCofre, lancamentos: readonly Lancamento[], hoje: string, reais: (centavos: number) => string): string {
  if (item.kind === 'goal') {
    const s = situacaoDaMeta(item, lancamentos, hoje);
    if (s.falta === 0) return 'Meta alcançada.';
    if (s.prazoPassou) return `Faltam ${reais(s.falta)}. O prazo já passou.`;
    return `Faltam ${reais(s.falta)}.${s.porMes !== null ? ` São ${reais(s.porMes)} por mês até ${mesDe(item.prazo!)}.` : ''}`;
  }
  if (item.kind === 'debt') {
    const s = situacaoDaDivida(item, lancamentos, hoje);
    if (s.quitada) return 'Já está quitada.';
    const falta = s.parcelas === null ? `Faltam ${reais(s.falta)}.` : s.parcelas === 1 ? `Falta 1 parcela, ${reais(s.falta)}.` : `Faltam ${s.parcelas} parcelas, ${reais(s.falta)}.`;
    if (!s.quitaEm) return `${falta} O que você paga por mês não cobre os juros: assim ela não diminui.`;
    return `${falta} Quita em ${mesDe(s.quitaEm)}${s.juros ? `, com cerca de ${reais(s.juros)} de juros até lá` : ''}.`;
  }
  const quando = REPETICOES.find(opcao => opcao.id === item.repeticao)!.nome, valor = reais(item.valor);
  if (item.kind === 'income') {
    const proxima = proximaData(item, hoje);
    return `${quando}, entram ${valor}.${proxima ? ` Próxima vez ${dia(proxima, hoje)}.` : ''}`;
  }
  if (item.kind === 'bill') {
    const proxima = proximaData(item, hoje);
    return `${quando}, ${item.estimado ? 'cerca de ' : ''}${valor}.${proxima ? ` Vence ${dia(proxima, hoje)}.` : ''}`;
  }
  if (item.estado) return `${item.estado === 'pausada' ? 'Pausada' : 'Cancelada'}: não é cobrada enquanto estiver assim.`;
  const teste = item.testeAte && item.testeAte > hoje ? item.testeAte : null;
  const { ano, mes } = totaisDeAssinaturas([item]);
  const conta = item.repeticao === 'anual' ? ` (cerca de ${reais(mes)} por mês)` : ` (${reais(ano)} por ano)`;
  const proxima = proximaData(item, teste ?? hoje);
  return `${quando}, ${valor}${conta}.${proxima ? ` ${teste ? 'Grátis até lá: primeira' : 'Próxima'} cobrança ${dia(proxima, hoje)}.` : ''}`;
}
