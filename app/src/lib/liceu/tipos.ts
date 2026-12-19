/**
 * Módulo Liceu (ADR-018; Matheus, 16/12/2026): Curso → Período → Disciplina → aulas, provas e tarefas.
 * `liceuItens` guarda o que a pessoa cadastra (uma linha cada, `study_items`); `liceuRegistros`, o que acontece e
 * cresce com o tempo (aulas marcadas e minutos de estudo, `study_records`). Puro: sem loja, armazenamento ou rede.
 */
import type { ResonanceBonus } from '@/types';
import type { Documento, HoraComplementar, Marco } from './formacao';

export const AREA_ESTUDOS = 'area-estudos';
export const SUBAREA_ESCOLA = 'sub-estudos-escola';
export const SUBAREA_TECNICO = 'sub-estudos-tecnico';

export type TipoDeCurso = 'escola' | 'tecnico' | 'graduacao' | 'especializacao' | 'mestrado' | 'livre' | 'video' | 'idiomas' | 'preparatorio';
export interface InfoDoTipo {
  id: TipoDeCurso; nome: string; subarea: string;
  /** Nome do período ("Semestre"), ou `null` quando o tipo não costuma ter. */
  periodo: string | null;
  /** O que o tipo costuma ter, como dica no cadastro. */
  dica: string;
  /** Sugere lista de videoaulas em vez de grade com horário. */
  video?: boolean;
}
export const TIPOS: readonly InfoDoTipo[] = [
  { id: 'escola', nome: 'Escola', subarea: SUBAREA_ESCOLA, periodo: 'Ano', dica: 'Anos, com bimestres ou trimestres' },
  { id: 'tecnico', nome: 'Técnico', subarea: SUBAREA_TECNICO, periodo: 'Módulo', dica: 'Módulos ou semestres' },
  { id: 'graduacao', nome: 'Graduação ou tecnólogo', subarea: 'sub-estudos-faculdade', periodo: 'Semestre', dica: 'Semestres ou anos' },
  { id: 'especializacao', nome: 'Especialização ou MBA', subarea: 'sub-estudos-pos-graduacao', periodo: 'Módulo', dica: 'Módulos e trabalho final' },
  { id: 'mestrado', nome: 'Mestrado ou doutorado', subarea: 'sub-estudos-pos-graduacao', periodo: 'Período', dica: 'Créditos e marcos' },
  { id: 'livre', nome: 'Curso livre', subarea: 'sub-estudos-cursos', periodo: null, dica: 'Aulas ou porcentagem' },
  { id: 'video', nome: 'Vídeo ou online gravado', subarea: 'sub-estudos-cursos', periodo: null, dica: 'Módulos e aulas, sem horário', video: true },
  { id: 'idiomas', nome: 'Escola de idiomas', subarea: 'sub-estudos-cursos', periodo: 'Nível', dica: 'Níveis; pode ligar ao módulo Idiomas' },
  { id: 'preparatorio', nome: 'Preparatório (ENEM, concurso)', subarea: 'sub-estudos-cursos', periodo: null, dica: 'Conteúdos do edital' },
];
export const tipoDe = (id: string): InfoDoTipo => TIPOS.find(item => item.id === id) ?? TIPOS[5];
/** Como o curso chama os períodos: o nome que a pessoa escolheu ou o do tipo. */
export const periodoDoCurso = (curso: Pick<Curso, 'tipo' | 'nomeDoPeriodo'>): string | null => curso.nomeDoPeriodo ?? tipoDe(curso.tipo).periodo;

export const MODALIDADES = [
  { id: 'presencial', nome: 'Presencial' }, { id: 'ao-vivo', nome: 'Online ao vivo' }, { id: 'gravado', nome: 'Gravado' }, { id: 'hibrido', nome: 'Híbrido' },
] as const;
export type Modalidade = typeof MODALIDADES[number]['id'];

export const SITUACOES_DO_CURSO = [
  { id: 'pretendo', nome: 'Pretendo' }, { id: 'cursando', nome: 'Cursando' }, { id: 'trancado', nome: 'Trancado' },
  { id: 'concluido', nome: 'Concluído' }, { id: 'interrompido', nome: 'Interrompido' },
] as const;
export type SituacaoDoCurso = typeof SITUACOES_DO_CURSO[number]['id'];

export const SITUACOES_DA_DISCIPLINA = [
  { id: 'pretendo', nome: 'A cursar' }, { id: 'cursando', nome: 'Cursando' }, { id: 'concluida', nome: 'Concluída' }, { id: 'reprovada', nome: 'Reprovada' },
] as const;
export type SituacaoDaDisciplina = typeof SITUACOES_DA_DISCIPLINA[number]['id'];

export type Esforco = 1 | 2 | 3 | 4 | 5;

export interface Curso {
  id: string; kind: 'curso'; nome: string; tipo: TipoDeCurso; instituicao?: string; modalidade: Modalidade; situacao: SituacaoDoCurso;
  inicio?: string; previsao?: string; esforco: Esforco; /** Cidade, para os feriados estaduais e municipais. */ cidade?: { ibge: string; uf: string; nome: string };
  /** O que foi cursado antes do cadastro: só resumo, não paga nada. */ resumoAnterior?: string;
  /** Dia do cadastro: nada antes dele pontua. */ cadastro: string;
  /** Cadastrado já concluído: nunca paga a conclusão. */ cadastradoConcluido?: boolean;
  /** Fundação da Terra ao concluir, paga uma vez. */ bonus?: ResonanceBonus; bonusPago?: string;
  /** Regras de aprovação (fase 2); sem dizer: nota até 10, média 7, recuperação pela média 5 e frequência de 75%. */
  notaMaxima?: number; mediaMinima?: number; recuperacao?: 'media' | 'substitui'; mediaAposRecuperacao?: number; frequenciaMinima?: number;
  /** Formação (fase 4). */
  marcos?: Marco[]; horas?: HoraComplementar[]; horasExigidas?: number; documentos?: Documento[]; orientador?: string;
  /** Ligações: um item do Cofre (mensalidade) e um trabalho do Ofício (estágio). */
  mensalidadeId?: string; estagioId?: string;
  /** O título que o curso dá (19/12/2026): o grau e o texto, que a pessoa escolhe ou escreve ("Bacharel em Geografia"). Não paga. */
  grau?: import('./estrutura').Grau; titulo?: string;
  /** Dia da conclusão: informado ao cadastrar um curso já feito, ou o dia em que se tocou em "Concluir curso". */
  conclusao?: string;
  /** Como o curso se divide, quando a pessoa troca o padrão do tipo ("Ano" numa graduação anual). */
  nomeDoPeriodo?: string;
}
export interface Periodo { id: string; kind: 'periodo'; paiId: string; nome: string; ordem: number; inicio?: string; fim?: string }
export interface Disciplina {
  id: string; kind: 'disciplina'; paiId: string; cursoId: string; nome: string; areaTema: string; esforco?: Esforco; situacao: SituacaoDaDisciplina;
  tentativaDe?: string; aproveitadaDe?: string; idiomaId?: string;
  /** Uma arte do Ateliê (ADR-022): a aula paga aqui, dividida 70% Fogo › Arte e 30% Estudos; a sessão de estudo e prática paga no Ateliê. */ arteId?: string;
  /** A disciplina única de um curso curto: existe, mas a tela não mostra. */ oculta?: boolean;
  mediaMinima?: number; limiteDeFaltas?: number; /** Faltas de antes do cadastro, só para a conta do limite. */ faltasAntes?: number;
  motivoDaReprovacao?: 'nota' | 'falta';
  /** Ids de livros da Biblioteca (bibliografia). */ livros?: string[];
  /** Da matriz curricular (19/12/2026), só para mostrar: carga horária em horas e se é optativa. */
  cargaHoraria?: number; optativa?: boolean;
}
export interface Horario { id: string; kind: 'horario'; paiId: string; diaDaSemana: number; inicio: string; fim: string; sala?: string; de?: string; ate?: string }
/** Um intervalo do calendário. Só o "evento" (matrícula, semana de provas) mantém as aulas; sem `tipo`, é recesso. */
export interface Recesso { id: string; kind: 'recesso'; paiId: string; de: string; ate: string; nome: string; tipo?: 'recesso' | 'ferias' | 'sem-aula' | 'evento' }
export interface Licao { id: string; kind: 'licao'; paiId: string; titulo: string; ordem: number; assistidaEm?: string }
export type EstadoDoConteudo = 'nao-vi' | 'estudando' | 'domino' | 'revisar';
/** Um tópico da disciplina. `proxima` só existe no que está na revisão espaçada. */
export interface Conteudo { id: string; kind: 'conteudo'; paiId: string; titulo: string; ordem: number; estado: EstadoDoConteudo; caixa?: number; proxima?: string }
/** Uma anotação da disciplina; com `horarioId`, é a daquela aula. */
export interface Anotacao { id: string; kind: 'anotacao'; paiId: string; dia: string; texto: string; horarioId?: string }
export type ItemDoLiceu = Curso | Periodo | Disciplina | Horario | Recesso | Licao | Conteudo | Anotacao;

export type Marca = 'fui' | 'faltei' | 'nao_teve';
/** Uma aula marcada. Área, esforço e minutos são os do momento da marcação: não se recalculam depois. */
export interface RegistroDeAula {
  id: string; kind: 'aula'; paiId: string; cursoId: string; horarioId: string; dia: string; marca: Marca; minutos: number;
  areaTema: string; subarea: string; esforco: Esforco; conteudo?: string;
  /** A subárea de Fogo da arte ligada no momento da marcação: com ela a divisão inverte. */ arteSub?: string;
}
/** Minutos estudados num dia. Sem `paiId`, é estudo sem disciplina dita (fica em Estudos). */
export interface RegistroDeEstudo { id: string; kind: 'estudo'; paiId?: string; cursoId?: string; dia: string; minutos: number; areaTema?: string; subarea?: string }
export type RegistroDoLiceu = RegistroDeAula | RegistroDeEstudo;

export const cursosDe = (itens: readonly ItemDoLiceu[]) => itens.filter((item): item is Curso => item.kind === 'curso');
export const periodosDe = (itens: readonly ItemDoLiceu[], cursoId: string) => itens.filter((item): item is Periodo => item.kind === 'periodo' && item.paiId === cursoId).sort((a, b) => a.ordem - b.ordem);
export const disciplinasDe = (itens: readonly ItemDoLiceu[], cursoId: string) => itens.filter((item): item is Disciplina => item.kind === 'disciplina' && item.cursoId === cursoId);
export const horariosDe = (itens: readonly ItemDoLiceu[], disciplinaId: string) => itens.filter((item): item is Horario => item.kind === 'horario' && item.paiId === disciplinaId)
  .sort((a, b) => a.diaDaSemana - b.diaDaSemana || a.inicio.localeCompare(b.inicio));

/** Progresso do curso: videoaulas assistidas, quando há lista; senão, disciplinas concluídas. `null` quando não há o que contar. */
export function progressoDoCurso(itens: readonly ItemDoLiceu[], curso: Curso): { feito: number; total: number; parte: number } | null {
  if (curso.situacao === 'concluido') return { feito: 1, total: 1, parte: 100 };
  const todas = disciplinasDe(itens, curso.id);
  const ids = new Set(todas.map(item => item.id));
  const licoes = itens.filter((item): item is Licao => item.kind === 'licao' && ids.has(item.paiId));
  const montar = (feito: number, total: number) => ({ feito, total, parte: Math.round(feito / total * 100) });
  if (licoes.length) return montar(licoes.filter(item => item.assistidaEm).length, licoes.length);
  // Uma disciplina refeita conta uma vez: a reprovada sai quando há a nova tentativa.
  const refeitas = new Set(todas.map(item => item.tentativaDe).filter(Boolean));
  // A optativa da lista à parte só conta depois que a pessoa a escolhe (cursando ou feita).
  const contam = todas.filter(item => !item.oculta && !refeitas.has(item.id) && !(item.optativa && item.situacao === 'pretendo'));
  if (contam.length) return montar(contam.filter(item => item.situacao === 'concluida').length, contam.length);
  // Sem disciplinas para contar (preparatório, curso curto): os conteúdos dominados.
  const conteudos = itens.filter((item): item is Conteudo => item.kind === 'conteudo' && ids.has(item.paiId));
  return conteudos.length ? montar(conteudos.filter(item => item.estado === 'domino').length, conteudos.length) : null;
}

/** A área do tema sugerida pelo nome da disciplina; a pessoa sempre pode trocar. */
const SUGESTOES: ReadonlyArray<readonly [RegExp, string]> = [
  [/anatom|fisiolog|biolog|enferm|medic|farmac|fisioter|odonto|patolog/, 'area-saude-fisica'],
  [/nutri|aliment/, 'area-nutricao'],
  [/psicolog|psiquiat|terapia/, 'area-emocoes'],
  [/teolog|filosofia da religi|espiritual/, 'area-espiritualidade'],
  [/sociolog|servi[cç]o social|pedagog|did[aá]tic/, 'area-comunidade'],
  [/gest[aã]o|administra|marketing|lideran/, 'area-carreira'],
  [/empreend/, 'area-empreendedorismo'],
  [/arte|desenho|m[uú]sica|design|teatro|dan[cç]a/, 'area-arte'],
  [/contab|finan|econom/, 'area-financas'],
  [/arquitet|constru|agronom|ambient/, 'area-casa'],
];
export const temaSugerido = (nome: string): string => SUGESTOES.find(([padrao]) => padrao.test(nome.toLowerCase()))?.[1] ?? AREA_ESTUDOS;
