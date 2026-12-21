/** Todas as fontes de recados (ADR-023). Uma fonte que falha não derruba as outras nem o Santuário. Puro. */
import type { Recado } from '../tipos';
import { recadosDoAtelie } from './atelie';
import { recadosDaBotica } from './botica';
import { recadosDoCaldeirao } from './caldeirao';
import { recadosDoCofre } from './cofre';
import type { EstadoDosRecados, FonteDeRecados, OpcoesDosRecados } from './comum';
import { recadosDaHidratacao } from './hidratacao';
import { recadosDosIdiomas } from './idiomas';
import { recadosDoLacos } from './lacos';
import { recadosDaLeitura } from './leitura';
import { recadosDoLiceu } from './liceu';
import { recadosDaMare } from './mare';
import { recadosDasMetas } from './metas';
import { recadosDoNucleo } from './nucleo';
import { recadosDoOficio } from './oficio';
import { recadosDoRepouso } from './repouso';
import { recadosDosTreinos } from './treino';

export type { EstadoDosRecados, OpcoesDosRecados } from './comum';

export const FONTES: readonly FonteDeRecados[] = [
  recadosDoNucleo, recadosDasMetas, recadosDaMare, recadosDoRepouso, recadosDaHidratacao, recadosDoCaldeirao, recadosDaBotica, recadosDoCofre, recadosDoLacos,
  recadosDosTreinos, recadosDoOficio, recadosDoLiceu, recadosDosIdiomas, recadosDaLeitura, recadosDoAtelie,
];

export function recadosDe(estado: EstadoDosRecados, agora: Date, opcoes: OpcoesDosRecados, fontes: readonly FonteDeRecados[] = FONTES): Recado[] {
  return fontes.flatMap(fonte => {
    try { return fonte(estado, agora, opcoes); } catch { return []; }
  });
}
