import { toast } from 'sonner';
import { dailyDateKey } from '@/lib/cycles/daily-tracking';
import { metaDaBoca, vezesNoDia, type CuidadoDaBoca } from '@/lib/enfermaria/rotina-da-boca';
import { foiNoDia } from '@/lib/enfermaria/regras';
import { useAppStore } from '@/stores/appStore';
import type { Habit } from '@/types';

/** Um dente por vez do dia: aceso quando já foi. Tocar no apagado marca mais uma; tocar no aceso tira a última. */
export function Vezes({ habit, cuidado, dia }: { habit: Habit; cuidado: CuidadoDaBoca; dia: Date }) {
  const meta = metaDaBoca(habit, dia), marcadas = vezesNoDia(habit, dia);
  // Concluído por outro caminho (sem as vezes marcadas): o dia está feito do mesmo jeito.
  const feitas = foiNoDia(habit as unknown as Parameters<typeof foiNoDia>[0], dailyDateKey(dia)) ? Math.max(meta, marcadas) : marcadas;
  const mudar = (somar: boolean) => {
    const loja = useAppStore.getState();
    try { if (somar) loja.marcarCuidadoDaBoca(cuidado.id, dia); else loja.desmarcarCuidadoDaBoca(cuidado.id, dia); }
    catch (erro) { toast.error(erro instanceof Error ? erro.message : 'Não deu para marcar.'); }
  };
  return <div className="boca-vezes" role="group" aria-label={`${cuidado.nome}: ${feitas} de ${meta}`}>
    {Array.from({ length: meta }, (_, i) => {
      const feita = i < feitas;
      return <button key={i} type="button" aria-pressed={feita} aria-label={`${cuidado.curto}, ${i + 1}ª vez`} onClick={() => mudar(!feita)}>
        <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M12 5.2C10.4 3.7 8.3 3 6.6 3.6 4.3 4.4 3.5 7 4.1 9.7c.4 1.8 1.2 2.7 1.5 4.7.3 2.3.6 6.1 2.3 6.1 1.9 0 1.7-5.5 4.1-5.5s2.2 5.5 4.1 5.5c1.7 0 2-3.8 2.3-6.1.3-2 1.1-2.9 1.5-4.7.6-2.7-.2-5.3-2.5-6.1C15.7 3 13.6 3.7 12 5.2Z" /></svg>
      </button>;
    })}
  </div>;
}
