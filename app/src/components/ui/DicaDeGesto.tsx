import { useCallback, useEffect, useState } from 'react';

/** Cada dica é uma boas-vindas: aparece uma vez por abertura do app e some no primeiro gesto. */
const vistas = new Set<string>();

/** `ativa` segura a dica até a vez dela, quando há mais de uma. */
export function useDicaDeGesto(nome: string, ativa = true) {
  const [visivel, setVisivel] = useState(() => !vistas.has(nome));
  const esconder = useCallback(() => { vistas.add(nome); setVisivel(false); }, [nome]);
  useEffect(() => { if (!visivel || !ativa) return; const fim = window.setTimeout(esconder, 9000); return () => window.clearTimeout(fim); }, [visivel, ativa, esconder]);
  return { visivel: visivel && ativa, esconder };
}

/** "‹ arraste para girar ›". Quem usa teclado ou leitor de tela já tem o controle deslizante; a dica é só para o dedo. */
export function DicaDeGesto({ texto, className = '' }: { readonly texto: string; readonly className?: string }) {
  return <p className={`ds-gesto ${className}`.trim()} aria-hidden="true"><span>‹</span>{texto}<span>›</span></p>;
}
