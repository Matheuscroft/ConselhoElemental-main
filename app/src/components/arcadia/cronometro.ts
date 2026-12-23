import { useEffect, useState, useSyncExternalStore } from 'react';
import { continuar, lerCronometro, pausar, segundosDe, type Cronometro } from '@/lib/arcadia/cronometro';
import type { SubareaDoLazer } from '@/lib/arcadia/tipos';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { useAppStore } from '@/stores/appStore';

/** O cronômetro em andamento fica no aparelho, por personagem: fechar o app não perde o tempo, e trocar de conta não o herda. */
const chave = () => `arcadia:cronometro:${useAppStore.getState().user.id}`;
const buscar = () => { try { return lerCronometro(localStorage.getItem(chave())); } catch { return null; } };
let atual: Cronometro | null | undefined, lida = '';
const ouvintes = new Set<() => void>();
const ler = () => {
  if (atual === undefined || lida !== chave()) { lida = chave(); atual = buscar(); }
  return atual;
};
const avisar = () => ouvintes.forEach(ouvinte => ouvinte());
const trocar = (novo: Cronometro | null) => {
  atual = novo; lida = chave();
  try { if (novo) localStorage.setItem(lida, JSON.stringify(novo)); else localStorage.removeItem(lida); } catch { /* sem armazenamento: o cronômetro segue na tela */ }
  avisar();
};
const deOutraAba = (evento: StorageEvent) => { if (evento.key === chave() || evento.key === null) { atual = undefined; avisar(); } };
const assinar = (ouvinte: () => void) => {
  if (!ouvintes.size) window.addEventListener('storage', deOutraAba);
  ouvintes.add(ouvinte);
  return () => { ouvintes.delete(ouvinte); if (!ouvintes.size) { window.removeEventListener('storage', deOutraAba); atual = undefined; } };
};

export const comecarCronometro = (subarea: SubareaDoLazer, filaId?: string) => trocar({ subarea, ...(filaId ? { filaId } : {}), inicio: Date.now(), dia: dailyDateKey(new Date()) });
export const pausarCronometro = () => { const cronometro = ler(); if (cronometro) trocar(pausar(cronometro, Date.now())); };
export const continuarCronometro = () => { const cronometro = ler(); if (cronometro) trocar(continuar(cronometro, Date.now())); };
export const largarCronometro = () => trocar(null);

export function useCronometro() {
  useAppStore(state => state.user.id);
  return useSyncExternalStore(assinar, ler, ler);
}

/** Os minutos do tempo em andamento, para a lista de limites: só muda uma vez por minuto. */
export function useMinutosCorrendo(cronometro: Cronometro | null): { subarea: SubareaDoLazer; dia: string; minutos: number } | null {
  const [agora, setAgora] = useState(Date.now), correndo = cronometro?.pausadoEm === undefined && !!cronometro;
  useEffect(() => {
    if (!correndo) return;
    const passo = window.setInterval(() => setAgora(Date.now()), 10_000);
    return () => window.clearInterval(passo);
  }, [correndo]);
  return cronometro && { subarea: cronometro.subarea, dia: cronometro.dia, minutos: Math.floor(segundosDe(cronometro, agora) / 60) };
}

/** Os segundos na tela, contados pelo relógio da parede. */
export function useSegundos(cronometro: Cronometro): number {
  const [agora, setAgora] = useState(Date.now), correndo = cronometro.pausadoEm === undefined;
  useEffect(() => {
    if (!correndo) return;
    const passo = window.setInterval(() => setAgora(Date.now()), 500);
    return () => window.clearInterval(passo);
  }, [correndo]);
  return segundosDe(cronometro, agora);
}
