/** O que a aba Rotinas mostra: a agenda em palavras, a rotina da hora e o passo da vez. Puro: marcar é com o motor dos Ciclos. */
import type { AgendaDaRotina, PeriodoDaRotina, Rotina } from './tipos';

const DIAS = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'], CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

/** "Todo dia, de manhã", "No domingo", "Seg, qua e sex, de noite". */
export function textoDaAgenda({ agenda, periodo }: Pick<Rotina, 'agenda' | 'periodo'>): string {
  const dias = agenda.tipo === 'semana' ? agenda.dias : [], curtos = dias.map(dia => CURTOS[dia]);
  const quando = agenda.tipo === 'diaria' || dias.length === 7 ? 'todo dia' : dias.length === 1 ? noDia(dias[0]) : `${curtos.slice(0, -1).join(', ')} e ${curtos.at(-1)}`;
  return `${quando[0].toUpperCase()}${quando.slice(1)}${periodo === 'manha' ? ', de manhã' : periodo === 'noite' ? ', de noite' : ''}`;
}
const noDia = (dia: number) => `${dia === 0 || dia === 6 ? 'no' : 'na'} ${DIAS[dia]}`;

/** Quando a rotina volta, a partir de amanhã: "amanhã", "no domingo". `diaDaSemana` é o de hoje (0 = domingo). */
export function quandoVolta(agenda: AgendaDaRotina, diaDaSemana: number): { emDias: number; texto: string } {
  for (let emDias = 1; emDias <= 7; emDias++) {
    const dia = (diaDaSemana + emDias) % 7;
    if (agenda.tipo === 'diaria' || agenda.dias.includes(dia)) return { emDias, texto: emDias === 1 ? 'amanhã' : noDia(dia) };
  }
  return { emDias: 7, texto: noDia(diaDaSemana) };
}

export interface RotinaDeHoje { id: string; periodo?: PeriodoDaRotina; feitos: number; total: number }
/** A rotina que faz sentido agora: a que está pela metade, depois a desta parte do dia, depois qualquer uma por fazer. */
export function rotinaDaHora(hoje: readonly RotinaDeHoje[], hora: number): string | undefined {
  const agora: PeriodoDaRotina = hora >= 4 && hora < 15 ? 'manha' : 'noite', porFazer = hoje.filter(item => item.feitos < item.total);
  return (porFazer.find(item => item.feitos > 0) ?? porFazer.find(item => item.periodo === agora) ?? porFazer.find(item => !item.periodo) ?? porFazer[0] ?? hoje[0])?.id;
}

/** O próximo passo por fazer: o seguinte na ordem e, se não houver, o que ficou para trás. */
export function proximoPasso(passos: readonly { id: string; feito: boolean }[], depoisDe?: string): string | undefined {
  const onde = passos.findIndex(passo => passo.id === depoisDe);
  return (passos.slice(onde + 1).find(passo => !passo.feito) ?? passos.find(passo => !passo.feito && passo.id !== depoisDe))?.id;
}

/** O próximo valor dos minutos de um passo: de um em um até 10, depois de cinco em cinco. */
export const mudarMinutos = (minutos: number, para: 1 | -1): number => Math.min(240, Math.max(0, para > 0 ? minutos < 10 ? minutos + 1 : Math.floor(minutos / 5) * 5 + 5 : minutos <= 10 ? minutos - 1 : Math.ceil(minutos / 5) * 5 - 5));
