/**
 * Módulo Jardim (ADR-029): as plantas e o que elas pedem. `jardimItens` guarda o que se cadastra (plantas e cuidados, uma linha cada,
 * `plant_items`); `jardimRegistros`, o que acontece (regas e cuidados feitos, que crescem com o tempo, `plant_records`). Puro: sem
 * loja, armazenamento ou rede.
 */
import type { FichaDoBem } from '../morada/tipos';

export const MODULO_DO_JARDIM = 'modulo_jardim';
/** O ciclo que guarda a conclusão calculada de cada dia (id fixo, o mesmo em todos os aparelhos). */
export const CICLO_DO_JARDIM = 'jardim-cuidados';
export const AREA_DO_JARDIM = 'area-casa';
export const SUBAREA_JARDINAGEM = 'sub-casa-jardinagem';

/** Quanto trabalho o cuidado dá por planta (Matheus, 23/12/2026): decide a faixa de pontos. */
export type Nivel = 'leve' | 'medio' | 'pesado';
export type TipoDePlanta = 'folhagem' | 'suculenta' | 'erva' | 'flor' | 'horta' | 'arvore' | 'outra';
export type Luz = 'sol' | 'meia-sombra' | 'sombra';
/** Os cuidados do catálogo, além da rega. `proprio` é o que a pessoa criou. */
export type TipoDeCuidado = 'adubar' | 'girar' | 'pragas' | 'podar' | 'folhas' | 'vaso' | 'proprio';

/** "A cada N dias, da última vez", com um segundo ritmo opcional para os meses frios que a pessoa escolher (1 a 12). */
export interface RitmoDaRega { cadaDias: number; frio?: { cadaDias: number; meses: number[] } }

/** O que está plantado num canteiro (Horta, 24/12/2026). A previsão é da pessoa. `ate` é o dia em que o plantio acabou. */
export interface Plantio { id: string; cultura: string; pes?: number; plantadoEm: string; colherEm?: string; ate?: string }

export interface Planta {
  id: string; kind: 'planta'; nome: string; tipo?: TipoDePlanta; lugar?: string; luz?: Luz; lembrar?: string[];
  rega: RitmoDaRega;
  /** Qual planta da lista das que fazem mal aos bichos (`toxicas.ts`), confirmada pela pessoa; `outra` = nenhuma delas. */
  especie?: string;
  /** A última rega antes de usar o app: só alimenta o relógio, não paga nada. */
  ultimaRega?: string;
  /** Morreu ou foi doada: mantém o histórico e sai da rega e dos avisos. */
  guardada?: boolean; cadastro: string;
  /** Só na horta: o plantio de agora e os que já acabaram, do mais antigo ao mais novo. */
  plantio?: Plantio; plantiosAntigos?: Plantio[];
  /** O que a ficha da Morada sabia de uma planta que veio de lá e o Jardim não pergunta: só aparece, não se perde. */
  daMorada?: { marca?: string; modelo?: string; ficha?: FichaDoBem };
}
export interface CuidadoDaPlanta {
  id: string; kind: 'cuidado'; paiId: string; tipo: TipoDeCuidado; titulo: string; nivel: Nivel; cadaDias: number;
  /** A última vez antes de usar o app: só alimenta o relógio. */
  ultimaVez?: string; cadastro: string;
}
export type ItemDoJardim = Planta | CuidadoDaPlanta;

/**
 * A resposta de uma planta num dia, uma por dia (`<planta>:rega:<dia>`), para dois aparelhos não criarem duas. `antes` diz que foi
 * regada antes do prazo e não soma pontos: fica gravado, para mudar o ritmo depois não mexer no que já foi pago.
 */
export interface RegistroDeRega { id: string; kind: 'rega'; paiId: string; dia: string; resposta: 'regada' | 'umida'; voltarEm?: string; antes?: boolean }
/** Um cuidado feito num dia (`<cuidado>:<dia>`). O tipo, o título e o nível do dia ficam gravados, pelo mesmo motivo. */
export interface RegistroDeFeito {
  id: string; kind: 'feito'; paiId: string; plantaId: string; dia: string; tipo: TipoDeCuidado; titulo: string; nivel: Nivel; antes?: boolean; nota?: string;
  /** Feito quando a planta morava na Morada: já foi pago lá e não soma aqui. */
  daMorada?: boolean;
  /** Só do que veio da Morada: o profissional ou o lugar, o valor em centavos e o lançamento do Cofre. */
  onde?: string; valor?: number; noCofre?: string;
}
/** `broto` e `ponto` são da horta; os outros servem a qualquer planta. */
export type MarcoDaPlanta = 'folha' | 'flor' | 'muda' | 'colheita' | 'broto' | 'ponto';
/** Uma anotação do diário (fase 2): marco, nota ou foto de um dia. Não paga nada. `foto` é `foto:<conta>/<arquivo>`, do espaço privado. */
export interface RegistroDeDiario {
  id: string; kind: 'diario'; paiId: string; dia: string; marco?: MarcoDaPlanta; nota?: string; foto?: string;
  /** A colheita que já foi para "Em casa", no Caldeirão. */
  emCasa?: boolean; criadoEm: string;
  /** Na horta: de qual plantio é esta anotação e, na colheita, quanto rendeu. A cultura fica gravada, porque o canteiro muda. */
  plantioId?: string; colheu?: { cultura: string; quantidade?: number; unidade?: string };
}
export type RegistroDoJardim = RegistroDeRega | RegistroDeFeito | RegistroDeDiario;

export const idDaRega = (plantaId: string, dia: string) => `${plantaId}:rega:${dia}`;
export const idDoFeito = (cuidadoId: string, dia: string) => `${cuidadoId}:${dia}`;

/** Só ponto de partida: a pessoa troca. */
export const TIPOS_DE_PLANTA: readonly { id: TipoDePlanta; nome: string; regaCadaDias: number }[] = [
  { id: 'folhagem', nome: 'Folhagem', regaCadaDias: 7 }, { id: 'suculenta', nome: 'Suculenta ou cacto', regaCadaDias: 15 },
  { id: 'erva', nome: 'Erva ou tempero', regaCadaDias: 2 }, { id: 'flor', nome: 'Flor', regaCadaDias: 4 }, { id: 'horta', nome: 'Horta', regaCadaDias: 1 },
  { id: 'arvore', nome: 'Árvore ou frutífera', regaCadaDias: 7 }, { id: 'outra', nome: 'Outra', regaCadaDias: 7 },
];

export const NIVEIS: readonly { id: Nivel; nome: string }[] = [{ id: 'leve', nome: 'Leve' }, { id: 'medio', nome: 'Médio' }, { id: 'pesado', nome: 'Pesado' }];

/** `soNoPrazo`: antes do prazo recomeça o relógio, mas não soma pontos, porque o excesso faz mal à planta (como a rega). */
export const CUIDADOS: readonly { id: Exclude<TipoDeCuidado, 'proprio'>; titulo: string; nivel: Nivel; cadaDias: number; soNoPrazo?: boolean }[] = [
  { id: 'adubar', titulo: 'Adubar', nivel: 'leve', cadaDias: 60, soNoPrazo: true },
  { id: 'girar', titulo: 'Girar o vaso', nivel: 'leve', cadaDias: 15 },
  { id: 'pragas', titulo: 'Tratar pragas', nivel: 'medio', cadaDias: 30 },
  { id: 'podar', titulo: 'Podar', nivel: 'medio', cadaDias: 90 },
  { id: 'folhas', titulo: 'Limpar as folhas', nivel: 'medio', cadaDias: 30 },
  { id: 'vaso', titulo: 'Trocar de vaso', nivel: 'pesado', cadaDias: 730 },
];
export const soPagaNoPrazo = (tipo: TipoDeCuidado): boolean => CUIDADOS.some(cuidado => cuidado.id === tipo && cuidado.soNoPrazo);

/** O canteiro que acabou o plantio e ainda não tem outro: descansa, sem pedir água nem cuidado. */
export const canteiroVazio = (planta: Planta): boolean => !planta.plantio && !!planta.plantiosAntigos?.length;
/** As plantas que pedem água e cuidado: nem guardadas, nem canteiro vazio. */
export const pedeCuidado = (planta: Planta): boolean => !planta.guardada && !canteiroVazio(planta);
export const plantasDe = (itens: readonly ItemDoJardim[]) => itens.filter((item): item is Planta => item.kind === 'planta');
export const cuidadosDe = (itens: readonly ItemDoJardim[], plantaId?: string) =>
  itens.filter((item): item is CuidadoDaPlanta => item.kind === 'cuidado' && (plantaId === undefined || item.paiId === plantaId));
