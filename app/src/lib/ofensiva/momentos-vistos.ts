/**
 * Which of today's moments this device already played, so undoing and redoing a completion
 * does not replay them. A per-device screen mark in localStorage, like the first-run marks:
 * never the account, the backup, the sync or the score. Blocked storage only means a replay.
 */

const CHAVE = 'ce:ofensiva:vistos';
type Tipo = 'acesa' | 'fechado';
interface Vistos { dia: string; acesa?: true; fechado?: true }

const ler = (dia: string): Vistos => {
  try {
    const bruto = JSON.parse(window.localStorage.getItem(CHAVE) ?? 'null') as Partial<Vistos> | null;
    return bruto && bruto.dia === dia ? { dia, ...(bruto.acesa ? { acesa: true } : {}), ...(bruto.fechado ? { fechado: true } : {}) } : { dia };
  } catch { return { dia }; }
};

export const jaVisto = (dia: string, tipo: Tipo): boolean => typeof window !== 'undefined' && ler(dia)[tipo] === true;

export const marcarVisto = (dia: string, tipo: Tipo): void => {
  if (typeof window === 'undefined') return;
  try { window.localStorage.setItem(CHAVE, JSON.stringify({ ...ler(dia), [tipo]: true })); } catch { /* replays next time */ }
};
