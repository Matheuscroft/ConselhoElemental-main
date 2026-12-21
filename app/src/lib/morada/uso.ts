/**
 * Prazo por uso (ADR-026, fase 3a): a leitura do hodômetro (km) ou das horas, o uso por dia e o vencimento de um cuidado "a cada
 * 10.000 km ou 12 meses, o que vier primeiro". Leitura não paga nada; só alimenta o relógio. Puro.
 */
import { diasEntre } from '../temporal/ultima-vez';
import type { Bem, Cuidado, RegistroDaMorada, RegistroDeCuidado, RegistroDeLeitura } from './tipos';

/** Perto do vencimento por uso: falta menos que esta fração do intervalo (10%) ou o ritmo diz que vence em até 7 dias. */
export const FRACAO_PERTO_DO_USO = 0.1;
export const DIAS_PERTO_DO_USO = 7;
/** A taxa de uso por dia olha as últimas leituras, não a vida inteira do bem. */
const LEITURAS_DA_TAXA = 6;

export const leiturasDoBem = (registros: readonly RegistroDaMorada[], bemId: string): RegistroDeLeitura[] =>
  registros.filter((item): item is RegistroDeLeitura => item.kind === 'leitura' && item.paiId === bemId).sort((a, b) => a.dia < b.dia ? -1 : a.dia > b.dia ? 1 : a.valor - b.valor);

/** A leitura mais recente até `hoje`. */
export const leituraAtual = (registros: readonly RegistroDaMorada[], bemId: string, hoje: string): RegistroDeLeitura | null =>
  leiturasDoBem(registros, bemId).filter(leitura => leitura.dia <= hoje).at(-1) ?? null;

/** Quanto o bem anda por dia, pelas últimas leituras: precisa de duas em dias diferentes e de uso que cresce; senão, `null`. */
export function usoPorDia(registros: readonly RegistroDaMorada[], bemId: string, hoje: string): number | null {
  const recentes = leiturasDoBem(registros, bemId).filter(leitura => leitura.dia <= hoje).slice(-LEITURAS_DA_TAXA);
  if (recentes.length < 2) return null;
  const [primeira, ultima] = [recentes[0], recentes[recentes.length - 1]], dias = diasEntre(primeira.dia, ultima.dia);
  const gasto = ultima.valor - primeira.valor;
  return dias > 0 && gasto > 0 ? gasto / dias : null;
}

export type EstadoDoUso = 'sem-leitura' | 'em-dia' | 'perto' | 'atrasado';
export interface VencimentoPorUso {
  /** A leitura em que o cuidado foi feito pela última vez; `null` se ninguém disse. */
  base: number | null;
  /** Em que leitura vence (`base` + o intervalo). */
  limite: number | null;
  atual: number | null;
  /** Quanto falta (negativo: passou). */
  restante: number | null;
  /** Dias até vencer pelo ritmo de uso; -1 quando já passou; `null` sem ritmo para projetar. */
  emDias: number | null;
  estado: EstadoDoUso;
  texto: string;
}

const formatar = (valor: number) => Math.round(valor).toLocaleString('pt-BR');

/** A leitura da última vez: a do último "Fiz" que a trouxe ou, antes do app, a que a pessoa informou no cuidado. */
export function usoDaUltimaVez(cuidado: Pick<Cuidado, 'id' | 'usoNaUltimaVez'>, registros: readonly RegistroDaMorada[], hoje: string): number | null {
  const feito = registros.filter((item): item is RegistroDeCuidado => item.kind === 'historico' && item.paiId === cuidado.id && item.uso !== undefined && item.dia <= hoje)
    .sort((a, b) => a.dia < b.dia ? 1 : -1)[0];
  return feito?.uso ?? cuidado.usoNaUltimaVez ?? null;
}

export function vencimentoPorUso(cuidado: Pick<Cuidado, 'id' | 'cadaUso' | 'usoNaUltimaVez'>, bem: Pick<Bem, 'id' | 'unidade'>, registros: readonly RegistroDaMorada[], hoje: string): VencimentoPorUso {
  const unidade = bem.unidade ?? 'km', intervalo = cuidado.cadaUso ?? 0;
  const base = usoDaUltimaVez(cuidado, registros, hoje), leitura = leituraAtual(registros, bem.id, hoje);
  const vazio = (texto: string): VencimentoPorUso => ({ base, limite: base === null ? null : base + intervalo, atual: leitura?.valor ?? null, restante: null, emDias: null, estado: 'sem-leitura', texto });
  if (!(intervalo > 0)) return vazio('');
  if (base === null) return vazio(`Informe o ${unidade} da última vez`);
  if (!leitura) return vazio(`A cada ${formatar(intervalo)} ${unidade} · anote a leitura`);
  const limite = base + intervalo, restante = limite - leitura.valor;
  if (restante <= 0) return { base, limite, atual: leitura.valor, restante, emDias: -1, estado: 'atrasado', texto: `Passou ${formatar(-restante)} ${unidade}` };
  const taxa = usoPorDia(registros, bem.id, hoje), emDias = taxa ? Math.max(1, Math.ceil(restante / taxa)) : null;
  const perto = restante <= intervalo * FRACAO_PERTO_DO_USO || (emDias !== null && emDias <= DIAS_PERTO_DO_USO);
  return { base, limite, atual: leitura.valor, restante, emDias, estado: perto ? 'perto' : 'em-dia', texto: `Faltam ${formatar(restante)} ${unidade}${emDias !== null ? ` · por volta de ${emDias} ${emDias === 1 ? 'dia' : 'dias'}` : ''}` };
}
