/**
 * Lembrete da Maré: a hora fica só neste aparelho e vira instantes iguais aos dos outros avisos (o servidor não sabe
 * para que servem, e o texto do aviso segue genérico: humor nunca aparece numa notificação).
 */
import { avisosDeDormir } from './dormir';

const CHAVE = 'ce:mare:lembrar';
const HORA = /^([01]\d|2[0-3]):([0-5]\d)$/;
export const HORA_SUGERIDA = '21:00';

export const lerHoraDaMare = (): string => { try { const v = localStorage.getItem(CHAVE) ?? ''; return HORA.test(v) ? v : ''; } catch { return ''; } };
export const gravarHoraDaMare = (hora: string): void => {
  try { if (HORA.test(hora)) localStorage.setItem(CHAVE, hora); else localStorage.removeItem(CHAVE); } catch { /* vale só nesta visita */ }
};

/** As próximas vezes em que a hora chega; hoje não avisa se a pessoa já registrou. */
export function avisosDaMare(hora: string, agora: Date, registrouHoje: boolean): { disparaEm: string }[] {
  const avisos = avisosDeDormir(hora, agora);
  return registrouHoje ? avisos.filter(aviso => new Date(aviso.disparaEm).toDateString() !== agora.toDateString()) : avisos;
}
