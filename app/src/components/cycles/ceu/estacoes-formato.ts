import type { ElementId } from '@/types';

/** Formatação compartilhada das datas e nomes da aba Estações (só apresentação). */
export const ROMANOS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
export const NOME_DO_ELEMENTO: Record<ElementId, string> = { fogo: 'Fogo', terra: 'Terra', agua: 'Água', ar: 'Ar' };
const DIA_MS = 86_400_000;

export const dataLonga = (data: Date) => data.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' });
/** "21 · XII": numeral e mês romano. */
export const dataRomana = (data: Date) => `${data.getDate()} · ${ROMANOS[data.getMonth()]}`;
export const inicioDoDia = (data: Date) => new Date(data.getFullYear(), data.getMonth(), data.getDate());
/** Dias inteiros entre duas datas locais, imune à troca de horário. */
export const diasEntre = (de: Date, ate: Date) => Math.round((inicioDoDia(ate).getTime() - inicioDoDia(de).getTime()) / DIA_MS);
/** O último dia da estação (o fim vem exclusivo). */
export const ultimoDia = (fim: Date) => { const d = new Date(fim); d.setDate(d.getDate() - 1); return d; };
