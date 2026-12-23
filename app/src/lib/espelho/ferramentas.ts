/** Que ferramenta representa cada cuidado do Espelho. O desenho 3D mora em `components/espelho/ferramentas.ts`. Puro. */
import {
  SUBAREA_BARBA, SUBAREA_CABELO, SUBAREA_HIGIENE, SUBAREA_MAQUIAGEM, SUBAREA_PELE, SUBAREA_PERFUME, SUBAREA_ROUPAS, SUBAREA_UNHAS,
  type FuncaoDoProfissional, type InterruptorId, type Manutencao,
} from './tipos';

/** Um frasco de vidro para cada tipo de produto da prateleira. */
export type TipoDeFrasco = 'limpador' | 'hidratante' | 'protetor' | 'serum' | 'shampoo' | 'condicionador' | 'pomada' | 'oleo-de-barba' | 'unhas' | 'maquiagem' | 'perfume' | 'higiene' | 'outro';
export type FrascoId = `frasco-${TipoDeFrasco}`;
export const TIPOS_DE_FRASCO: readonly TipoDeFrasco[] = ['limpador', 'hidratante', 'protetor', 'serum', 'shampoo', 'condicionador', 'pomada', 'oleo-de-barba', 'unhas', 'maquiagem', 'perfume', 'higiene', 'outro'];
export const frascoDoTipo = (tipo: string): TipoDeFrasco => TIPOS_DE_FRASCO.find(item => item === tipo) ?? 'outro';
export type FerramentaId = 'tesoura' | 'navalha' | 'pincel-de-barba' | 'pincel' | 'pincel-de-tinta' | 'pote' | 'cera' | 'pinca' | 'esmalte' | 'cortador' | 'barbeador' | 'escova' | 'pente' | 'conta-gotas' | 'perfume' | 'cabide' | 'toalha' | 'chuveiro' | FrascoId;
export const FERRAMENTAS: readonly FerramentaId[] = ['tesoura', 'navalha', 'pincel-de-barba', 'pincel', 'pincel-de-tinta', 'pote', 'cera', 'pinca', 'esmalte', 'cortador', 'barbeador', 'escova', 'pente', 'conta-gotas', 'perfume', 'cabide', 'toalha', 'chuveiro', ...TIPOS_DE_FRASCO.map((tipo): FrascoId => `frasco-${tipo}`)];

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
/** O retrato do frasco de um tipo de produto. */
export const retratoDoProduto = (tipo: string) => retratoDaFerramenta(`frasco-${frascoDoTipo(tipo)}`);

const semAcento = (texto: string) => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/** O que cada passo pede, pelas palavras dele. A primeira regra que serve ganha, então as mais precisas vêm antes. */
const POR_PALAVRA: readonly (readonly [RegExp, FerramentaId])[] = [
  [/dente|fio dental|bochech/, 'escova'], [/remov|demaquil|tirar a maqui/, 'toalha'], [/protetor|filtro solar|fps/, 'frasco-protetor'], [/condicionador/, 'frasco-condicionador'], [/shampoo|xampu|lavar o cabelo/, 'frasco-shampoo'], [/lavar a barba|espuma/, 'pincel-de-barba'],
  [/ensaboar|sabonete liquido|desodorante/, 'frasco-higiene'], [/pentear|escovar/, 'pente'], [/lavar o corpo|banho|enxag|molhar|chuveiro|ducha/, 'chuveiro'], [/secar|toalha/, 'toalha'], [/mascara/, 'pote'], [/oleo|balm/, 'frasco-oleo-de-barba'],
  [/serum|tratar|vitamina|acido|retinol/, 'frasco-serum'], [/hidrat|creme/, 'frasco-hidratante'], [/limpar|sabonete|lavar o rosto|tonico/, 'frasco-limpador'], [/pomada|cera de|gel|finaliza/, 'frasco-pomada'], [/barbear|lamina|raspar/, 'barbeador'], [/aparar|cortar o cabelo/, 'tesoura'],
  [/esmalte/, 'frasco-unhas'], [/unha/, 'cortador'], [/sobrancelha|pinca/, 'pinca'], [/perfume|colonia/, 'frasco-perfume'], [/base|corretivo|batom|rimel|maqui/, 'frasco-maquiagem'], [/lavar/, 'frasco-shampoo'], [/roupa|vestir/, 'cabide'],
];
/** A ferramenta de um passo de rotina: pelas palavras dele; sem pista, pela subárea. */
export const ferramentaDoPasso = (titulo: string, subarea: string): FerramentaId => { const texto = semAcento(titulo); return POR_PALAVRA.find(([regra]) => regra.test(texto))?.[1] ?? POR_SUBAREA[subarea] ?? 'pente'; };
export const ferramentaDaSubarea = (subarea: string): FerramentaId => POR_SUBAREA[subarea] ?? 'pente';
