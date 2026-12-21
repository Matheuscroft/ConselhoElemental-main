/**
 * O custo de um bem, em especial do veículo (ADR-026, fase 3b): a soma do que a pessoa informou nos cuidados feitos por
 * profissional e nos gastos, por mês e por km. Vem dos valores da Morada; o Cofre recebe o que a pessoa mandar com "Lançar no
 * Cofre" (cada gasto vai uma vez só). Puro.
 */
import type { PedaladaDaBike } from './pedaladas';
import type { Cuidado, ItemDaMorada, RegistroDaMorada, RegistroDeCuidado, RegistroDeGasto } from './tipos';
import { leiturasDoBem } from './uso';

export interface LinhaDeGasto { id: string; dia: string; valor: number; titulo: string; origem: 'cuidado' | 'gasto'; noCofre?: string }
export interface CustoDoBem {
  /** Em centavos. */
  total: number;
  gastos: LinhaDeGasto[];
  porMes: { mes: string; valor: number }[];
  /** Km entre a primeira e a última leitura (ou o das pedaladas, na bike sem leitura); `null` sem dois pontos. */
  km: number | null;
  /** Centavos por km, sobre os gastos da mesma janela dos km. */
  porKm: number | null;
}

export function gastosDoBem(itens: readonly ItemDaMorada[], registros: readonly RegistroDaMorada[], bemId: string): LinhaDeGasto[] {
  const cuidados = new Map(itens.filter((item): item is Cuidado => item.kind === 'cuidado' && item.paiId === bemId).map(cuidado => [cuidado.id, cuidado]));
  const doCuidado = registros.filter((item): item is RegistroDeCuidado => item.kind === 'historico' && cuidados.has(item.paiId) && !!item.valor && item.valor > 0)
    .map(item => ({ id: item.id, dia: item.dia, valor: item.valor!, titulo: cuidados.get(item.paiId)!.titulo, origem: 'cuidado' as const, noCofre: item.noCofre }));
  const avulsos = registros.filter((item): item is RegistroDeGasto => item.kind === 'gasto' && item.paiId === bemId && item.valor > 0)
    .map(item => ({ id: item.id, dia: item.dia, valor: item.valor, titulo: item.titulo, origem: 'gasto' as const, noCofre: item.noCofre }));
  return [...doCuidado, ...avulsos].sort((a, b) => a.dia < b.dia ? 1 : a.dia > b.dia ? -1 : a.id < b.id ? 1 : -1);
}

export function custoDoBem(itens: readonly ItemDaMorada[], registros: readonly RegistroDaMorada[], bemId: string, hoje: string, pedaladas: readonly PedaladaDaBike[] = []): CustoDoBem {
  const gastos = gastosDoBem(itens, registros, bemId).filter(gasto => gasto.dia <= hoje);
  const meses = new Map<string, number>();
  for (const gasto of gastos) meses.set(gasto.dia.slice(0, 7), (meses.get(gasto.dia.slice(0, 7)) ?? 0) + gasto.valor);
  const leituras = leiturasDoBem(registros, bemId).filter(leitura => leitura.dia <= hoje);
  let km: number | null = null, desde = '', ate = '';
  if (leituras.length >= 2 && leituras[leituras.length - 1].valor > leituras[0].valor) {
    km = leituras[leituras.length - 1].valor - leituras[0].valor; desde = leituras[0].dia; ate = leituras[leituras.length - 1].dia;
  } else if (!leituras.length && pedaladas.length) {
    const dias = pedaladas.map(pedalada => pedalada.dia).sort();
    km = Math.round(pedaladas.filter(pedalada => pedalada.dia <= hoje).reduce((soma, pedalada) => soma + pedalada.km, 0) * 1000) / 1000; desde = dias[0]; ate = hoje;
  }
  const naJanela = km ? gastos.filter(gasto => gasto.dia >= desde && gasto.dia <= ate).reduce((soma, gasto) => soma + gasto.valor, 0) : 0;
  return {
    total: gastos.reduce((soma, gasto) => soma + gasto.valor, 0), gastos,
    porMes: [...meses.entries()].sort((a, b) => a[0] < b[0] ? 1 : -1).map(([mes, valor]) => ({ mes, valor })),
    km: km && km > 0 ? km : null, porKm: km && km > 0 && naJanela > 0 ? Math.round(naJanela / km) : null,
  };
}
