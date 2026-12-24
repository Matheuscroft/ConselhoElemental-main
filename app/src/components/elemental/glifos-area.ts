import { AREAS_WITH_SUBAREAS } from '@/constants/areas-with-subareas';
import type { ElementId } from '@/types';

/** Glifo de área da vida: grade 24x24, só M L H V A Z, sem cor própria (vem de currentColor). */
export interface GlifoAreaDados { traco: string; nucleo?: string; ornamento?: string }

/** Menor tamanho em px em que o glifo lê bem; abaixo de 16 px nenhuma área ganha glifo. */
export const GLIFO_TAMANHO_MIN = 16;
/** Áreas densas: só a partir de 20 px. */
export const GLIFOS_DENSOS: readonly string[] = ['area-familia', 'area-comunidade', 'area-arte', 'area-tecnologia'];

export const GLIFOS_AREA: Record<string, GlifoAreaDados> = {
  // Exercício Físico
  'area-saude': { traco: 'M4.5 21H19.5A8.5 6.5 0 1 0 4.5 21Z M7.5 11.5 6.5 6.5A2.5 2.5 0 0 1 9 4H15A2.5 2.5 0 0 1 17.5 6.5L16.5 11.5 M9.8 10.6V8.6H14.2V10.6', nucleo: 'M4.5 21H19.5A8.5 6.5 0 1 0 4.5 21Z', ornamento: 'M9 16h2 M13 16h2 M3 22.5h18' },
  // Saúde Física
  'area-saude-fisica': { traco: 'M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16Z M10.2 7.5h3.6v2.7h2.7v3.6h-2.7v2.7h-3.6v-2.7H7.5v-3.6h2.7Z', nucleo: 'M10.2 7.5h3.6v2.7h2.7v3.6h-2.7v2.7h-3.6v-2.7H7.5v-3.6h2.7Z', ornamento: 'M12 1.8h.01 M12 22.2h.01' },
  // Nutrição
  'area-nutricao': { traco: 'M5 19A12 12 0 0 1 19 5 12 12 0 0 1 5 19Z M5 19 3 21 M5 19 14 10 M9 15 8.6 11.8 M12 12 15.2 12.4', nucleo: 'M5 19A12 12 0 0 1 19 5 12 12 0 0 1 5 19Z', ornamento: 'M5.5 5.5h.01 M19 19h.01' },
  // Sono & Recuperação
  'area-sono': { traco: 'M4 11A9 9 0 0 0 20 11 M7 14.4 5.8 16.6 M12 15.9V18.6 M17 14.4 18.2 16.6', ornamento: 'M18.5 4.5h.01 M21 7.5h.01 M16 3h.01' },
  // Finanças
  'area-financas': { traco: 'M6 7a6 2.2 0 1 0 12 0 6 2.2 0 1 0-12 0Z M6 7v10 M18 7v10 M6 10.3a6 2.2 0 0 0 12 0 M6 13.6a6 2.2 0 0 0 12 0 M6 17a6 2.2 0 0 0 12 0', nucleo: 'M6 7a6 2.2 0 1 0 12 0 6 2.2 0 1 0-12 0Z', ornamento: 'M20.5 4h.01 M3.5 4.5h.01 M3 21.5h18' },
  // Casa & Ambiente
  'area-casa': { traco: 'M3.5 11 12 4l8.5 7 M6 9.5V20h12V9.5 M10 20v-5h4v5', nucleo: 'M10 20v-5h4v5Z', ornamento: 'M16 6.5V3.5 M3 22h18' },
  // Disciplina & Rotina
  'area-rotina': { traco: 'M8.5 3.5h7l3.5 17h-14Z M6.3 14.5h11.4 M12 14.5 14.8 6 M14 7.3 14.9 8.3 14 9.3 13.1 8.3Z', nucleo: 'M14 7.3 14.9 8.3 14 9.3 13.1 8.3Z', ornamento: 'M3 20.5h.01 M21 20.5h.01 M12 1.6h.01' },
  // Cuidado pessoal: o espelho de mão coroado de folhas, com a estrela de quatro pontas no vidro.
  'area-cuidado-pessoal': { traco: 'M12 2.5a5.6 6.8 0 1 0 0 13.6 5.6 6.8 0 1 0 0-13.6Z M10.8 16v1.6h2.4V16 M11.2 17.6 10.7 21.5h2.6l-.5-3.9 M12 5.6 12.9 8.4 15.4 9.3 12.9 10.2 12 13 11.1 10.2 8.6 9.3 11.1 8.4Z M7.8 14.6A4 4 0 0 0 3.6 17.4A4 4 0 0 0 7.8 14.6Z M16.2 14.6A4 4 0 0 1 20.4 17.4A4 4 0 0 1 16.2 14.6Z', nucleo: 'M12 5.6 12.9 8.4 15.4 9.3 12.9 10.2 12 13 11.1 10.2 8.6 9.3 11.1 8.4Z', ornamento: 'M3.8 6h.01 M20.2 6h.01 M12 23h.01' },
  // Logística
  'area-veiculos': { traco: 'M12 4a8 8 0 1 0 0 16 8 8 0 1 0 0-16Z M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5Z M12 4v5.5 M12 14.5V20 M4 12h5.5 M14.5 12H20', nucleo: 'M12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 1 0 0-5Z' },
  'area-logistica': { traco: 'M4 11V9a8 4 0 0 1 16 0v2Z M4 11h16v9H4Z M8 11v9 M16 11v9 M10.8 9.8h2.4v3h-2.4Z', nucleo: 'M10.8 9.8h2.4v3h-2.4Z', ornamento: 'M2.5 22h19' },
  // Mobilidade
  'area-mobilidade': { traco: 'M12 9a2 2 0 1 0 0 4 2 2 0 1 0 0-4Z M12 9V3.5 M10.6 12.4 5 18 M16.9 6.1A7 7 0 0 1 16.9 15.9', nucleo: 'M12 9a2 2 0 1 0 0 4 2 2 0 1 0 0-4Z', ornamento: 'M16.9 15.9h.01 M3 21h.01 M21 21h.01' },
  // Técnica: o esquadro, com o losango no vértice e as marcas da régua na borda.
  'area-tecnica': { traco: 'M4 4V20H20Z M7.5 12.5V16.5H11.5Z', nucleo: 'M4 2.5 5.5 4 4 5.5 2.5 4Z', ornamento: 'M6 8.5H8 M6 11H7.2 M12.5 18V16 M15 18V16.8' },
  // Natureza: a árvore de copa cheia, com a raiz na terra (provisório; o desenho final passa por Fábio).
  'area-natureza': { traco: 'M12 3A5.5 5.5 0 0 1 12 14 5.5 5.5 0 0 1 12 3Z M12 8.5V20 M12 12 14.5 9.8 M12 20 8.5 21.5 M12 20 15.5 21.5', nucleo: 'M12 3A5.5 5.5 0 0 1 12 14 5.5 5.5 0 0 1 12 3Z', ornamento: 'M4 20h2 M18 20h2' },
  // Carreira
  'area-carreira': { traco: 'M3 20.5h5.5V16h5v-4.5h5V7h2.5 M4.5 12.5 11 6 M8 5.5h3.5V9', nucleo: 'M8 5.5h3.5V9Z', ornamento: 'M3 22.5h18 M20.5 4h.01' },
  // Profissão
  'area-profissao': { traco: 'M3.5 8h17v11.5h-17Z M9 8V5.5h6V8 M3.5 12.5h17 M11 11.5h2v2.5h-2Z', nucleo: 'M11 11.5h2v2.5h-2Z', ornamento: 'M2.5 21.5h.01 M21.5 21.5h.01' },
  // Empreendedorismo
  'area-empreendedorismo': { traco: 'M4 4.5h16l1.5 5h-19Z M2.5 9.5a2.4 2.4 0 0 0 4.75 0 2.4 2.4 0 0 0 4.75 0 2.4 2.4 0 0 0 4.75 0 2.4 2.4 0 0 0 4.75 0 M9.5 4.5 8.6 9.5 M14.5 4.5l.9 5 M5 12v8.5 M19 12v8.5', nucleo: 'M4 4.5h16l1.5 5h-19Z', ornamento: 'M3 20.5h18 M12 2.5h.01' },
  // Projetos Pessoais
  'area-projetos': { traco: 'M4 3.5V20h16.5Z M8 11.5V16h4.5Z', nucleo: 'M8 11.5V16h4.5Z', ornamento: 'M4 7.5h1.8 M4 11h1.8 M4 14.5h1.8 M20 3.5h.01' },
  // Liderança
  'area-lideranca': { traco: 'M4 18.5 3 8 8 12 12 5 16 12 21 8 20 18.5Z M4.5 21h15 M12 12.8 13.3 14.6 12 16.4 10.7 14.6Z', nucleo: 'M12 12.8 13.3 14.6 12 16.4 10.7 14.6Z', ornamento: 'M3 6h.01 M12 2.8h.01 M21 6h.01' },
  // Alta Performance
  'area-alta-performance': { traco: 'M3 20.5V14h6v6.5 M9 20.5V9h6v11.5 M15 20.5v-4h6v4 M2.5 20.5h19 M12 2.8 12.85 4.35 14.4 5.2 12.85 6.05 12 7.6 11.15 6.05 9.6 5.2 11.15 4.35Z', nucleo: 'M12 2.8 12.85 4.35 14.4 5.2 12.85 6.05 12 7.6 11.15 6.05 9.6 5.2 11.15 4.35Z', ornamento: 'M5 11.5h2 M17 14h2' },
  // Arte & Expressão
  'area-arte': { traco: 'M19.4 16.2A8.5 8.5 0 1 0 14.2 20.2 4 4 0 0 1 19.4 16.2Z M12.8 12.4a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 1 0 0-3.2Z M7.8 9.9a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 1 0 0-2.2Z M9.8 6.1a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 1 0 0-2.2Z M14.2 5.699999999999999a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 1 0 0-2.2Z', nucleo: 'M7.8 9.9a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 1 0 0-2.2Z', ornamento: 'M21 6l-2.5 2.5 M2.5 20.5h.01' },
  // Marca Pessoal
  'area-marca-pessoal': { traco: 'M12 3 19 5.5v6a8.5 8.5 0 0 1-7 9 8.5 8.5 0 0 1-7-9v-6Z M12 7.2 13.1 9.9 15.8 11 13.1 12.1 12 14.8 10.9 12.1 8.2 11 10.9 9.9Z', nucleo: 'M12 7.2 13.1 9.9 15.8 11 13.1 12.1 12 14.8 10.9 12.1 8.2 11 10.9 9.9Z', ornamento: 'M12 1.4h.01 M3 4.5h.01 M21 4.5h.01' },
  // Vontade: a chama de pé, com o coração aceso (provisório).
  'area-vontade': { traco: 'M12 2.5A14 14 0 0 1 18 13.5A6 6 0 0 1 6 13.5A14 14 0 0 1 12 2.5Z M12 10.5 14 14 12 17.5 10 14Z', nucleo: 'M12 10.5 14 14 12 17.5 10 14Z', ornamento: 'M7 22h10' },
  // Relacionamentos
  'area-relacionamentos': { traco: 'M9 7a5 5 0 1 0 0 10 5 5 0 1 0 0-10Z M15 7a5 5 0 1 0 0 10 5 5 0 1 0 0-10Z', nucleo: 'M12 8A5 5 0 0 1 12 16 5 5 0 0 1 12 8Z', ornamento: 'M12 4h.01 M12 20h.01' },
  // Família
  'area-familia': { traco: 'M12 4a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 1 0 0-4.4Z M8.5 13a3.5 3.5 0 0 1 7 0 M6.5 6.6000000000000005a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 1 0 0-3.4Z M3.8 15a2.7 2.7 0 0 1 5.4 0 M17.5 6.6000000000000005a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 1 0 0-3.4Z M14.8 15a2.7 2.7 0 0 1 5.4 0 M3 17A12 12 0 0 0 21 17', nucleo: 'M12 4a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 1 0 0-4.4Z', ornamento: 'M12 2h.01' },
  // Espiritualidade
  'area-espiritualidade': { traco: 'M12 5.5A7 7 0 0 1 12 17 7 7 0 0 1 12 5.5Z M12 17A7 7 0 0 1 5 10 7 7 0 0 1 12 17Z M12 17A7 7 0 0 0 19 10 7 7 0 0 0 12 17Z M3.5 17h17', nucleo: 'M12 5.5A7 7 0 0 1 12 17 7 7 0 0 1 12 5.5Z', ornamento: 'M7 20h10 M12 2.5h.01' },
  // Desenvolvimento pessoal
  'area-desenvolvimento-pessoal': { traco: 'M12 3a5.5 6.5 0 1 0 0 13 5.5 6.5 0 1 0 0-13Z M12 16v5.5 M10.5 21.5h3 M12 7.3 12.9 9.5 12 11.7 11.1 9.5Z', nucleo: 'M12 7.3 12.9 9.5 12 11.7 11.1 9.5Z', ornamento: 'M12 4.3a4.2 5.2 0 1 0 0 10.4 4.2 5.2 0 1 0 0-10.4Z' },
  // Emoções & Saúde Mental
  'area-emocoes': { traco: 'M5.5 12.5A3.8 3.8 0 1 1 12 9.8 3.8 3.8 0 1 1 18.5 12.5L12 19.5Z M8 13.5a2 2 0 0 1 4 0 2 2 0 0 0 4 0', nucleo: 'M8 13.5a2 2 0 0 1 4 0 2 2 0 0 0 4 0L12 19.5Z', ornamento: 'M3 6h.01 M21 6h.01' },
  // Lazer: a rede entre duas árvores, sob o sol.
  'area-lazer': { traco: 'M4.5 21V10.5 M19.5 21V10.5 M4.5 10.5A2.2 2.2 0 0 1 2.8 7 2.4 2.4 0 0 1 7.2 6.4 2.2 2.2 0 0 1 6.5 10.5Z M19.5 10.5A2.2 2.2 0 0 0 21.2 7 2.4 2.4 0 0 0 16.8 6.4 2.2 2.2 0 0 0 17.5 10.5Z M4.5 13A9 9 0 0 0 19.5 13 M4.5 13A13 13 0 0 0 19.5 13', nucleo: 'M4.5 13A9 9 0 0 0 19.5 13A13 13 0 0 1 4.5 13Z', ornamento: 'M12 5A1.7 1.7 0 1 0 12 8.4A1.7 1.7 0 1 0 12 5Z M3 21.5H21' },
  // Fonte: o jato que se abre e cai dos dois lados na bacia (provisório; o desenho final passa por Fábio).
  'area-fonte': { traco: 'M12 13V5 M12 7.5A3.3 3.3 0 0 0 5.8 9V10.8 M12 7.5A3.3 3.3 0 0 1 18.2 9V10.8 M3.5 13H20.5A8.5 5.5 0 0 1 3.5 13Z M12 18.5V21.5 M8 21.5H16', nucleo: 'M3.5 13H20.5A8.5 5.5 0 0 1 3.5 13Z', ornamento: 'M12 2.5h.01 M8.8 3.8h.01 M15.2 3.8h.01' },
  // Comunidade & Impacto Social
  'area-comunidade': { traco: 'M12 5.5 18.7 10.3 16.1 18.2H7.9L5.3 10.3Z M12 3.9a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 1 0 0-3.2Z M18.7 8.700000000000001a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 1 0 0-3.2Z M16.1 16.599999999999998a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 1 0 0-3.2Z M7.9 16.599999999999998a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 1 0 0-3.2Z M5.3 8.700000000000001a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 1 0 0-3.2Z', nucleo: 'M12 11 13.3 12.8 12 14.6 10.7 12.8Z', ornamento: 'M12 11 13.3 12.8 12 14.6 10.7 12.8Z' },
  // Estudos
  'area-estudos': { traco: 'M12 5 21.5 9.5 12 14 2.5 9.5Z M6.5 11.5V16a5.5 2.5 0 0 0 11 0v-4.5 M21.5 9.5V15 M21.5 16.5h.01', nucleo: 'M12 5 21.5 9.5 12 14 2.5 9.5Z', ornamento: 'M12 2.5h.01 M3 20h.01' },
  // Leitura & Conteúdo
  'area-leitura': { traco: 'M6 5a1.5 1.5 0 0 1 1.5-1.5H18v17H7.5A1.5 1.5 0 0 1 6 19Z M6 19a1.5 1.5 0 0 1 1.5-1.5H18 M8.5 3.5v14 M13 3.5v7l1.5-1.5 1.5 1.5v-7', nucleo: 'M13 3.5v7l1.5-1.5 1.5 1.5v-7Z', ornamento: 'M9 7.5h2 M9 10h2' },
  // Comunicação
  'area-comunicacao': { traco: 'M4 5h16v10.5h-8l-4.5 4v-4H4Z M7.5 8.5h9 M7.5 12h6', nucleo: 'M12 15.5 7.5 19.5v-4Z', ornamento: 'M20.5 2.5h.01 M2.5 20.5h.01' },
  // Tecnologia
  'area-tecnologia': { traco: 'M7 7h10v10H7Z M10 10h4v4h-4Z M10 7V4 M14 7V4 M10 17v3 M14 17v3 M7 10H4 M7 14H4 M17 10h3 M17 14h3', nucleo: 'M10 10h4v4h-4Z', ornamento: 'M2.5 2.5h.01 M21.5 2.5h.01 M2.5 21.5h.01 M21.5 21.5h.01' },
  // Respiração: três sopros que se enrolam (provisório).
  'area-respiracao': { traco: 'M3 9H14A2.8 2.8 0 1 0 11.2 6.2 M3 13H18A2.8 2.8 0 1 1 15.2 15.8 M3 17H9.5A2.2 2.2 0 1 1 7.3 19.2', ornamento: 'M20.5 9h.01 M3 5h.01' },
  // Pesquisa & Análise
  'area-pesquisa': { traco: 'M4.2 13.2 15.6 6.6 17.4 9.7 6 16.3Z M16.5 5.2 18.9 9.4 M10.8 11.6 7.5 20.5 M10.8 11.6 14 20.5 M6 3.5 6.6 5 8 5.5 6.6 6 6 7.5 5.4 6 4 5.5 5.4 5Z', nucleo: 'M6 3.5 6.6 5 8 5.5 6.6 6 6 7.5 5.4 6 4 5.5 5.4 5Z', ornamento: 'M21 3h.01 M19 13.5h.01 M5 21.5h12' },
  // Planejamento & Estratégia
  'area-planejamento': { traco: 'M8 9.5V5h2v1.6h1V5h2v1.6h1V5h2v4.5Z M9.2 9.5 8.4 17.5h7.2l-.8-8 M6.5 20.5h11l-1.2-3H7.7Z', nucleo: 'M8 9.5V5h2v1.6h1V5h2v1.6h1V5h2v4.5Z', ornamento: 'M12 2.5h.01 M4 22h16' },
  // Criatividade Intelectual
  'area-criatividade': { traco: 'M9 17.5v-2.1A6.5 6.5 0 1 1 15 15.4v2.1Z M9.5 19.5h5 M10.5 21.5h3 M12 7 12.9 9.6 15.5 10.5 12.9 11.4 12 14 11.1 11.4 8.5 10.5 11.1 9.6Z', nucleo: 'M12 7 12.9 9.6 15.5 10.5 12.9 11.4 12 14 11.1 11.4 8.5 10.5 11.1 9.6Z', ornamento: 'M4 4.5 5.2 5.7 M20 4.5 18.8 5.7 M2.5 10.5H4 M20 10.5h1.5' },
};

const AREA_POR_ID = new Map<string, string>();
for (const area of AREAS_WITH_SUBAREAS) {
  AREA_POR_ID.set(area.id, area.id);
  for (const sub of area.subareas ?? []) AREA_POR_ID.set(sub.id, area.id);
}

/** Id da área-mãe (a própria área, ou a mãe de uma subárea); null se desconhecido ou personalizado. */
export function areaMaeId(areaId: string | null | undefined): string | null {
  return areaId ? AREA_POR_ID.get(areaId) ?? null : null;
}

/** Glifo da área; subárea devolve o da mãe; personalizada ou desconhecida devolve null (só o selo do elemento). */
export function glifoDaArea(areaId: string | null | undefined, elementId?: ElementId | string): GlifoAreaDados | null {
  void elementId; // o glifo depende só da área; o elemento fica na assinatura para quem já o tem à mão.
  const mae = areaMaeId(areaId);
  return mae ? GLIFOS_AREA[mae] ?? null : null;
}

/** Menor tamanho permitido para esta área (16, ou 20 nas densas); o chamador esconde o glifo abaixo disso. */
export function tamanhoMinimoGlifo(areaId: string | null | undefined): number {
  const mae = areaMaeId(areaId);
  return mae && GLIFOS_DENSOS.includes(mae) ? 20 : GLIFO_TAMANHO_MIN;
}
