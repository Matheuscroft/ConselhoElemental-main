/**
 * Módulo Espelho (ADR-024): aparência e cuidado pessoal. `espelhoItens` guarda o que a pessoa configura (os interruptores da
 * primeira abertura, as manutenções e as rotinas), uma linha cada (`espelho_items`). A fase 1 não tem registros próprios: quando
 * foi feito cada cuidado vive nas conclusões do ciclo (a única fonte de "última vez"). Puro: sem loja, armazenamento ou rede.
 */
export const AREA_CUIDADO = 'area-cuidado-pessoal';
export const MODULO_DO_ESPELHO = 'modulo_espelho' as const;

/** As oito subáreas de Terra › Cuidado pessoal (ADR-024, "Área"). */
export const SUBAREA_CABELO = 'sub-cuidado-cabelo';
export const SUBAREA_BARBA = 'sub-cuidado-barba-pelos';
export const SUBAREA_PELE = 'sub-cuidado-pele';
export const SUBAREA_UNHAS = 'sub-cuidado-unhas';
export const SUBAREA_HIGIENE = 'sub-cuidado-higiene';
export const SUBAREA_MAQUIAGEM = 'sub-cuidado-maquiagem';
export const SUBAREA_ROUPAS = 'sub-cuidado-roupas-estilo';
export const SUBAREA_PERFUME = 'sub-cuidado-perfume';
export const SUBAREAS_DO_ESPELHO: readonly { id: string; nome: string }[] = [
  { id: SUBAREA_CABELO, nome: 'Cabelo' }, { id: SUBAREA_BARBA, nome: 'Barba e pelos' }, { id: SUBAREA_PELE, nome: 'Pele' }, { id: SUBAREA_UNHAS, nome: 'Unhas' },
  { id: SUBAREA_HIGIENE, nome: 'Higiene' }, { id: SUBAREA_MAQUIAGEM, nome: 'Maquiagem' }, { id: SUBAREA_ROUPAS, nome: 'Roupas e estilo' }, { id: SUBAREA_PERFUME, nome: 'Perfume' },
];
export const nomeDaSubarea = (id: string) => SUBAREAS_DO_ESPELHO.find(item => item.id === id)?.nome ?? 'Cuidado pessoal';

/** Os interruptores da primeira abertura. Nada mais é perguntado, e o gênero nunca. */
export type InterruptorId = 'cabelo' | 'barba' | 'pele' | 'unhas' | 'pelos' | 'maquiagem' | 'roupas' | 'perfume';
export const INTERRUPTORES: readonly { id: InterruptorId; nome: string; dica: string }[] = [
  { id: 'cabelo', nome: 'Cabelo', dica: 'Corte, hidratação, tintura' },
  { id: 'barba', nome: 'Barba', dica: 'Aparar, desenhar, lâmina' },
  { id: 'pele', nome: 'Pele', dica: 'Rotina de manhã e de noite' },
  { id: 'unhas', nome: 'Unhas', dica: 'Mãos e pés' },
  { id: 'pelos', nome: 'Sobrancelha e pelos', dica: 'Sobrancelha, depilação' },
  { id: 'maquiagem', nome: 'Maquiagem', dica: 'Rotina e pincéis' },
  { id: 'roupas', nome: 'Roupas', dica: 'Chega numa próxima etapa' },
  { id: 'perfume', nome: 'Perfume', dica: 'Chega numa próxima etapa' },
];
export type Interruptores = Record<InterruptorId, boolean>;
export const SEM_INTERRUPTORES: Interruptores = { cabelo: false, barba: false, pele: false, unhas: false, pelos: false, maquiagem: false, roupas: false, perfume: false };

export const ID_DOS_AJUSTES = 'espelho-ajustes';
/** Os ajustes do módulo: o que a pessoa ligou e a Lua. Um registro só; sem ele, é a primeira abertura. */
export interface AjustesDoEspelho {
  id: typeof ID_DOS_AJUSTES; kind: 'ajustes'; interruptores: Interruptores;
  /** A linha de tradição popular da Lua nos cuidados com o cabelo. Desligada por padrão; nunca muda um prazo. */
  lua: boolean; cadastro: string;
}

export type QuemFaz = 'casa' | 'profissional';
/** Uma manutenção: um ciclo "a cada N dias, contando da última vez" (ADR-009 §8). O profissional vem na fase 2; aqui é só o jeito de fazer. */
export interface Manutencao {
  id: string; kind: 'manutencao'; /** O item do catálogo de onde veio; `outra` quando a pessoa criou. */ tipo: string; titulo: string; subarea: string; cadaDias: number;
  /** Quando foi feita pela última vez, antes de usar o app: só alimenta o relógio e a primeira data, não paga nada. */
  ultimaVez?: string; quem: QuemFaz; arquivado?: boolean; cadastro: string;
}

/** Um passo de uma rotina. `minutos` é o tempo previsto, que o ciclo usa na régua dos Ciclos. */
export interface PassoDaRotina { titulo: string; minutos?: number }
export type AgendaDaRotina = { tipo: 'diaria' } | { tipo: 'semana'; dias: number[] };
export type PeriodoDaRotina = 'manha' | 'noite';
/** Uma rotina: um ciclo com passos (`childHabits`), criado pelo Espelho; os passos se ajustam também nos Ciclos. */
export interface Rotina {
  id: string; kind: 'rotina'; titulo: string; subarea: string; /** O modelo de que veio, se veio de um. */ modelo?: string; agenda: AgendaDaRotina; periodo?: PeriodoDaRotina;
  arquivado?: boolean; cadastro: string;
}
export type ItemDoEspelho = AjustesDoEspelho | Manutencao | Rotina;

export const idDoCicloDaManutencao = (id: string) => `espelho-manutencao-${id}`;
export const idDoCicloDaRotina = (id: string) => `espelho-rotina-${id}`;
/** Limites de "a cada N dias" no motor dos Ciclos. */
export const MIN_DIAS = 2;
export const MAX_DIAS = 365;
