/**
 * Notas, faltas e calendário do Liceu (ADR-018, fase 2). Nada aqui dá ponto: é acompanhamento. A nota, o peso e a
 * etapa moram no encargo; as regras de aprovação, no curso (a disciplina pode trocar a média e o limite de faltas). Puro.
 */
import { semAulaEm } from './grade';
import { disciplinasDe, type Curso, type Disciplina, type ItemDoLiceu, type Periodo, type Recesso, type RegistroDoLiceu } from './tipos';
import type { EncargoDoLiceu } from './registros';

export type Recuperacao = 'media' | 'substitui';
export interface Regras { notaMaxima: number; mediaMinima: number; recuperacao: Recuperacao; mediaAposRecuperacao: number; frequenciaMinima: number }

export const regrasDe = (curso: Curso, disciplina?: Disciplina): Regras => {
  const notaMaxima = curso.notaMaxima ?? 10;
  return {
    notaMaxima, mediaMinima: disciplina?.mediaMinima ?? curso.mediaMinima ?? notaMaxima * 0.7,
    recuperacao: curso.recuperacao ?? 'media', mediaAposRecuperacao: curso.mediaAposRecuperacao ?? notaMaxima * 0.5,
    frequenciaMinima: curso.frequenciaMinima ?? 75,
  };
};

export interface Avaliacao { tipo: EncargoDoLiceu['tipo']; peso?: number; nota?: number; etapa?: number }
/** Prova e trabalho valem 1 sem peso dito; tarefa de casa só entra na média com peso. */
export const pesoDe = (item: Avaliacao) => item.tipo === 'recuperacao' ? 0 : item.peso ?? (item.tipo === 'tarefa' ? 0 : 1);

const media = (valores: readonly { nota: number; peso: number }[]) => {
  const peso = valores.reduce((soma, item) => soma + item.peso, 0);
  return peso > 0 ? valores.reduce((soma, item) => soma + item.nota * item.peso, 0) / peso : null;
};

/** Com etapas (bimestres), a média é a das médias de cada etapa; sem etapas, a ponderada. */
function mediaDas(itens: readonly { nota: number; peso: number; etapa?: number }[]): number | null {
  if (!itens.some(item => item.etapa)) return media(itens);
  const etapas = [...new Set(itens.map(item => item.etapa ?? 0))];
  const porEtapa = etapas.map(etapa => media(itens.filter(item => (item.etapa ?? 0) === etapa))).filter((valor): valor is number => valor !== null);
  return porEtapa.length ? porEtapa.reduce((soma, valor) => soma + valor, 0) / porEtapa.length : null;
}

const arredondar = (valor: number) => Math.round(valor * 100) / 100;

export interface Boletim {
  /** Média do que já tem nota; `null` sem nenhuma. */ media: number | null;
  /** Média depois da recuperação, quando ela tem nota. */ final: number | null;
  /** Quantas avaliações com peso ainda estão sem nota. */ semNota: number;
  /** Nota necessária em cada uma que falta, para fechar na média; 0 quando já está garantida, `null` sem pendência. */ precisa: number | null;
  /** O que falta não alcança a média nem com a nota máxima. */ inalcancavel: boolean;
  /** Nota necessária na recuperação, quando tudo tem nota e a média ficou abaixo. */ precisaNaRecuperacao: number | null;
  situacao: 'sem-nota' | 'em-curso' | 'aprovada' | 'recuperacao' | 'abaixo';
}

export function boletim(avaliacoes: readonly Avaliacao[], regras: Regras): Boletim {
  const comPeso = avaliacoes.filter(item => pesoDe(item) > 0).map(item => ({ nota: item.nota, peso: pesoDe(item), etapa: item.etapa }));
  const feitas = comPeso.filter((item): item is { nota: number; peso: number; etapa: number | undefined } => item.nota !== undefined);
  const semNota = comPeso.length - feitas.length;
  const atual = mediaDas(feitas);
  const rec = avaliacoes.find(item => item.tipo === 'recuperacao' && item.nota !== undefined)?.nota;
  const final = atual !== null && rec !== undefined ? regras.recuperacao === 'substitui' ? Math.max(atual, rec) : (atual + rec) / 2 : null;
  let precisa: number | null = null, inalcancavel = false;
  if (semNota) {
    // A média é linear na nota que falta: basta calcular com 0 e com a máxima.
    const com = (nota: number) => mediaDas(comPeso.map(item => ({ ...item, nota: item.nota ?? nota })))!;
    const piso = com(0), teto = com(regras.notaMaxima);
    inalcancavel = arredondar(teto) < regras.mediaMinima;
    precisa = piso >= regras.mediaMinima ? 0 : Math.ceil((regras.mediaMinima - piso) / (teto - piso) * regras.notaMaxima * 100 - 1e-6) / 100;
  }
  const abaixo = !semNota && atual !== null && arredondar(atual) < regras.mediaMinima;
  const precisaNaRecuperacao = abaixo && rec === undefined
    ? arredondar(regras.recuperacao === 'substitui' ? regras.mediaMinima : Math.max(0, regras.mediaAposRecuperacao * 2 - atual!)) : null;
  const situacao = atual === null ? 'sem-nota' : semNota ? 'em-curso' : !abaixo ? 'aprovada'
    : final === null ? 'recuperacao' : arredondar(final) >= (regras.recuperacao === 'substitui' ? regras.mediaMinima : regras.mediaAposRecuperacao) ? 'aprovada' : 'abaixo';
  return { media: atual === null ? null : arredondar(atual), final: final === null ? null : arredondar(final), semNota, precisa, inalcancavel, precisaNaRecuperacao, situacao };
}

const somarDia = (dia: string) => { const [y, m, d] = dia.split('-').map(Number); const data = new Date(Date.UTC(y, m - 1, d + 1)); return data.toISOString().slice(0, 10); };
const semanaDe = (dia: string) => new Date(`${dia}T12:00:00Z`).getUTCDay();

/** O começo e o fim das aulas de uma disciplina: as datas do período, ou as do curso. */
export function janelaDaDisciplina(itens: readonly ItemDoLiceu[], curso: Curso, disciplina: Disciplina): { de?: string; ate?: string } {
  const periodo = itens.find((item): item is Periodo => item.kind === 'periodo' && item.id === disciplina.paiId);
  return { de: periodo?.inicio ?? curso.inicio, ate: periodo?.fim ?? curso.previsao };
}

/** Quantas aulas a grade prevê no período, sem os dias sem aula. `null` sem datas de começo e fim, ou sem grade. */
export function aulasPrevistas(itens: readonly ItemDoLiceu[], registros: readonly RegistroDoLiceu[], curso: Curso, disciplina: Disciplina): number | null {
  const { de, ate } = janelaDaDisciplina(itens, curso, disciplina);
  const horarios = itens.flatMap(item => item.kind === 'horario' && item.paiId === disciplina.id ? [item] : []);
  if (!de || !ate || de > ate || !horarios.length) return null;
  // Horário trocado no meio do período: o antigo conta até o fim dele e o novo, do começo dele.
  const houveTroca = horarios.some(item => item.ate);
  const canceladas = new Set(registros.flatMap(item => item.kind === 'aula' && item.paiId === disciplina.id && item.marca === 'nao_teve' ? [item.id] : []));
  let total = 0;
  for (let dia = de, voltas = 0; dia <= ate && voltas < 2200; dia = somarDia(dia), voltas++) {
    const semana = semanaDe(dia);
    const doDia = horarios.filter(item => item.diaDaSemana === semana && !(item.ate && dia > item.ate) && !(houveTroca && item.de && dia < item.de));
    if (!doDia.length || semAulaEm(itens, curso, dia)) continue;
    total += doDia.filter(item => !canceladas.has(`aula:${item.id}:${dia}`)).length;
  }
  return total;
}

export interface Faltas { faltas: number; limite: number | null; restam: number | null; previstas: number | null }
/** As faltas contam em aulas. O limite é o que a pessoa disser ou, sem isso, o que a frequência mínima permite. */
export function faltasDe(itens: readonly ItemDoLiceu[], registros: readonly RegistroDoLiceu[], curso: Curso, disciplina: Disciplina): Faltas {
  const faltas = registros.filter(item => item.kind === 'aula' && item.paiId === disciplina.id && item.marca === 'faltei').length + (disciplina.faltasAntes ?? 0);
  const previstas = aulasPrevistas(itens, registros, curso, disciplina);
  const limite = disciplina.limiteDeFaltas ?? (previstas === null ? null : Math.floor(previstas * (100 - regrasDe(curso).frequenciaMinima) / 100 + 1e-6));
  return { faltas, limite, restam: limite === null ? null : limite - faltas, previstas };
}

export interface ItemDoCalendario { id: string; de: string; ate: string; nome: string; tipo: 'periodo' | 'recesso' | 'ferias' | 'sem-aula' | 'evento' | 'avaliacao' }
/** O calendário acadêmico do curso: períodos, recessos, férias, dias sem aula, eventos e as datas dos encargos. */
export function calendarioDoCurso(itens: readonly ItemDoLiceu[], cursoId: string, encargos: readonly { id: string; titulo: string; dia: string; disciplinaId: string }[]): ItemDoCalendario[] {
  const disciplinas = new Set(disciplinasDe(itens, cursoId).map(item => item.id));
  return [
    ...itens.flatMap((item): ItemDoCalendario[] => item.kind !== 'periodo' || item.paiId !== cursoId ? [] : [
      ...(item.inicio ? [{ id: `${item.id}:de`, de: item.inicio, ate: item.inicio, nome: `Começa: ${item.nome}`, tipo: 'periodo' as const }] : []),
      ...(item.fim ? [{ id: `${item.id}:ate`, de: item.fim, ate: item.fim, nome: `Termina: ${item.nome}`, tipo: 'periodo' as const }] : []),
    ]),
    ...itens.filter((item): item is Recesso => item.kind === 'recesso' && item.paiId === cursoId).map(item => ({ id: item.id, de: item.de, ate: item.ate, nome: item.nome, tipo: item.tipo ?? 'recesso' as const })),
    ...encargos.filter(item => disciplinas.has(item.disciplinaId)).map(item => ({ id: item.id, de: item.dia, ate: item.dia, nome: item.titulo, tipo: 'avaliacao' as const })),
  ].sort((a, b) => a.de.localeCompare(b.de) || a.nome.localeCompare(b.nome));
}
