/** Arrastar cartões pelo navegador só com mouse: no toque, segurar um selo ou um cartão dispara o arrasto nativo (fantasma preto, cartão deslocado). */
export const PONTEIRO_FINO = typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
