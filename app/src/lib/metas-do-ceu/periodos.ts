import { NextMoonQuarter, SearchMoonPhase, SearchMoonQuarter } from 'astronomy-engine';
import { getSeason, viradasDoAno, type Hemisphere } from '@/lib/temporal/viradas-do-sol';

/**
 * Os períodos das metas (ADR-015): a estação, o signo do Sol, o ciclo da Lua e, desde a fase 3, o ano civil. Puro.
 * Cada um começa no dia local em que o evento acontece, o dia inteiro, e termina na véspera do próximo.
 * O id vem do instante (em UTC), nunca do fuso: dois aparelhos chegam ao mesmo registro.
 */
export type TipoDeMeta = 'season' | 'sign' | 'moon' | 'year';

export interface Periodo {
  readonly tipo: TipoDeMeta;
  readonly id: string;
  /** Dias locais, AAAA-MM-DD, os dois incluídos. */
  readonly inicio: string;
  readonly fim: string;
  /** O instante que abre o período. */
  readonly quando: Date;
  /** Só no signo e na estação: o signo que abre (0 é Áries). */
  readonly signo?: number;
}

const DIA_MS = 86_400_000;
export const chaveDoDia = (data: Date): string =>
  `${String(data.getFullYear()).padStart(4, '0')}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;
/** O meio do dia local: longe das viradas de horário de verão. */
export const dataDaChave = (chave: string): Date => {
  const [ano, mes, dia] = chave.split('-').map(Number);
  return new Date(ano, mes - 1, dia, 12);
};
export const somarDias = (chave: string, dias: number): string => {
  const data = dataDaChave(chave);
  return chaveDoDia(new Date(data.getFullYear(), data.getMonth(), data.getDate() + dias, 12));
};
/** Quantos dias inteiros de `de` até `ate`. */
export const diasEntre = (de: string, ate: string): number =>
  Math.round((dataDaChave(ate).getTime() - dataDaChave(de).getTime()) / DIA_MS);

interface Evento { readonly quando: Date; readonly signo?: number }

/** Do último evento que já começou em `dia` até a véspera do seguinte. */
function janela(eventos: readonly Evento[], dia: string): { evento: Evento; inicio: string; fim: string } {
  let atual = -1;
  eventos.forEach((evento, i) => { if (chaveDoDia(evento.quando) <= dia) atual = i; });
  if (atual < 0 || atual + 1 >= eventos.length) throw new Error('Período fora do alcance do cálculo.');
  return { evento: eventos[atual], inicio: chaveDoDia(eventos[atual].quando), fim: somarDias(chaveDoDia(eventos[atual + 1].quando), -1) };
}

const luas = new Map<number, readonly Evento[]>();
/** As Luas Novas em volta do dia, guardadas pelo dia de partida da busca. */
function luasNovas(dia: string): readonly Evento[] {
  const partida = Math.floor(dataDaChave(dia).getTime() / DIA_MS) - 35;
  const guardadas = luas.get(partida);
  if (guardadas) return guardadas;
  const achadas: Evento[] = [];
  let cursor = new Date(partida * DIA_MS);
  for (let i = 0; i < 4; i += 1) {
    const nova = SearchMoonPhase(0, cursor, 40);
    if (!nova) break;
    achadas.push({ quando: nova.date });
    cursor = new Date(nova.date.getTime() + DIA_MS);
  }
  if (luas.size > 60) luas.clear();
  luas.set(partida, achadas);
  return achadas;
}

export function periodoEm(tipo: TipoDeMeta, dia: string): Periodo {
  if (tipo === 'year') {
    // O ano civil local: o id é o próprio ano, igual em todos os aparelhos.
    const ano = String(dataDaChave(dia).getFullYear()).padStart(4, '0');
    return { tipo, id: `year:${ano}`, inicio: `${ano}-01-01`, fim: `${ano}-12-31`, quando: dataDaChave(`${ano}-01-01`) };
  }
  if (tipo === 'moon') {
    const { evento, inicio, fim } = janela(luasNovas(dia), dia);
    return { tipo, id: `moon:${evento.quando.toISOString().slice(0, 10)}`, inicio, fim, quando: evento.quando };
  }
  const ano = dataDaChave(dia).getFullYear();
  const viradas = [ano - 1, ano, ano + 1].flatMap(a => viradasDoAno(a)).filter(v => tipo === 'sign' || v.signo % 3 === 0);
  const { evento, inicio, fim } = janela(viradas, dia);
  return { tipo, id: `${tipo}:${evento.quando.toISOString().slice(0, 7)}`, inicio, fim, quando: evento.quando, signo: evento.signo };
}

export const periodoSeguinte = (periodo: Pick<Periodo, 'tipo' | 'fim'>): Periodo => periodoEm(periodo.tipo, somarDias(periodo.fim, 1));

/** Os três signos da estação, em ordem: começar, sustentar, encerrar. */
export function signosDaEstacao(estacao: Pick<Periodo, 'inicio'>): readonly Periodo[] {
  const primeiro = periodoEm('sign', estacao.inicio), segundo = periodoSeguinte(primeiro);
  return [primeiro, segundo, periodoSeguinte(segundo)];
}

export const nomeDaEstacao = (inicio: string, hemisphere: Hemisphere): string => getSeason(dataDaChave(inicio), { hemisphere }).name;

export type MomentoId = 'semear' | 'agir' | 'ver' | 'soltar';
export const MOMENTOS: readonly MomentoId[] = ['semear', 'agir', 'ver', 'soltar'];
export interface MomentoDaLua { readonly id: MomentoId; readonly inicio: string; readonly fim: string }

/** Os quatro momentos de um ciclo: de um quarto da Lua à véspera do seguinte. */
export function momentosDaLua(ciclo: Pick<Periodo, 'quando' | 'inicio' | 'fim'>): readonly MomentoDaLua[] {
  // A busca parte de um dia antes: o primeiro quarto achado é a própria Lua Nova.
  let evento = SearchMoonQuarter(new Date(ciclo.quando.getTime() - DIA_MS));
  const inicios = [ciclo.inicio];
  for (let i = 1; i < 4; i += 1) {
    evento = NextMoonQuarter(evento);
    inicios.push(chaveDoDia(evento.time.date));
  }
  return MOMENTOS.map((id, i) => ({ id, inicio: inicios[i], fim: i < 3 ? somarDias(inicios[i + 1], -1) : ciclo.fim }));
}

export const momentoEm = (momentos: readonly MomentoDaLua[], dia: string): MomentoDaLua =>
  momentos.find(momento => momento.inicio <= dia && dia <= momento.fim) ?? momentos[dia < momentos[0].inicio ? 0 : 3];
