/**
 * Módulo Arcádia (ADR-025): o lazer sem objetivo. `arcadiaItens` guarda a fila do que a pessoa quer ver, jogar ou visitar
 * (`leisure_items`); `arcadiaRegistros`, os momentos de lazer (`leisure_records`). Puro: sem loja, armazenamento ou rede.
 * Registrar não dá pontos; o único caminho é o ciclo semanal opcional. Pessoas ficam no Laços, nunca aqui.
 */
export const AREA_LAZER = 'area-lazer';
export const MODULO_DA_ARCADIA = 'modulo_arcadia' as const;

/** As seis subáreas de Água › Lazer. */
export const SUBAREAS_DO_LAZER = [
  { id: 'sub-lazer-jogos', nome: 'Jogos' },
  { id: 'sub-lazer-telas', nome: 'Filmes e séries' },
  { id: 'sub-lazer-passeios', nome: 'Passeios e natureza' },
  { id: 'sub-lazer-viagens', nome: 'Viagens' },
  { id: 'sub-lazer-hobbies', nome: 'Hobbies' },
  { id: 'sub-lazer-ocio', nome: 'Ócio' },
] as const;
export type SubareaDoLazer = typeof SUBAREAS_DO_LAZER[number]['id'];
export const nomeDaSubarea = (id: string): string => SUBAREAS_DO_LAZER.find(item => item.id === id)?.nome ?? 'Lazer';

/** O tipo já diz a subárea; `longo` é o que não termina numa vez só. */
export const TIPOS_DA_FILA = [
  { id: 'filme', nome: 'Filme', subarea: 'sub-lazer-telas', longo: false },
  { id: 'serie', nome: 'Série', subarea: 'sub-lazer-telas', longo: true },
  { id: 'jogo', nome: 'Jogo', subarea: 'sub-lazer-jogos', longo: true },
  { id: 'lugar', nome: 'Lugar', subarea: 'sub-lazer-passeios', longo: false },
  { id: 'viagem', nome: 'Viagem', subarea: 'sub-lazer-viagens', longo: false },
  { id: 'hobby', nome: 'Hobby', subarea: 'sub-lazer-hobbies', longo: true },
] as const satisfies ReadonlyArray<{ id: string; nome: string; subarea: SubareaDoLazer; longo: boolean }>;
export type TipoDaFila = typeof TIPOS_DA_FILA[number]['id'];
export const tipoDaFila = (id: TipoDaFila) => TIPOS_DA_FILA.find(item => item.id === id) ?? TIPOS_DA_FILA[0];

export type SituacaoDaFila = 'quero' | 'andamento' | 'feito';
export interface ItemDaFila {
  id: string;
  kind: 'fila';
  titulo: string;
  tipo: TipoDaFila;
  situacao: SituacaoDaFila;
  /** AAAA-MM-DD */
  cadastro: string;
}
/** O teto pessoal chega na fase 2 com `kind: 'teto'`: quem lê a fila filtra por `filaDe`. */
export type ItemDaArcadia = ItemDaFila;

export interface MomentoDeLazer {
  id: string;
  kind: 'momento';
  /** AAAA-MM-DD */
  dia: string;
  subarea: SubareaDoLazer;
  /** Opcional: sem ela o momento conta como dia de lazer, mas não entra na soma de horas. */
  minutos?: number;
  titulo?: string;
  nota?: string;
  filaId?: string;
}

export const LIMITES = { titulo: 80, nota: 2000, minutos: 24 * 60 } as const;

const ORDEM: Record<SituacaoDaFila, number> = { andamento: 0, quero: 1, feito: 2 };
/** Em andamento primeiro, depois o que quer, e o que já fez no fim. */
export const filaDe = (itens: readonly ItemDaArcadia[]): ItemDaFila[] =>
  itens.filter(item => item.kind === 'fila').sort((a, b) => ORDEM[a.situacao] - ORDEM[b.situacao] || b.cadastro.localeCompare(a.cadastro) || a.titulo.localeCompare(b.titulo, 'pt-BR'));
