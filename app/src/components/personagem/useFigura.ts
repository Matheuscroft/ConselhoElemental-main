import { useState } from 'react';
import type { ComDetalhes } from '@/lib/personagem/retrato';
import { temPlaca } from '@/lib/personagem3d/placa';
import { NITIDEZ_DO_QUADRO, QUADROS, marcosDaFigura, type Quadro } from '@/lib/personagem3d/quadros';
import { useRetrato } from './useRetrato';

const imagem = { w: QUADROS.acolhe.w * NITIDEZ_DO_QUADRO, h: QUADROS.acolhe.h * NITIDEZ_DO_QUADRO };
/** A pessoa viva do Santuário, para pôr os orbes em volta dela: o quadro inteiro é a imagem. */
export const FIGURA_NO_SANTUARIO = { imagem, janela: { x: 0, y: 0, ...imagem }, marcos: marcosDaFigura() };

/**
 * Se a pessoa entra viva, em 3D, nesta tela: foi criada em 3D e o aparelho consegue desenhar. `foto` é a imagem dela
 * parada, quando já existe. Só medidas aqui; o motor é baixado por `Figura`.
 */
export function useFigura(mago: ComDetalhes | null, quadro: Quadro): { em3D: boolean; foto: string | null } {
  const [placa] = useState(temPlaca);
  const retrato = useRetrato(placa ? mago : null, quadro);
  return { em3D: placa && Boolean(mago?.detalhes) && retrato !== null, foto: retrato && retrato !== 'fazendo' ? retrato.url : null };
}
