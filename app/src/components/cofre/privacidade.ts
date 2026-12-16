import { useSyncExternalStore } from 'react';

/** As escolhas de privacidade do Cofre ficam no aparelho (ADR-016): não sincronizam e não entram na cópia da conta. */
export type Escolha = 'cofre:ocultar-valores' | 'cofre:valores-no-santuario';
const ouvintes = new Set<() => void>();
const ler = (chave: Escolha) => { try { return localStorage.getItem(chave) === '1'; } catch { return false; } };
const assinar = (avisar: () => void) => {
  ouvintes.add(avisar);
  window.addEventListener('storage', avisar);
  return () => { ouvintes.delete(avisar); window.removeEventListener('storage', avisar); };
};

export function escolher(chave: Escolha, ligado: boolean) {
  try { if (ligado) localStorage.setItem(chave, '1'); else localStorage.removeItem(chave); } catch { /* sem armazenamento: vale só a tela */ }
  ouvintes.forEach(avisar => avisar());
}
export const valoresOcultos = () => ler('cofre:ocultar-valores');
export const useEscolha = (chave: Escolha) => useSyncExternalStore(assinar, () => ler(chave), () => false);
