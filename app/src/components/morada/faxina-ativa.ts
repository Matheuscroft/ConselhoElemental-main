import { useEffect, useState, useSyncExternalStore } from 'react';
import type { Lista } from '@/lib/morada/tipos';

const CHAVE = 'morada:faxina-ativa';
/** A faxina em andamento fica no aparelho: fechar o app no meio não perde o que foi marcado nem o cronômetro. */
export interface Ativa { listaId: string; inicio: number | null; marcados: string[]; /** Quando foi pausada; sem isto, está correndo. */ pausadaEm?: number; /** Faxina rápida: os itens escolhidos de várias listas (`listaId` fica vazio). */ rapida?: { listaId: string; itemId: string }[] }

const buscar = (): Ativa | null => {
  try {
    const bruto = JSON.parse(localStorage.getItem(CHAVE) ?? 'null');
    if (!bruto || typeof bruto.listaId !== 'string' || !Array.isArray(bruto.marcados)) return null;
    const rapida = Array.isArray(bruto.rapida) ? bruto.rapida.filter((par: { listaId?: unknown; itemId?: unknown }) => typeof par?.listaId === 'string' && typeof par?.itemId === 'string') : undefined;
    return { listaId: bruto.listaId, inicio: typeof bruto.inicio === 'number' ? bruto.inicio : null, marcados: bruto.marcados.filter((id: unknown) => typeof id === 'string'), ...(typeof bruto.pausadaEm === 'number' ? { pausadaEm: bruto.pausadaEm } : {}), ...(rapida ? { rapida } : {}) };
  } catch { return null; }
};
// Uma só faxina para a janela, a aba e a barra de foco: pausar num lugar pausa nos outros.
let atual: Ativa | null | undefined;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach(ouvinte => ouvinte());
export const lerAtiva = (): Ativa | null => atual === undefined ? (atual = buscar()) : atual;
export const guardarAtiva = (ativa: Ativa | null) => {
  atual = ativa;
  try { if (ativa) localStorage.setItem(CHAVE, JSON.stringify(ativa)); else localStorage.removeItem(CHAVE); } catch { /* sem armazenamento: a faxina segue na tela */ }
  avisar();
};
const deOutraAba = (evento: StorageEvent) => { if (evento.key === CHAVE || evento.key === null) { atual = undefined; avisar(); } };
const assinar = (ouvinte: () => void) => {
  if (!ouvintes.size) window.addEventListener('storage', deOutraAba);
  ouvintes.add(ouvinte);
  return () => { ouvintes.delete(ouvinte); if (!ouvintes.size) window.removeEventListener('storage', deOutraAba); };
};
export const useAtiva = () => useSyncExternalStore(assinar, lerAtiva, lerAtiva);

/** As listas da faxina que ainda existem; vazio quer dizer que ela perdeu o sentido (a lista foi tirada). */
export const listasDaAtiva = (ativa: Ativa, listas: readonly Lista[]): Lista[] =>
  listas.filter(lista => ativa.rapida ? ativa.rapida.some(par => par.listaId === lista.id && lista.itens.some(item => item.id === par.itemId)) : lista.id === ativa.listaId);

/** Pausar guarda a hora; voltar empurra o começo para a frente, e o tempo parado não entra na conta. */
export const pausarOuVoltar = (ativa: Ativa, agora = Date.now()): Ativa => {
  if (ativa.inicio === null) return ativa;
  const { pausadaEm, ...resto } = ativa;
  return pausadaEm === undefined ? { ...ativa, pausadaEm: agora } : { ...resto, inicio: ativa.inicio + Math.max(0, agora - pausadaEm) };
};
/** Pausa ou retoma a faxina em andamento, de qualquer lugar do app. */
export const alternarFaxina = () => { const ativa = lerAtiva(); if (ativa) guardarAtiva(pausarOuVoltar(ativa)); };
export const segundosDaAtiva = ({ inicio, pausadaEm }: Pick<Ativa, 'inicio' | 'pausadaEm'>, agora: number): number => inicio === null ? 0 : Math.max(0, Math.floor(((pausadaEm ?? agora) - inicio) / 1000));

/** Os segundos da faxina; ao reabrir o app, continua de onde o relógio da parede está. */
export function useDecorridos({ inicio, pausadaEm }: Pick<Ativa, 'inicio' | 'pausadaEm'>): number {
  const [agora, setAgora] = useState(Date.now), correndo = inicio !== null && pausadaEm === undefined;
  useEffect(() => { if (!correndo) return; const passo = window.setInterval(() => setAgora(Date.now()), 1000); return () => window.clearInterval(passo); }, [correndo]);
  return segundosDaAtiva({ inicio, pausadaEm }, agora);
}
