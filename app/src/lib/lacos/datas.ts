/** Datas do Laços (ADR-019), sempre como chave `AAAA-MM-DD`. Puro. */
import type { DataAnual } from './tipos';

const DIA_MS = 86_400_000;
const dois = (n: number) => String(n).padStart(2, '0');
const chave = (ano: number, mes: number, dia: number) => `${ano}-${dois(mes)}-${dois(dia)}`;
const utc = (data: string) => { const [a, m, d] = data.split('-').map(Number); return Date.UTC(a, m - 1, d); };
const bissexto = (ano: number) => (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0;

export const somarDias = (data: string, dias: number) => new Date(utc(data) + dias * DIA_MS).toISOString().slice(0, 10);
export const diasEntre = (de: string, ate: string) => Math.round((utc(ate) - utc(de)) / DIA_MS);

/** O dia em que uma data anual cai num ano. 29/02 aparece em 28/02 nos anos comuns. */
export const noAno = (data: DataAnual, ano: number) =>
  data.mes === 2 && data.dia === 29 && !bissexto(ano) ? chave(ano, 2, 28) : chave(ano, data.mes, data.dia);

export function proximaOcorrencia(data: DataAnual, hoje: string) {
  const ano = Number(hoje.slice(0, 4)), desteAno = noAno(data, ano);
  const quando = desteAno >= hoje ? desteAno : noAno(data, ano + 1);
  return {
    quando,
    emDias: diasEntre(hoje, quando),
    anos: data.ano ? Number(quando.slice(0, 4)) - data.ano : undefined,
    deslocada: data.mes === 2 && data.dia === 29 && quando.endsWith('-02-28'),
  };
}

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const SEMANA = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];

export const diaEMes = (data: DataAnual) => `${data.dia} de ${MESES[data.mes - 1]}`;
export const diaDaSemana = (data: string) => SEMANA[new Date(utc(data)).getUTCDay()];

export function dataCurta(data: string, hoje: string): string {
  const [a, m, d] = data.split('-').map(Number), base = `${d} de ${MESES[m - 1]}`;
  return String(a) === hoje.slice(0, 4) ? base : `${base} de ${a}`;
}

/** "hoje", "amanhã", o dia da semana ou "9 de janeiro". */
export function quandoSera(data: string, hoje: string): string {
  const dias = diasEntre(hoje, data);
  if (dias === 0) return 'hoje';
  if (dias === 1) return 'amanhã';
  return dias > 1 && dias < 7 ? diaDaSemana(data) : dataCurta(data, hoje);
}

const plural = (n: number, um: string, muitos: string) => `${n} ${n === 1 ? um : muitos}`;

export function duracao(dias: number): string {
  if (dias < 14) return plural(dias, 'dia', 'dias');
  if (dias < 60) return plural(Math.floor(dias / 7), 'semana', 'semanas');
  if (dias < 365) return plural(Math.floor(dias / 30), 'mês', 'meses');
  return plural(Math.floor(dias / 365), 'ano', 'anos');
}

export function faz(data: string | undefined, hoje: string): string {
  if (!data) return 'sem registro ainda';
  const dias = diasEntre(data, hoje);
  if (dias <= 0) return 'hoje';
  return dias === 1 ? 'ontem' : `há ${duracao(dias)}`;
}
