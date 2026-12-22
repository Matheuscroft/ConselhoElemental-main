import { useEffect, useState } from 'react';
import type { Lista } from '@/lib/morada/tipos';

const CHAVE = 'morada:faxina-ativa';
/** A faxina em andamento fica no aparelho: fechar o app no meio não perde o que foi marcado nem o cronômetro. */
export interface Ativa { listaId: string; inicio: number | null; marcados: string[]; /** Faxina rápida: os itens escolhidos de várias listas (`listaId` fica vazio). */ rapida?: { listaId: string; itemId: string }[] }

export const lerAtiva = (): Ativa | null => {
  try {
    const bruto = JSON.parse(localStorage.getItem(CHAVE) ?? 'null');
    if (!bruto || typeof bruto.listaId !== 'string' || !Array.isArray(bruto.marcados)) return null;
    const rapida = Array.isArray(bruto.rapida) ? bruto.rapida.filter((par: { listaId?: unknown; itemId?: unknown }) => typeof par?.listaId === 'string' && typeof par?.itemId === 'string') : undefined;
    return { listaId: bruto.listaId, inicio: typeof bruto.inicio === 'number' ? bruto.inicio : null, marcados: bruto.marcados.filter((id: unknown) => typeof id === 'string'), ...(rapida ? { rapida } : {}) };
  } catch { return null; }
};
export const guardarAtiva = (ativa: Ativa | null) => { try { if (ativa) localStorage.setItem(CHAVE, JSON.stringify(ativa)); else localStorage.removeItem(CHAVE); } catch { /* sem armazenamento: a faxina segue na tela */ } };

/** As listas da faxina que ainda existem; vazio quer dizer que ela perdeu o sentido (a lista foi tirada). */
export const listasDaAtiva = (ativa: Ativa, listas: readonly Lista[]): Lista[] =>
  listas.filter(lista => ativa.rapida ? ativa.rapida.some(par => par.listaId === lista.id && lista.itens.some(item => item.id === par.itemId)) : lista.id === ativa.listaId);

/** Os segundos desde o início guardado; ao reabrir o app, continua de onde o relógio da parede está. */
export function useDecorridos(inicio: number | null): number {
  const [agora, setAgora] = useState(Date.now);
  useEffect(() => { if (inicio === null) return; const passo = window.setInterval(() => setAgora(Date.now()), 1000); return () => window.clearInterval(passo); }, [inicio]);
  return inicio === null ? 0 : Math.max(0, Math.floor((agora - inicio) / 1000));
}
