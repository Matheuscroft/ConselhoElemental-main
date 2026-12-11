/**
 * Hora local de uma cidade → instante universal, pelo fuso IANA dela (ADR-013). `Intl` conhece os horários de
 * verão antigos; o fuso do aparelho nunca entra na conta.
 */
export interface HoraLocal { ano: number; mes: number; dia: number; hora: number; minuto: number }

const formatadores = new Map<string, Intl.DateTimeFormat>();
function formatador(fuso: string): Intl.DateTimeFormat {
  let f = formatadores.get(fuso);
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: fuso, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
    });
    formatadores.set(fuso, f);
  }
  return f;
}

export function fusoExiste(fuso: string): boolean {
  try { formatador(fuso); return true; } catch { return false; }
}

/** Quantos milissegundos o relógio daquele lugar está à frente do universal, naquele instante. */
export function deslocamentoEm(instante: number, fuso: string): number {
  const p: Record<string, number> = {};
  for (const { type, value } of formatador(fuso).formatToParts(instante)) if (type !== 'literal') p[type] = Number(value);
  return Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second) - Math.floor(instante / 1000) * 1000;
}

export interface Instante {
  utc: Date;
  deslocamentoMinutos: number;
  /**
   * 'normal': a hora aconteceu uma vez. 'repetida': o relógio voltou e ela aconteceu duas vezes.
   * 'pulada': o relógio saltou por cima dela; vale a hora depois do salto.
   */
  situacao: 'normal' | 'repetida' | 'pulada';
}

const DIA_MS = 86_400_000;

/** `qual` só importa numa hora repetida: a primeira (ainda no horário de verão) ou a segunda. */
export function instanteDe(local: HoraLocal, fuso: string, qual: 'primeira' | 'segunda' = 'primeira'): Instante {
  const comoUtc = Date.UTC(local.ano, local.mes - 1, local.dia, local.hora, local.minuto);
  const antes = deslocamentoEm(comoUtc - DIA_MS, fuso);
  const depois = deslocamentoEm(comoUtc + DIA_MS, fuso);
  const validos = [...new Set([antes, depois, deslocamentoEm(comoUtc - antes, fuso)])]
    .map(d => comoUtc - d)
    .filter(t => t + deslocamentoEm(t, fuso) === comoUtc)
    .sort((a, b) => a - b);
  const montar = (t: number, situacao: Instante['situacao']): Instante => ({ utc: new Date(t), deslocamentoMinutos: deslocamentoEm(t, fuso) / 60_000, situacao });
  if (!validos.length) return montar(comoUtc - Math.min(antes, depois), 'pulada');
  const unicos = [...new Set(validos)];
  if (unicos.length === 1) return montar(unicos[0], 'normal');
  return montar(unicos[qual === 'segunda' ? unicos.length - 1 : 0], 'repetida');
}

export function textoDoDeslocamento(minutos: number): string {
  const total = Math.round(Math.abs(minutos));
  const resto = total % 60;
  return `UTC${minutos < 0 ? '−' : '+'}${Math.floor(total / 60)}${resto ? `:${String(resto).padStart(2, '0')}` : ''}`;
}
