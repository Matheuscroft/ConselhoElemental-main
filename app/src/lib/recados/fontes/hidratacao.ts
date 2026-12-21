/**
 * Recados da Hidratação (ADR-023): horas sem beber água ou o ritmo do dia abaixo do esperado (um ou outro), o pouco que falta
 * para a meta no fim da tarde e a festa da meta batida dias seguidos. Só para quem usa o módulo (tem o ciclo da água). Puro.
 */
import { dailyQuantity } from '@/lib/cycles/daily-tracking';
import { UNIDADE_AGUA, calcularMetaDiaria, readHydrationSettings } from '@/lib/hidratacao/meta';
import type { Recado } from '../tipos';
import { chaveDoDia, numero, seguidosAte, type FonteDeRecados } from './comum';

export const SECA_HORAS = 3;
/** Sem nenhum registro no dia, o recado só aparece a partir desta hora. */
export const PRIMEIRO_COPO_ATE = 11;
/** O dia da água, para o ritmo esperado: das 8h às 22h. Abaixo desta fração do esperado (a partir do meio-dia), avisa. */
export const DIA_DA_AGUA = { de: 8, ate: 22 } as const;
export const RITMO_FRACAO = 0.6;
/** "Faltam N ml": a partir desta hora, com pelo menos esta fração da meta. */
export const FALTA_A_PARTIR = 16;
export const FALTA_FRACAO = 0.8;
export const META_SEGUIDOS = 7;

const AGUA = { rotulo: 'Registrar água', rota: '/hidratacao' };
const meioDia = (chave: string) => { const [a, m, d] = chave.split('-').map(Number); return new Date(a, m - 1, d, 12); };

export const recadosDaHidratacao: FonteDeRecados = (estado, agora) => {
  const habit = estado.habits.find(item => item.sourceModule === 'modulo_hidratacao' && !item.parentId);
  if (!habit) return [];
  const { perfil } = readHydrationSettings(estado.user.hydration);
  const alvo = habit.dailyTracking?.target ?? calcularMetaDiaria(perfil).metaMl;
  if (!alvo) return [];
  const hoje = chaveDoDia(agora), entradas = habit.dailyEntries ?? [], recados: Recado[] = [];

  // A novidade: a meta ainda é a padrão, sem o peso nem uma meta escolhida (nem no perfil, nem no ciclo).
  if (!perfil.pesoKg && perfil.metaManualMl === undefined && alvo === calcularMetaDiaria(perfil).metaMl) recados.push({
    id: 'hidratacao:perfil', modulo: 'hidratacao', tipo: 'novidade', peso: 3,
    titulo: 'Sua meta de água ainda é a padrão', apoio: 'Com seu peso, ela fica do seu tamanho',
    acao: { rotulo: 'Ajustar a meta', rota: '/hidratacao' }, dispensar: { dias: 30 }, maisTarde: { dias: 3 },
  });
  const bebido = (dia: string) => dailyQuantity(entradas, meioDia(dia), UNIDADE_AGUA).total;
  const { items, total } = dailyQuantity(entradas, agora, UNIDADE_AGUA);

  if (total >= alvo) {
    const seguidos = seguidosAte(hoje, dia => bebido(dia) >= alvo);
    if (seguidos > 0 && seguidos % META_SEGUIDOS === 0) recados.push({
      id: `hidratacao:meta:${hoje}`, modulo: 'hidratacao', tipo: 'festa', peso: 10,
      titulo: `Meta de água batida ${seguidos} dias seguidos`, acao: { rotulo: 'Ver a Hidratação', rota: '/hidratacao' },
      dispensar: { dias: 1 }, maisTarde: { horas: 4 },
    });
    return recados;
  }

  const bebidos = items.filter(item => !item.fromCheck);
  const ultimo = bebidos.reduce<number | null>((max, item) => { const t = Date.parse(item.recordedAt); return Number.isFinite(t) && (max === null || t > max) ? t : max; }, null);
  const base = { modulo: 'hidratacao' as const, tipo: 'atencao' as const, acao: AGUA,
    dispensar: { dias: 1 }, maisTarde: { horas: 1 }, janela: { de: DIA_DA_AGUA.de, ate: DIA_DA_AGUA.ate } };
  const id = `hidratacao:seca:${hoje}`, hora = agora.getHours() + agora.getMinutes() / 60;

  if (ultimo === null) {
    if (hora >= PRIMEIRO_COPO_ATE) recados.push({ ...base, id, peso: 30, titulo: 'Nenhum copo de água hoje', apoio: `Sua meta é ${numero(alvo)} ml` });
    return recados;
  }
  const horas = Math.floor((agora.getTime() - ultimo) / 3_600_000);
  if (horas >= SECA_HORAS) {
    recados.push({ ...base, id, peso: 20 + Math.min(horas, 10), titulo: `Faz ${horas} h sem beber água`, apoio: `${numero(total)} de ${numero(alvo)} ml hoje` });
    return recados;
  }
  const esperado = alvo * Math.max(0, Math.min(1, (hora - DIA_DA_AGUA.de) / (DIA_DA_AGUA.ate - DIA_DA_AGUA.de)));
  if (hora >= 12 && total < esperado * RITMO_FRACAO) {
    recados.push({ ...base, id: `hidratacao:ritmo:${hoje}`, peso: 15, titulo: 'Ritmo de água abaixo do esperado para esta hora',
      apoio: `${numero(total)} de ${numero(alvo)} ml hoje`, maisTarde: { horas: 2 } });
    return recados;
  }
  if (hora >= FALTA_A_PARTIR && total >= alvo * FALTA_FRACAO) recados.push({
    id: `hidratacao:falta:${hoje}`, modulo: 'hidratacao', tipo: 'convite', peso: 10,
    titulo: `Faltam ${numero(Math.ceil(alvo - total))} ml para a meta`, acao: AGUA,
    dispensar: { dias: 1 }, maisTarde: { horas: 2 }, janela: { de: FALTA_A_PARTIR, ate: DIA_DA_AGUA.ate },
  });
  return recados;
};
