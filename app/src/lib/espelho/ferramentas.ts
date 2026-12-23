/** Que ferramenta representa cada cuidado do Espelho. O desenho 3D mora em `components/espelho/ferramentas.ts`. Puro. */
import {
  SUBAREA_BARBA, SUBAREA_CABELO, SUBAREA_HIGIENE, SUBAREA_MAQUIAGEM, SUBAREA_PELE, SUBAREA_PERFUME, SUBAREA_ROUPAS, SUBAREA_UNHAS,
  type FuncaoDoProfissional, type InterruptorId, type Manutencao,
} from './tipos';

export type FerramentaId = 'tesoura' | 'navalha' | 'pincel-de-barba' | 'pincel' | 'pincel-de-tinta' | 'pote' | 'cera' | 'pinca' | 'esmalte' | 'cortador' | 'barbeador' | 'escova' | 'pente' | 'conta-gotas' | 'perfume' | 'cabide';
export const FERRAMENTAS: readonly FerramentaId[] = ['tesoura', 'navalha', 'pincel-de-barba', 'pincel', 'pincel-de-tinta', 'pote', 'cera', 'pinca', 'esmalte', 'cortador', 'barbeador', 'escova', 'pente', 'conta-gotas', 'perfume', 'cabide'];

const POR_TIPO: Readonly<Record<string, FerramentaId>> = {
  'corte-de-cabelo': 'tesoura', 'raiz-ou-tintura': 'pincel-de-tinta', 'hidratacao-profunda': 'pote', 'aparar-a-barba': 'pincel-de-barba', 'desenhar-a-barba': 'navalha', sobrancelha: 'pinca', depilacao: 'cera',
  'unha-da-mao': 'esmalte', 'unha-do-pe': 'cortador', 'troca-da-lamina': 'barbeador', 'troca-da-escova': 'escova', 'lavar-os-pinceis': 'pincel',
};
const POR_SUBAREA: Readonly<Record<string, FerramentaId>> = {
  [SUBAREA_CABELO]: 'pente', [SUBAREA_BARBA]: 'navalha', [SUBAREA_PELE]: 'conta-gotas', [SUBAREA_UNHAS]: 'esmalte', [SUBAREA_HIGIENE]: 'escova', [SUBAREA_MAQUIAGEM]: 'pincel', [SUBAREA_ROUPAS]: 'cabide', [SUBAREA_PERFUME]: 'perfume',
};
const POR_INTERRUPTOR: Readonly<Record<InterruptorId, FerramentaId>> = { cabelo: 'tesoura', barba: 'pincel-de-barba', pele: 'conta-gotas', unhas: 'esmalte', pelos: 'pinca', maquiagem: 'pincel', roupas: 'cabide', perfume: 'perfume' };

const POR_FUNCAO: Readonly<Record<FuncaoDoProfissional, FerramentaId>> = { cabeleireiro: 'tesoura', barbeiro: 'navalha', manicure: 'esmalte', esteticista: 'conta-gotas', depiladora: 'cera', maquiador: 'pincel', outro: 'pente' };

/** Pelo item do catálogo; o cuidado que a pessoa criou usa a subárea. */
export const ferramentaDoCuidado = (cuidado: Pick<Manutencao, 'tipo' | 'subarea'>): FerramentaId => POR_TIPO[cuidado.tipo] ?? POR_SUBAREA[cuidado.subarea] ?? 'pente';
export const ferramentaDoInterruptor = (id: InterruptorId): FerramentaId => POR_INTERRUPTOR[id];
export const ferramentaDaFuncao = (id: FuncaoDoProfissional): FerramentaId => POR_FUNCAO[id];
/** O retrato da ferramenta, já pronto em imagem: aparece mesmo sem WebGL. */
export const retratoDaFerramenta = (id: FerramentaId) => `/espelho/${id}.webp`;
