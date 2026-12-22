/**
 * O descanso entre as séries. Conta no relógio da sessão, que para na pausa: pausar o treino segura o descanso junto. Fica só
 * neste aparelho, para sair da tela ou fechar o app não perder a contagem. Não registra nem atrasa série nenhuma.
 */
import type { NativeWorkoutSession } from '@/types/workout';

type Relogio = Pick<NativeWorkoutSession, 'startedAt' | 'pausedAt' | 'pausedSeconds'>;
export interface Descanso { sessao: string; /** A série que acabou de ser feita. */ serie: string; /** Onde o relógio da sessão estava, em ms. */ comeco: number; /** Segundos. */ total: number }
const MAXIMO = 30 * 60, CHAVE = 'treino:descanso';

/** O relógio da sessão em milissegundos, sem as pausas. */
export const relogioMs = (sessao: Relogio, agora: number) => Math.max(0, (sessao.pausedAt ? Date.parse(sessao.pausedAt) : agora) - Date.parse(sessao.startedAt) - (sessao.pausedSeconds ?? 0) * 1000);
export const restanteMs = (descanso: Descanso, relogio: number) => Math.min(descanso.total * 1000, Math.max(0, descanso.comeco + descanso.total * 1000 - relogio));
/** Quanto do descanso já passou, 0 a 1; sem descanso é 1. */
export const parteDescansada = (descanso: Descanso | null, relogio: number) => descanso ? 1 - restanteMs(descanso, relogio) / (descanso.total * 1000) : 1;
export const comMaisTempo = (descanso: Descanso, segundos: number): Descanso => ({ ...descanso, total: Math.min(Math.max(MAXIMO, descanso.total), descanso.total + segundos) });

const numero = (valor: unknown): valor is number => typeof valor === 'number' && Number.isFinite(valor);
/** O que estava guardado, se é desta sessão e ainda não acabou. */
export function abrirDescanso(texto: string | null, sessao: string, relogio: number): Descanso | null {
  try {
    const d = JSON.parse(texto ?? 'null') as Partial<Descanso> | null;
    if (!d || d.sessao !== sessao || typeof d.serie !== 'string' || !numero(d.comeco) || !numero(d.total) || d.total <= 0 || d.comeco > relogio + 1000) return null;
    const aberto: Descanso = { sessao, serie: d.serie, comeco: d.comeco, total: d.total };
    return restanteMs(aberto, relogio) > 0 ? aberto : null;
  } catch { return null; }
}
export const lerDescanso = (sessao: string, relogio: number) => { try { return abrirDescanso(localStorage.getItem(CHAVE), sessao, relogio); } catch { return null; } };
export function guardarDescanso(descanso: Descanso | null): void {
  try { if (descanso) localStorage.setItem(CHAVE, JSON.stringify(descanso)); else localStorage.removeItem(CHAVE); } catch { /* sem armazenamento: vale só nesta visita */ }
}

const CHAVE_DO_SINO = 'treino:sino';
export const sinoDoDescanso = () => { try { return localStorage.getItem(CHAVE_DO_SINO) !== 'nao'; } catch { return true; } };
export const guardarSinoDoDescanso = (ligado: boolean) => { try { localStorage.setItem(CHAVE_DO_SINO, ligado ? 'sim' : 'nao'); } catch { /* idem */ } };
