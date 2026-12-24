/**
 * Documentos pessoais (ADR-028, 24/12/2026): o nome, até quando vale e quando avisar. Não há campo para o número, de propósito:
 * o app não precisa dele. Nada paga. Puro.
 */
import { diasEntre, somarDias } from '@/lib/temporal/ultima-vez';
import { ID_DOS_DOCUMENTOS, itensDaLista, type ItemDeLista, type RegistroDasListas, type ValidadeDoDocumento } from './tipos';

export interface EntradaDeDocumentoPessoal { nome: string; vence: string; avisar: number }
/** Os comuns, com uma antecedência que dá tempo de renovar. A pessoa muda as duas coisas. */
export const DOCUMENTOS_COMUNS: ReadonlyArray<{ nome: string; avisar: number }> = [
  { nome: 'Identidade', avisar: 60 }, { nome: 'Carteira de motorista', avisar: 30 }, { nome: 'Passaporte', avisar: 180 }, { nome: 'Visto', avisar: 90 }, { nome: 'Contrato de aluguel', avisar: 60 }, { nome: 'Certificado digital', avisar: 30 },
];
export const ANTECEDENCIAS: ReadonlyArray<{ dias: number; nome: string }> = [{ dias: 7, nome: '1 semana' }, { dias: 30, nome: '1 mês' }, { dias: 60, nome: '2 meses' }, { dias: 90, nome: '3 meses' }, { dias: 180, nome: '6 meses' }];

export function conferirDocumento({ nome, vence, avisar }: EntradaDeDocumentoPessoal): { nome: string; documento: ValidadeDoDocumento } {
  const certo = nome.replace(/\s+/g, ' ').trim().slice(0, 80);
  if (!certo) throw new Error('Diga qual é o documento.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(vence)) throw new Error('Escolha até quando ele vale.');
  if (!ANTECEDENCIAS.some(item => item.dias === avisar)) throw new Error('Escolha quando avisar.');
  return { nome: certo, documento: { vence, avisar } };
}
export type DocumentoPessoal = ItemDeLista & { documento: ValidadeDoDocumento };
/** O que vence primeiro, na frente. */
export const documentosPessoais = (registros: readonly RegistroDasListas[]): DocumentoPessoal[] =>
  itensDaLista(registros, ID_DOS_DOCUMENTOS).filter((item): item is DocumentoPessoal => !!item.documento)
    .sort((a, b) => a.documento.vence.localeCompare(b.documento.vence) || a.nome.localeCompare(b.nome, 'pt-BR') || a.id.localeCompare(b.id));
/** Dentro da antecedência escolhida, ou já vencido. */
export const pedeAtencao = ({ vence, avisar }: ValidadeDoDocumento, hoje: string) => somarDias(hoje, avisar) >= vence;
export const documentosAAvisar = (registros: readonly RegistroDasListas[], hoje: string) => documentosPessoais(registros).filter(item => pedeAtencao(item.documento, hoje));
export function validadeFalada({ vence }: Pick<ValidadeDoDocumento, 'vence'>, hoje: string): string {
  const dias = diasEntre(hoje, vence), data = `${vence.slice(8)}/${vence.slice(5, 7)}/${vence.slice(0, 4)}`;
  return dias < 0 ? `Venceu em ${data}` : dias === 0 ? 'Vence hoje' : dias === 1 ? 'Vence amanhã' : dias <= 60 ? `Vence em ${dias} dias, ${data}` : `Vale até ${data}`;
}
