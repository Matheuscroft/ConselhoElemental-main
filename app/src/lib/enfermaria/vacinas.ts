/**
 * Vacinas (ADR-020, 24/12/2026): as doses que a pessoa tomou e a próxima, se ela anotar. O app não tem calendário de vacinação, não
 * diz o que falta nem recomenda. Não paga. Puro.
 */
import { diasEntre, somarDias } from '@/lib/temporal/ultima-vez';
import { ehVacina, type RegistroDaEnfermaria, type Vacina } from './tipos';

export interface EntradaDeVacina { vacina: string; dose?: string; dia: string; proxima?: string; onde?: string; lote?: string }
/** Quantos dias antes da próxima dose o recado aparece. */
export const AVISA_A_DOSE = 14;

const escrito = (valor: string | undefined, limite: number) => valor?.replace(/\s+/g, ' ').trim().slice(0, limite) || undefined;
const diaCerto = (dia: string) => /^\d{4}-\d{2}-\d{2}$/.test(dia);
const chave = (nome: string) => nome.trim().toLocaleLowerCase('pt-BR').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');

export function conferirVacina(entrada: EntradaDeVacina, hoje: string): Omit<Vacina, 'id' | 'kind'> {
  const vacina = escrito(entrada.vacina, 80), proxima = entrada.proxima || undefined;
  if (!vacina) throw new Error('Diga qual vacina foi.');
  if (!diaCerto(entrada.dia) || entrada.dia > hoje) throw new Error('Escolha hoje ou um dia que já passou.');
  if (proxima && (!diaCerto(proxima) || proxima <= entrada.dia)) throw new Error('A próxima dose precisa ser depois desta.');
  return Object.fromEntries(Object.entries({ vacina, dose: escrito(entrada.dose, 40), dia: entrada.dia, proxima, onde: escrito(entrada.onde, 80), lote: escrito(entrada.lote, 40) }).filter(([, valor]) => valor !== undefined)) as Omit<Vacina, 'id' | 'kind'>;
}
export const vacinasDe = (registros: readonly RegistroDaEnfermaria[]) => registros.filter(ehVacina);

export interface CadernetaDaVacina { nome: string; /** Da mais nova para a mais antiga. */ doses: Vacina[]; /** A da última dose: tomar outra resolve a anterior. */ proxima?: string }
/** Uma linha por vacina: primeiro as que têm próxima dose, pela data; depois as outras, pelo nome. */
export function caderneta(registros: readonly RegistroDaEnfermaria[]): CadernetaDaVacina[] {
  const grupos = new Map<string, Vacina[]>();
  for (const dose of vacinasDe(registros)) grupos.set(chave(dose.vacina), [...(grupos.get(chave(dose.vacina)) ?? []), dose]);
  return [...grupos.values()].map((grupo): CadernetaDaVacina => {
    const doses = grupo.sort((a, b) => b.dia.localeCompare(a.dia) || a.id.localeCompare(b.id));
    return { nome: doses[0].vacina, doses, ...(doses[0].proxima ? { proxima: doses[0].proxima } : {}) };
  }).sort((a, b) => (a.proxima ?? '9999').localeCompare(b.proxima ?? '9999') || a.nome.localeCompare(b.nome, 'pt-BR'));
}
export const dosesAAvisar = (registros: readonly RegistroDaEnfermaria[], hoje: string): Vacina[] =>
  caderneta(registros).flatMap(({ doses, proxima }) => proxima && proxima <= somarDias(hoje, AVISA_A_DOSE) ? [doses[0]] : []);
export function proximaFalada(proxima: string, hoje: string): string {
  const dias = diasEntre(hoje, proxima), data = `${proxima.slice(8)}/${proxima.slice(5, 7)}/${proxima.slice(0, 4)}`;
  return dias === 0 ? 'Próxima dose hoje' : dias === 1 ? 'Próxima dose amanhã' : dias < 0 ? `Próxima dose era ${data}` : `Próxima dose em ${data}`;
}
