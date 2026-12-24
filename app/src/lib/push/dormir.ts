/**
 * Lembrete de dormir: a hora fica só neste aparelho e vira instantes iguais aos das doses (o servidor não
 * sabe para que servem, e o texto do aviso segue genérico).
 */
const HORA = /^([01]\d|2[0-3]):([0-5]\d)$/;

/** Os ajustes de lembrete avisam por aqui, para a agenda nova sair sem esperar outra mudança. */
export const EVENTO_DOS_AVISOS = 'ce:avisos';
export const avisosMudaram = (): void => { if (typeof window !== 'undefined') window.dispatchEvent(new Event(EVENTO_DOS_AVISOS)); };

/** Uma hora `HH:MM` guardada só neste aparelho; vazia quando desligada ou inválida. */
export const horaGuardada = (chave: string) => ({
  ler: (): string => { try { const v = localStorage.getItem(chave) ?? ''; return HORA.test(v) ? v : ''; } catch { return ''; } },
  gravar: (hora: string): void => {
    try { if (HORA.test(hora)) localStorage.setItem(chave, hora); else localStorage.removeItem(chave); } catch { /* vale só nesta visita */ }
    avisosMudaram();
  },
});
export const { ler: lerHoraDeDormir, gravar: gravarHoraDeDormir } = horaGuardada('ce:repouso:lembrar');

/** As próximas vezes em que a hora chega, dentro do mesmo horizonte dos avisos de dose. */
export function avisosDeDormir(hora: string, agora: Date, horizonteHoras = 72): { disparaEm: string }[] {
  const partes = HORA.exec(hora);
  if (!partes) return [];
  const limite = agora.getTime() + horizonteHoras * 3600000, piso = agora.getTime() + 60000;
  return Array.from({ length: Math.ceil(horizonteHoras / 24) + 1 }, (_, dia) => new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + dia, Number(partes[1]), Number(partes[2])))
    .filter(quando => quando.getTime() >= piso && quando.getTime() <= limite).map(quando => ({ disparaEm: quando.toISOString() }));
}
