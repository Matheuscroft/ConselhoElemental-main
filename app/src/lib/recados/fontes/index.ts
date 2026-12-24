/** Todas as fontes de recados (ADR-023). Uma fonte que falha não derruba as outras nem o Santuário. Puro. */
import type { Recado } from '../tipos';
import { recadosDaArcadia } from './arcadia';
import { recadosDoAstrolabio } from './astrolabio';
import { recadosDoAtelie } from './atelie';
import { recadosDaBotica } from './botica';
import { recadosDoCaldeirao } from './caldeirao';
import { recadosDosChakras } from './chakras';
import { recadosDoCofre } from './cofre';
import type { EstadoDosRecados, FonteDeRecados, OpcoesDosRecados } from './comum';
import { recadosDasDatas } from './datas';
import { recadosDosDocumentos } from './documentos';
import { recadosDaEnfermaria } from './enfermaria';
import { recadosDoEspelho } from './espelho';
import { recadosDaHidratacao } from './hidratacao';
import { recadosDosIdiomas } from './idiomas';
import { recadosDoBestiario } from './bestiario';
import { recadosDoJardim } from './jardim';
import { recadosDoLacos } from './lacos';
import { recadosDaLeitura } from './leitura';
import { recadosDoLiceu } from './liceu';
import { recadosDasListas } from './listas';
import { recadosDaMare } from './mare';
import { recadosDaMorada } from './morada';
import { recadosDasMetas } from './metas';
import { recadosDoNucleo } from './nucleo';
import { recadosDoOficio } from './oficio';
import { recadosDoOraculo } from './oraculo';
import { recadosDoRepouso } from './repouso';
import { recadosDosTreinos } from './treino';

export type { EstadoDosRecados, OpcoesDosRecados } from './comum';

export const FONTES: readonly FonteDeRecados[] = [
  recadosDoNucleo, recadosDasMetas, recadosDaMare, recadosDoRepouso, recadosDaHidratacao, recadosDoCaldeirao, recadosDaBotica, recadosDoCofre, recadosDoLacos,
  recadosDosTreinos, recadosDoOficio, recadosDoLiceu, recadosDosIdiomas, recadosDaLeitura, recadosDoAtelie, recadosDaMorada, recadosDoJardim, recadosDoBestiario, recadosDoEspelho, recadosDaArcadia,
  recadosDaEnfermaria, recadosDoAstrolabio, recadosDoOraculo, recadosDosChakras, recadosDasListas, recadosDosDocumentos, recadosDasDatas,
];

export function recadosDe(estado: EstadoDosRecados, agora: Date, opcoes: OpcoesDosRecados, fontes: readonly FonteDeRecados[] = FONTES): Recado[] {
  return fontes.flatMap(fonte => {
    try { return fonte(estado, agora, opcoes); } catch { return []; }
  });
}
