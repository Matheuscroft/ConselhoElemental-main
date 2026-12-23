/**
 * Emprestados (ADR-028, fase 3): o que está com os outros e o que é dos outros e está com a pessoa. A pessoa pode ser alguém do Laços
 * ou só um nome. Dinheiro não entra: é do Cofre. Nada paga. Puro.
 */
import { pessoasDe, type ItemDoLacos } from '@/lib/lacos/tipos';
import { diaFalado } from './regras';
import type { Emprestado, RegistroDasListas, SentidoDoEmprestimo } from './tipos';

export const SENTIDOS: ReadonlyArray<{ id: SentidoDoEmprestimo; acao: string; grupo: string; voltou: string; historico: string }> = [
  { id: 'emprestei', acao: 'Emprestei', grupo: 'Com os outros', voltou: 'Voltou para mim', historico: 'Voltou' },
  { id: 'peguei', acao: 'Peguei emprestado', grupo: 'Comigo', voltou: 'Devolvi', historico: 'Devolvido' },
];
export const sentidoDe = (id: SentidoDoEmprestimo) => SENTIDOS.find(item => item.id === id)!;

export const emprestadosDe = (registros: readonly RegistroDasListas[]) => registros.filter((item): item is Emprestado => item.kind === 'emprestado');
/** Os que ainda não voltaram: primeiro os com dia combinado, do mais próximo ao mais distante; depois os mais antigos. */
export const emAberto = (registros: readonly RegistroDasListas[]) => emprestadosDe(registros).filter(item => !item.devolvido)
  .sort((a, b) => (a.ate ?? '9999').localeCompare(b.ate ?? '9999') || a.desde.localeCompare(b.desde) || a.nome.localeCompare(b.nome, 'pt-BR'));

/** O nome de hoje no Laços; se a pessoa saiu de lá, o que foi escrito no dia. */
export const comQuemEsta = (item: Pick<Emprestado, 'pessoaId' | 'quem'>, lacos: readonly ItemDoLacos[]) =>
  (item.pessoaId && pessoasDe(lacos).find(pessoa => pessoa.id === item.pessoaId)?.apelido) || item.quem;

/** "Devolução: amanhã" ou "Era para 20/12". O que passou é só a data, sem cobrança. */
export function combinadoFalado(item: Pick<Emprestado, 'ate'>, hoje: string): string {
  if (!item.ate) return '';
  return item.ate < hoje ? `Era para ${diaFalado(item.ate, hoje)}` : `Devolução: ${diaFalado(item.ate, hoje)}`;
}
