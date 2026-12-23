import { guardarPontos } from '@/lib/domain/preservados';
import type { AppState, StoreSet } from './types';

/** Uma exclusão que guarda o que o item já tinha pago: apagar nunca retira pontos (Matheus, 23/12/2026). */
export function apagandoSemPerder(set: StoreSet, apagado: string, apagar: (state: AppState) => Partial<AppState>) {
  set(state => {
    const mudou = apagar(state), depois = { ...state, ...mudou };
    const pontosPreservados = guardarPontos(state as unknown as Record<string, unknown>, depois as unknown as Record<string, unknown>, apagado);
    return pontosPreservados.length ? { ...mudou, user: { ...depois.user, pontosPreservados } } : mudou;
  });
}
