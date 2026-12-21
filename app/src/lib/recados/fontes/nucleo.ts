/**
 * Recados do núcleo (ADR-023): encargos atrasados, de hoje e de amanhã; a ofensiva que apaga à meia-noite e o baú que abre
 * amanhã; o que falta para fechar o dia e o dia fechado; ciclos parados na semana; e o convite para planejar. Só lê as regras
 * do fechamento do dia e da ofensiva; nada aqui paga ou muda XP. Puro.
 */
import { dueOnDate, readClosedDays } from '@/lib/domain/day-close';
import { diaFechado, diasAtivos, ofensivaAte, progressoDoDia } from '@/lib/ofensiva/dia';
import { DIAS_DO_BAU, faltamParaOBau } from '@/lib/ofensiva/reliquias';
import { diaDoEncargo } from '@/lib/temporal/dia-do-encargo';
import type { Recado } from '../tipos';
import { chaveDoDia, curto, segundaDe, somarDias, type EstadoDosRecados, type FonteDeRecados } from './comum';

/** Um ciclo entra em "parados" quando venceu pelo menos estas vezes na última semana sem nenhuma conclusão. */
export const PARADO_VENCEU = 3;
const SEMANA = 7;
const CICLOS = { rotulo: 'Ver ciclos', rota: '/ciclos' };
const PLANEJAR = { rotulo: 'Ver a semana', rota: '/temporal/semana' };

const instante = (valor: unknown) => { const t = valor instanceof Date ? valor.getTime() : typeof valor === 'string' ? Date.parse(valor) : NaN; return Number.isFinite(t) ? t : null; };
/** Usa encargos: mexeu em algum nas últimas duas semanas. */
const usaEncargos = (estado: EstadoDosRecados, agora: Date) =>
  estado.tasks.some(task => (instante(task.updatedAt) ?? instante(task.createdAt) ?? 0) >= agora.getTime() - 14 * 86_400_000);

const ENCARGOS = { rotulo: 'Ver encargos', rota: '/rituais' };

export const recadosDoNucleo: FonteDeRecados = (estado, agora, { nomes }) => {
  const hoje = chaveDoDia(agora), amanha = somarDias(hoje, 1), recados: Recado[] = [];
  const atrasados: { titulo: string; dia: string }[] = [], deHoje: string[] = [], deAmanha: string[] = [];
  for (const task of estado.tasks) {
    if (task.isCompleted) continue;
    const dia = diaDoEncargo(task);
    if (!dia) continue;
    if (dia < hoje) atrasados.push({ titulo: task.title, dia });
    else if (dia === hoje) deHoje.push(task.title);
    else if (dia === amanha) deAmanha.push(task.title);
  }

  if (atrasados.length) {
    const maisAntigo = atrasados.reduce((a, b) => (b.dia < a.dia ? b : a));
    const um = atrasados.length === 1;
    recados.push({
      id: 'nucleo:atrasados', modulo: 'nucleo', tipo: 'atencao', peso: 60 + Math.min(atrasados.length, 20),
      titulo: um ? (nomes ? `“${maisAntigo.titulo}” está atrasado` : 'Um encargo atrasado') : `${atrasados.length} encargos atrasados`,
      apoio: um ? `Era para ${curto(maisAntigo.dia)}` : `O mais antigo era para ${curto(maisAntigo.dia)}`,
      acao: ENCARGOS, dispensar: { dias: 1 }, maisTarde: { horas: 3 },
    });
  }
  if (deHoje.length) {
    const um = deHoje.length === 1;
    recados.push({
      id: `nucleo:hoje:${hoje}`, modulo: 'nucleo', tipo: 'atencao', peso: 40,
      titulo: um ? (nomes ? `Para hoje: ${deHoje[0]}` : 'Um encargo vence hoje') : `${deHoje.length} encargos vencem hoje`,
      acao: ENCARGOS, dispensar: { dias: 1 }, maisTarde: { horas: 3 }, janela: { de: 14, ate: 24 },
    });
  }
  if (deAmanha.length) {
    const um = deAmanha.length === 1;
    recados.push({
      id: `nucleo:amanha:${amanha}`, modulo: 'nucleo', tipo: 'atencao', peso: 20,
      titulo: um ? (nomes ? `Para amanhã: ${deAmanha[0]}` : 'Um encargo vence amanhã') : `${deAmanha.length} encargos vencem amanhã`,
      acao: ENCARGOS, dispensar: { dias: 1 }, maisTarde: { horas: 2 }, janela: { de: 18, ate: 24 },
    });
  }

  // A ofensiva: à noite, com nada feito hoje e uma sequência de pelo menos 2 dias até ontem.
  const dias = diasAtivos(estado);
  if (!dias.has(hoje)) {
    const sequencia = ofensivaAte(dias, somarDias(hoje, -1));
    if (sequencia >= 2) recados.push({
      id: `nucleo:ofensiva:${hoje}`, modulo: 'nucleo', tipo: 'atencao', peso: 70,
      titulo: `Sua ofensiva de ${sequencia} dias apaga à meia-noite`, apoio: 'Uma conclusão hoje mantém a sequência',
      acao: { rotulo: 'Ver ciclos', rota: '/ciclos' }, dispensar: { dias: 1 }, maisTarde: { horas: 1 }, janela: { de: 19, ate: 24 },
    });
  }
  const nucleo = estado as unknown as Record<string, unknown>;
  const { previstos, feitos } = progressoDoDia(nucleo, hoje);
  if (diaFechado(nucleo, hoje)) recados.push({
    id: `nucleo:dia-fechado:${hoje}`, modulo: 'nucleo', tipo: 'festa', peso: 20,
    titulo: 'Dia fechado: tudo de hoje feito', apoio: `${previstos} de ${previstos} concluídos`,
    acao: CICLOS, dispensar: { dias: 1 }, maisTarde: { horas: 3 },
  });
  else if (previstos > 0) {
    const faltam = previstos - feitos;
    recados.push({
      id: `nucleo:fechar:${hoje}`, modulo: 'nucleo', tipo: 'convite', peso: 30 - Math.min(faltam, 20),
      titulo: faltam === 1 ? 'Falta 1 para fechar o dia' : `Faltam ${faltam} para fechar o dia`, apoio: `${feitos} de ${previstos} feitos hoje`,
      acao: CICLOS, dispensar: { dias: 1 }, maisTarde: { horas: 1 }, janela: { de: 19, ate: 24 },
    });
  }

  // O baú: amanhã, se hoje já tem conclusão; hoje, se a sequência até ontem está a um dia dele (de dia; à noite fala a ofensiva).
  const comHoje = dias.has(hoje) ? ofensivaAte(dias, hoje) : 0;
  const ateOntem = ofensivaAte(dias, somarDias(hoje, -1));
  if (comHoje > 0 && faltamParaOBau(comHoje) === 1) recados.push({
    id: `nucleo:bau:${somarDias(hoje, 1)}`, modulo: 'nucleo', tipo: 'festa', peso: 30,
    titulo: `Amanhã é o ${comHoje + 1}º dia seguido: um baú espera`, apoio: 'Uma conclusão amanhã abre o baú',
    acao: CICLOS, dispensar: { dias: 1 }, maisTarde: { horas: 4 },
  });
  else if (comHoje === 0 && ateOntem > 0 && (ateOntem + 1) % DIAS_DO_BAU === 0) recados.push({
    id: `nucleo:bau:${hoje}`, modulo: 'nucleo', tipo: 'festa', peso: 40,
    titulo: 'Conclua algo hoje e o baú abre', apoio: `Seria o ${ateOntem + 1}º dia seguido`,
    acao: CICLOS, dispensar: { dias: 1 }, maisTarde: { horas: 3 }, janela: { de: 6, ate: 19 },
  });

  const parados = ciclosParados(estado, hoje);
  if (parados.length) {
    const um = parados.length === 1;
    recados.push({
      id: `nucleo:parados:${segundaDe(hoje)}:${parados.map(habit => habit.id).join(',')}`, modulo: 'nucleo', tipo: 'convite', peso: 15,
      titulo: um ? (nomes ? `“${parados[0].title}” ficou parado esta semana` : 'Um ciclo ficou parado esta semana') : `${parados.length} ciclos parados esta semana`,
      apoio: 'Ajustar a frequência também vale', acao: CICLOS, dispensar: { dias: SEMANA }, maisTarde: { dias: 1 },
    });
  }

  // Planejar: só para quem usa encargos.
  if (usaEncargos(estado, agora)) {
    if (!atrasados.length && !deHoje.length && previstos === 0) recados.push({
      id: `nucleo:planejar:${hoje}`, modulo: 'nucleo', tipo: 'convite', peso: 10,
      titulo: 'Nada previsto para hoje', apoio: 'Quer planejar o dia?', acao: PLANEJAR,
      dispensar: { dias: 1 }, maisTarde: { horas: 2 }, janela: { de: 7, ate: 12 },
    });
    if (agora.getDay() === 0) recados.push({
      id: `nucleo:domingo:${hoje}`, modulo: 'nucleo', tipo: 'convite', peso: 12,
      titulo: 'Domingo: que tal olhar a semana?', apoio: 'O que vem pela frente cabe nos dias?', acao: PLANEJAR,
      dispensar: { dias: 1 }, maisTarde: { horas: 2 }, janela: { de: 17, ate: 23 },
    });
  }
  return recados;
};

/** Ciclos (sem módulo próprio) que venceram pelo menos `PARADO_VENCEU` vezes nos últimos 7 dias, antes de hoje, sem conclusão. */
function ciclosParados(estado: EstadoDosRecados, hoje: string) {
  const nucleo = estado as unknown as Record<string, unknown>;
  const { done } = readClosedDays(nucleo);
  // Ciclo criado há menos de uma semana ainda não tem como estar parado.
  const desde = Date.parse(`${somarDias(hoje, -SEMANA)}T00:00:00`);
  const proprios = new Map(estado.habits.filter(habit => !habit.sourceModule && !habit.parentId && (instante(habit.createdAt) ?? 0) <= desde)
    .map(habit => [`habit:${habit.id}`, habit]));
  const venceu = new Map<string, number>(), feito = new Set<string>();
  for (let n = 1; n <= SEMANA; n++) {
    const dia = somarDias(hoje, -n);
    for (const item of dueOnDate(nucleo, dia)) {
      if (!proprios.has(item.ref) || item.since) continue;
      venceu.set(item.ref, (venceu.get(item.ref) ?? 0) + 1);
      if (done(item.ref, dia)) feito.add(item.ref);
    }
  }
  return [...venceu].filter(([ref, vezes]) => vezes >= PARADO_VENCEU && !feito.has(ref)).map(([ref]) => proprios.get(ref)!)
    .sort((a, b) => a.id.localeCompare(b.id));
}
