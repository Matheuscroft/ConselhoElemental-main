/**
 * O que o cartão do Santuário pode mostrar (ADR-017): o gesto do foco ou um convite neutro. O Santuário fica à vista,
 * então daqui não sai nome de chakra, estado, frase, resposta nem nota.
 */
import { GESTOS } from './chakras';
import { gestosDoEstado, lerLeiturasDosChakras } from './leitura';
import { lerPraticasDosChakras } from './praticas';

export interface NoSantuario { titulo: string; detalhe: string }

export function noSantuario(guardado: unknown): NoSantuario {
  const ultima = lerLeiturasDosChakras(guardado)[0];
  if (!ultima) return { titulo: 'Conhecer os sete', detalhe: 'Observe como você tem passado.' };
  if (!ultima.foco) return { titulo: 'Observar os sete', detalhe: 'Sem foco escolhido.' };
  const gestos = gestosDoEstado(ultima.estados[ultima.foco]);
  // Com dois gestos possíveis, escolher fica para dentro do módulo.
  return gestos.length === 1 ? { titulo: 'Gesto do foco', detalhe: GESTOS[ultima.foco][gestos[0]] } : { titulo: 'Seu foco', detalhe: 'Há um gesto para escolher.' };
}

/** Para os recados do Santuário (ADR-023): só o dia da última prática, nada do chakra nem do estado. */
export const diaDaUltimaPratica = (guardado: unknown): string | null => lerPraticasDosChakras(guardado)[0]?.dia ?? null;
