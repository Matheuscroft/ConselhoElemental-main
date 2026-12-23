import type { Habit } from '@/types';
import type { ElementoId } from '@/lib/design/palette';
import { dailyDateKey, dailyQuantity } from '@/lib/cycles/daily-tracking';
import { metaDoDia } from '@/lib/hidratacao/meta';
import { tempoMedioMin } from '@/lib/cycles/tempo-da-conclusao';
import { areaParts } from '@/lib/cycles/area-split';
import { cuidadoDoCiclo, metaDaBoca } from '@/lib/enfermaria/rotina-da-boca';
import { cycleTimeLabel } from './cycle-time';
import { subitemKind, summarizeSubitems } from './subitem-semantics';

/**
 * O que um cartão da rotina mostra, calculado uma vez e desenhado por qualquer densidade (Detalhado, Linha, Conta).
 * Só leitura do ciclo: nada aqui grava, conclui ou pontua. Os pontos são os planejados, só para exibir.
 */

/** O estado do checkbox do cartão: vazio, parcial (parte das etapas feita) ou feito. */
export type EstadoDaMarca = 'vazio' | 'parcial' | 'feito';

export interface AreaDoModelo { id: string; name: string; elementId: ElementoId }
export interface PontosDoCartao { areaId: string; valor: number; rotulo: string; titulo: string }
export interface ContadorDoCartao { total: number; meta: number; passo: number; unidade: string }
export interface SequenciaDoCartao {
  id: string;
  nome: string;
  /** "2/5": o passo de hoje. */
  passo: string;
  podePular: boolean;
  membros: readonly { id: string; titulo: string; atual: boolean }[];
}

export interface ModeloDoCartao {
  tipo: 'habit' | 'sequence' | 'dose';
  /** O ciclo em que o cartão age: o próprio, ou o passo de hoje de uma sequência. */
  habit: Habit;
  titulo: string;
  descricao: string | null;
  elemento: ElementoId;
  /** Área · subárea do ciclo; `null` quando está sem categoria. */
  area: string | null;
  subarea: string | null;
  /** "70% Leitura · 30% Espiritualidade", só quando o ciclo divide os pontos entre áreas. */
  divisao: string | null;
  /** Elementos para os selos da linha de dados (os dos filhos, quando o ciclo é feito de subitens). */
  elementosDosPontos: readonly ElementoId[];
  pontos: readonly PontosDoCartao[];
  duracaoMin: number;
  /** Tempo médio das execuções cronometradas, em minutos; `null` com menos de duas. */
  mediaMin: number | null;
  /** "07:30", "Manhã" ou `null`. */
  horario: string | null;
  ofensiva: number;
  concluido: boolean;
  estado: EstadoDaMarca;
  subitens: { total: number; acionaveis: number; feitos: number; notas: number };
  contador: ContadorDoCartao | null;
  origem: 'hidratacao' | 'botica' | 'treino' | 'mare' | 'repouso' | 'caldeirao' | 'boca' | null;
  sequencia: SequenciaDoCartao | null;
  /** O único dado da Linha compacta, com o texto para leitor de tela. */
  dado: { texto: string; rotulo: string } | null;
  /** Minutos registrados na conclusão do dia, quando houver. */
  tempoGasto: number | null;
}

export interface ContextoDoModelo {
  data: Date;
  concluido: (habit: Habit) => boolean;
  /** Área ou subárea pelo id (as do usuário primeiro, depois as do app). */
  areaDe: (id: string | null | undefined) => AreaDoModelo | undefined;
  tempoGastoDe?: (habit: Habit) => number | null | undefined;
}

const numero = (valor: number) => valor.toLocaleString('pt-BR', { maximumFractionDigits: 3 });

/**
 * Pontos planejados somados por área entre as folhas que valem (notas e etapas estruturais não somam).
 * A subárea só aparece quando todas as folhas daquela área têm a mesma.
 */
export function areasAgregadas(filhos: readonly Habit[]): [string, { points: number; subareaId?: string | null }][] {
  const totais: Record<string, { points: number; subareaIds: Set<string | null> }> = {};
  const visitar = (h: Habit) => {
    const kind = subitemKind(h);
    if (kind === 'text') return;
    if (h.childHabits.length > 0) { h.childHabits.forEach(visitar); return; }
    const valor = h.plannedPoints || 0;
    if (kind === 'valuable' && h.areaId && valor > 0) {
      // Cada área recebe a sua parte (02-Motor §3.2: a soma é área por área).
      for (const parte of areaParts(h)) {
        totais[parte.areaId] ??= { points: 0, subareaIds: new Set() };
        totais[parte.areaId].points += valor * parte.percent / 100;
        totais[parte.areaId].subareaIds.add(parte.subareaId);
      }
    }
  };
  filhos.forEach(visitar);
  return Object.entries(totais)
    .map(([areaId, d]): [string, { points: number; subareaId?: string | null }] => [areaId, { points: d.points, subareaId: d.subareaIds.size === 1 ? Array.from(d.subareaIds)[0] : undefined }])
    .sort((a, b) => {
      if (a[0] === 'sem-categoria') return 1;
      if (b[0] === 'sem-categoria') return -1;
      return b[1].points - a[1].points;
    });
}

/** Algum subitem acionável, em qualquer nível, já foi feito na data. É o que acende o "parcial" do pai. */
export function algumSubitemFeito(filhos: readonly Habit[], concluido: (habit: Habit) => boolean): boolean {
  return filhos.some((filho) => subitemKind(filho) !== 'text' && (concluido(filho) || algumSubitemFeito(filho.childHabits, concluido)));
}

export function estadoDaMarca(habit: Habit, concluido: (habit: Habit) => boolean): EstadoDaMarca {
  if (concluido(habit)) return 'feito';
  return algumSubitemFeito(habit.childHabits, concluido) ? 'parcial' : 'vazio';
}

const ORIGEM: Record<string, ModeloDoCartao['origem']> = { modulo_hidratacao: 'hidratacao', modulo_botica: 'botica', modulo_treino: 'treino', modulo_mare: 'mare', modulo_sono: 'repouso', modulo_sonhos: 'repouso', modulo_alimentacao: 'caldeirao' };

function contadorDo(habit: Habit, data: Date, origem: ModeloDoCartao['origem']): ContadorDoCartao | null {
  const config = habit.dailyTracking;
  // O contador dos ciclos comuns saiu (07/12/2026); só os módulos com meta própria mostram quantidade.
  if (!config || (origem !== 'hidratacao' && origem !== 'botica' && origem !== 'boca')) return null;
  // Uma vez por dia não precisa de conta: a caixinha já diz.
  if (origem === 'boca' && metaDaBoca(habit, data) <= 1) return null;
  if (origem === 'botica') {
    // As doses são registros sem quantidade somável: cada uma conta um.
    const tomadas = dailyQuantity(habit.dailyEntries ?? [], data, config.unit).items.length;
    return { total: tomadas, meta: config.target, passo: 1, unidade: config.unit };
  }
  const { total } = dailyQuantity(habit.dailyEntries ?? [], data, config.unit);
  // Um dia passado é comparado com a meta que valia nele.
  return { total, meta: metaDoDia(habit.dailyEntries ?? [], dailyDateKey(data)) ?? config.target, passo: config.step, unidade: config.unit };
}

/** O dado único da Linha: o contador, senão as etapas, senão o horário, senão a duração. */
function dadoDaLinha(m: Pick<ModeloDoCartao, 'contador' | 'subitens' | 'horario' | 'duracaoMin'>): ModeloDoCartao['dado'] {
  if (m.contador) {
    const texto = `${numero(m.contador.total)}/${numero(m.contador.meta)}`;
    return { texto, rotulo: `${numero(m.contador.total)} de ${numero(m.contador.meta)} ${m.contador.unidade}` };
  }
  if (m.subitens.acionaveis > 0) return { texto: `${m.subitens.feitos}/${m.subitens.acionaveis}`, rotulo: `${m.subitens.feitos} de ${m.subitens.acionaveis} etapas` };
  if (m.horario) return { texto: m.horario, rotulo: `Horário: ${m.horario}` };
  if (m.duracaoMin > 0) return { texto: `${m.duracaoMin} min`, rotulo: `Duração: ${m.duracaoMin} minutos` };
  return null;
}

/** O modelo de um cartão da rotina: um ciclo avulso, ou o passo de hoje de uma sequência. */
export function modeloDoCartao(
  entrada: { habit: Habit; sequencia?: SequenciaDoCartao | null; horarioDe?: Habit['recurrenceConfig'] | null },
  ctx: ContextoDoModelo,
): ModeloDoCartao {
  const { habit } = entrada;
  const area = ctx.areaDe(habit.areaId);
  const subarea = habit.subareaId ? ctx.areaDe(habit.subareaId) : undefined;
  const elemento: ElementoId = area?.elementId ?? habit.elementId;
  const semCategoria = habit.areaId === 'sem-categoria';
  const filhos = habit.childHabits || [];
  const resumo = summarizeSubitems(filhos, ctx.concluido);
  const temFilhos = filhos.length > 0;

  const partes = temFilhos ? [] : areaParts(habit, (id) => !!ctx.areaDe(id));
  const divisao = partes.length < 2 ? null : partes.map((parte) => {
    const nome = ctx.areaDe(parte.areaId)?.name ?? 'Área';
    const sub = parte.subareaId ? ctx.areaDe(parte.subareaId)?.name : undefined;
    return `${parte.percent}% ${nome}${sub ? ` › ${sub}` : ''}`;
  }).join(' · ');

  let pontos: PontosDoCartao[] = [];
  let elementosDosPontos: ElementoId[] = [];
  if (temFilhos) {
    for (const [areaId, d] of areasAgregadas(filhos)) {
      const agg = ctx.areaDe(areaId);
      // Itens sem categoria também valem pontos: o cartão mostra só o número.
      if (!agg && areaId !== 'sem-categoria') continue;
      const sub = d.subareaId ? ctx.areaDe(d.subareaId) : undefined;
      const valor = Math.round(d.points * 100) / 100;
      const titulo = `+${numero(valor)} ${agg?.name ?? 'Sem Categoria'}${sub ? ` | ${sub.name}` : ''}`;
      pontos.push({ areaId, valor, titulo, rotulo: areaId === 'sem-categoria' ? `+${numero(valor)}` : titulo });
      if (agg && !elementosDosPontos.includes(agg.elementId)) elementosDosPontos.push(agg.elementId);
    }
  } else {
    if (habit.areaId) {
      const titulo = `+${Math.round(habit.plannedPoints || 0)} ${area?.name || 'Sem Categoria'}${subarea ? ` | ${subarea.name}` : ''}`;
      pontos = [{ areaId: habit.areaId, valor: Math.round(habit.plannedPoints || 0), titulo, rotulo: semCategoria ? `+${Math.round(habit.plannedPoints || 0)}` : titulo }];
    }
    elementosDosPontos = semCategoria ? [] : [...new Set([elemento, ...partes.slice(1).map((parte) => ctx.areaDe(parte.areaId)!.elementId)])];
  }

  const origem = cuidadoDoCiclo(habit) ? 'boca' : habit.sourceModule ? ORIGEM[habit.sourceModule] ?? null : null;
  const concluido = ctx.concluido(habit);
  // Na Botica os horários estão na própria cartela.
  const horario = origem === 'botica' ? null : cycleTimeLabel(entrada.horarioDe ?? habit.recurrenceConfig);
  const subitens = { total: filhos.length, acionaveis: resumo.actionableCount, feitos: resumo.completedCount, notas: resumo.noteCount };
  const contador = contadorDo(habit, ctx.data, origem);
  const duracaoMin = habit.plannedTimeMinutes > 0 ? habit.plannedTimeMinutes : 0;
  const tempo = concluido ? ctx.tempoGastoDe?.(habit) ?? null : null;

  return {
    tipo: entrada.sequencia ? 'sequence' : 'habit',
    habit,
    titulo: habit.title,
    // O texto padrão dos módulos de água e Botica não vai no cartão: o desenho já diz o que é.
    descricao: origem === 'hidratacao' || origem === 'botica' || origem === 'mare' || origem === 'repouso' || origem === 'caldeirao' ? null : habit.description || null,
    elemento,
    area: semCategoria || !area ? null : area.name,
    subarea: subarea?.name ?? null,
    divisao,
    elementosDosPontos,
    pontos,
    duracaoMin,
    horario,
    ofensiva: habit.streak || 0,
    concluido,
    // Água bebida ou dose marcada, dia ainda não completo: o checkbox fica no meio.
    estado: !concluido && (origem === 'hidratacao' || origem === 'botica' || origem === 'boca') && (contador?.total ?? 0) > 0 ? 'parcial' : estadoDaMarca(habit, ctx.concluido),
    subitens,
    contador,
    origem,
    sequencia: entrada.sequencia ?? null,
    dado: dadoDaLinha({ contador, subitens, horario, duracaoMin }),
    tempoGasto: tempo && tempo > 0 ? tempo : null,
    mediaMin: tempoMedioMin(habit.completions),
  };
}

/** Uma dose da Botica na visão Horário, com a mesma forma de cartão: título com a hora, e o checkbox é tomar a dose. */
export function modeloDaDose(
  dose: { habit: Habit; nome: string; hora: string; quantidade: string; detalhe: string; tomada: boolean },
  ctx: Pick<ContextoDoModelo, 'areaDe'>,
): ModeloDoCartao {
  const area = ctx.areaDe(dose.habit.areaId);
  const subarea = dose.habit.subareaId ? ctx.areaDe(dose.habit.subareaId) : undefined;
  const elemento: ElementoId = area?.elementId ?? dose.habit.elementId;
  return {
    tipo: 'dose',
    habit: dose.habit,
    titulo: `${dose.nome} · ${dose.hora}`,
    descricao: dose.detalhe || null,
    elemento,
    area: area && dose.habit.areaId !== 'sem-categoria' ? area.name : null,
    subarea: subarea?.name ?? null,
    divisao: null, elementosDosPontos: [],
    // Cada dose é 1 ponto do ciclo do item, pago quando todas as do dia são marcadas.
    pontos: dose.habit.areaId ? [{ areaId: dose.habit.areaId, valor: 1, titulo: `+1 ${area?.name || 'Sem Categoria'}`, rotulo: '+1' }] : [],
    duracaoMin: 0,
    horario: dose.hora,
    ofensiva: dose.habit.streak || 0,
    concluido: dose.tomada,
    estado: dose.tomada ? 'feito' : 'vazio',
    subitens: { total: 0, acionaveis: 0, feitos: 0, notas: 0 },
    contador: null,
    origem: 'botica',
    sequencia: null,
    // A hora já está no título; o dado da linha é quanto tomar.
    dado: dose.quantidade ? { texto: dose.quantidade, rotulo: `Dose: ${dose.quantidade}` } : null,
    tempoGasto: null,
    mediaMin: null,
  };
}
