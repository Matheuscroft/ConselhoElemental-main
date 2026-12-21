import { createContext, useContext } from 'react';
import { lerCentavos } from '@/lib/cofre/dinheiro';

/** Um erro que sabe em qual campo da janela aparece. */
export class ErroDeCampo extends Error {
  readonly campo: string;
  constructor(mensagem: string, campo: string) { super(mensagem); this.campo = campo; }
}

/** O valor digitado em centavos, ou um erro que a janela mostra no campo. */
export function exigirValor(texto: string, campo = 'valor'): number {
  const valor = lerCentavos(texto);
  if (valor === null) throw new ErroDeCampo('Informe um valor, como 99,90.', campo);
  return valor;
}
/** Como `exigirValor`, para o que não pode ser zero nem negativo. */
export function exigirPositivo(texto: string, campo = 'valor'): number {
  const valor = exigirValor(texto, campo);
  if (valor <= 0) throw new ErroDeCampo('Informe um valor válido.', campo);
  return valor;
}

/** Os erros que vêm das regras do Cofre não trazem o campo: ele sai do assunto da mensagem. */
export function campoDoErro(falha: unknown): string | null {
  if (falha instanceof ErroDeCampo) return falha.campo;
  if (!(falha instanceof Error)) return null;
  const assuntos: [RegExp, string][] = [[/parcelas/i, 'restantes'], [/juros/i, 'juros'], [/\bnome\b/i, 'nome'], [/\bdata\b/i, 'dia'], [/\bvalor\b/i, 'valor']];
  return assuntos.find(([assunto]) => assunto.test(falha.message))?.[1] ?? null;
}

export interface FalhaDoFormulario { mensagem: string; campo: string | null; id: string }
export const FalhaContext = createContext<FalhaDoFormulario | null>(null);
/** A falha deste campo, se houver. */
export function useFalha(campo: string): FalhaDoFormulario | null {
  const falha = useContext(FalhaContext);
  return falha?.campo === campo ? falha : null;
}
