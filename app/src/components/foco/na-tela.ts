import { useEffect, useSyncExternalStore } from 'react';

/**
 * Que relógios estão abertos na tela agora. A barra de foco não repete um tempo que já aparece com a própria pausa.
 * As chaves são as mesmas da barra: `foco`, `faxina`, `sessao:<arte>`, `blocos:<arte>`, `estudo:liceu`, `arcadia`.
 */
let abertos: readonly string[] = [];
const ouvintes = new Set<() => void>();
const trocar = (novos: readonly string[]) => { abertos = novos; ouvintes.forEach(ouvinte => ouvinte()); };
const assinar = (ouvinte: () => void) => { ouvintes.add(ouvinte); return () => { ouvintes.delete(ouvinte); }; };
const ler = () => abertos;

/** Enquanto o componente estiver montado, este relógio está na tela. Sem chave, não diz nada. */
export function useNaTela(chave: string | null) {
  useEffect(() => {
    if (!chave) return;
    trocar([...abertos, chave]);
    return () => { const i = abertos.indexOf(chave); trocar(abertos.filter((_, outro) => outro !== i)); };
  }, [chave]);
}

export const useAbertosNaTela = () => useSyncExternalStore(assinar, ler, ler);
