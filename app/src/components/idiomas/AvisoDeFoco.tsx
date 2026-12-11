import { completionDay } from '@/lib/cycles/completion-day';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { DIAS_DO_FOCO, HABILIDADES, avisoDeFoco, type Idioma } from '@/lib/idiomas/idiomas';
import { sessoesDe } from '@/stores/app/idiomas';
import { useAppStore } from '@/stores/appStore';

const nome = (id: string) => HABILIDADES.find(item => item.id === id)!.nome.toLowerCase();

/** O estudo foge do foco? Um lembrete, sem cobrança: só aparece com sessões suficientes e some quando o estudo volta ao foco. */
export function AvisoDeFocoDoIdioma({ idioma }: { idioma: Idioma }) {
  const habits = useAppStore(state => state.habits);
  const aviso = avisoDeFoco(idioma, sessoesDe(habits, idioma.id).map(item => ({ dia: dailyDateKey(completionDay(item)), habilidades: item.estudo?.habilidades })), dailyDateKey(new Date()));
  if (!aviso) return null;
  return <p className="idiomas-aviso" role="note">
    Você quer praticar {aviso.foco.map(nome).join(' e ')}, mas só {aviso.noFoco} de {aviso.sessoes} sessões dos últimos {DIAS_DO_FOCO} dias tocaram nisso
    {aviso.maisPraticada ? `; a que mais apareceu foi ${nome(aviso.maisPraticada)}` : ''}. Se quiser, na próxima sessão marque essa habilidade. Você muda o foco em Editar.
  </p>;
}
