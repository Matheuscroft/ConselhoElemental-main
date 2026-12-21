/**
 * Recados do Liceu (ADR-023): avaliações nos próximos dias, a avaliação feita sem nota, faltas perto do limite, média abaixo da
 * aprovação, a aula de hoje sem marcar, os tópicos para revisar e o período que acaba sem o próximo cadastrado. Nunca a nota. Só
 * cursos em andamento. Só lê as regras do módulo (boletim, faltas, grade, revisão); não pontua. Puro.
 */
import { paraRevisar } from '@/lib/liceu/conteudos';
import { aulasDoDia } from '@/lib/liceu/grade';
import { boletim, faltasDe, regrasDe, type Avaliacao } from '@/lib/liceu/notas';
import type { Curso, Disciplina, Periodo } from '@/lib/liceu/tipos';
import { diaDoEncargo } from '@/lib/temporal/dia-do-encargo';
import type { Task } from '@/types';
import type { Recado } from '../tipos';
import { chaveDoDia, diasEntre, nomesCurtos, quando, somarDias, type FonteDeRecados } from './comum';

export const AVALIACAO_DIAS = 3;
export const SEM_NOTA_DIAS = 60;
export const FALTAS_DE_FOLGA = 2;
export const PERIODO_ACABA_DIAS = 14;
/** A aula entra em "sem marcar" este tanto depois do fim. */
export const AULA_MARCAR_MIN = 30;

const LICEU = { rotulo: 'Abrir o Liceu', rota: '/liceu' };
const AVALIADAS = new Set(['prova', 'trabalho', 'recuperacao']);
const UMA: Record<string, string> = { prova: 'Uma prova', trabalho: 'Um trabalho', recuperacao: 'Uma recuperação' };
const minutosDe = (hora: string) => { const [h, m] = hora.split(':').map(Number); return h * 60 + m; };

export const recadosDoLiceu: FonteDeRecados = (estado, agora, { nomes }) => {
  const itens = estado.liceuItens ?? [], registros = estado.liceuRegistros ?? [];
  const cursos = new Map(itens.filter((item): item is Curso => item.kind === 'curso' && item.situacao === 'cursando').map(curso => [curso.id, curso]));
  if (!cursos.size) return [];
  const hoje = chaveDoDia(agora), recados: Recado[] = [];
  const disciplinas = itens.filter((item): item is Disciplina => item.kind === 'disciplina' && item.situacao === 'cursando' && cursos.has(item.cursoId));
  const porId = new Map(disciplinas.map(item => [item.id, item]));
  const doLiceu = estado.tasks.filter((task): task is Task & { liceu: NonNullable<Task['liceu']> } =>
    task.sourceModule === 'modulo_liceu' && !!task.liceu && !!task.sourceRefId && porId.has(task.sourceRefId));

  // Avaliações nos próximos 3 dias.
  const vindo = doLiceu.flatMap(task => {
    const dia = diaDoEncargo(task);
    return !task.isCompleted && AVALIADAS.has(task.liceu.tipo) && dia && dia >= hoje && diasEntre(hoje, dia) <= AVALIACAO_DIAS ? [{ task, dia }] : [];
  }).sort((a, b) => a.dia.localeCompare(b.dia));
  if (vindo.length) {
    const [primeira] = vindo, dias = diasEntre(hoje, primeira.dia);
    recados.push({
      id: `liceu:avaliacao:${vindo.map(item => `${item.task.id}@${item.dia}`).join(',')}`, modulo: 'liceu', tipo: 'atencao', peso: 50 - dias * 5,
      titulo: vindo.length === 1 ? `${nomes ? primeira.task.title : UMA[primeira.task.liceu.tipo]} ${quando(dias)}` : `${vindo.length} avaliações nos próximos dias`,
      apoio: vindo.length > 1 && nomes ? nomesCurtos(vindo.map(item => item.task.title)) : 'Que tal revisar hoje?',
      acao: LICEU, dispensar: { ate: somarDias(primeira.dia, 1) }, maisTarde: { horas: 4 },
    });
  }

  // A avaliação que já passou e ainda não tem nota.
  const semNota = doLiceu.filter(task => {
    const dia = diaDoEncargo(task);
    return AVALIADAS.has(task.liceu.tipo) && task.liceu.nota === undefined && !!dia && dia < hoje && diasEntre(dia, hoje) <= SEM_NOTA_DIAS;
  });
  if (semNota.length) recados.push({
    id: `liceu:sem-nota:${semNota.map(task => task.id).join(',')}`, modulo: 'liceu', tipo: 'atencao', peso: 15,
    titulo: semNota.length === 1 ? (nomes ? `${semNota[0].title}: nota ainda não lançada` : 'Uma avaliação feita sem nota lançada') : `${semNota.length} avaliações feitas sem nota lançada`,
    acao: LICEU, dispensar: { dias: 3 }, maisTarde: { dias: 1 },
  });

  for (const disciplina of disciplinas) {
    const curso = cursos.get(disciplina.cursoId)!;
    const { faltas, limite, restam } = faltasDe(itens, registros, curso, disciplina);
    if (limite !== null && limite > 0 && restam !== null && restam <= FALTAS_DE_FOLGA) recados.push({
      id: `liceu:faltas:${disciplina.id}:${faltas}`, modulo: 'liceu', tipo: 'atencao', peso: 40,
      titulo: nomes
        ? `${disciplina.nome}: ${restam <= 0 ? 'no limite de faltas' : `${restam} ${restam === 1 ? 'falta' : 'faltas'} de folga`}`
        : restam <= 0 ? 'Uma disciplina chegou ao limite de faltas' : 'Faltas perto do limite em uma disciplina',
      acao: LICEU, dispensar: { dias: 7 }, maisTarde: { dias: 1 },
    });

    const avaliacoes: Avaliacao[] = doLiceu.filter(task => task.sourceRefId === disciplina.id).map(task => task.liceu);
    // Com avaliações por lançar, a média que já existe é parcial: abaixo do mínimo ela também avisa, dizendo que é parcial.
    const regras = regrasDe(curso, disciplina), { situacao, media } = boletim(avaliacoes, regras);
    const parcial = situacao === 'em-curso' && media !== null && media < regras.mediaMinima;
    if (situacao === 'abaixo' || situacao === 'recuperacao' || parcial) recados.push({
      id: `liceu:media:${disciplina.id}:${avaliacoes.filter(item => item.nota !== undefined).length}`, modulo: 'liceu', tipo: 'atencao', peso: 30,
      titulo: nomes ? `${disciplina.nome}: média${parcial ? ' parcial' : ''} abaixo da aprovação` : `Uma média${parcial ? ' parcial' : ''} está abaixo da aprovação`,
      apoio: situacao === 'recuperacao' ? 'A recuperação ainda pode fechar' : 'Veja o que falta no Desempenho',
      acao: LICEU, dispensar: { dias: 14 }, maisTarde: { dias: 1 },
    });
  }

  // A aula de hoje que já acabou e não foi marcada.
  const marcadas = new Set(registros.filter(item => item.kind === 'aula' && item.dia === hoje).map(item => item.id));
  const minutoAgora = agora.getHours() * 60 + agora.getMinutes();
  const semMarcar = aulasDoDia(itens, hoje).filter(aula => porId.has(aula.horario.paiId) && !marcadas.has(aula.id) && minutoAgora >= minutosDe(aula.horario.fim) + AULA_MARCAR_MIN);
  if (semMarcar.length) recados.push({
    id: `liceu:aulas:${hoje}:${semMarcar.map(aula => aula.id).join(',')}`, modulo: 'liceu', tipo: 'convite', peso: 20,
    titulo: semMarcar.length === 1 ? (nomes ? `${porId.get(semMarcar[0].horario.paiId)!.nome}: aula de hoje sem marcar` : 'Aula de hoje sem marcar') : `${semMarcar.length} aulas de hoje sem marcar`,
    apoio: 'Fui, faltei ou não teve', acao: { rotulo: 'Marcar', rota: '/liceu' }, dispensar: { dias: 1 }, maisTarde: { horas: 2 },
  });

  const revisar = paraRevisar(itens, new Set(porId.keys()), hoje);
  if (revisar.length) recados.push({
    id: `liceu:revisar:${hoje}`, modulo: 'liceu', tipo: 'convite', peso: 10,
    titulo: revisar.length === 1 ? 'Um tópico para revisar hoje' : `${revisar.length} tópicos para revisar hoje`,
    acao: LICEU, dispensar: { dias: 1 }, maisTarde: { horas: 3 },
  });

  // O período que acaba em duas semanas, sem o seguinte cadastrado.
  const periodos = itens.filter((item): item is Periodo => item.kind === 'periodo' && cursos.has(item.paiId));
  for (const periodo of periodos) {
    if (!periodo.fim) continue;
    const restam = diasEntre(hoje, periodo.fim);
    const temSeguinte = periodos.some(outro => outro.paiId === periodo.paiId && (outro.ordem > periodo.ordem || (!!outro.inicio && outro.inicio > periodo.fim!)));
    if (restam >= 0 && restam <= PERIODO_ACABA_DIAS && !temSeguinte) recados.push({
      id: `liceu:periodo:${periodo.id}`, modulo: 'liceu', tipo: 'convite', peso: 8,
      titulo: `${nomes ? periodo.nome : 'O período'} acaba ${quando(restam)}`, apoio: 'Cadastrar o próximo?',
      acao: LICEU, dispensar: { ate: somarDias(periodo.fim, 1) }, maisTarde: { dias: 2 },
    });
  }
  return recados;
};
