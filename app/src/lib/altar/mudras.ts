/**
 * Os gestos das mãos (Matheus, 26/12/2026), com o desenho em `components/altar/Mudras.tsx`. A posição dos dedos e o sentido saem da lista de mudras do yoga. Nenhuma
 * das fontes lidas liga um mudra a um chakra, e o app também não liga. Puro.
 */
export type Dedo = 'indicador' | 'medio' | 'anelar' | 'minimo';
/** `toca`: a ponta do dedo encontra a do polegar. `dobra`: o dedo se deita e o polegar o segura. */
export type FormaDaMao = { toca: readonly Dedo[] } | { dobra: Dedo } | { duas: 'juntas' | 'colo' };
export interface Mudra { id: string; nome: string; sentido: string; como: string; forma: FormaDaMao }

export const MUDRAS: readonly Mudra[] = [
  { id: 'chin', nome: 'Chin e jnana', sentido: 'Consciência e conhecimento', como: 'A ponta do indicador toca o polegar, e os outros três ficam esticados. Palma para cima é chin, da consciência. Para baixo é jnana, do conhecimento.', forma: { toca: ['indicador'] } },
  { id: 'prana', nome: 'Prana', sentido: 'Acordar a força da vida', como: 'As pontas do anelar e do mínimo tocam o polegar. O indicador e o médio ficam esticados.', forma: { toca: ['anelar', 'minimo'] } },
  { id: 'apana', nome: 'Apana', sentido: 'A força da vida', como: 'As pontas do médio e do anelar tocam o polegar. O indicador e o mínimo ficam esticados.', forma: { toca: ['medio', 'anelar'] } },
  { id: 'vayu', nome: 'Vayu', sentido: 'O ar', como: 'O indicador se dobra até a base do polegar, que se deita sobre ele. Os outros três ficam esticados.', forma: { dobra: 'indicador' } },
  { id: 'shunya', nome: 'Shunya', sentido: 'O vazio', como: 'O médio se dobra e o polegar se deita sobre ele. Os outros três ficam esticados.', forma: { dobra: 'medio' } },
  { id: 'prithvi', nome: 'Prithvi', sentido: 'A terra', como: 'O anelar se dobra e o polegar se deita sobre ele. Os outros três ficam esticados.', forma: { dobra: 'anelar' } },
  { id: 'dhyana', nome: 'Dhyana', sentido: 'Meditação', como: 'As duas mãos no colo, uma sobre a outra, com as palmas para cima. Os polegares se tocam.', forma: { duas: 'colo' } },
  { id: 'anjali', nome: 'Anjali', sentido: 'Reverência', como: 'As palmas se encontram, com os dedos para cima. Pode ser diante do peito, da testa ou acima da cabeça.', forma: { duas: 'juntas' } },
];

export const TEXTOS_DOS_MUDRAS = {
  abertura: 'Mudra é um gesto com sentido. Toque num para ver como se faz.',
  cuidado: 'Segure de leve, por poucos minutos, enquanto respira ou medita. Se a mão doer, solte. O gesto não trata doença.',
  chakras: 'Há listas que dão um mudra a cada chakra, mas as fontes que lemos não fazem essa ligação. Por isso eles valem para os sete: escolha pelo sentido.',
  fonte: { nome: 'Mudras do yoga', url: 'https://en.wikipedia.org/wiki/List_of_mudras_(yoga)' },
} as const;
