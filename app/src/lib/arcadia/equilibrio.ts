/**
 * O equilíbrio entre trabalho e lazer (ADR-025, fase 2; regras de Matheus, 22/12/2026). Compara só o que foi registrado: a semana
 * sem nenhum turno anotado não diz nada, e férias, folga, feriado ou afastamento tiram a semana inteira da conta. Puro.
 */
import { completionDay } from '@/lib/cycles/completion-day';
import { bancoDeHoras } from '@/lib/oficio/banco';
import { chaveDoDia, minutosDoDia, previstoDoDia, segundaDe, somarDiasNaChave, turnosDaVersao, versaoEm, type Excecao, type Oficio, type TurnoRegistrado } from '@/lib/oficio/jornada';
import type { Habit } from '@/types';

/** ±5 h no banco da semana. */
export const DESVIO_DO_BANCO_MIN = 5 * 60;
/** Quantas semanas seguidas viram festa. */
export const SEMANAS_DE_FESTA = 4;

export interface Trabalho { oficios: readonly Oficio[]; excecoes: readonly Excecao[]; turnos: readonly TurnoRegistrado[] }
export interface Balanco {
  /** Minutos trabalhados na semana, em todos os ofícios. */ trabalho: number;
  /** Trabalhado menos previsto; na semana aberta, só os dias que já entram no banco. */ saldo: number;
}

/** O dia tem uma parada de verdade? O feriado que cai num dia já sem jornada não muda a semana. */
function parado(oficio: Oficio, excecoes: readonly Excecao[], dia: string): boolean {
  const { motivo } = previstoDoDia(oficio, excecoes, dia);
  if (motivo === 'ferias' || motivo === 'folga' || motivo === 'afastamento') return true;
  if (motivo !== 'feriado') return false;
  const versao = versaoEm(oficio, dia);
  return !!versao && (versao.regime === 'flexivel' || turnosDaVersao(versao, dia).length > 0);
}

/** O balanço da semana que começa em `segunda`; `null` sem ofício, sem turno registrado ou com uma parada nela. */
export function balancoDaSemana({ oficios, excecoes, turnos }: Trabalho, segunda: string, hoje: string): Balanco | null {
  const dias = Array.from({ length: 7 }, (_, n) => somarDiasNaChave(segunda, n)), domingo = dias[6];
  const daSemana = turnos.filter(turno => turno.dia >= segunda && turno.dia <= domingo);
  const ativos = oficios.filter(oficio => oficio.cadastro <= domingo && !(oficio.encerramento && oficio.encerramento < segunda));
  if (!ativos.some(oficio => daSemana.some(turno => turno.oficioId === oficio.id))) return null;
  if (ativos.some(oficio => dias.some(dia => parado(oficio, excecoes, dia)))) return null;
  return ativos.reduce<Balanco>((soma, oficio) => {
    // Só a semana pedida entra na conta do banco: o que veio antes não interessa aqui.
    const recorte = oficio.cadastro < segunda ? { ...oficio, cadastro: segunda } : oficio;
    const semana = bancoDeHoras(recorte, excecoes, daSemana, hoje).semanas.find(item => item.inicio === segunda);
    return { trabalho: soma.trabalho + dias.reduce((total, dia) => total + minutosDoDia(daSemana, oficio.id, dia), 0), saldo: soma.saldo + (semana?.saldo ?? 0) };
  }, { trabalho: 0, saldo: 0 });
}

/** Quantas semanas seguidas o ciclo foi concluído, terminando na de hoje; zero se a de hoje ainda não foi. */
export function semanasSeguidas(ciclo: Habit, hoje: string): number {
  const feitas = new Set(ciclo.completions.map(item => segundaDe(chaveDoDia(completionDay(item)))));
  let total = 0;
  for (let segunda = segundaDe(hoje); feitas.has(segunda); segunda = somarDiasNaChave(segunda, -7)) total += 1;
  return total;
}
