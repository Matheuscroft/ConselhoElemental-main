/**
 * Enfermaria (ADR-020). `saudeItens` guarda problemas e profissionais (`health_items`); `saudeRegistros`, os atendimentos,
 * as receitas e as notas (`health_records`). Puro: sem loja, armazenamento ou rede.
 *
 * Dado de saúde: nome de problema, parte do corpo, especialidade e profissional não vão em URL, log nem notificação.
 * O endereço de um registro leva só o id.
 */
import type { ComoAparece } from './corpo-de-cada-um';
import type { EspecialidadeId, EstruturaId, Lado, Local, OrgaoId, ParteId } from './corpo';

export type SituacaoDoProblema = 'ativo' | 'investigando' | 'recuperacao' | 'acompanhando' | 'resolvido';

/** Na ordem em que valem quando vários problemas estão na mesma parte. */
export const SITUACOES: ReadonlyArray<{ id: SituacaoDoProblema; nome: string; explica: string }> = [
  { id: 'ativo', nome: 'Ativo', explica: 'Está acontecendo agora.' },
  { id: 'investigando', nome: 'Investigando', explica: 'Ainda sem nome certo, em exames ou consultas.' },
  { id: 'recuperacao', nome: 'Em recuperação', explica: 'Melhorando, em tratamento ou reabilitação.' },
  { id: 'acompanhando', nome: 'Acompanhando', explica: 'Crônico ou controlado, com cuidado de rotina.' },
  { id: 'resolvido', nome: 'Resolvido', explica: 'Passou. Fica no histórico.' },
];
export const nomeDaSituacao = (id: SituacaoDoProblema) => SITUACOES.find(item => item.id === id)?.nome ?? '';

export interface Problema {
  id: string;
  kind: 'problema';
  /** Como a pessoa chama: "ombro travando", "hérnia de disco". */
  nome: string;
  local: Local;
  /** Outras partes que ele afeta. Na hérnia de disco: a coluna lombar é o local, e a perna, afetada. */
  afeta: Local[];
  situacao: SituacaoDoProblema;
  /** AAAA ou AAAA-MM: só o ano ou o mês, quando a pessoa lembra. */
  desde?: string;
  especialidade?: EspecialidadeId;
  profissionalId?: string;
  /** AAAA-MM-DD, o dia do cadastro. */
  criadoEm: string;
  /** Onde exatamente (fase 3), opcional. */
  estrutura?: EstruturaId;
  /** Tratamento: itens da Botica ligados direto ao problema (além dos que vêm das receitas dele). */
  itensDaBotica?: string[];
  /** Boca (ADR-027): os dentes em que ele está, pelo número. Sem nenhum, é da boca toda. */
  dentes?: number[];
  /** Tratamento: ciclos da pessoa ligados ao problema (o exercício em casa, o alongamento). Pagam como sempre. */
  ciclos?: string[];
}

export interface Profissional {
  id: string;
  kind: 'profissional';
  nome: string;
  especialidade?: EspecialidadeId;
  local?: string;
  telefone?: string;
}

/**
 * O corpo de cada um (fase 3). Um registro por parte, com id previsível (`parte:<parte>` ou `parte:<parte>:<lado>`),
 * para dois aparelhos não criarem dois. `ausente` vale desta parte em diante no membro; `orgaos`, os retirados.
 */
export interface ParteDoCorpo {
  id: string;
  kind: 'parte';
  parte: ParteId;
  lado?: Lado;
  /** Falta desta parte em diante. "sem": o boneco não a desenha; "protese": desenha como prótese. */
  ausente?: ComoAparece;
  /** AAAA ou AAAA-MM */
  desde?: string;
  orgaos?: Array<{ id: OrgaoId; desde?: string }>;
  nota?: string;
}

/** Sem presença, o dente está na boca e não há nada a dizer sobre isso. */
export type PresencaDoDente = 'incluso' | 'leite' | 'ausente';
export type NoLugarDoDente = 'implante' | 'ponte' | 'removivel';
export type MotivoDaFalta = 'extraido' | 'caiu' | 'nunca';
export type TrabalhoNoDente = 'restauracao' | 'canal' | 'coroa' | 'faceta' | 'selante' | 'pino';
export interface FeitoNoDente { tipo: TrabalhoNoDente; /** AAAA, AAAA-MM ou AAAA-MM-DD */ desde?: string; /** A ida em que foi feito. */ atendimentoId?: string }
/** Um dente (ADR-027), com id `dente:<número>`. É um registro `parte` para caber na tabela de hoje; só existe se há algo a dizer. */
export interface Dente {
  id: string;
  kind: 'parte';
  parte: 'boca-dentes';
  dente: number;
  presenca?: PresencaDoDente;
  noLugar?: NoLugarDoDente;
  motivo?: MotivoDaFalta;
  desde?: string;
  feitos?: FeitoNoDente[];
  nota?: string;
}

export type TipoDePlano = 'implante' | 'coroa' | 'canal' | 'extracao' | 'faceta' | 'clareamento' | 'outro';
export type SituacaoDoPlano = 'pensando' | 'indicado' | 'andamento' | 'feito' | 'desisti';
export interface EtapaDoPlano {
  id: string;
  nome: string;
  /** Cirurgia não paga (é um procedimento); a espera não tem ida, só previsão. Sem nada, é uma consulta. */
  como?: 'cirurgia' | 'espera';
  feita?: true;
  /** AAAA-MM, anotada pela pessoa: o app não calcula. */
  previsao?: string;
  /** A ida ao dentista em que ela acontece. */
  atendimentoId?: string;
}
/** O que a pessoa planeja para um ou mais dentes, ou para a boca toda (ADR-027, fase 2). Id `plano:<uuid>`. */
export interface Plano {
  id: string;
  kind: 'parte';
  parte: 'boca-dentes';
  plano: TipoDePlano;
  /** Só no "outro". */
  nome?: string;
  dentes?: number[];
  situacao: SituacaoDoPlano;
  etapas?: EtapaDoPlano[];
  nota?: string;
  /** AAAA-MM-DD */
  criadoEm: string;
  /** AAAA-MM-DD, quando foi feito ou a pessoa desistiu. */
  fechadoEm?: string;
}

/** Feito e desisti saem do mapa e ficam no histórico. */
export const planoAberto = (plano: Pick<Plano, 'situacao'>) => plano.situacao !== 'feito' && plano.situacao !== 'desisti';

export type TipoDeAparelho = 'fixo' | 'alinhador' | 'movel' | 'contencao' | 'placa';
export type ArcadaDoAparelho = 'superior' | 'inferior' | 'ambas';
/** Um estado da boca, e não um problema (ADR-027, fase 2). Id `aparelho:<uuid>`. As datas são AAAA ou AAAA-MM. */
export interface Aparelho {
  id: string;
  kind: 'parte';
  parte: 'boca-dentes';
  aparelho: TipoDeAparelho;
  arcada: ArcadaDoAparelho;
  /** Ainda não pôs: a pessoa cogita, ou o dentista indicou. */
  pretende?: 'pensando' | 'indicado';
  desde?: string;
  previsao?: string;
  /** Quando terminou. */
  ate?: string;
  nota?: string;
}

export type AnguloDoSorriso = 'sorriso' | 'frente' | 'direita' | 'esquerda';
/** Uma foto do sorriso (ADR-027, fase 3). Id `sorriso:<uuid>`. */
export interface FotoDoSorriso {
  id: string;
  kind: 'parte';
  parte: 'boca-dentes';
  sorriso: AnguloDoSorriso;
  /** AAAA-MM-DD, o dia em que foi tirada. */
  dia: string;
  /** No espaço privado `saude` (`arquivo:<conta>/<id>.jpg`). */
  arquivo: string;
  /** Instante do registro, para ordenar no mesmo dia. */
  criada: string;
}

export type ItemDaEnfermaria = Problema | Profissional | ParteDoCorpo | Dente | Plano | Aparelho | FotoDoSorriso;

export type TipoDeAtendimento = 'consulta' | 'retorno' | 'exame' | 'sessao' | 'procedimento' | 'pronto_atendimento';
export const TIPOS_DE_ATENDIMENTO: Record<TipoDeAtendimento, string> = {
  consulta: 'Consulta', retorno: 'Retorno', exame: 'Exame', sessao: 'Sessão', procedimento: 'Procedimento ou cirurgia', pronto_atendimento: 'Pronto atendimento',
};
/**
 * Os que pagam (Matheus, 17/12/2026): entram na rotina como encargo, quando são únicos, ou como ciclo, quando se repetem.
 * Procedimento, cirurgia e pronto atendimento ficam só como registro, para o app não premiar a doença.
 */
export const TIPOS_QUE_PAGAM: ReadonlySet<TipoDeAtendimento> = new Set(['consulta', 'retorno', 'exame', 'sessao']);

/**
 * `a_marcar`: ainda sem dia (um retorno, por exemplo), com prazo opcional. `marcado`: tem dia. Os outros dizem o que houve.
 * Com encargo, quem diz se foi é o encargo: concluído é "Fui".
 */
export type SituacaoDoAtendimento = 'a_marcar' | 'marcado' | 'aconteceu' | 'nao_fui' | 'cancelado';

export interface Atendimento {
  id: string;
  kind: 'atendimento';
  tipo: TipoDeAtendimento;
  situacao: SituacaoDoAtendimento;
  /** O nome que aparece nos Ciclos, nos Encargos e no Temporal. Sem ele, só o tipo ("Consulta"). */
  titulo?: string;
  /** AAAA-MM-DD. No que se repete, o primeiro dia. */
  dia?: string;
  /** HH:MM */
  hora?: string;
  /** Só no que está a marcar: até quando marcar. */
  prazo?: string;
  especialidade?: EspecialidadeId;
  profissionalId?: string;
  local?: string;
  /** Ids dos problemas ligados. */
  problemas: string[];
  /** Boca (ADR-027): os dentes de que esta ida trata. */
  dentes?: number[];
  /** Uma ida ao dentista que já tinha passado quando foi anotada: só histórico, sem encargo nem pontos (Matheus, 22/12/2026). */
  soRegistro?: true;
  /** O que perguntar. */
  perguntas?: string;
  /** O que foi dito. */
  dito?: string;
  /** O encargo do atendimento único que paga. */
  encargoId?: string;
  /**
   * O encargo já existia antes, criado pela pessoa, e foi ligado a este atendimento para não pagar duas vezes (ADR-020).
   * Desligar o atendimento solta o encargo e o devolve como era, em vez de apagá-lo.
   */
  encargoDaPessoa?: true;
  /** Repete: o ciclo dele tem `sourceRefId` igual a este id. Cada dia do ciclo é um atendimento. */
  repete?: boolean;
  /** O atendimento que pediu este retorno. */
  retornoDe?: string;
  /** Exame: qual (sangue, fezes, ultrassom). Fica só dentro da Enfermaria; fora aparece o título. */
  exame?: string;
  /** Exames da mesma ida: o mesmo id em todos. Cada um tem o seu encargo e paga sozinho (aprovado por Matheus em 17/12/2026). */
  ida?: string;
  /** Exame feito: o que veio no resultado, como a pessoa quiser escrever. O app não diz se um valor está bom ou ruim. */
  resultado?: string;
  /** AAAA-MM-DD, o dia em que o resultado saiu. */
  resultadoEm?: string;
  /** Fotos e PDF no espaço privado `saude` (`arquivo:<conta>/<id>.jpg|.pdf`). */
  arquivos?: string[];
}

/**
 * Um dia de um atendimento que se repete em que a pessoa não foi ou a clínica cancelou. "Fui" não precisa de registro:
 * é a conclusão do ciclo naquele dia. O id é `<atendimento>:<dia>`, igual em todos os aparelhos.
 */
export interface DiaDoCiclo {
  id: string;
  kind: 'atendimento';
  de: string;
  dia: string;
  situacao: 'nao_fui' | 'cancelado';
}

export interface Nota {
  id: string;
  kind: 'nota';
  problemaId: string;
  /** AAAA-MM-DD */
  dia: string;
  texto: string;
}

/**
 * O caderno das sessões de um atendimento que se repete. São `nota` para caber na tabela de hoje, sem `problemaId`.
 * Uma anotação por dia, com id `sessao:<atendimento>:<dia>`, igual em todos os aparelhos.
 */
export interface NotaDaSessao {
  id: string;
  kind: 'nota';
  sessaoDe: string;
  /** AAAA-MM-DD */
  dia: string;
  /** O que ficou da sessão. */
  ficou?: string;
  /** O combinado até a próxima. */
  combinado?: string;
  /** A pessoa marcou que fez. Não paga. */
  combinadoFeito?: true;
}
/** Uma coisa para levar à próxima sessão. Um registro por linha, para dois aparelhos não se atropelarem. */
export interface ParaLevar {
  id: string;
  kind: 'nota';
  levarPara: string;
  texto: string;
  /** Instante em que foi escrita, para manter a ordem. */
  criadoEm: string;
  /** AAAA-MM-DD, o dia em que a pessoa marcou que levou. */
  levadoEm?: string;
}

/**
 * Receita (fase 2). O app não lê a receita nem preenche dose: guarda o dia, quem receitou, para quê, a validade, a foto
 * ou o PDF e os itens da Botica que nasceram dela. Apagar a receita não apaga o item, e apagar o item não apaga a receita.
 */
export interface Receita {
  id: string;
  kind: 'receita';
  /** AAAA-MM-DD */
  dia: string;
  /** AAAA-MM-DD: até quando vale. */
  validade?: string;
  profissionalId?: string;
  especialidade?: EspecialidadeId;
  problemas: string[];
  /** Ids dos itens da Botica. */
  itensDaBotica: string[];
  /** Anotação livre. */
  texto?: string;
  arquivos?: string[];
}

/** Uma dose tomada (24/12/2026). O app não tem calendário de vacinação: a próxima dose é a que a pessoa anotar. */
export interface Vacina {
  id: string;
  kind: 'nota';
  vacina: string;
  /** "2ª dose", "reforço". */
  dose?: string;
  /** AAAA-MM-DD */
  dia: string;
  proxima?: string;
  onde?: string;
  lote?: string;
}
/** Ciclo menstrual (ADR-037). São `nota` para caber na tabela de hoje. Só existe para quem ligou. */
export type Fluxo = 'veio' | 'leve' | 'medio' | 'intenso' | 'escape';
export interface AjustesDoCiclo {
  id: string;
  kind: 'nota';
  ciclo: 'ajustes';
  /** Desligar esconde; o que foi anotado fica. */
  ligado: boolean;
  /** De quantos em quantos dias costuma vir, pela pessoa. */
  costume?: number;
  semPrevisao?: true;
}
/** Um dia anotado, com id `ciclo:dia:<AAAA-MM-DD>`, igual em todos os aparelhos. */
export interface DiaMenstrual { id: string; kind: 'nota'; ciclo: 'dia'; dia: string; fluxo?: Fluxo; sintomas?: string[]; nota?: string }
/** Vícios (ADR-041). Também são `nota`, para caber na tabela de hoje. Só existem para quem escolheu acompanhar. */
export type TipoDeVicio = 'cigarro' | 'vape' | 'bebida' | 'redes' | 'apostas' | 'outro';
export type MetaDoVicio = 'observar' | 'diminuir' | 'parar';
/** Um por tipo, com id `vicio:<tipo>`, igual em todos os aparelhos; "outro" pode ter vários. */
export interface AjustesDoVicio {
  id: string;
  kind: 'nota';
  vicio: 'ajustes';
  tipo: TipoDeVicio;
  /** Só em "outro": o nome que a pessoa deu. */
  nome?: string;
  meta: MetaDoVicio;
  /** Por dia, para quem quer diminuir. */
  limite?: number;
  /** Quantos por dia antes, e o preço de um em centavos. Servem só para a conta do dinheiro. */
  costume?: number;
  preco?: number;
  porque?: string;
  /** O que puxa: o que fazer da próxima vez. */
  planos?: Record<string, string>;
  /** AAAA-MM-DD em que começou a acompanhar. */
  desde: string;
  criadoEm: string;
  /** Desligar esconde; o que foi anotado fica. */
  ligado: boolean;
}
/** Um dia anotado, com id `<vício>:<AAAA-MM-DD>`. `quantos` zero é "foi sem"; sem `quantos`, só houve vontade. */
export interface DiaDoVicio { id: string; kind: 'nota'; vicio: 'dia'; de: string; dia: string; quantos?: number; vontades?: number; passaram?: number; puxou?: Record<string, number>; /** Madrugada, manhã, tarde e noite. */ horas?: number[] }
export type RegistroDaEnfermaria = Atendimento | DiaDoCiclo | Nota | NotaDaSessao | ParaLevar | Vacina | AjustesDoCiclo | DiaMenstrual | AjustesDoVicio | DiaDoVicio | Receita;

export const problemasDe = (itens: readonly ItemDaEnfermaria[]) => itens.filter((item): item is Problema => item.kind === 'problema');
export const profissionaisDe = (itens: readonly ItemDaEnfermaria[]) => itens.filter((item): item is Profissional => item.kind === 'profissional');
export const partesDoCorpoDe = (itens: readonly ItemDaEnfermaria[]) => itens.filter((item): item is ParteDoCorpo => item.kind === 'parte' && !('dente' in item) && !('plano' in item) && !('aparelho' in item) && !('sorriso' in item));
export const dentesDe = (itens: readonly ItemDaEnfermaria[]) => itens.filter((item): item is Dente => item.kind === 'parte' && 'dente' in item);
export const planosDe = (itens: readonly ItemDaEnfermaria[]) => itens.filter((item): item is Plano => item.kind === 'parte' && 'plano' in item);
export const aparelhosDe = (itens: readonly ItemDaEnfermaria[]) => itens.filter((item): item is Aparelho => item.kind === 'parte' && 'aparelho' in item);
export const fotosDoSorrisoDe = (itens: readonly ItemDaEnfermaria[]) => itens.filter((item): item is FotoDoSorriso => item.kind === 'parte' && 'sorriso' in item);
export const ehDiaDoCiclo = (registro: RegistroDaEnfermaria): registro is DiaDoCiclo => registro.kind === 'atendimento' && 'de' in registro;
export const atendimentosDe = (registros: readonly RegistroDaEnfermaria[]) =>
  registros.filter((item): item is Atendimento => item.kind === 'atendimento' && !('de' in item));
export const diasDoCicloDe = (registros: readonly RegistroDaEnfermaria[]) => registros.filter(ehDiaDoCiclo);
export const notasDe = (registros: readonly RegistroDaEnfermaria[]) => registros.filter((item): item is Nota => item.kind === 'nota' && 'problemaId' in item);
export const ehDoCaderno = (registro: RegistroDaEnfermaria): registro is NotaDaSessao | ParaLevar => registro.kind === 'nota' && !('problemaId' in registro) && !('vacina' in registro) && !('ciclo' in registro) && !('vicio' in registro);
export const ehVacina = (registro: RegistroDaEnfermaria): registro is Vacina => registro.kind === 'nota' && 'vacina' in registro;
/** De qual atendimento é a anotação do caderno. */
export const donoDoCaderno = (registro: NotaDaSessao | ParaLevar) => 'sessaoDe' in registro ? registro.sessaoDe : registro.levarPara;
export const receitasDe = (registros: readonly RegistroDaEnfermaria[]) => registros.filter((item): item is Receita => item.kind === 'receita');

export const idDoDiaDoCiclo = (atendimentoId: string, dia: string) => `${atendimentoId}:${dia}`;
