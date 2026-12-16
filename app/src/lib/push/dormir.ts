/**
 * Lembrete de dormir: a hora fica só neste aparelho e vira instantes iguais aos das doses (o servidor não
 * sabe para que servem, e o texto do aviso segue genérico).
 */
const CHAVE = 'ce:repouso:lembrar';
const HORA = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const lerHoraDeDormir = (): string => { try { const v = localStorage.getItem(CHAVE) ?? ''; return HORA.test(v) ? v : ''; } catch { return ''; } };
export const gravarHoraDeDormir = (hora: string): void => {
  try { if (HORA.test(hora)) localStorage.setItem(CHAVE, hora); else localStorage.removeItem(CHAVE); } catch { /* vale só nesta visita */ }
};

/** As próximas vezes em que a hora chega, dentro do mesmo horizonte dos avisos de dose. */
export function avisosDeDormir(hora: string, agora: Date, horizonteHoras = 72): { disparaEm: string }[] {
  const partes = HORA.exec(hora);
  if (!partes) return [];
  const limite = agora.getTime() + horizonteHoras * 3600000, piso = agora.getTime() + 60000;
  return Array.from({ length: Math.ceil(horizonteHoras / 24) + 1 }, (_, dia) => new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + dia, Number(partes[1]), Number(partes[2])))
    .filter(quando => quando.getTime() >= piso && quando.getTime() <= limite).map(quando => ({ disparaEm: quando.toISOString() }));
}

/** Junta doses e sono numa agenda só: o envio substitui a anterior, então tem de ir tudo junto. */
export const juntarAvisos = (a: readonly { disparaEm: string }[], b: readonly { disparaEm: string }[], maximo = 48): { disparaEm: string }[] =>
  [...new Set([...a, ...b].map(aviso => aviso.disparaEm))].sort().slice(0, maximo).map(disparaEm => ({ disparaEm }));
