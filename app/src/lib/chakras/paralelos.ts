/**
 * Paralelos com o app (ADR-017, fase 3): o que os outros módulos já sabem das mesmas duas semanas de uma leitura, e a
 * Maré ao lado dela. Só leitura e só contagem: nada é gravado, nenhum valor em dinheiro aparece e nada daqui muda o
 * estado de um chakra, que é só a resposta da pessoa. São coisas lado a lado, sem afirmar causa. Puro.
 */
import { completionDay } from '@/lib/cycles/completion-day';
import { MINIMO_DE_DIAS } from '@/lib/mare/padroes';
import { chaveDoDia, dataDaChave, degrauDe, valorDoDia, type RegistroMare } from '@/lib/mare/registros';
import type { RegistroDeSono } from '@/lib/repouso/noites';
import type { Habit, Task } from '@/types';
import type { ChakraId } from './chakras';

export const DIAS_DO_PARALELO = 14;

export interface DadosDoApp {
  sleepEntries: readonly RegistroDeSono[];
  cofreLancamentos: readonly { kind: string; dia: string }[];
  foodEntries: readonly { dia: string }[];
  mares: readonly RegistroMare[];
  habits: readonly Habit[];
  tasks: readonly Task[];
  workShifts: readonly { dia: string }[];
  idiomas: readonly unknown[];
  leiturasDoOraculo: readonly { dia?: unknown }[];
  diarioDoCeu: readonly { dia: string }[];
}

export interface Janela { de: string; ate: string }
/** As duas semanas que terminam no dia da leitura, com ele dentro. */
export function janelaDe(ate: string): Janela {
  const inicio = dataDaChave(ate);
  inicio.setDate(inicio.getDate() - (DIAS_DO_PARALELO - 1));
  return { de: chaveDoDia(inicio), ate };
}
const dentro = (janela: Janela) => (dia: unknown): dia is string => typeof dia === 'string' && dia >= janela.de && dia <= janela.ate;
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
const diasDistintos = (lista: readonly string[]) => new Set(lista).size;
const horas = (minutos: number) => `${Math.floor(minutos / 60)} h ${String(Math.round(minutos % 60)).padStart(2, '0')} min`;

/** Quem não usa o módulo não ouve falar dele: sem nenhum registro, em tempo nenhum, a linha não existe. */
type Fonte = (dados: DadosDoApp, janela: Janela) => string | null;

const repouso: Fonte = ({ sleepEntries }, janela) => {
  if (!sleepEntries.length) return null;
  const porDia = new Map<string, number>();
  for (const item of sleepEntries) if (item.tipo === 'noite' && dentro(janela)(item.dia)) porDia.set(item.dia, (porDia.get(item.dia) ?? 0) + item.minutos);
  const media = [...porDia.values()].reduce((soma, valor) => soma + valor, 0) / porDia.size;
  return porDia.size ? `Repouso: ${plural(porDia.size, 'noite anotada', 'noites anotadas')}, média de ${horas(media)}.` : 'Repouso: nenhuma noite anotada.';
};
const cofre: Fonte = ({ cofreLancamentos }, janela) => {
  if (!cofreLancamentos.length) return null;
  const quantos = cofreLancamentos.filter(item => item.kind !== 'balance' && dentro(janela)(item.dia)).length;
  return `Cofre: ${plural(quantos, 'lançamento anotado', 'lançamentos anotados')}.`;
};
const caldeirao: Fonte = ({ foodEntries }, janela) => foodEntries.length
  ? `Caldeirão: comida anotada em ${plural(diasDistintos(foodEntries.map(item => item.dia).filter(dentro(janela))), 'dia', 'dias')}.` : null;

/** O humor médio dos dias registrados; com menos de `MINIMO_DE_DIAS`, só a contagem. */
export function humorDaJanela(mares: readonly RegistroMare[], janela: Janela): { dias: number; nome: string | null } {
  const dias = [...new Set(mares.map(item => item.dia).filter(dentro(janela)))];
  const valores = dias.map(dia => valorDoDia(mares, dia)).filter((valor): valor is number => valor !== null);
  return { dias: valores.length, nome: valores.length >= MINIMO_DE_DIAS ? degrauDe(Math.round(valores.reduce((a, b) => a + b, 0) / valores.length)).nome : null };
}
const mare: Fonte = ({ mares }, janela) => {
  if (!mares.length) return null;
  const { dias, nome } = humorDaJanela(mares, janela);
  return `Maré: ${plural(dias, 'dia registrado', 'dias registrados')}${nome ? `, humor em torno de “${nome}”` : ''}.`;
};
const hidratacao: Fonte = ({ habits }, janela) => {
  const registros = habits.filter(habit => habit.sourceModule === 'modulo_hidratacao').flatMap(habit => habit.dailyEntries ?? []);
  return registros.length ? `Hidratação: bebida anotada em ${plural(diasDistintos(registros.map(item => item.dateKey).filter(dentro(janela))), 'dia', 'dias')}.` : null;
};
const oficio: Fonte = ({ workShifts }, janela) => workShifts.length
  ? `Ofício: turnos em ${plural(diasDistintos(workShifts.map(item => item.dia).filter(dentro(janela))), 'dia', 'dias')}.` : null;

const diaDoEncargo = (task: Task) => task.completedAt ? chaveDoDia(new Date(task.completedAt)) : null;
const encargos: Fonte = ({ tasks }, janela) => {
  if (!tasks.some(task => task.completedAt)) return null;
  return `Encargos: ${plural(tasks.filter(task => dentro(janela)(diaDoEncargo(task))).length, 'concluído', 'concluídos')}.`;
};
/** O que foi concluído numa ou mais áreas: encargos e ciclos. Sem nada nelas, a linha não existe. */
const areas = (nome: string, ids: readonly string[]): Fonte => ({ tasks, habits }, janela) => {
  const daArea = (item: { areaId?: string | null }) => ids.includes(item.areaId ?? '');
  const ciclos = habits.filter(daArea), feitos = tasks.filter(daArea);
  if (!ciclos.length && !feitos.length) return null;
  const quantas = feitos.filter(task => dentro(janela)(diaDoEncargo(task))).length
    + ciclos.flatMap(habit => habit.completions ?? []).filter(item => dentro(janela)(chaveDoDia(completionDay(item)))).length;
  return `${nome}: ${plural(quantas, 'conclusão', 'conclusões')}.`;
};
const idiomas: Fonte = ({ idiomas: lista, habits }, janela) => {
  if (!lista.length) return null;
  const dias = habits.filter(habit => habit.sourceModule === 'modulo_idiomas').flatMap(habit => habit.completions ?? []).map(item => chaveDoDia(completionDay(item))).filter(dentro(janela));
  return `Idiomas: estudo em ${plural(diasDistintos(dias), 'dia', 'dias')}.`;
};
const oraculo: Fonte = ({ leiturasDoOraculo }, janela) => leiturasDoOraculo.length
  ? `Oráculo: ${plural(leiturasDoOraculo.filter(item => dentro(janela)(item.dia)).length, 'leitura', 'leituras')}.` : null;
const astrolabio: Fonte = ({ diarioDoCeu }, janela) => diarioDoCeu.length
  ? `Astrolábio: ${plural(diarioDoCeu.filter(item => dentro(janela)(item.dia)).length, 'nota', 'notas')} no diário do céu.` : null;

/** A coluna "No app" da tabela do ADR-017. */
const FONTES: Record<ChakraId, readonly Fonte[]> = {
  raiz: [repouso, cofre, caldeirao],
  sacral: [mare, hidratacao],
  plexo: [oficio, encargos],
  cardiaco: [areas('Relacionamentos e Família', ['area-relacionamentos', 'area-familia'])],
  laringeo: [areas('Comunicação', ['area-comunicacao']), idiomas],
  frontal: [areas('Estudos', ['area-estudos']), oraculo],
  coronario: [areas('Espiritualidade', ['area-espiritualidade']), astrolabio],
};

export const paralelosDoChakra = (chakra: ChakraId, dados: DadosDoApp, janela: Janela): string[] =>
  FONTES[chakra].map(fonte => fonte(dados, janela)).filter((linha): linha is string => !!linha);
