import { lerDestaque } from '@/components/lacos/comum';
import { savedHemisphere } from '@/components/temporal/celestial/useHemisphereView';
import { readBoticaSettings } from '@/lib/botica/itens';
import { dailyQuantity } from '@/lib/cycles/daily-tracking';
import { UNIDADE_AGUA, calcularMetaDiaria, readHydrationSettings } from '@/lib/hidratacao/meta';
import { chaveDoDia } from '@/lib/mare/registros';
import { montarAgenda, type Agenda } from '@/lib/push/agenda';
import { avisosDeAgua, lerLembreteDeAgua } from '@/lib/push/agua';
import { avisosDeDoses } from '@/lib/push/avisos';
import { avisosDeDormir, lerHoraDeDormir } from '@/lib/push/dormir';
import { avisosDaMare, lerHoraDaMare } from '@/lib/push/mare';
import { avisosDoSantuario, lerHoraDoSantuario } from '@/lib/push/santuario';
import { lerRecados } from '@/lib/recados/dispensas';
import { findBoticaHabit } from '@/stores/app/botica';
import { findHydrationHabit } from '@/stores/app/hydration';
import { useAppStore } from '@/stores/appStore';
import { useWorkoutStore } from '@/stores/workoutStore';

/** Tudo o que este aparelho deve avisar nos próximos dias, com a tela de cada aviso. Lê o estado de agora, sem assinar nada. */
export function agendaDoAparelho(agora = new Date()): Agenda {
  const estado = useAppStore.getState(), treino = useWorkoutStore.getState();
  const { user, habits, mares } = estado;

  const botica = readBoticaSettings(user.botica);
  const doses = new Map(botica.itens.map(item => [item.id, findBoticaHabit(habits, item.id)?.dailyEntries ?? []]));

  const agua = findHydrationHabit(habits);
  const { items, total } = dailyQuantity(agua?.dailyEntries ?? [], agora, UNIDADE_AGUA);
  const alvo = agua?.dailyTracking?.target ?? calcularMetaDiaria(readHydrationSettings(user.hydration).perfil).metaMl;
  const goles = items.map(item => Date.parse(item.recordedAt)).filter(Number.isFinite);

  const hoje = chaveDoDia(agora);
  const dosRecados = { ...estado, treinos: { sessoes: treino.nativeHistory, templates: treino.templates, medidas: treino.bodyMeasurements, catalogo: treino.nativeCatalog } };

  return montarAgenda([
    { rota: '/botica', avisos: avisosDeDoses(botica, doses, agora) },
    { rota: '/repouso', avisos: avisosDeDormir(lerHoraDeDormir(), agora) },
    { rota: '/mare', avisos: avisosDaMare(lerHoraDaMare(), agora, mares.some(item => item.dia === hoje)) },
    { rota: '/hidratacao', avisos: avisosDeAgua(lerLembreteDeAgua(), agora, { ultimo: goles.length ? Math.max(...goles) : null, bateu: total >= alvo }) },
    { rota: '/santuario', avisos: avisosDoSantuario(lerHoraDoSantuario(), agora, dosRecados, { nomes: false, hemisferio: savedHemisphere(), destaqueDoLacos: lerDestaque() }, lerRecados(user.recados)) },
  ]);
}
