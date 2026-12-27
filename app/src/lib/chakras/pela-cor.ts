/**
 * Pedras e comidas de cada chakra (Matheus, 26/12/2026). As listas que circulam são modernas, não concordam entre si e seguem a cor; aqui também é só a cor. As
 * pedras são as do Compêndio (o id é o de lá), e as comidas foram escolhidas pelo app. Não curam nem abrem nada.
 */
import type { ChakraId } from './chakras';

export const PELA_COR: Readonly<Record<ChakraId, { cor: string; pedras: readonly { id: string; nome: string }[]; comidas: string }>> = {
  raiz: { cor: 'Vermelho', pedras: [{ id: 'granada', nome: 'Granada' }, { id: 'jaspe', nome: 'Jaspe' }], comidas: 'Beterraba, tomate, morango' },
  sacral: { cor: 'Laranja', pedras: [{ id: 'cornalina', nome: 'Cornalina' }, { id: 'ambar', nome: 'Âmbar' }], comidas: 'Cenoura, abóbora, laranja' },
  plexo: { cor: 'Amarelo', pedras: [{ id: 'citrino', nome: 'Citrino' }, { id: 'topazio', nome: 'Topázio' }], comidas: 'Milho, banana, abacaxi' },
  cardiaco: { cor: 'Verde', pedras: [{ id: 'jade', nome: 'Jade' }, { id: 'malaquita', nome: 'Malaquita' }], comidas: 'Couve, abacate, limão' },
  laringeo: { cor: 'Azul-claro', pedras: [{ id: 'turquesa', nome: 'Turquesa' }], comidas: 'Mirtilo. Quase nada que se come é azul' },
  frontal: { cor: 'Azul-escuro', pedras: [{ id: 'lapis-lazuli', nome: 'Lápis-lazúli' }, { id: 'safira', nome: 'Safira' }], comidas: 'Ameixa, uva, amora' },
  coronario: { cor: 'Violeta', pedras: [{ id: 'ametista', nome: 'Ametista' }], comidas: 'Repolho roxo, berinjela, batata-doce roxa' },
};

export const AVISO_DA_COR = 'São listas de hoje, feitas pela cor, e cada uma diz uma coisa. Não há prova de que pedra cure. As comidas quem escolheu foi o app.';
