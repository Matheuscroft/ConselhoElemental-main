/**
 * O horário que o ponto registra (ADR-008). O ponto não vigia atraso: perto do horário previsto (até 15 minutos) vale o
 * previsto, e longe dele o app pergunta quando foi de verdade em vez de presumir. Sem horário previsto (flexível, folga,
 * dia sem turno) vale o toque. Só escolhe o instante; a conta dos pontos não muda.
 */
import { chaveDoDia, dataDaChave, previstoDoDia, somarDiasNaChave, versaoEm, type Excecao, type Oficio, type TurnoRegistrado } from './jornada';

export const FOLGA_DO_PONTO_MIN = 15;

export type Sugestao =
  /** Vale o instante do toque. */
  | { tipo: 'agora' }
  /** Está dentro da folga: vale o previsto, sem perguntar. */
  | { tipo: 'previsto'; quando: Date }
  /** Longe do previsto: a pessoa confirma. `cedo` é sair antes do fim; `tarde` é entrar ou sair depois. */
  | { tipo: 'perguntar'; quando: Date; sentido: 'cedo' | 'tarde' };

interface Janela { inicio: Date; fim: Date }

const naHora = (dia: string, hora: string) => { const data = dataDaChave(dia); data.setHours(Number(hora.slice(0, 2)), Number(hora.slice(3)), 0, 0); return data; };

/** Os turnos previstos de um dia como instantes; o que passa da meia-noite termina no dia seguinte. Flexível não tem horário. */
function janelasDoDia(oficio: Oficio, excecoes: readonly Excecao[], dia: string): Janela[] {
  if (versaoEm(oficio, dia)?.regime === 'flexivel') return [];
  return previstoDoDia(oficio, excecoes, dia).turnos.map(turno => {
    const inicio = naHora(dia, turno.inicio);
    let fim = naHora(dia, turno.fim);
    if (fim <= inicio) fim = naHora(somarDiasNaChave(dia, 1), turno.fim);
    return { inicio, fim };
  });
}

/** As janelas de ontem e de hoje (o turno da noite de ontem ainda pode estar valendo). */
const janelasPerto = (oficio: Oficio, excecoes: readonly Excecao[], agora: Date) => {
  const hoje = chaveDoDia(agora);
  return [...janelasDoDia(oficio, excecoes, somarDiasNaChave(hoje, -1)), ...janelasDoDia(oficio, excecoes, hoje)];
};

const minutos = (de: Date, ate: Date) => (ate.getTime() - de.getTime()) / 60000;

export function sugerirEntrada(oficio: Oficio, excecoes: readonly Excecao[], turnos: readonly TurnoRegistrado[], agora: Date): Sugestao {
  const janela = janelasPerto(oficio, excecoes, agora).filter(item => item.fim > agora).sort((a, b) => a.inicio.getTime() - b.inicio.getTime())[0];
  if (!janela || janela.inicio >= agora) return { tipo: 'agora' };
  // Quem já registrou um turno que alcança o começo previsto está voltando: não se volta no tempo por cima dele.
  if (turnos.some(item => item.oficioId === oficio.id && item.saida && new Date(item.saida) > janela.inicio)) return { tipo: 'agora' };
  return minutos(janela.inicio, agora) <= FOLGA_DO_PONTO_MIN ? { tipo: 'previsto', quando: janela.inicio } : { tipo: 'perguntar', quando: janela.inicio, sentido: 'tarde' };
}

export function sugerirSaida(oficio: Oficio, excecoes: readonly Excecao[], aberto: Pick<TurnoRegistrado, 'entrada'>, agora: Date): Sugestao {
  const entrada = new Date(aberto.entrada);
  const hojeDaEntrada = chaveDoDia(entrada);
  const janelas = [-1, 0].flatMap(passo => janelasDoDia(oficio, excecoes, somarDiasNaChave(hojeDaEntrada, passo)))
    .filter(item => item.fim > entrada && minutos(entrada, item.inicio) < 12 * 60);
  const janela = janelas.sort((a, b) => Math.abs(minutos(a.fim, agora)) - Math.abs(minutos(b.fim, agora)))[0];
  if (!janela) return { tipo: 'agora' };
  const depois = minutos(janela.fim, agora);
  if (Math.abs(depois) <= FOLGA_DO_PONTO_MIN) return { tipo: 'previsto', quando: janela.fim };
  return { tipo: 'perguntar', quando: janela.fim, sentido: depois > 0 ? 'tarde' : 'cedo' };
}

/** "08:40" escrito pela pessoa, como instante de entrada: hoje, ou ontem se ainda não chegou essa hora (turno da noite). */
export function entradaEscrita(hora: string, agora: Date): Date {
  const hoje = naHora(chaveDoDia(agora), hora);
  return hoje <= agora ? hoje : naHora(somarDiasNaChave(chaveDoDia(agora), -1), hora);
}

/** "18:30" escrito pela pessoa, como saída: o primeiro desse horário depois da entrada, e nunca no futuro. */
export function saidaEscrita(hora: string, entrada: Date, agora: Date): Date {
  let saida = naHora(chaveDoDia(entrada), hora);
  if (saida <= entrada) saida = naHora(somarDiasNaChave(chaveDoDia(entrada), 1), hora);
  if (saida > agora) throw new Error('Esse horário ainda não chegou.');
  return saida;
}

/** Turno aberto esquecido: 2 h depois do fim previsto; sem horário previsto, 16 h depois da entrada. */
export const FOLGA_DO_ESQUECIDO_MIN = 120;
export const LIMITE_SEM_PREVISTO_MIN = 16 * 60;
/** Um turno não passa de 24 h (a trava do ADR-008). */
export const MAXIMO_DO_TURNO_MIN = 24 * 60;

export interface Esquecido {
  /** O fim previsto, se o dia tinha horário e ele é depois da entrada. */
  previsto: Date | null;
  /** Se ainda dá para responder "ainda estou trabalhando" (menos de 24 h de turno). */
  podeContinuar: boolean;
}

export function turnoEsquecido(oficio: Oficio, excecoes: readonly Excecao[], aberto: Pick<TurnoRegistrado, 'entrada' | 'confirmadoAte'>, agora: Date): Esquecido | null {
  const entrada = new Date(aberto.entrada), dia = chaveDoDia(entrada);
  const fins = [-1, 0].flatMap(passo => janelasDoDia(oficio, excecoes, somarDiasNaChave(dia, passo)))
    .filter(item => item.fim > entrada && minutos(entrada, item.inicio) < 12 * 60).map(item => item.fim.getTime());
  const previsto = fins.length ? new Date(Math.max(...fins)) : null;
  const decorrido = minutos(entrada, agora), maximo = decorrido >= MAXIMO_DO_TURNO_MIN;
  const passou = previsto ? minutos(previsto, agora) > FOLGA_DO_ESQUECIDO_MIN : decorrido > LIMITE_SEM_PREVISTO_MIN;
  if (!passou && !maximo) return null;
  if (!maximo && aberto.confirmadoAte && new Date(aberto.confirmadoAte) > agora) return null;
  return { previsto, podeContinuar: !maximo };
}

/** A saída que a pessoa escreveu com data e hora: depois da entrada, até 24 h depois dela e nunca no futuro. */
export function saidaDoEsquecido(texto: string, entrada: Date, agora: Date): Date {
  const saida = new Date(texto);
  if (Number.isNaN(saida.getTime())) throw new Error('Escreva o dia e a hora em que você saiu.');
  if (saida <= entrada) throw new Error('A saída precisa ser depois da entrada.');
  if (saida > agora) throw new Error('Esse horário ainda não chegou.');
  if (minutos(entrada, saida) > MAXIMO_DO_TURNO_MIN) throw new Error('Um turno não passa de 24 horas.');
  return saida;
}
