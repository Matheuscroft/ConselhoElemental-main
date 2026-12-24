/**
 * Recados do Santuário (ADR-023; Matheus, 20/12/2026): mensagens curtas que os módulos calculam a partir do estado que já existe.
 * Ninguém cria, agenda ou apaga um recado: ele some quando a condição deixa de valer. Nada aqui dá XP nem Prana. Puro.
 */

/** Na ordem em que aparecem: atenção primeiro, novidade por último. */
export const TIPOS_DE_RECADO = ['atencao', 'cuidado', 'convite', 'festa', 'novidade'] as const;
export type TipoDeRecado = typeof TIPOS_DE_RECADO[number];

/** Os módulos que mandam recados. Os ids são os mesmos dos cartões do painel, mais o núcleo (encargos, ciclos e ofensiva) e as datas. */
export const MODULOS_DE_RECADO = [
  { id: 'nucleo', nome: 'Encargos, ciclos e ofensiva' },
  { id: 'metas', nome: 'Metas' },
  { id: 'mare', nome: 'Maré' },
  { id: 'repouso', nome: 'Repouso' },
  { id: 'hidratacao', nome: 'Hidratação' },
  { id: 'alimentacao', nome: 'Caldeirão' },
  { id: 'treino', nome: 'Treinos' },
  { id: 'botica', nome: 'Elixires' },
  { id: 'cofre', nome: 'Cofre' },
  { id: 'lacos', nome: 'Laços' },
  { id: 'oficio', nome: 'Ofício' },
  { id: 'liceu', nome: 'Liceu' },
  { id: 'idiomas', nome: 'Idiomas' },
  { id: 'leitura', nome: 'Biblioteca' },
  { id: 'atelie', nome: 'Ateliê' },
  { id: 'morada', nome: 'Morada' },
  { id: 'jardim', nome: 'Jardim' },
  { id: 'bestiario', nome: 'Bestiário' },
  { id: 'espelho', nome: 'Espelho' },
  { id: 'arcadia', nome: 'Arcádia' },
  { id: 'listas', nome: 'Listas' },
  { id: 'documentos', nome: 'Documentos' },
  { id: 'enfermaria', nome: 'Enfermaria' },
  { id: 'astrolabio', nome: 'Astrolábio' },
  { id: 'oraculo', nome: 'Oráculo' },
  { id: 'chakras', nome: 'Chakras' },
  { id: 'datas', nome: 'Datas: o mês, o ano e o aniversário' },
] as const;
export type ModuloDeRecado = typeof MODULOS_DE_RECADO[number]['id'];

/** Quando um recado dispensado volta: em horas, no começo de um dia daqui a N dias, ou no começo de uma data (`AAAA-MM-DD`). */
export type Volta = { horas: number } | { dias: number } | { ate: string };

export interface Recado {
  /** Estável e com a ocorrência (`cofre:vence:<id do período>`): dispensar a conta de dezembro não esconde a de janeiro. */
  id: string;
  modulo: ModuloDeRecado;
  tipo: TipoDeRecado;
  /** Desempate dentro do tipo: o que está mais perto de vencer pesa mais. */
  peso: number;
  /** Já sem nome quando "Nomes nos recados" está desligada. */
  titulo: string;
  apoio?: string;
  acao: { rotulo: string; rota: string };
  dispensar: Volta;
  maisTarde: Volta;
  /** Horas do dia em que o recado faz sentido, `de` inclusive e `ate` exclusive (24 = meia-noite). */
  janela?: { de: number; ate: number };
}

/** O que fica gravado em `user.recados`. */
export interface RecadosGravados {
  /** id do recado → instante (ISO) em que ele volta. */
  dispensados: Record<string, string>;
  desligados: ModuloDeRecado[];
  /** Nomes nos recados: ligada por padrão (decisão de Matheus, 20/12/2026). */
  nomes: boolean;
}

export const LIMITE_POR_DIA = 5;
