/**
 * A grade do Liceu (ADR-018): quais aulas há num dia. A grade é cadastrada uma vez; recesso, férias e feriado
 * (os do Ofício) tiram as aulas do dia. Só cursos e disciplinas "cursando" têm aula. Puro.
 */
import { feriadoDoDia } from '../oficio/feriados';
import { feriadoLocalDoDia } from '../oficio/feriados-locais';
import type { Curso, Disciplina, Horario, ItemDoLiceu, Recesso, RegistroDoLiceu, RegistroDeAula } from './tipos';

export interface AulaDoDia {
  /** O id do registro dessa aula nesse dia: o mesmo em todos os aparelhos. */
  id: string;
  dia: string;
  horario: Horario;
  disciplina: Disciplina;
  curso: Curso;
  minutos: number;
}

export const idDaAula = (horarioId: string, dia: string) => `aula:${horarioId}:${dia}`;
const emMinutos = (hora: string) => { const [h, m] = hora.split(':').map(Number); return h * 60 + m; };
/** Duração da aula; a que passa da meia-noite conta no dia em que começa. */
export const minutosDoHorario = (inicio: string, fim: string) => { const total = emMinutos(fim) - emMinutos(inicio); return total < 0 ? total + 1440 : total; };
export const horaValida = (hora: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(hora);

const diaDaSemana = (dia: string) => { const [y, m, d] = dia.split('-').map(Number); return new Date(y, m - 1, d, 12).getDay(); };

/** Por que um curso não tem aula no dia: feriado ou recesso; `null` quando tem. */
export function semAulaEm(itens: readonly ItemDoLiceu[], curso: Curso, dia: string): string | null {
  const recesso = itens.find((item): item is Recesso => item.kind === 'recesso' && item.paiId === curso.id && item.tipo !== 'evento' && item.de <= dia && dia <= item.ate);
  if (recesso) return recesso.nome || 'Recesso';
  const feriado = feriadoDoDia(dia) ?? feriadoLocalDoDia(curso.cidade?.ibge, dia);
  return feriado ? `Feriado: ${feriado.nome}` : null;
}

/** As aulas de um dia, em ordem de horário. */
export function aulasDoDia(itens: readonly ItemDoLiceu[], dia: string): AulaDoDia[] {
  const porId = new Map(itens.map(item => [item.id, item] as const));
  const semana = diaDaSemana(dia);
  const aulas: AulaDoDia[] = [];
  for (const horario of itens) {
    if (horario.kind !== 'horario' || horario.diaDaSemana !== semana || (horario.de && dia < horario.de) || (horario.ate && dia > horario.ate)) continue;
    const disciplina = porId.get(horario.paiId);
    if (disciplina?.kind !== 'disciplina' || disciplina.situacao !== 'cursando') continue;
    const curso = porId.get(disciplina.cursoId);
    if (curso?.kind !== 'curso' || curso.situacao !== 'cursando' || (curso.inicio && dia < curso.inicio) || semAulaEm(itens, curso, dia)) continue;
    // Período com datas: só há aula entre o começo e o fim dele.
    const periodo = porId.get(disciplina.paiId);
    if (periodo?.kind === 'periodo' && ((periodo.inicio && dia < periodo.inicio) || (periodo.fim && dia > periodo.fim))) continue;
    aulas.push({ id: idDaAula(horario.id, dia), dia, horario, disciplina, curso, minutos: minutosDoHorario(horario.inicio, horario.fim) });
  }
  return aulas.sort((a, b) => a.horario.inicio.localeCompare(b.horario.inicio) || a.disciplina.nome.localeCompare(b.disciplina.nome));
}

export const aulasRegistradas = (registros: readonly RegistroDoLiceu[], dia: string) => registros.filter((item): item is RegistroDeAula => item.kind === 'aula' && item.dia === dia);

/**
 * "Não teve" em todas as aulas do dia tira o dia da conta dos marcos: há aulas marcadas, todas "não teve", e nenhuma
 * aula da grade ficou sem marca.
 */
export function diaSemAula(itens: readonly ItemDoLiceu[], registros: readonly RegistroDoLiceu[], dia: string): boolean {
  const marcadas = aulasRegistradas(registros, dia);
  if (!marcadas.length || marcadas.some(item => item.marca !== 'nao_teve')) return false;
  const ids = new Set(marcadas.map(item => item.id));
  return aulasDoDia(itens, dia).every(aula => ids.has(aula.id));
}

/** Os dias da semana com alguma aula, para a agenda do ciclo. */
export const diasComAula = (itens: readonly ItemDoLiceu[]) => [...new Set(itens.flatMap(item => item.kind === 'horario' ? [item.diaDaSemana] : []))].sort();
