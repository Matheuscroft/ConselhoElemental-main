/**
 * Módulo Ateliê (ADR-022; Matheus, 18/12/2026): as artes, com uma musa como padroeira de cada tipo. `atelieItens`
 * guarda o que a pessoa cadastra (artes, obras e ideias, uma linha cada, `art_items`); `atelieRegistros`, as sessões,
 * que crescem com o tempo (`art_records`). Puro: sem loja, armazenamento ou rede.
 *
 * Nesta fase entram `arte`, `obra` e `ideia`. Tópicos, eventos e mídias (fases 2 a 4) já cabem na tabela.
 */
export const AREA_ARTE = 'area-arte';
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
  /** A secundária da prática técnica: Terra, Saúde Física ou Casa. */
  pratica: typeof AREA_SAUDE_FISICA | typeof AREA_CASA;
  campos: readonly CampoDoTipo[];
}

const campo = (id: string, rotulo: string): CampoDoTipo => ({ id, rotulo });
const MUSICA = [campo('afinacao', 'Afinação'), campo('bpm', 'BPM de referência')] as const;
const CENICAS = [campo('personagens', 'Personagens'), campo('textos', 'Textos'), campo('coreografias', 'Coreografias'), campo('estilos', 'Estilos')] as const;
const VISUAIS = [campo('materiais', 'Materiais'), campo('tecnicas', 'Técnicas'), campo('series', 'Séries')] as const;
const IMAGEM = [campo('equipamento', 'Equipamento'), campo('generos', 'Gêneros')] as const;
const ESCRITA = [campo('generos', 'Gêneros'), campo('projetos', 'Projetos')] as const;
const S = AREA_SAUDE_FISICA, C = AREA_CASA;

/** O catálogo: o tipo sugere os campos, a subárea e a musa; tudo é editável na arte. */
export const TIPOS: readonly TipoDeArte[] = [
  { id: 'instrumento', nome: 'Instrumento', grupo: 'musica', subarea: 'sub-arte-musica', musa: 'euterpe', pratica: S, campos: MUSICA },
  { id: 'canto', nome: 'Canto', grupo: 'musica', subarea: 'sub-arte-canto', musa: 'polimnia', pratica: S, campos: [...MUSICA, campo('extensao', 'Extensão vocal')] },
  { id: 'teatro', nome: 'Teatro', grupo: 'cenicas', subarea: 'sub-arte-teatro', musa: 'melpomene', pratica: S, campos: CENICAS },
  { id: 'danca', nome: 'Dança', grupo: 'cenicas', subarea: 'sub-arte-danca', musa: 'terpsicore', pratica: S, campos: CENICAS },
  { id: 'circo', nome: 'Circo', grupo: 'cenicas', subarea: 'sub-arte-teatro', musa: 'talia', pratica: S, campos: CENICAS },
  { id: 'stand-up', nome: 'Stand-up', grupo: 'cenicas', subarea: 'sub-arte-teatro', musa: 'talia', pratica: S, campos: CENICAS },
  { id: 'desenho', nome: 'Desenho', grupo: 'visuais', subarea: 'sub-arte-pintura', musa: 'atena-ergane', pratica: S, campos: VISUAIS },
  { id: 'pintura', nome: 'Pintura', grupo: 'visuais', subarea: 'sub-arte-pintura', musa: 'atena-ergane', pratica: S, campos: VISUAIS },
  { id: 'escultura', nome: 'Escultura', grupo: 'visuais', subarea: 'sub-arte-artesanato', musa: 'atena-ergane', pratica: C, campos: VISUAIS },
  { id: 'ceramica', nome: 'Cerâmica', grupo: 'visuais', subarea: 'sub-arte-artesanato', musa: 'atena-ergane', pratica: C, campos: VISUAIS },
  { id: 'artesanato', nome: 'Artesanato', grupo: 'visuais', subarea: 'sub-arte-artesanato', musa: 'atena-ergane', pratica: C, campos: VISUAIS },
  { id: 'fotografia', nome: 'Fotografia', grupo: 'imagem', subarea: 'sub-arte-fotografia', pratica: S, campos: IMAGEM },
  { id: 'audiovisual', nome: 'Audiovisual', grupo: 'imagem', subarea: 'sub-arte-audiovisual', pratica: S, campos: IMAGEM },
  { id: 'poesia', nome: 'Poesia', grupo: 'escrita', subarea: 'sub-arte-escrita', musa: 'erato', pratica: S, campos: ESCRITA },
  { id: 'ficcao', nome: 'Ficção', grupo: 'escrita', subarea: 'sub-arte-escrita', musa: 'caliope', pratica: S, campos: ESCRITA },
  { id: 'roteiro', nome: 'Roteiro', grupo: 'escrita', subarea: 'sub-arte-escrita', musa: 'caliope', pratica: S, campos: ESCRITA },
  { id: 'letra', nome: 'Letra de música', grupo: 'escrita', subarea: 'sub-arte-escrita', musa: 'erato', pratica: S, campos: ESCRITA },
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
  /** Dia do cadastro: nada antes dele pontua. */ cadastro: string;
}
export interface Obra { id: string; kind: 'obra'; paiId: string; titulo: string; situacao: SituacaoDaObra; notas?: string; links?: string[] }
/** Uma ideia rápida, ligada à arte ou à obra. Não paga. */
export interface Ideia { id: string; kind: 'ideia'; paiId: string; texto: string; dia: string }
export type ItemDoAtelie = Arte | Obra | Ideia;

export type TipoDeSessao = 'pratica' | 'estudo' | 'criacao' | 'ensaio';
export const TIPOS_DE_SESSAO: readonly { id: TipoDeSessao; nome: string; dica: string }[] = [
  { id: 'pratica', nome: 'Prática', dica: 'Escalas, estudos de traço, aquecimento' },
  { id: 'estudo', nome: 'Estudo', dica: 'Teoria: harmonia, partitura, perspectiva, roteiro' },
  { id: 'criacao', nome: 'Criação', dica: 'Autoral, improviso, composição livre' },
  { id: 'ensaio', nome: 'Ensaio', dica: 'De grupo ou de preparação de um evento' },
];
/** Onde cabe a parte de fora de Fogo (a secundária) quando a pessoa troca a sugestão. */
export const SECUNDARIAS = [
  { id: AREA_SAUDE_FISICA, nome: 'Saúde Física' }, { id: AREA_CASA, nome: 'Casa' }, { id: AREA_EMOCOES, nome: 'Emoções' }, { id: AREA_ESTUDOS_DO_ATELIE, nome: 'Estudos' },
] as const;

/** Uma sessão de arte num dia. Subárea e sugestão ficam como na marcação: não se recalculam depois. */
export interface RegistroDeSessao {
  id: string; kind: 'sessao'; paiId: string; dia: string; tipo: TipoDeSessao; minutos: number;
  obraId?: string; foco?: string;
  /** A secundária escolhida; sem ela vale a sugestão do tipo de sessão e da arte. */ secundaria?: string;
  /** A subárea de Fogo da arte no momento do registro. */ subarea: string;
  /** A sugestão da prática técnica da arte no momento do registro. */ pratica: typeof AREA_SAUDE_FISICA | typeof AREA_CASA;
}
export type RegistroDoAtelie = RegistroDeSessao;

export const artesDe = (itens: readonly ItemDoAtelie[]) => itens.filter((item): item is Arte => item.kind === 'arte');
export const obrasDe = (itens: readonly ItemDoAtelie[], arteId: string) => itens.filter((item): item is Obra => item.kind === 'obra' && item.paiId === arteId);
export const ideiasDe = (itens: readonly ItemDoAtelie[], paiId: string) => itens.filter((item): item is Ideia => item.kind === 'ideia' && item.paiId === paiId);
