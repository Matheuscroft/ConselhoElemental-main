/**
 * Módulo Ateliê (ADR-022; Matheus, 18/12/2026): as artes, com uma musa como padroeira de cada tipo. `atelieItens`
 * guarda o que a pessoa cadastra (artes, obras e ideias, uma linha cada, `art_items`); `atelieRegistros`, as sessões,
 * que crescem com o tempo (`art_records`). Puro: sem loja, armazenamento ou rede.
 *
 * Entram `arte`, `obra`, `ideia` e (fase 2) `topico`. Eventos e mídias (fases 3 e 4) já cabem na tabela.
 */
export const AREA_ARTE = 'area-arte';
/** Destino da prática técnica desde 19/12/2026 (Terra › Técnica). */
export const AREA_TECNICA = 'area-tecnica';
/** Destinos da prática até 19/12/2026: só as sessões antigas ainda os citam. */
export const AREA_SAUDE_FISICA = 'area-saude-fisica';
export const AREA_CASA = 'area-casa';
export const AREA_EMOCOES = 'area-emocoes';
export const AREA_ESTUDOS_DO_ATELIE = 'area-estudos';

export type Esforco = 1 | 2 | 3 | 4 | 5;

export interface Musa { id: string; nome: string; de: string }
/** Textos em rascunho (ADR-022): pedem revisão de quem conhece a tradição. */
export const MUSAS: readonly Musa[] = [
  { id: 'euterpe', nome: 'Euterpe', de: 'a música e os instrumentos' },
  { id: 'polimnia', nome: 'Polímnia', de: 'o canto' },
  { id: 'terpsicore', nome: 'Terpsícore', de: 'a dança' },
  { id: 'melpomene', nome: 'Melpômene', de: 'o teatro' },
  { id: 'talia', nome: 'Tália', de: 'a comédia e o palco leve' },
  { id: 'caliope', nome: 'Calíope', de: 'a narrativa e o roteiro' },
  { id: 'erato', nome: 'Érato', de: 'a poesia e a letra' },
  { id: 'atena-ergane', nome: 'Atena Ergane', de: 'os ofícios das mãos' },
];
export const musaDe = (id: string | undefined): Musa | undefined => MUSAS.find(musa => musa.id === id);

export type GrupoDeArte = 'musica' | 'cenicas' | 'visuais' | 'imagem' | 'escrita';
export const GRUPOS: readonly { id: GrupoDeArte; nome: string }[] = [
  { id: 'musica', nome: 'Música' }, { id: 'cenicas', nome: 'Cênicas' }, { id: 'visuais', nome: 'Visuais' },
  { id: 'imagem', nome: 'Imagem' }, { id: 'escrita', nome: 'Escrita' },
];

export interface CampoDoTipo { id: string; rotulo: string }
export interface TipoDeArte {
  id: string; nome: string; grupo: GrupoDeArte; subarea: string;
  /** A musa sugerida; `undefined` quando o ADR não nomeia uma. */
  musa?: string;
  campos: readonly CampoDoTipo[];
}

const campo = (id: string, rotulo: string): CampoDoTipo => ({ id, rotulo });
const MUSICA = [campo('afinacao', 'Afinação'), campo('bpm', 'BPM de referência')] as const;
const CENICAS = [campo('personagens', 'Personagens'), campo('textos', 'Textos'), campo('coreografias', 'Coreografias'), campo('estilos', 'Estilos')] as const;
const VISUAIS = [campo('materiais', 'Materiais'), campo('tecnicas', 'Técnicas'), campo('series', 'Séries')] as const;
const IMAGEM = [campo('equipamento', 'Equipamento'), campo('generos', 'Gêneros')] as const;
const ESCRITA = [campo('generos', 'Gêneros'), campo('projetos', 'Projetos')] as const;

/** O catálogo: o tipo sugere os campos, a subárea e a musa; tudo é editável na arte. */
export const TIPOS: readonly TipoDeArte[] = [
  { id: 'instrumento', nome: 'Instrumento', grupo: 'musica', subarea: 'sub-arte-musica', musa: 'euterpe', campos: MUSICA },
  { id: 'canto', nome: 'Canto', grupo: 'musica', subarea: 'sub-arte-canto', musa: 'polimnia', campos: [...MUSICA, campo('extensao', 'Extensão vocal')] },
  { id: 'teatro', nome: 'Teatro', grupo: 'cenicas', subarea: 'sub-arte-teatro', musa: 'melpomene', campos: CENICAS },
  { id: 'danca', nome: 'Dança', grupo: 'cenicas', subarea: 'sub-arte-danca', musa: 'terpsicore', campos: CENICAS },
  { id: 'circo', nome: 'Circo', grupo: 'cenicas', subarea: 'sub-arte-teatro', musa: 'talia', campos: CENICAS },
  { id: 'stand-up', nome: 'Stand-up', grupo: 'cenicas', subarea: 'sub-arte-teatro', musa: 'talia', campos: CENICAS },
  { id: 'desenho', nome: 'Desenho', grupo: 'visuais', subarea: 'sub-arte-pintura', musa: 'atena-ergane', campos: VISUAIS },
  { id: 'pintura', nome: 'Pintura', grupo: 'visuais', subarea: 'sub-arte-pintura', musa: 'atena-ergane', campos: VISUAIS },
  { id: 'escultura', nome: 'Escultura', grupo: 'visuais', subarea: 'sub-arte-artesanato', musa: 'atena-ergane', campos: VISUAIS },
  { id: 'ceramica', nome: 'Cerâmica', grupo: 'visuais', subarea: 'sub-arte-artesanato', musa: 'atena-ergane', campos: VISUAIS },
  { id: 'artesanato', nome: 'Artesanato', grupo: 'visuais', subarea: 'sub-arte-artesanato', musa: 'atena-ergane', campos: VISUAIS },
  { id: 'fotografia', nome: 'Fotografia', grupo: 'imagem', subarea: 'sub-arte-fotografia', campos: IMAGEM },
  { id: 'audiovisual', nome: 'Audiovisual', grupo: 'imagem', subarea: 'sub-arte-audiovisual', campos: IMAGEM },
  { id: 'poesia', nome: 'Poesia', grupo: 'escrita', subarea: 'sub-arte-escrita', musa: 'erato', campos: ESCRITA },
  { id: 'ficcao', nome: 'Ficção', grupo: 'escrita', subarea: 'sub-arte-escrita', musa: 'caliope', campos: ESCRITA },
  { id: 'roteiro', nome: 'Roteiro', grupo: 'escrita', subarea: 'sub-arte-escrita', musa: 'caliope', campos: ESCRITA },
  { id: 'letra', nome: 'Letra de música', grupo: 'escrita', subarea: 'sub-arte-escrita', musa: 'erato', campos: ESCRITA },
];
export const tipoDe = (id: string): TipoDeArte => TIPOS.find(tipo => tipo.id === id) ?? TIPOS[0];

export const SITUACOES_DA_ARTE = [
  { id: 'quero', nome: 'Quero começar' }, { id: 'praticando', nome: 'Praticando' }, { id: 'pausada', nome: 'Pausada' }, { id: 'deixei', nome: 'Deixei' },
] as const;
export type SituacaoDaArte = typeof SITUACOES_DA_ARTE[number]['id'];

export const SITUACOES_DA_OBRA = [
  { id: 'quero', nome: 'Quero' }, { id: 'aprendendo', nome: 'Aprendendo' }, { id: 'pronto', nome: 'Pronto' },
  { id: 'repertorio', nome: 'No repertório' }, { id: 'aposentado', nome: 'Aposentado' },
] as const;
export type SituacaoDaObra = typeof SITUACOES_DA_OBRA[number]['id'];

export interface Arte {
  id: string; kind: 'arte'; nome: string; tipo: string; musa?: string; subarea: string; situacao: SituacaoDaArte; esforco: Esforco;
  /** Os dias da semana (0 a 6) e os minutos previstos do ciclo; sem dias, a arte não é cobrada. */
  dias?: number[]; minutos?: number;
  /** Banda, companhia, coral: só texto; as pessoas ficam no Laços. */ grupo?: string;
  /** O que foi feito antes do cadastro: só resumo, não paga nada. */ resumoAnterior?: string;
  campos?: Record<string, string>;
  /** O mapa de ensino carregado (fase 2); a arte guarda só o progresso, os tópicos são itens `topico`. */ mapaId?: string;
  /** Dia do cadastro: nada antes dele pontua. */ cadastro: string;
}
export interface Obra { id: string; kind: 'obra'; paiId: string; titulo: string; situacao: SituacaoDaObra; notas?: string; links?: string[] }
/** Uma ideia rápida, ligada à arte ou à obra. Não paga. */
export interface Ideia { id: string; kind: 'ideia'; paiId: string; texto: string; dia: string; /** Presa no alto do caderno. */ fixada?: boolean }
export type NivelDoTopico = 'base' | 'intermediario' | 'avancado';
export const NIVEIS: readonly { id: NivelDoTopico; nome: string }[] = [
  { id: 'base', nome: 'Base' }, { id: 'intermediario', nome: 'Intermediário' }, { id: 'avancado', nome: 'Avançado' },
];
export type EstadoDoTopico = 'nao-vi' | 'estudando' | 'domino' | 'revisar';
/**
 * Um tópico do plano de ensino (ADR-022, fase 2). Vem de um mapa (`origem: 'mapa'`, id fixo) ou é da pessoa. `caixa` e
 * `proxima` só existem no que está na revisão espaçada. Marcar "domino" não paga nada.
 */
export interface Topico {
  id: string; kind: 'topico'; paiId: string; titulo: string; nivel: NivelDoTopico; ordem: number; estado: EstadoDoTopico;
  trilha?: string; origem?: 'mapa' | 'proprio'; /** Tópico do mapa que a pessoa escondeu. */ oculto?: boolean;
  caixa?: number; proxima?: string;
}
/** O Palco (fase 3). */
export const TIPOS_DE_EVENTO = [
  { id: 'apresentacao', nome: 'Apresentação' }, { id: 'show', nome: 'Show' }, { id: 'recital', nome: 'Recital' }, { id: 'mostra', nome: 'Mostra' },
  { id: 'exposicao', nome: 'Exposição' }, { id: 'audicao', nome: 'Audição' }, { id: 'concurso', nome: 'Concurso' }, { id: 'publicacao', nome: 'Publicação de obra' },
] as const;
export type TipoDeEvento = typeof TIPOS_DE_EVENTO[number]['id'];
export const PAPEIS_NO_EVENTO = [
  { id: 'solo', nome: 'Solo' }, { id: 'grupo', nome: 'Em grupo' }, { id: 'convidado', nome: 'Convidado' }, { id: 'figurante', nome: 'Figurante' }, { id: 'organizacao', nome: 'Organização' },
] as const;
export type PapelNoEvento = typeof PAPEIS_NO_EVENTO[number]['id'];
/**
 * Um evento do Palco. Paga como encargo comum (`encargoId` é a tarefa em `tasks`), pelo tempo de palco e o esforço. Marcado
 * `foiTrabalho`, não tem encargo: o pagamento é do Ofício (`oficioId` e `turnoId` ligam ao trabalho e ao turno criado).
 * `projetoId` é uma Grande Obra ou Jornada que já existe; o encargo mora dentro dela. Prêmio, nota, público e vendas não pagam.
 */
export interface Evento {
  id: string; kind: 'evento'; paiId: string; titulo: string; tipo: TipoDeEvento; dia: string; hora?: string; local?: string; papel: PapelNoEvento;
  obraIds?: string[]; minutos: number; esforco: Esforco; foiTrabalho?: boolean; oficioId?: string; turnoId?: string; encargoId?: string; projetoId?: string;
}
/**
 * Evolução (fase 4): uma foto de trabalho (espaço privado `atelie`, `ref` = `foto:<pasta>/<arquivo>`) ou um link de áudio, vídeo
 * ou página (`ref` = endereço http/https). Fica numa obra ou direto na arte. Não paga nada.
 */
export interface Midia { id: string; kind: 'midia'; paiId: string; tipo: 'foto' | 'link'; dia: string; titulo?: string; ref: string }
export type ItemDoAtelie = Arte | Obra | Ideia | Topico | Evento | Midia;

export type TipoDeSessao = 'pratica' | 'estudo' | 'criacao' | 'ensaio';
export const TIPOS_DE_SESSAO: readonly { id: TipoDeSessao; nome: string; dica: string }[] = [
  { id: 'pratica', nome: 'Prática', dica: 'Escalas, estudos de traço, aquecimento' },
  { id: 'estudo', nome: 'Estudo', dica: 'Teoria: harmonia, partitura, perspectiva, roteiro' },
  { id: 'criacao', nome: 'Criação', dica: 'Autoral, improviso, composição livre' },
  { id: 'ensaio', nome: 'Ensaio', dica: 'De grupo ou de preparação de um evento' },
];
/** Os destinos dos 30% de fora de Fogo, com o nome que a folha da sessão mostra. Saúde Física e Casa só nas sessões antigas. */
export const SECUNDARIAS = [
  { id: AREA_TECNICA, nome: 'Terra · Técnica' }, { id: AREA_EMOCOES, nome: 'Água · Emoções' }, { id: AREA_ESTUDOS_DO_ATELIE, nome: 'Ar · Estudos' },
  { id: AREA_SAUDE_FISICA, nome: 'Terra · Saúde Física' }, { id: AREA_CASA, nome: 'Terra · Casa' },
] as const;

/** Uma sessão de arte num dia. Subárea e sugestão ficam como na marcação: não se recalculam depois. */
export interface RegistroDeSessao {
  id: string; kind: 'sessao'; paiId: string; dia: string; tipo: TipoDeSessao; minutos: number;
  obraId?: string; /** O tópico do plano trabalhado (opcional). */ topicoId?: string; /** O evento que o ensaio prepara (opcional). */ eventoId?: string; foco?: string;
  /** A atividade escolhida na folha (`lib/atelie/atividades.ts`); ela diz o tipo. Sessões antigas não têm. */ atividade?: string;
  /** A secundária escolhida à mão, só nas sessões de antes de 19/12/2026; as novas seguem o tipo. */ secundaria?: string;
  /** A subárea de Fogo da arte no momento do registro. */ subarea: string;
  /** O destino da prática técnica no momento do registro: Técnica desde 19/12/2026; Saúde Física ou Casa nas antigas. */ pratica: string;
}
export type RegistroDoAtelie = RegistroDeSessao;

export const artesDe = (itens: readonly ItemDoAtelie[]) => itens.filter((item): item is Arte => item.kind === 'arte');
export const obrasDe = (itens: readonly ItemDoAtelie[], arteId: string) => itens.filter((item): item is Obra => item.kind === 'obra' && item.paiId === arteId);
/** Da mais antiga para a mais nova: é a evolução, lida de cima para baixo. */
export const midiasDe = (itens: readonly ItemDoAtelie[], paiId: string) => itens
  .filter((item): item is Midia => item.kind === 'midia' && item.paiId === paiId)
  .sort((a, b) => a.dia.localeCompare(b.dia) || a.id.localeCompare(b.id));
/** Os minutos de prática e ensaio das artes de dança, para o "Corpo trabalhado" do Treinos (ligação opcional). Meio-dia do dia da sessão. */
export function minutosDeDanca(itens: readonly ItemDoAtelie[], registros: readonly RegistroDoAtelie[]): { momento: number; minutos: number }[] {
  const dancas = new Set(itens.filter((item): item is Arte => item.kind === 'arte' && item.tipo === 'danca').map(item => item.id));
  return registros.filter(registro => dancas.has(registro.paiId) && (registro.tipo === 'pratica' || registro.tipo === 'ensaio') && registro.minutos > 0)
    .map(registro => ({ momento: new Date(`${registro.dia}T12:00:00`).getTime(), minutos: registro.minutos }))
    .filter(aula => Number.isFinite(aula.momento));
}
export const eventosDe = (itens: readonly ItemDoAtelie[], arteId: string) => itens
  .filter((item): item is Evento => item.kind === 'evento' && item.paiId === arteId)
  .sort((a, b) => a.dia.localeCompare(b.dia) || (a.hora ?? '').localeCompare(b.hora ?? '') || a.id.localeCompare(b.id));
/** O próximo evento de hoje em diante; `null` sem nenhum. */
export const proximoEvento = (itens: readonly ItemDoAtelie[], arteId: string, hoje: string): Evento | null => eventosDe(itens, arteId).find(evento => evento.dia >= hoje) ?? null;
export const topicosDe = (itens: readonly ItemDoAtelie[], arteId: string) => itens
  .filter((item): item is Topico => item.kind === 'topico' && item.paiId === arteId)
  .sort((a, b) => a.ordem - b.ordem || a.id.localeCompare(b.id));
export const ideiasDe = (itens: readonly ItemDoAtelie[], paiId: string) => itens.filter((item): item is Ideia => item.kind === 'ideia' && item.paiId === paiId);
