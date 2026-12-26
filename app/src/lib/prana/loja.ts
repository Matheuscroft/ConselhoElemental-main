/** O Prana lido do estado do app (ADR-040): as fontes de `prana.ts` e o valor de agora. Não grava nada. */
import type { AppState } from '@/stores/app/types';
import { lerAlimentacao, refeicoesDe } from '@/lib/alimentacao/dia';
import { PRANA_MAXIMO, diasDoPrana, type FontesDoPrana } from './prana';

type EstadoLido = Pick<AppState, 'habits' | 'tasks' | 'sleepEntries' | 'foodEntries' | 'altarRegistros' | 'leiturasDosChakras' | 'arcadiaRegistros'> & { user: Pick<AppState['user'], 'alimentacao'> };

export const fontesDoPrana = (estado: EstadoLido): FontesDoPrana => ({
  habits: estado.habits, tasks: estado.tasks, sleepEntries: estado.sleepEntries, foodEntries: estado.foodEntries,
  refeicoes: refeicoesDe(lerAlimentacao(estado.user.alimentacao)),
  altarRegistros: estado.altarRegistros, chakras: estado.leiturasDosChakras, arcadiaRegistros: estado.arcadiaRegistros,
});

export const pranaDeAgora = (estado: EstadoLido, agora: Date): number => diasDoPrana(fontesDoPrana(estado), agora).at(-1)?.valor ?? PRANA_MAXIMO;
