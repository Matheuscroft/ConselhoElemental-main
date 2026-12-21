/**
 * Recados do Cofre (ADR-023): pagamentos vencidos sem baixa, contas que vencem hoje ou amanhã, a meta de economia parada, e as
 * festas da meta que chegou lá e da última parcela de uma dívida. Nunca com valores: o Santuário fica à vista. Assinatura
 * automática fica de fora (não pede ação). Só lê as regras do módulo. Puro.
 */
import { situacaoDaDivida } from '@/lib/cofre/dividas';
import { situacaoDaMeta } from '@/lib/cofre/metas';
import { proximos } from '@/lib/cofre/saldo';
import type { Recado } from '../tipos';
import { chaveDoDia, diasEntre, nomesCurtos, quando, somarDias, type FonteDeRecados } from './comum';

const COFRE = { rotulo: 'Abrir o Cofre', rota: '/cofre' };
/** Uma meta de economia sem aporte há tantos dias está parada; a que chegou lá é festa por uma semana depois do último aporte. */
export const META_PARADA_DIAS = 60;
export const FESTA_DA_META_DIAS = 7;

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
  for (const meta of estado.cofreItens.filter(item => item.kind === 'goal')) {
    const situacao = situacaoDaMeta(meta, estado.cofreLancamentos, hoje);
    const aportes = estado.cofreLancamentos.filter(item => item.itemId === meta.id && !item.naoAconteceu && item.kind !== 'balance');
    const ultimo = aportes.reduce((max, item) => (item.dia > max ? item.dia : max), meta.criadoEm.slice(0, 10));
    const parada = diasEntre(ultimo, hoje), nome = nomes ? meta.nome : null;
    if (situacao.fracao >= 1) {
      if (aportes.length && parada <= FESTA_DA_META_DIAS) recados.push({
        id: `cofre:meta-ok:${meta.id}`, modulo: 'cofre', tipo: 'festa', peso: 20,
        titulo: meta.reserva ? 'Reserva de emergência completa' : nome ? `${nome}: meta alcançada` : 'Uma meta de economia chegou lá',
        acao: COFRE, dispensar: { dias: 30 }, maisTarde: { dias: 1 },
      });
    } else if (!situacao.prazoPassou && parada >= META_PARADA_DIAS) recados.push({
      id: `cofre:meta-parada:${meta.id}:${ultimo}`, modulo: 'cofre', tipo: 'convite', peso: 10,
      titulo: `${nome ?? (meta.reserva ? 'A reserva de emergência' : 'Uma meta de economia')} está parada há ${Math.floor(parada / 30)} meses`,
      apoio: 'Um aporte pequeno já move', acao: COFRE, dispensar: { dias: 30 }, maisTarde: { dias: 3 },
    });
  }

  for (const divida of estado.cofreItens.filter(item => item.kind === 'debt' && item.tipo !== 'saldo')) {
    const situacao = situacaoDaDivida(divida, estado.cofreLancamentos, hoje);
    if (situacao.parcelas === 1) recados.push({
      id: `cofre:ultima:${divida.id}`, modulo: 'cofre', tipo: 'festa', peso: 15,
      titulo: nomes ? `${divida.nome}: falta só a última parcela` : 'Falta só a última parcela de uma dívida',
      acao: COFRE, dispensar: { dias: 45 }, maisTarde: { dias: 3 },
    });
  }
  return recados;
};
