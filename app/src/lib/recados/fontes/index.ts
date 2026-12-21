/** Todas as fontes de recados da fase 1 (ADR-023). Uma fonte que falha não derruba as outras nem o Santuário. Puro. */
import type { Recado } from '../tipos';
import { recadosDaBotica } from './botica';
import { recadosDoCofre } from './cofre';
import type { EstadoDosRecados, FonteDeRecados, OpcoesDosRecados } from './comum';
import { recadosDaHidratacao } from './hidratacao';
import { recadosDoLacos } from './lacos';
import { recadosDaMare } from './mare';
import { recadosDasMetas } from './metas';
import { recadosDoNucleo } from './nucleo';

export type { EstadoDosRecados, OpcoesDosRecados } from './comum';

export const FONTES: readonly FonteDeRecados[] = [recadosDoNucleo, recadosDasMetas, recadosDaMare, recadosDaHidratacao, recadosDaBotica, recadosDoCofre, recadosDoLacos];

export function recadosDe(estado: EstadoDosRecados, agora: Date, opcoes: OpcoesDosRecados, fontes: readonly FonteDeRecados[] = FONTES): Recado[] {
  return fontes.flatMap(fonte => {
    try { return fonte(estado, agora, opcoes); } catch { return []; }
  });
}
