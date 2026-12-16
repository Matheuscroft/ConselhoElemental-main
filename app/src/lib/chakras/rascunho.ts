/**
 * A leitura pela metade (ADR-017): fica só neste aparelho, por personagem, até ser concluída ou descartada. Não entra
 * na conta nem na cópia de segurança. Excluir a conta limpa o armazenamento do aparelho e leva o rascunho junto.
 */
import { PASSOS, VERSAO_DAS_FRASES } from './frases';
import type { Respostas } from './leitura';

export interface Rascunho { versao: string; passo: number; respostas: Respostas; nota: string }
type Armazem = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

const chave = (dono: string) => `chakras:rascunho:${dono}`;
const armazem = (): Armazem | null => { try { return localStorage; } catch { return null; } };

export const rascunhoNovo = (): Rascunho => ({ versao: VERSAO_DAS_FRASES, passo: 0, respostas: {}, nota: '' });

export function lerRascunho(dono: string, onde: Armazem | null = armazem()): Rascunho | null {
  try {
    const bruto = JSON.parse(onde?.getItem(chave(dono)) ?? 'null') as Partial<Rascunho> | null;
    // Frases que mudaram não recebem as respostas antigas.
    if (!bruto || bruto.versao !== VERSAO_DAS_FRASES || typeof bruto.respostas !== 'object' || !bruto.respostas) return null;
    const passo = Number.isInteger(bruto.passo) ? Math.min(Math.max(bruto.passo!, 0), PASSOS.length - 1) : 0;
    return { versao: bruto.versao, passo, respostas: bruto.respostas, nota: typeof bruto.nota === 'string' ? bruto.nota : '' };
  } catch { return null; }
}

export function guardarRascunho(dono: string, rascunho: Rascunho, onde: Armazem | null = armazem()): void {
  try { onde?.setItem(chave(dono), JSON.stringify(rascunho)); } catch { /* sem armazenamento: vale só nesta visita */ }
}

export function apagarRascunho(dono: string, onde: Armazem | null = armazem()): void {
  try { onde?.removeItem(chave(dono)); } catch { /* nada guardado */ }
}
