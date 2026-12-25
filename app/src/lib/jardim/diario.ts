/**
 * O diário da planta (ADR-029, fase 2): marcos curtos, notas e fotos com data. Não paga nada e não mexe no relógio dos cuidados. Puro.
 */
import type { MarcoDaPlanta, RegistroDeDiario, RegistroDoJardim } from './tipos';

export const MARCOS: readonly { id: MarcoDaPlanta; nome: string }[] = [
  { id: 'folha', nome: 'Folha nova' }, { id: 'flor', nome: 'Floração' }, { id: 'muda', nome: 'Muda' }, { id: 'colheita', nome: 'Colheita' },
];
/** Os marcos que só a horta oferece. */
export const MARCOS_DA_HORTA: typeof MARCOS = [{ id: 'broto', nome: 'Brotou' }, { id: 'ponto', nome: 'No ponto de colher' }];
const TODOS = [...MARCOS, ...MARCOS_DA_HORTA];
export const marcoExiste = (marco: string) => TODOS.some(item => item.id === marco);
export const NOTA_DO_DIARIO_MAX = 500;
export const nomeDoMarco = (marco: MarcoDaPlanta | undefined) => TODOS.find(item => item.id === marco)?.nome;

export type FotoDaPlanta = RegistroDeDiario & { foto: string };

/** O diário de uma planta, o mais novo primeiro. No mesmo dia, o que entrou por último vem antes. */
export function diarioDe(registros: readonly RegistroDoJardim[], plantaId: string): RegistroDeDiario[] {
  return registros.filter((item): item is RegistroDeDiario => item.kind === 'diario' && item.paiId === plantaId)
    .sort((a, b) => b.dia.localeCompare(a.dia) || b.criadoEm.localeCompare(a.criadoEm) || (a.id < b.id ? -1 : 1));
}
/** As fotos da planta, da mais antiga para a mais nova: a ordem do antes e depois. */
export const fotosDaPlanta = (registros: readonly RegistroDoJardim[], plantaId: string): FotoDaPlanta[] =>
  diarioDe(registros, plantaId).filter((item): item is FotoDaPlanta => !!item.foto).reverse();
