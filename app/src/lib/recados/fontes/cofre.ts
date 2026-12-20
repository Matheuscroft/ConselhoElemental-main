/**
 * Recados do Cofre (ADR-023): pagamentos vencidos sem baixa e contas que vencem hoje ou amanhã. Nunca com valores: o
 * Santuário fica à vista. Assinatura automática fica de fora (não pede ação). Só lê `proximos`. Puro.
 */
import { proximos } from '@/lib/cofre/saldo';
import type { Recado } from '../tipos';
import { chaveDoDia, diasEntre, nomesCurtos, quando, somarDias, type FonteDeRecados } from './comum';

const COFRE = { rotulo: 'Abrir o Cofre', rota: '/cofre' };

export const recadosDoCofre: FonteDeRecados = (estado, agora, { nomes }) => {
  if (!estado.cofreItens.length) return [];
  const hoje = chaveDoDia(agora), recados: Recado[] = [];
  const lista = proximos(estado.cofreItens, estado.cofreLancamentos, hoje, 1).filter(item => item.tipo !== 'assinatura');
  const atrasados = lista.filter(item => item.atrasado), vindo = lista.filter(item => !item.atrasado);

  if (atrasados.length) {
    const um = atrasados.length === 1;
    recados.push({
      id: `cofre:atrasado:${atrasados.map(item => item.id).join(',')}`, modulo: 'cofre', tipo: 'atencao', peso: 55,
      titulo: um ? (nomes ? `${atrasados[0].nome} venceu sem baixa` : 'Um pagamento venceu sem baixa') : `${atrasados.length} pagamentos vencidos sem baixa`,
      apoio: !um && nomes ? nomesCurtos(atrasados.map(item => item.nome)) : 'Pagou? Dê baixa no Cofre',
      acao: COFRE, dispensar: { dias: 2 }, maisTarde: { dias: 1 },
    });
  }
  if (vindo.length) {
    const um = vindo.length === 1, ultimo = vindo.reduce((max, item) => (item.dia > max ? item.dia : max), vindo[0].dia);
    const dias = diasEntre(hoje, vindo[0].dia);
    recados.push({
      id: `cofre:vence:${vindo.map(item => item.id).join(',')}`, modulo: 'cofre', tipo: 'atencao', peso: dias <= 0 ? 45 : 35,
      titulo: um ? `${nomes ? vindo[0].nome : 'Uma conta'} vence ${quando(dias)}` : `${vindo.length} contas vencem até amanhã`,
      apoio: !um && nomes ? nomesCurtos(vindo.map(item => item.nome)) : undefined,
      acao: COFRE, dispensar: { ate: somarDias(ultimo, 1) }, maisTarde: { horas: 4 },
    });
  }
  return recados;
};
