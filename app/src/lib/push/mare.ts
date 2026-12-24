/**
 * Lembrete da Maré: a hora fica só neste aparelho e vira instantes iguais aos dos outros avisos (o servidor não sabe
 * para que servem, e o texto do aviso segue genérico: humor nunca aparece numa notificação).
 */
import { avisosDeDormir, horaGuardada } from './dormir';

export const HORA_SUGERIDA = '21:00';
export const { ler: lerHoraDaMare, gravar: gravarHoraDaMare } = horaGuardada('ce:mare:lembrar');

/** As próximas vezes em que a hora chega; hoje não avisa se a pessoa já registrou. */
export function avisosDaMare(hora: string, agora: Date, registrouHoje: boolean): { disparaEm: string }[] {
  const avisos = avisosDeDormir(hora, agora);
  return registrouHoje ? avisos.filter(aviso => new Date(aviso.disparaEm).toDateString() !== agora.toDateString()) : avisos;
}
