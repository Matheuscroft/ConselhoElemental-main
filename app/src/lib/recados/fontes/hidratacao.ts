/**
 * Recados da Hidratação (ADR-023): faz horas sem beber água, durante o dia e enquanto a meta não foi alcançada.
 * Só para quem usa o módulo (tem o ciclo da água). Puro.
 */
import { dailyQuantity } from '@/lib/cycles/daily-tracking';
import { UNIDADE_AGUA, calcularMetaDiaria, readHydrationSettings } from '@/lib/hidratacao/meta';
import { chaveDoDia, numero, type FonteDeRecados } from './comum';

export const SECA_HORAS = 3;
/** Sem nenhum registro no dia, o recado só aparece a partir desta hora. */
export const PRIMEIRO_COPO_ATE = 11;

export const recadosDaHidratacao: FonteDeRecados = (estado, agora) => {
  const habit = estado.habits.find(item => item.sourceModule === 'modulo_hidratacao' && !item.parentId);
  if (!habit) return [];
  const alvo = habit.dailyTracking?.target ?? calcularMetaDiaria(readHydrationSettings(estado.user.hydration).perfil).metaMl;
  const { items, total } = dailyQuantity(habit.dailyEntries ?? [], agora, UNIDADE_AGUA);
  if (!alvo || total >= alvo) return [];
  const bebidos = items.filter(item => !item.fromCheck);
  const ultimo = bebidos.reduce<number | null>((max, item) => { const t = Date.parse(item.recordedAt); return Number.isFinite(t) && (max === null || t > max) ? t : max; }, null);
  const base = { modulo: 'hidratacao' as const, tipo: 'atencao' as const, acao: { rotulo: 'Registrar água', rota: '/hidratacao' },
    dispensar: { dias: 1 }, maisTarde: { horas: 1 }, janela: { de: 8, ate: 22 } };
  const id = `hidratacao:seca:${chaveDoDia(agora)}`;

  if (ultimo === null) {
    if (agora.getHours() < PRIMEIRO_COPO_ATE) return [];
    return [{ ...base, id, peso: 30, titulo: 'Nenhum copo de água hoje', apoio: `Sua meta é ${numero(alvo)} ml` }];
  }
  const horas = Math.floor((agora.getTime() - ultimo) / 3_600_000);
  if (horas < SECA_HORAS) return [];
  return [{ ...base, id, peso: 20 + Math.min(horas, 10), titulo: `Faz ${horas} h sem beber água`, apoio: `${numero(total)} de ${numero(alvo)} ml hoje` }];
};
