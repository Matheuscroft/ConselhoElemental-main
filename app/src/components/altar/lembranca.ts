import { dataCurta } from '@/components/liceu/comum';
import { TIPOS_DE_MOMENTO, type Momento } from '@/lib/lacos/tipos';

export const nomeDaLembranca = (momento: Momento) => `${momento.titulo || momento.lugar || TIPOS_DE_MOMENTO[momento.tipo]}, ${dataCurta(momento.dia)}`;
