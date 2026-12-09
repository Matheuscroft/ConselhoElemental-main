/**
 * Feriados nacionais, calculados no app (ADR-008): sem rede e sem base externa. Os móveis saem da Páscoa.
 * Estaduais e municipais ficam para a fase 2; a pessoa pode cadastrar os dela à mão como exceção.
 */
export interface Feriado { dia: string; nome: string; /** Ponto facultativo, não feriado de lei. */ facultativo?: boolean }

const pad = (valor: number) => String(valor).padStart(2, '0');
const chave = (data: Date) => `${data.getFullYear()}-${pad(data.getMonth() + 1)}-${pad(data.getDate())}`;
const somar = (data: Date, dias: number) => new Date(data.getFullYear(), data.getMonth(), data.getDate() + dias, 12);

/** Domingo de Páscoa (calendário gregoriano; algoritmo de Meeus/Jones/Butcher). */
export function pascoa(ano: number): Date {
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(ano, mes - 1, dia, 12);
}

const cache = new Map<number, Map<string, Feriado>>();
function doAno(ano: number): Map<string, Feriado> {
  const pronto = cache.get(ano);
  if (pronto) return pronto;
  const p = pascoa(ano);
  const lista: Feriado[] = [
    { dia: `${ano}-01-01`, nome: 'Confraternização Universal' },
    { dia: chave(somar(p, -48)), nome: 'Carnaval (segunda)', facultativo: true },
    { dia: chave(somar(p, -47)), nome: 'Carnaval (terça)', facultativo: true },
    { dia: chave(somar(p, -2)), nome: 'Sexta-feira Santa' },
    { dia: `${ano}-04-21`, nome: 'Tiradentes' },
    { dia: `${ano}-05-01`, nome: 'Dia do Trabalho' },
    { dia: chave(somar(p, 60)), nome: 'Corpus Christi', facultativo: true },
    { dia: `${ano}-09-07`, nome: 'Independência do Brasil' },
    { dia: `${ano}-10-12`, nome: 'Nossa Senhora Aparecida' },
    { dia: `${ano}-11-02`, nome: 'Finados' },
    { dia: `${ano}-11-15`, nome: 'Proclamação da República' },
    { dia: `${ano}-11-20`, nome: 'Consciência Negra' },
    { dia: `${ano}-12-25`, nome: 'Natal' },
  ];
  const mapa = new Map(lista.map(item => [item.dia, item] as const));
  cache.set(ano, mapa);
  return mapa;
}

/** Os feriados nacionais de um ano, em ordem de data. */
export const feriadosDoAno = (ano: number): Feriado[] => [...doAno(ano).values()].sort((a, b) => a.dia < b.dia ? -1 : 1);
/** O feriado nacional de um dia `AAAA-MM-DD`, se houver. */
export const feriadoDoDia = (dia: string): Feriado | null => doAno(Number(dia.slice(0, 4))).get(dia) ?? null;
