import { readBoticaSettings } from '@/lib/botica/itens';
import { chaveDoDia } from '@/lib/mare/registros';
import { avisosDeDoses } from '@/lib/push/avisos';
import { avisosDeDormir, juntarAvisos, lerHoraDeDormir } from '@/lib/push/dormir';
import { avisosDaMare, lerHoraDaMare } from '@/lib/push/mare';
import { findBoticaHabit } from '@/stores/app/botica';
import { useAppStore } from '@/stores/appStore';

/** Tudo o que este aparelho deve avisar nos próximos dias: doses, a hora de dormir e o lembrete da Maré. */
export function useAvisosDoAparelho({ dormir = lerHoraDeDormir(), mare = lerHoraDaMare() }: { dormir?: string; mare?: string } = {}) {
  const bruto = useAppStore(state => state.user.botica), habits = useAppStore(state => state.habits);
  const agora = new Date(), hoje = chaveDoDia(agora);
  const registrouHoje = useAppStore(state => state.mares.some(item => item.dia === hoje));
  const settings = readBoticaSettings(bruto);
  const entradas = new Map(settings.itens.map(item => [item.id, findBoticaHabit(habits, item.id)?.dailyEntries ?? []]));
  return juntarAvisos(avisosDeDoses(settings, entradas, agora), juntarAvisos(avisosDeDormir(dormir, agora), avisosDaMare(mare, agora, registrouHoje)));
}
