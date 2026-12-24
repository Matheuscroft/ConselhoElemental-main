/**
 * Corpos (ADR-032): os corpos sutis em volta do mago, lidos do que a pessoa já registra no app. Mostra o agora (quatro semanas), não a
 * soma: a soma é dos Pilares. Sem registro, o corpo fica neutro, nunca apagado. Não paga, não guarda nada e não avalia ninguém: a luz
 * diz só em quantos dias o app viu algo. As correspondências entre sistemas são uma leitura do app, em rascunho. Puro.
 */
import type { ElementId, Habit, Task } from '@/types';

export type CorpoId = 'fisico' | 'emocional' | 'mental' | 'vontade';
export interface Corpo { id: CorpoId; nome: string; elemento: ElementId; tema: string; /** De onde vem a luz. */ le: string }
/** De dentro para fora. */
export const CORPOS: readonly Corpo[] = [
  { id: 'fisico', nome: 'Físico', elemento: 'terra', tema: 'O que se toca: sono, água, comida e movimento.', le: 'Repouso, Hidratação, Caldeirão, Treinos e seus ciclos de Terra' },
  { id: 'emocional', nome: 'Emocional', elemento: 'agua', tema: 'O que se sente e com quem.', le: 'Maré, Laços, Arcádia e seus ciclos de Água' },
  { id: 'mental', nome: 'Mental', elemento: 'ar', tema: 'O que se pensa, lê e aprende.', le: 'Biblioteca, Liceu, Idiomas e seus ciclos de Ar' },
  { id: 'vontade', nome: 'Da vontade', elemento: 'fogo', tema: 'O que se escolhe e se faz.', le: 'Ofício, encargos concluídos, Altar e seus ciclos de Fogo' },
];
export const corpoPorId = (id: CorpoId) => CORPOS.find(corpo => corpo.id === id)!;

type Modulo = NonNullable<Habit['sourceModule']>;
const DO_MODULO: Partial<Record<Modulo, CorpoId>> = {
  modulo_sono: 'fisico', modulo_hidratacao: 'fisico', modulo_alimentacao: 'fisico', modulo_treino: 'fisico',
  modulo_mare: 'emocional', modulo_lacos: 'emocional', modulo_arcadia: 'emocional',
  modulo_leitura: 'mental', modulo_liceu: 'mental', modulo_idiomas: 'mental',
  modulo_oficio: 'vontade', modulo_altar: 'vontade',
};

/** O corpo que um ciclo alimenta. O criado pela pessoa conta no corpo do elemento dele (Matheus, 24/12/2026). */
export const corpoDoCiclo = ({ sourceModule, elementId }: Pick<Habit, 'sourceModule' | 'elementId'>): CorpoId | undefined => sourceModule ? DO_MODULO[sourceModule] : CORPOS.find(item => item.elemento === elementId)?.id;

export const JANELA = 28;
export type Luz = 'neutro' | 'leve' | 'presente' | 'vivo';
export const LUZES: Readonly<Record<Luz, string>> = { neutro: 'Neutro', leve: 'De leve', presente: 'Presente', vivo: 'Vivo' };
export interface LeituraDoCorpo { corpo: CorpoId; dias: number; luz: Luz }

/** Em quantos dias, dos últimos 28. Um terço e dois terços da janela separam as luzes. */
export const luzDe = (dias: number): Luz => dias <= 0 ? 'neutro' : dias < 10 ? 'leve' : dias < 19 ? 'presente' : 'vivo';

export interface FonteDosCorpos {
  habits: readonly Pick<Habit, 'sourceModule' | 'completions' | 'elementId'>[];
  tasks: readonly Pick<Task, 'isCompleted' | 'completedAt'>[];
  /** Os dias em que houve treino, com ou sem ciclo. */ treinos: readonly string[];
  /** Os dias com algo feito no Altar. */ altar: readonly string[];
}
/** `desde` e `hoje` são dias locais (`YYYY-MM-DD`), os dois contados. */
export function lerCorpos({ habits, tasks, treinos, altar }: FonteDosCorpos, desde: string, hoje: string, diaDe: (data: Date) => string): LeituraDoCorpo[] {
  const dias: Record<CorpoId, Set<string>> = { fisico: new Set(), emocional: new Set(), mental: new Set(), vontade: new Set() };
  const somar = (corpo: CorpoId, dia: string) => { if (dia >= desde && dia <= hoje) dias[corpo].add(dia); };
  for (const habit of habits) {
    const corpo = corpoDoCiclo(habit);
    if (corpo) for (const feita of habit.completions) somar(corpo, feita.dateKey ?? diaDe(new Date(feita.completionDate)));
  }
  for (const task of tasks) if (task.isCompleted && task.completedAt) somar('vontade', diaDe(new Date(task.completedAt)));
  treinos.forEach(dia => somar('fisico', dia));
  altar.forEach(dia => somar('vontade', dia));
  return CORPOS.map(({ id }) => ({ corpo: id, dias: dias[id].size, luz: luzDe(dias[id].size) }));
}

// ---------- os outros sistemas ----------

export type SistemaId = 'tres' | 'quatro' | 'cinco' | 'sete';
/** `le`: de quais corpos do app a camada toma a luz. Vazio: o app não tem o que ler ali, e diz isso. */
export interface Camada { nome: string; texto: string; le: readonly CorpoId[] }
export interface Sistema { id: SistemaId; nome: string; origem: string; camadas: readonly Camada[] }

/** Textos próprios e curtos, em rascunho; conferir com o levantamento na fase 8. De dentro para fora. */
export const SISTEMAS: readonly Sistema[] = [
  { id: 'quatro', nome: 'Quatro', origem: 'O do app: um corpo para cada elemento, com o éter no centro.', camadas: CORPOS.map(corpo => ({ nome: corpo.nome, texto: corpo.tema, le: [corpo.id] })) },
  { id: 'tres', nome: 'Três', origem: 'Espiritismo, na codificação de Kardec.', camadas: [
    { nome: 'Corpo', texto: 'O corpo material, da vida de agora.', le: ['fisico'] },
    { nome: 'Perispírito', texto: 'O envoltório sutil que liga o corpo e o espírito.', le: ['emocional', 'mental'] },
    { nome: 'Espírito', texto: 'O ser que pensa, escolhe e continua.', le: ['vontade'] },
  ] },
  { id: 'cinco', nome: 'Cinco', origem: 'Os koshas do Vedanta, na Taittiriya Upanishad.', camadas: [
    { nome: 'Annamaya', texto: 'O de alimento: o corpo.', le: ['fisico'] }, { nome: 'Pranamaya', texto: 'O do prana: a respiração e a vitalidade.', le: [] },
    { nome: 'Manomaya', texto: 'O da mente que sente e reage.', le: ['emocional'] }, { nome: 'Vijnanamaya', texto: 'O do entendimento.', le: ['mental'] }, { nome: 'Anandamaya', texto: 'O da alegria serena.', le: [] },
  ] },
  { id: 'sete', nome: 'Sete', origem: 'Teosofia. A lista muda um pouco de autor para autor.', camadas: [
    { nome: 'Físico', texto: 'O corpo denso.', le: ['fisico'] }, { nome: 'Etérico', texto: 'O duplo que leva a vitalidade ao corpo.', le: [] }, { nome: 'Astral', texto: 'O das emoções e dos desejos.', le: ['emocional'] },
    { nome: 'Mental', texto: 'O do pensamento.', le: ['mental'] }, { nome: 'Causal', texto: 'O que guarda o que se aprendeu.', le: ['vontade'] }, { nome: 'Búdico', texto: 'O da intuição e da união.', le: [] }, { nome: 'Átmico', texto: 'O da vontade espiritual.', le: [] },
  ] },
];

const ORDEM_DA_LUZ: readonly Luz[] = ['neutro', 'leve', 'presente', 'vivo'];
/** A luz de uma camada é a do corpo mais aceso que ela lê; sem nada a ler, não há luz a mostrar. */
export const luzDaCamada = (camada: Pick<Camada, 'le'>, leituras: readonly LeituraDoCorpo[]): Luz | null => {
  const luzes = camada.le.flatMap(id => leituras.find(item => item.corpo === id)?.luz ?? []);
  return luzes.length ? ORDEM_DA_LUZ[Math.max(...luzes.map(luz => ORDEM_DA_LUZ.indexOf(luz)))] : null;
};
