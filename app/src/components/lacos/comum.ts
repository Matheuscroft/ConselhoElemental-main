import { createContext, useContext, useMemo } from 'react';
import { Coffee, Gamepad2, GraduationCap, House, Mountain, Music, Utensils, Volleyball } from 'lucide-react';
import { useCalendarioLocal } from '@/components/oficio/useCalendarioLocal';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { useAppStore } from '@/stores/appStore';

export type PedidoDeJanela =
  | { tipo: 'momento'; pessoas?: string[]; grupoId?: string }
  | { tipo: 'pessoa'; id?: string; sugestao?: { apelido: string; dia: number; mes: number; compromissoId: string } }
  | { tipo: 'grupo'; id?: string }
  | { tipo: 'role'; id?: string; pessoas?: string[]; grupoId?: string; ideiaId?: string }
  | { tipo: 'ideia'; id?: string; pessoas?: string[] }
  | { tipo: 'encargo'; pessoaId: string }
  | { tipo: 'ritmo'; id: string }
  | { tipo: 'remarcar'; id: string }
  | { tipo: 'outros' }
  | { tipo: 'confirmar'; titulo: string; texto: string; rotulo: string; aoConfirmar: () => void };

export const AbrirJanela = createContext<(pedido: PedidoDeJanela) => void>(() => {});
export const useAbrirJanela = () => useContext(AbrirJanela);

/** O que o Laços lê da loja, mais o dia de hoje (que muda à meia-noite). */
export function useLacos() {
  const itens = useAppStore(state => state.lacosItens), momentos = useAppStore(state => state.lacosMomentos);
  useCalendarioLocal();
  const hoje = dailyDateKey(new Date());
  return useMemo(() => ({ itens, momentos, hoje }), [itens, momentos, hoje]);
}

export const SIMBOLOS = [
  { id: 'capelo', nome: 'Capelo', Icone: GraduationCap },
  { id: 'volei', nome: 'Bola', Icone: Volleyball },
  { id: 'casa', nome: 'Casa', Icone: House },
  { id: 'musica', nome: 'Música', Icone: Music },
  { id: 'jogo', nome: 'Jogo', Icone: Gamepad2 },
  { id: 'cafe', nome: 'Café', Icone: Coffee },
  { id: 'montanha', nome: 'Montanha', Icone: Mountain },
  { id: 'mesa', nome: 'Mesa', Icone: Utensils },
];
export const iconeDo = (simbolo: string) => SIMBOLOS.find(item => item.id === simbolo)?.Icone ?? House;

export const CORES = [
  { id: '#8BCEE3', nome: 'Água' },
  { id: '#B9A8E8', nome: 'Lilás' },
  { id: '#8FD3B6', nome: 'Verde-mar' },
  { id: '#D5B66F', nome: 'Dourado' },
  { id: '#AAB4C4', nome: 'Névoa' },
];

// Escolhas deste aparelho: o destaque de hoje e se o Santuário mostra apelidos.
const DESTAQUE = 'lacos-destaque', NOMES = 'lacos-nomes-no-santuario';
export function lerDestaque(): { dia: string; chave: string } | undefined {
  try { return JSON.parse(localStorage.getItem(DESTAQUE) ?? 'null') ?? undefined; } catch { return undefined; }
}
export function guardarDestaque(dia: string, chave: string) {
  try { localStorage.setItem(DESTAQUE, JSON.stringify({ dia, chave })); } catch { /* sem armazenamento: vale só nesta visita */ }
}
export function lerNomesNoSantuario() {
  try { return localStorage.getItem(NOMES) === 'sim'; } catch { return false; }
}
export function guardarNomesNoSantuario(sim: boolean) {
  try { localStorage.setItem(NOMES, sim ? 'sim' : 'nao'); } catch { /* fica sem nomes */ }
}

export function criarEncargoDoLacos(pessoaId: string, title: string, dueDate?: string) {
  const loja = useAppStore.getState();
  const encargo = loja.addTask({ title, ...(dueDate ? { dueDate } : {}), areaId: 'area-relacionamentos', elementId: 'agua' });
  loja.updateTask(encargo.id, { sourceModule: 'modulo_lacos', sourceRefId: pessoaId });
}

/** Um item da festa virando encargo comum; devolve o id dele. */
export function criarEncargoDaFesta(title: string, dia: string): string {
  const loja = useAppStore.getState(), hoje = dailyDateKey(new Date());
  const encargo = loja.addTask({ title, ...(dia >= hoje ? { dueDate: dia } : {}), areaId: 'area-relacionamentos', elementId: 'agua' });
  loja.updateTask(encargo.id, { sourceModule: 'modulo_lacos' });
  return encargo.id;
}
