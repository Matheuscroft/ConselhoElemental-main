import { readBoticaSettings } from '@/lib/botica/itens';
import { avisosDeDoses } from '@/lib/push/avisos';
import { avisosDeDormir, juntarAvisos, lerHoraDeDormir } from '@/lib/push/dormir';
import { findBoticaHabit } from '@/stores/app/botica';
import { useAppStore } from '@/stores/appStore';

/** Tudo o que este aparelho deve avisar nos próximos dias: doses e a hora de dormir. */
export function useAvisosDoAparelho(horaDeDormir: string = lerHoraDeDormir()) {
  const bruto = useAppStore(state => state.user.botica), habits = useAppStore(state => state.habits);
  const settings = readBoticaSettings(bruto), agora = new Date();
  const entradas = new Map(settings.itens.map(item => [item.id, findBoticaHabit(habits, item.id)?.dailyEntries ?? []]));
  return juntarAvisos(avisosDeDoses(settings, entradas, agora), avisosDeDormir(horaDeDormir, agora));
}
