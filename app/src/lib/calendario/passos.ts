/**
 * The app's calendar, as pure arithmetic: a date in three touches (year, month, day). No screen, no clock of its
 * own, so any page can draw it its own way and the rules are tested once. Dates are "AAAA-MM-DD" on the person's
 * calendar; months here go from 0 to 11.
 */
export const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'] as const;
export const DIAS_DA_SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'] as const;
export const ANOS_POR_LINHA = 5;

export interface Dia { readonly ano: number; readonly mes: number; readonly dia: number }
export interface Limites { readonly min?: string; readonly max?: string }

export const chaveDoDia = (ano: number, mes: number, dia: number): string =>
  `${String(ano).padStart(4, '0')}-${String(mes + 1).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;

export const totalDeDias = (ano: number, mes: number): number => new Date(ano, mes + 1, 0).getDate();

export function lerDia(valor?: string | null): Dia | null {
  const p = /^(\d{4})-(\d{2})-(\d{2})$/.exec(valor ?? '');
  if (!p) return null;
  const ano = Number(p[1]), mes = Number(p[2]) - 1, dia = Number(p[3]);
  return mes >= 0 && mes < 12 && dia >= 1 && dia <= totalDeDias(ano, mes) ? { ano, mes, dia } : null;
}

export const diaLivre = (valor: string, { min, max }: Limites): boolean => !((min && valor < min) || (max && valor > max));
/** A month is open when any of its days is. */
export const mesLivre = (ano: number, mes: number, { min, max }: Limites): boolean =>
  !((min && chaveDoDia(ano, mes, totalDeDias(ano, mes)) < min) || (max && chaveDoDia(ano, mes, 1) > max));

/** Years in rows that always start on a multiple of five; the slots outside the limits stay empty. */
export function linhasDeAnos(de: number, ate: number): (number | null)[][] {
  const linhas: (number | null)[][] = [];
  for (let inicio = Math.floor(de / ANOS_POR_LINHA) * ANOS_POR_LINHA; inicio <= ate; inicio += ANOS_POR_LINHA) {
    linhas.push(Array.from({ length: ANOS_POR_LINHA }, (_, i) => (inicio + i < de || inicio + i > ate ? null : inicio + i)));
  }
  return linhas;
}

/** The days of a month, preceded by the empty slots of its first week (Sunday first). */
export function casasDoMes(ano: number, mes: number): (number | null)[] {
  return [...Array.from({ length: new Date(ano, mes, 1).getDay() }, () => null), ...Array.from({ length: totalDeDias(ano, mes) }, (_, i) => i + 1)];
}

const PASSO: Readonly<Record<string, readonly [dx: number, dy: number]>> = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };

/** Where an arrow key leads in a list of `colunas` per row, skipping what is closed. Null when there is nowhere to go. */
export function andarNaGrade(indice: number, tecla: string, colunas: number, livres: readonly boolean[]): number | null {
  if (tecla === 'Home') { const i = livres.indexOf(true); return i < 0 ? null : i; }
  if (tecla === 'End') { const i = livres.lastIndexOf(true); return i < 0 ? null : i; }
  const passo = PASSO[tecla];
  if (!passo) return null;
  const salto = passo[0] + passo[1] * colunas;
  for (let i = indice + salto; i >= 0 && i < livres.length; i += salto) if (livres[i]) return i;
  return null;
}
