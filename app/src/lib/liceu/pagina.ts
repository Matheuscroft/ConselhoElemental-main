/**
 * O que a página de um curso mostra primeiro (ADR-018): o período em que a pessoa está, a grade da semana, a próxima aula e
 * as disciplinas que aceitam estudo. Só leitura: nada aqui grava nem dá ponto. Puro.
 */
import { aulasDoDia, type AulaDoDia } from './grade';
import type { SituacaoDoPeriodo } from './estrutura';
import { cursosDe, disciplinasDe, type Curso, type Disciplina, type Horario, type ItemDoLiceu, type Periodo } from './tipos';

export const diasEntre = (de: string, ate: string) => Math.round((new Date(`${ate}T12:00:00Z`).getTime() - new Date(`${de}T12:00:00Z`).getTime()) / 86400000);
const somarDias = (dia: string, soma: number) => new Date(new Date(`${dia}T12:00:00Z`).getTime() + soma * 86400000).toISOString().slice(0, 10);

/**
 * O período que abre a página: aquele em que hoje cai; sem datas, o que tem disciplina em curso; nas férias, o próximo; com
 * tudo feito, o último. `null` num curso sem períodos.
 */
export function periodoEmFoco(trilha: readonly { periodo: Periodo; situacao: SituacaoDoPeriodo }[], hoje: string): Periodo | null {
  const atuais = trilha.filter(item => item.situacao === 'atual');
  const noDia = atuais.find(({ periodo }) => !!periodo.inicio && periodo.inicio <= hoje && (!periodo.fim || hoje <= periodo.fim));
  return (noDia ?? atuais[0] ?? trilha.find(item => item.situacao === 'futuro') ?? trilha.at(-1))?.periodo ?? null;
}

/** "Faltam 60 dias", "Termina hoje", "Começa em 12 dias": onde a pessoa está no período. Vazio sem as datas. */
export function tempoDoPeriodo(periodo: Pick<Periodo, 'inicio' | 'fim'>, hoje: string): string {
  const conta = (dias: number) => `${dias} ${dias === 1 ? 'dia' : 'dias'}`;
  if (periodo.inicio && hoje < periodo.inicio) return `Começa em ${conta(diasEntre(hoje, periodo.inicio))}`;
  if (!periodo.fim) return '';
  const faltam = diasEntre(hoje, periodo.fim);
  return faltam < 0 ? 'Já terminou' : faltam === 0 ? 'Termina hoje' : `${faltam === 1 ? 'Falta' : 'Faltam'} ${conta(faltam)}`;
}

const LIGACOES = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'a', 'o', 'à', 'ao', 'em', 'para', 'com', 'introdução']);
/**
 * O nome curto que cabe numa casa da grade: a primeira palavra que diz algo, com o número quando há ("Cálculo II"). Duas
 * disciplinas nunca ficam com o mesmo: a que repetiria leva mais uma palavra e, no limite, o nome inteiro.
 */
export function nomesCurtos(disciplinas: readonly Pick<Disciplina, 'id' | 'nome'>[]): Map<string, string> {
  const curto = (nome: string, quantas: number) => {
    const palavras = nome.trim().split(/\s+/), uteis = palavras.filter(palavra => !LIGACOES.has(palavra.toLowerCase()));
    const base = (uteis.length ? uteis : palavras).slice(0, quantas), ultima = palavras.at(-1)!;
    return [...base, ...(/^([IVX]+|\d+)$/.test(ultima) && !base.includes(ultima) ? [ultima] : [])].join(' ');
  };
  const contar = (nomes: readonly string[]) => nomes.reduce((conta, nome) => conta.set(nome, (conta.get(nome) ?? 0) + 1), new Map<string, number>());
  const um = disciplinas.map(item => curto(item.nome, 1)), vezesUm = contar(um);
  const dois = disciplinas.map((item, i) => vezesUm.get(um[i])! > 1 ? curto(item.nome, 2) : um[i]), vezesDois = contar(dois);
  return new Map(disciplinas.map((item, i) => [item.id, vezesDois.get(dois[i])! > 1 ? item.nome : dois[i]]));
}

export interface Grade { /** 1 a 6 e 0: a semana começa na segunda. */ dias: number[]; linhas: { inicio: string; casas: { horario: Horario; disciplina: Disciplina }[][] }[] }
/** A grade que vale hoje, como a da secretaria: uma linha por hora de começo, uma coluna por dia. Sábado e domingo só com aula. `null` sem nenhuma. */
export function gradeDaSemana(itens: readonly ItemDoLiceu[], cursoId: string, hoje: string): Grade | null {
  const porId = new Map(disciplinasDe(itens, cursoId).filter(item => item.situacao === 'cursando').map(item => [item.id, item]));
  const aulas = itens.flatMap(item => {
    const disciplina = item.kind === 'horario' && !(item.ate && item.ate < hoje) ? porId.get(item.paiId) : undefined;
    return disciplina ? [{ horario: item as Horario, disciplina }] : [];
  });
  if (!aulas.length) return null;
  const dias = [1, 2, 3, 4, 5, 6, 0].filter(dia => (dia >= 1 && dia <= 5) || aulas.some(aula => aula.horario.diaDaSemana === dia));
  const inicios = [...new Set(aulas.map(aula => aula.horario.inicio))].sort();
  return { dias, linhas: inicios.map(inicio => ({ inicio, casas: dias.map(dia => aulas.filter(aula => aula.horario.inicio === inicio && aula.horario.diaDaSemana === dia).sort((a, b) => a.disciplina.nome.localeCompare(b.disciplina.nome))) })) };
}

/** A próxima aula do curso, contando recesso, feriado e as datas do período; a que já começou ainda vale até o fim dela. Olha 60 dias. */
export function proximaAula(itens: readonly ItemDoLiceu[], cursoId: string, hoje: string, agora: string): { aula: AulaDoDia; dias: number; acontecendo: boolean } | null {
  for (let dias = 0; dias <= 60; dias++) {
    const aula = aulasDoDia(itens, somarDias(hoje, dias)).find(item => item.curso.id === cursoId
      && (dias > 0 || item.horario.fim > agora || item.horario.fim <= item.horario.inicio));
    if (aula) return { aula, dias, acontecendo: dias === 0 && aula.horario.inicio <= agora };
  }
  return null;
}

/** As disciplinas em que dá para registrar estudo aqui: as ligadas a um idioma ou a uma arte registram no módulo delas. */
export function disciplinasDeEstudo(itens: readonly ItemDoLiceu[], cursoId?: string): { curso: Curso; disciplinas: Disciplina[] }[] {
  return cursosDe(itens).filter(curso => curso.situacao === 'cursando' && (!cursoId || curso.id === cursoId))
    .map(curso => ({ curso, disciplinas: disciplinasDe(itens, curso.id).filter(item => item.situacao === 'cursando' && !item.idiomaId && !item.arteId) }))
    .filter(grupo => grupo.disciplinas.length);
}
