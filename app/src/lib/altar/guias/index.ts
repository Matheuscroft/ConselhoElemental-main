/** As tradições que já têm guia por dentro (ADR-031), pelo id da ficha do Compêndio. Cada uma mora no seu arquivo. Puro. */
import { GUIAS_DA_CABALA, SEQUENCIAS_DA_CABALA } from './cabala';
import { GUIAS_DAS_FASES, SEQUENCIAS_DAS_FASES } from './fases';
import { GUIAS_DO_HERMETISMO, SEQUENCIAS_DO_HERMETISMO } from './hermetismo';
import type { Guia, Sequencia } from './tipos';

/** O modelo de ritual (`modelos.ts`) que serve a qualquer lei, esfera ou sefirá. */
export const RITUAL_DO_DIA = 'uma-ideia-no-dia';
export const SEQUENCIAS: Readonly<Record<string, Sequencia>> = { ...SEQUENCIAS_DO_HERMETISMO, ...SEQUENCIAS_DA_CABALA, ...SEQUENCIAS_DAS_FASES };
export const GUIAS: Readonly<Record<string, Guia>> = { ...GUIAS_DO_HERMETISMO, ...GUIAS_DA_CABALA, ...GUIAS_DAS_FASES };

export const cenaPorId = (ficha: string, cena: string | null) => SEQUENCIAS[ficha]?.cenas.find(item => item.id === cena);
/** A cena do dia da semana de "AAAA-MM-DD". */
export const cenaDoDia = (ficha: string, dia: string) => cenaPorId(ficha, SEQUENCIAS[ficha].semana[new Date(`${dia}T12:00:00`).getDay()])!;
