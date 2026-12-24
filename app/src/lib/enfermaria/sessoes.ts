/**
 * O caderno das sessões (ADR-020, 23/12/2026): num cuidado que se repete (terapia, fisioterapia), o que levar para a
 * próxima, o que ficou de cada sessão e o combinado até a seguinte. Puro.
 *
 * Só registro: nada aqui paga nem mexe no ciclo. "Fui" continua sendo a conclusão do ciclo naquele dia. O texto não sai
 * da Enfermaria: não vai para os Ciclos, o Temporal, os recados nem o resumo para o médico.
 */
import { completionDay } from '../cycles/completion-day';
import { dailyDateKey } from '../cycles/daily-tracking';
import { cicloDoAtendimento, type EstadoDaEnfermaria } from './regras';
import { ehDoCaderno, type Atendimento, type NotaDaSessao, type ParaLevar, type RegistroDaEnfermaria } from './tipos';

export const LEVAR_MAX = 500, SESSAO_MAX = 4000, COMBINADO_MAX = 1000;

/** Só o que se repete: a consulta única já tem "O que perguntar" e "O que foi dito" nela. O exame tem o resultado. */
export const temCaderno = (a: Pick<Atendimento, 'repete' | 'tipo'>) => Boolean(a.repete) && a.tipo !== 'exame';

export const idDaSessao = (atendimentoId: string, dia: string) => `sessao:${atendimentoId}:${dia}`;

/** As anotações das sessões, da mais nova para a mais antiga. */
export const notasDasSessoes = (registros: readonly RegistroDaEnfermaria[], atendimentoId: string) =>
  registros.filter((r): r is NotaDaSessao => ehDoCaderno(r) && 'sessaoDe' in r && r.sessaoDe === atendimentoId)
    .sort((a, b) => b.dia.localeCompare(a.dia));

/** O que falta levar, na ordem em que foi escrito, e o que já foi levado, do mais novo para o mais antigo. */
export function paraLevar(registros: readonly RegistroDaEnfermaria[], atendimentoId: string): { falta: ParaLevar[]; levado: ParaLevar[] } {
  const todos = registros.filter((r): r is ParaLevar => ehDoCaderno(r) && 'levarPara' in r && r.levarPara === atendimentoId);
  return {
    falta: todos.filter(r => !r.levadoEm).sort((a, b) => a.criadoEm.localeCompare(b.criadoEm)),
    levado: todos.filter(r => r.levadoEm).sort((a, b) => b.levadoEm!.localeCompare(a.levadoEm!) || b.criadoEm.localeCompare(a.criadoEm)),
  };
}

/** O combinado vale até a próxima sessão anotada: só o da anotação mais nova. */
export function combinadoAtual(registros: readonly RegistroDaEnfermaria[], atendimentoId: string): NotaDaSessao | undefined {
  const ultima = notasDasSessoes(registros, atendimentoId)[0];
  return ultima?.combinado ? ultima : undefined;
}

export interface DiaDeSessao { dia: string; /** A pessoa foi (o ciclo está concluído no dia). */ foi: boolean; nota?: NotaDaSessao }

/** Os dias em que a pessoa foi e os dias anotados, do mais novo para o mais antigo. */
export function diasDeSessao(estado: Pick<EstadoDaEnfermaria, 'registros' | 'habits'>, atendimentoId: string): DiaDeSessao[] {
  const feitos = new Set((cicloDoAtendimento(estado.habits, atendimentoId)?.completions ?? []).map(c => dailyDateKey(completionDay(c))));
  const notas = new Map(notasDasSessoes(estado.registros, atendimentoId).map(n => [n.dia, n]));
  return [...new Set([...feitos, ...notas.keys()])].sort((a, b) => b.localeCompare(a))
    .map(dia => ({ dia, foi: feitos.has(dia), ...(notas.has(dia) ? { nota: notas.get(dia)! } : {}) }));
}

/** O dia que o botão de anotar sugere: a última sessão feita, se ainda não tem anotação; senão, hoje. */
export function diaParaAnotar(estado: Pick<EstadoDaEnfermaria, 'registros' | 'habits'>, atendimentoId: string, hoje: string): string {
  const ultima = diasDeSessao(estado, atendimentoId).find(d => d.foi && d.dia <= hoje);
  return ultima && !ultima.nota ? ultima.dia : hoje;
}

export function conferirSessao(nota: Pick<NotaDaSessao, 'dia' | 'ficou' | 'combinado'>, hoje: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(nota.dia) || nota.dia > hoje) return 'Escolha um dia que já chegou.';
  if (!nota.ficou?.trim() && !nota.combinado?.trim()) return 'Escreva o que ficou da sessão ou o combinado.';
  if ((nota.ficou?.length ?? 0) > SESSAO_MAX) return `Use até ${SESSAO_MAX} letras no que ficou.`;
  if ((nota.combinado?.length ?? 0) > COMBINADO_MAX) return `Use até ${COMBINADO_MAX} letras no combinado.`;
  return null;
}

export function conferirParaLevar(texto: string): string | null {
  if (!texto.trim()) return 'Escreva o que você quer levar.';
  return texto.length > LEVAR_MAX ? `Use até ${LEVAR_MAX} letras.` : null;
}
