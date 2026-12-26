/**
 * A prática que terminou e ninguém anotou (ADR-039). Quem dorme no meio do Yoga nidra encontra o convite de manhã, com o dia em que fez. Fica
 * só neste aparelho, por personagem, e some depois de um dia e meio. Só vira registro, e só paga, se a pessoa anotar.
 */
import { praticaDoSopro } from './praticas';

export interface SoproPendente { pratica: string; minutos: number; /** O dia em que começou. */ dia: string; quando: number }
const VALIDADE = 36 * 3600_000;
const chave = (dono: string) => `sopro-pendente:${dono}`;

export function abrirPendente(texto: string | null, agora: number): SoproPendente | null {
  try {
    const p = JSON.parse(texto ?? 'null') as Partial<SoproPendente> | null;
    if (!p || !praticaDoSopro(p.pratica) || !Number.isInteger(p.minutos) || p.minutos! < 1 || p.minutos! > 60 || !/^\d{4}-\d{2}-\d{2}$/.test(p.dia ?? '') || !Number.isFinite(p.quando) || Math.abs(agora - p.quando!) > VALIDADE) return null;
    return { pratica: p.pratica!, minutos: p.minutos!, dia: p.dia!, quando: p.quando! };
  } catch { return null; }
}
export const lerPendente = (dono: string): SoproPendente | null => { try { return abrirPendente(localStorage.getItem(chave(dono)), Date.now()); } catch { return null; } };
export function guardarPendente(dono: string, pendente: SoproPendente | null) {
  try { if (pendente) localStorage.setItem(chave(dono), JSON.stringify(pendente)); else localStorage.removeItem(chave(dono)); } catch { /* sem espaço ou modo privado: a prática termina do mesmo jeito */ }
}
