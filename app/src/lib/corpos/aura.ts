/**
 * A aura em Corpos (ADR-032, fase 3; regras aprovadas por Matheus em 24/12/2026):
 * 1. a Maré dá uma cor que passa sozinha, nunca uma mancha;
 * 2. a mancha leve vem só de largar o que a pessoa escolheu cuidar, e sai quando ela retoma, sem dívida acumulada;
 * 3. vício só entra se a própria pessoa marcar, numa Sombra; sai quando ela a dá por integrada.
 * Nunca vem de tristeza, doença, falta de dinheiro ou de não ter fé: os ciclos dessas partes da vida ficam de fora, e nenhuma
 * mancha de ciclo aparece numa sequência de dias difíceis na Maré ou com um problema de saúde recente na Enfermaria. Não paga, não cobra e só a pessoa vê. Puro.
 */
import { DIAS_PARA_APOIO, diasDificeisSeguidos } from '@/lib/mare/apoio';
import { EMOCOES, dataDaChave, degrauDe, type RegistroMare } from '@/lib/mare/registros';
import { habitMatchesDate } from '@/lib/temporal/habit-schedule';
import { diasEntre, somarDias } from '@/lib/temporal/ultima-vez';
import type { Sombra } from '@/lib/altar/tipos';
import { problemasDe, type ItemDaEnfermaria } from '@/lib/enfermaria/tipos';
import type { Habit } from '@/types';
import { CORPOS, corpoDoCiclo, type CorpoId } from './corpos';

// ---------- a cor da Maré ----------

/** Famílias e cores são leitura do app, a partir da tradição de dar cor às emoções. Tristeza e medo são cores limpas, não sujeira. */
const FAMILIAS: readonly { cor: string; emocoes: readonly string[] }[] = [
  { cor: '#d9645a', emocoes: ['irritado', 'com-raiva', 'frustrado', 'com-ciume'] },
  { cor: '#b7c3d9', emocoes: ['ansioso', 'preocupado', 'estressado', 'sobrecarregado', 'com-medo', 'inseguro'] },
  { cor: '#6f9be0', emocoes: ['triste', 'decepcionado', 'solitario', 'desanimado', 'cansado', 'culpado', 'envergonhado'] },
  { cor: '#a6c6d6', emocoes: ['indiferente', 'pensativo', 'distraido', 'entediado', 'surpreso'] },
  { cor: '#5cc9b4', emocoes: ['calmo', 'em-paz', 'aliviado', 'satisfeito'] },
  { cor: '#ecca62', emocoes: ['grato', 'contente', 'feliz', 'animado', 'empolgado', 'esperancoso', 'inspirado', 'divertido'] },
  { cor: '#ee9650', emocoes: ['confiante', 'orgulhoso', 'corajoso'] },
  { cor: '#ee93b6', emocoes: ['amado'] },
];
export const corDaEmocao = (id: string): string | undefined => FAMILIAS.find(familia => familia.emocoes.includes(id))?.cor;

export interface CorDaMare { cor: string; /** O que a pessoa marcou: a primeira emoção ou o ponto da régua. */ nome: string; quando: 'hoje' | 'ontem' }
/** A do último registro de hoje; sem ele, a de ontem, mais fraca. Depois disso, passou. */
export function corDaMare(mares: readonly RegistroMare[], hoje: string): CorDaMare | null {
  for (const [quando, dia] of [['hoje', hoje], ['ontem', somarDias(hoje, -1)]] as const) {
    const ultimo = mares.filter(item => item.dia === dia).sort((a, b) => a.registradoEm.localeCompare(b.registradoEm)).at(-1);
    if (!ultimo) continue;
    const id = ultimo.emocoes.find(corDaEmocao), degrau = degrauDe(ultimo.valor);
    return id ? { cor: corDaEmocao(id)!, nome: EMOCOES.find(item => item.id === id)!.nome, quando } : { cor: degrau.brilho, nome: degrau.nome, quando };
  }
  return null;
}

// ---------- as manchas ----------

/** Os módulos de que uma mancha pode vir. Sono, comida, Maré, Laços, Ofício, Altar e lazer ficam de fora de propósito. */
const MODULOS_QUE_MANCHAM: readonly string[] = ['modulo_hidratacao', 'modulo_treino', 'modulo_leitura', 'modulo_liceu', 'modulo_idiomas'];
/** Saúde, comida, sono, dinheiro, trabalho, emoções, vínculos e fé não mancham, nem em ciclo criado pela pessoa. */
const AREAS_PROTEGIDAS: readonly string[] = ['area-saude-fisica', 'area-nutricao', 'area-sono', 'area-financas', 'area-carreira', 'area-profissao', 'area-emocoes', 'area-relacionamentos', 'area-familia', 'area-espiritualidade'];

/** Quantas vezes o ciclo foi feito para contar como cuidado escolhido, e não como tentativa. */
export const VEZES_PARA_CUIDAR = 3;
/** Sem fazer por estes dias e com estas ocasiões passadas, o cuidado foi largado. */
export const DIAS_PARA_LARGAR = 14;
export const OCASIOES_PARA_LARGAR = 3;
/** Depois disto, ficou para trás: não é mais o agora, e a mancha some sozinha. */
export const DIAS_PARA_ESQUECER = 90;

export type CicloLido = Pick<Habit, 'id' | 'title' | 'sourceModule' | 'elementId' | 'areaId' | 'areaSecondaryId1' | 'areaSecondaryId2' | 'recurrenceType' | 'recurrenceConfig' | 'createdAt' | 'startDate' | 'completions' | 'controlledBySequenceId'>;
/** `soltos`: o ciclo que a pessoa deixou de lado por escolha, com a última vez que o tinha feito. Se ela retomar, a conta recomeça. */
export type Soltos = Readonly<Record<string, string>>;
export interface Mancha { id: string; corpo: CorpoId; nome: string; de: 'ciclo' | 'sombra'; /** O último dia feito, no ciclo. */ ultima?: string }

export function manchasDe({ habits, sombras, mares, saude = [], soltos = {} }: { habits: readonly CicloLido[]; sombras: readonly Sombra[]; mares: readonly RegistroMare[]; saude?: readonly ItemDaEnfermaria[]; soltos?: Soltos }, hoje: string, diaDe: (data: Date) => string): Mancha[] {
  const manchas: Mancha[] = [], problemas = problemasDe(saude).filter(item => item.situacao !== 'resolvido'), doTratamento = new Set(problemas.flatMap(item => item.ciclos ?? []));
  const adoeceu = problemas.some(item => item.situacao !== 'acompanhando' && diasEntre(item.criadoEm, hoje) <= DIAS_PARA_ESQUECER);
  for (const habit of adoeceu || diasDificeisSeguidos(mares, hoje) >= DIAS_PARA_APOIO ? [] : habits) {
    const corpo = corpoDoCiclo(habit);
    if (!corpo || habit.controlledBySequenceId || doTratamento.has(habit.id) || [habit.areaId, habit.areaSecondaryId1, habit.areaSecondaryId2].some(area => area && AREAS_PROTEGIDAS.includes(area)) || (habit.sourceModule && !MODULOS_QUE_MANCHAM.includes(habit.sourceModule))) continue;
    const dias = [...new Set(habit.completions.map(feita => feita.dateKey ?? diaDe(new Date(feita.completionDate))))].sort(), ultima = dias.at(-1);
    if (!ultima || dias.length < VEZES_PARA_CUIDAR || soltos[habit.id] === ultima) continue;
    const parado = diasEntre(ultima, hoje);
    if (parado < DIAS_PARA_LARGAR || parado > DIAS_PARA_ESQUECER) continue;
    let ocasioes = 0;
    // Hoje ainda dá tempo: só contam os dias que já passaram.
    for (let n = 1; n < parado && ocasioes < OCASIOES_PARA_LARGAR; n += 1) if (habitMatchesDate(habit as Habit, dataDaChave(somarDias(ultima, n)))) ocasioes += 1;
    if (ocasioes >= OCASIOES_PARA_LARGAR) manchas.push({ id: habit.id, corpo, nome: habit.title, de: 'ciclo', ultima });
  }
  for (const sombra of sombras) if (sombra.vicio && !sombra.integrada && !sombra.guardada) manchas.push({ id: sombra.id, corpo: CORPOS.find(item => item.elemento === sombra.elemento)?.id ?? 'fisico', nome: sombra.nome, de: 'sombra' });
  return manchas;
}
