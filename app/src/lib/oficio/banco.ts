/**
 * Banco de horas do Ofício (ADR-008, fase 2): o saldo do que foi trabalhado contra o que a jornada previa. É só um relatório:
 * nunca muda pontos (os pontos vêm das horas registradas, pela função de `pontos.ts`). Exceção (férias, folga, feriado) tira o dia
 * da conta, porque a jornada prevista do dia é zero. Um dia só entra na conta depois de terminar (ou se já tem trabalho registrado);
 * no regime flexível a semana só entra quando fecha, contra a meta dela.
 */
import { chaveDoDia, minutosDoDia, previstoDoDia, segundaDe, somarDiasNaChave, versaoEm, type Excecao, type Oficio, type TurnoRegistrado } from './jornada';

export interface SemanaDoBanco {
  /** Segunda-feira da semana (`AAAA-MM-DD`). */
  inicio: string;
  /** Minutos trabalhados e previstos que entram na conta. */
  feito: number; previsto: number; saldo: number;
  /** A semana ainda não fechou: no regime flexível, a meta só vale no fim dela. */
  aberta: boolean;
  /** Minutos acima do previsto nos dias que passaram dele. */
  extras: number;
}
export interface BancoDeHoras {
  /** Minutos: positivo = trabalhou mais que o previsto; negativo = menos. */
  saldo: number; extras: number;
  /** As semanas mais recentes primeiro. */
  semanas: SemanaDoBanco[];
}

interface Acumulo { feito: number; previsto: number; extras: number; flexFeito: number; flexDias: number; flexMeta: number }

export function bancoDeHoras(oficio: Oficio, excecoes: readonly Excecao[], turnos: readonly TurnoRegistrado[], hoje: string, quantasSemanas = 6): BancoDeHoras {
  const fim = oficio.encerramento && oficio.encerramento < hoje ? oficio.encerramento : hoje;
  const encerrado = fim < hoje;
  const porSemana = new Map<string, Acumulo>();
  for (let dia = oficio.cadastro; dia <= fim; dia = somarDiasNaChave(dia, 1)) {
    const versao = versaoEm(oficio, dia);
    if (!versao) continue;
    const inicio = segundaDe(dia);
    const acumulo = porSemana.get(inicio) ?? { feito: 0, previsto: 0, extras: 0, flexFeito: 0, flexDias: 0, flexMeta: 0 };
    porSemana.set(inicio, acumulo);
    const feito = minutosDoDia(turnos, oficio.id, dia);
    if (versao.regime === 'flexivel') {
      acumulo.flexFeito += feito; acumulo.flexDias += 1; acumulo.flexMeta = versao.metaSemanalMinutos;
      continue;
    }
    if (!(dia < hoje || feito > 0)) continue;
    const previsto = previstoDoDia(oficio, excecoes, dia).minutos;
    acumulo.feito += feito; acumulo.previsto += previsto; acumulo.extras += Math.max(0, feito - previsto);
  }
  const semanas: SemanaDoBanco[] = [];
  for (const [inicio, acumulo] of porSemana) {
    const aberta = !encerrado && somarDiasNaChave(inicio, 6) >= hoje;
    let { feito, previsto, extras } = acumulo;
    if (acumulo.flexDias > 0 && !aberta) {
      const meta = Math.round(acumulo.flexMeta * acumulo.flexDias / 7);
      feito += acumulo.flexFeito; previsto += meta; extras += Math.max(0, acumulo.flexFeito - meta);
    }
    semanas.push({ inicio, feito, previsto, saldo: feito - previsto, aberta, extras });
  }
  semanas.sort((a, b) => a.inicio < b.inicio ? 1 : -1);
  return { saldo: semanas.reduce((soma, item) => soma + item.saldo, 0), extras: semanas.reduce((soma, item) => soma + item.extras, 0), semanas: semanas.slice(0, quantasSemanas) };
}

/** "+3h20", "−1h05", "0h". */
export function saldoEmHoras(minutos: number): string {
  const sinal = minutos > 0 ? '+' : minutos < 0 ? '−' : '', abs = Math.abs(minutos), h = Math.floor(abs / 60), m = abs % 60;
  return `${sinal}${h}h${m ? String(m).padStart(2, '0') : ''}`;
}

/** Sempre a mesma conta para quem chama: o dia de hoje como chave. */
export const bancoDeHoje = (oficio: Oficio, excecoes: readonly Excecao[], turnos: readonly TurnoRegistrado[], quantasSemanas?: number) =>
  bancoDeHoras(oficio, excecoes, turnos, chaveDoDia(new Date()), quantasSemanas);
