/**
 * Ids do Diário do Aprendiz. O Diário é derivado do estado da conta: nada aqui escreve em store, backup ou pontuação.
 */

export const CAPITULO_IDS = ['despertar', 'ritual', 'ciclo', 'trilha', 'grimorio'] as const;
export type CapituloId = (typeof CAPITULO_IDS)[number];

export const PROVA_IDS = [
  'despertar.chamado',
  'despertar.dominios',
  'ritual.primeiro-selo',
  'ritual.duas-forcas',
  'ritual.equilibrio',
  'ciclo.fio',
  'ciclo.primeira-volta',
  'ciclo.tres-dias',
  'ciclo.mapa-do-tempo',
  'trilha.caminho',
  'trilha.primeiro-passo',
  'trilha.ideia-guardada',
  'grimorio.espelho',
  'grimorio.ceu',
] as const;
export type ProvaId = (typeof PROVA_IDS)[number];

export type VisitaId = 'pilares' | 'temporal' | 'lua' | 'astrolabio' | 'elemento';
export type VozId = 'terra' | 'fogo' | 'agua' | 'ar' | 'conselho';
export type EstadoDoCapitulo = 'adormecido' | 'aberto' | 'selado';
