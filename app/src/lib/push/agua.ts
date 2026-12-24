/**
 * Lembrete de água por intervalo (item E.2): entre duas horas do dia, a cada N minutos, contando do último gole. Para no dia em
 * que a meta foi batida. Os ajustes ficam só neste aparelho e viram instantes iguais aos dos outros avisos. Puro, fora o guardar.
 */
import type { AvisoDePush } from './avisos';
import { avisosMudaram } from './dormir';

const CHAVE = 'ce:hidratacao:lembrar';
const HORA = /^([01]\d|2[0-3]):([0-5]\d)$/;
export const INTERVALOS = [60, 90, 120, 180] as const;

export interface LembreteDeAgua { de: string; ate: string; cada: number }
export const LEMBRETE_SUGERIDO: LembreteDeAgua = { de: '08:00', ate: '22:00', cada: 90 };

export function lerLembreteDeAgua(): LembreteDeAgua | null {
  try {
    const { de, ate, cada } = JSON.parse(localStorage.getItem(CHAVE) ?? 'null') ?? {};
    return HORA.test(de) && HORA.test(ate) && (INTERVALOS as readonly number[]).includes(cada) ? { de, ate, cada } : null;
  } catch { return null; }
}
export function gravarLembreteDeAgua(lembrete: LembreteDeAgua | null): void {
  try { if (lembrete) localStorage.setItem(CHAVE, JSON.stringify(lembrete)); else localStorage.removeItem(CHAVE); } catch { /* vale só nesta visita */ }
  avisosMudaram();
}

const MINUTO = 60_000;

/** `ate` igual ou antes de `de` atravessa a meia-noite (quem trabalha à noite). */
export function avisosDeAgua(lembrete: LembreteDeAgua | null, agora: Date, { ultimo, bateu }: { ultimo: number | null; bateu: boolean }, horizonteHoras = 72): AvisoDePush[] {
  if (!lembrete) return [];
  const [h1, m1] = lembrete.de.split(':').map(Number), [h2, m2] = lembrete.ate.split(':').map(Number);
  const vira = h2 * 60 + m2 <= h1 * 60 + m1 ? 1 : 0, passo = lembrete.cada * MINUTO;
  const piso = agora.getTime() + MINUTO, limite = agora.getTime() + horizonteHoras * 3_600_000, hoje = agora.toDateString();
  const instantes = new Set<string>();
  for (let dia = -1; dia <= Math.ceil(horizonteHoras / 24); dia++) {
    const em = (d: number, h: number, m: number) => new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + d, h, m).getTime();
    const inicio = em(dia, h1, m1), fim = em(dia + vira, h2, m2);
    // Bebeu neste período: o próximo aviso conta do gole, e não da hora cheia.
    const primeiro = ultimo !== null && ultimo >= inicio && ultimo <= fim ? Math.floor(ultimo / MINUTO) * MINUTO + passo : inicio;
    for (let quando = primeiro; quando <= fim; quando += passo) {
      if (quando < piso || quando > limite || (bateu && new Date(quando).toDateString() === hoje)) continue;
      instantes.add(new Date(quando).toISOString());
    }
  }
  return [...instantes].sort().map(disparaEm => ({ disparaEm }));
}
